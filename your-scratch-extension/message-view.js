/**
 * Draws replies from the tutor: text, lists, and Scratch blocks that look like Scratch blocks.
 * Everything is added as text, never as HTML, so nothing in a reply can run as code on the page.
 */
const {CATEGORIES} = require('./blocks');
const {parseMessage, parseScripts} = require('./notation');

/**
 * Makes a page element.
 * @param {string} tag - the kind of element, with optional classes: `div.bubble`.
 * @param {?object} props - `on...` functions listen for events. Anything else is set as an attribute.
 * @param {...(Node|string|null|Array)} children - what to put inside.
 * @returns {HTMLElement} the element.
 */
const make = (tag, props, ...children) => {
    const [name, ...classes] = tag.split('.');
    const element = document.createElement(name);
    if (classes.length) element.className = classes.join(' ');
    Object.keys(props || {}).forEach(key => {
        const value = props[key];
        if (value === null || value === false || typeof value === 'undefined') return;
        if (typeof value === 'function') element.addEventListener(key.slice(2).toLowerCase(), value);
        else element.setAttribute(key, value === true ? '' : value);
    });
    const add = child => {
        if (Array.isArray(child)) child.forEach(add);
        else if (child || child === 0) element.appendChild(child.nodeType ? child : document.createTextNode(child));
    };
    add(children);
    return element;
};

const SVG = 'http://www.w3.org/2000/svg';

/** Makes a simple line icon from path data. */
const makeIcon = (path, viewBox = '0 0 24 24', fill = 'none') => {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', fill);
    if (fill === 'none') {
        shape.setAttribute('stroke', 'currentColor');
        shape.setAttribute('stroke-width', '2');
        shape.setAttribute('stroke-linecap', 'round');
        shape.setAttribute('stroke-linejoin', 'round');
    }
    svg.appendChild(shape);
    return svg;
};

const makeFlag = () => {
    const flag = makeIcon('M2 1v15M2 2c4-2 6 2 11 0v8c-5 2-7-2-11 0z', '0 0 15 17', '#4cbf56');
    flag.setAttribute('class', 'flag');
    flag.firstChild.setAttribute('stroke', '#2f8f3a');
    flag.firstChild.setAttribute('stroke-width', '1.4');
    return flag;
};

const paint = (element, category) => {
    const {color, edge} = CATEGORIES[category] || CATEGORIES.unknown;
    element.style.setProperty('--fill', color);
    element.style.setProperty('--edge', edge);
    return element;
};

const drawPart = part => {
    switch (part.type) {
    case 'text': {
        // The flag is a picture on the real block.
        const words = part.text.match(/^when (?:green |@green)?flag clicked$/i);
        return words ? ['when', makeFlag(), 'clicked'].map(piece => make('span', null, piece)) :
            make('span', null, part.text);
    }
    case 'dropdown':
        return make(`span.slot.menu${part.round ? '' : '.square'}`, null, part.text);
    case 'color': {
        const swatch = make('span.slot', {title: part.text});
        swatch.style.background = part.text;
        return swatch;
    }
    case 'blank':
        return make(`span.slot.blank${part.shape === 'boolean' ? '.boolean' : ''}`, {title: 'You fill this in!'}, '?');
    case 'empty':
        return make(`span.slot${part.shape === 'boolean' ? '.boolean' : ''}`, null, ' ');
    case 'block':
        return paint(make(`span.value${part.shape === 'boolean' ? '.boolean' : ''}`, null, part.parts.map(drawPart)),
            part.category);
    default:
        return make('span.slot', null, part.text || ' ');
    }
};

const isValue = block => block.shape === 'reporter' || block.shape === 'boolean';

const drawBlock = block => {
    if (block.type === 'comment') return make('div.note', null, block.text);
    // Comments go above their block. Beside it, they would push wide scripts out of view.
    const note = block.comment ? make('div.note', null, block.comment) : null;
    if (isValue(block)) return [note, make('div.row', null, drawPart(block))];

    const element = paint(make('div.block'), block.category);
    if (block.shape === 'hat') element.classList.add('hat');
    if (block.cap) element.classList.add('cap');
    element.appendChild(make('div.row', null, block.parts.map(drawPart)));
    if (block.wraps) {
        element.classList.add('wraps');
        element.appendChild(make('div.mouth', null, block.body.map(drawBlock)));
        if (block.otherwise) {
            element.appendChild(make('div.row', null, 'else'));
            element.appendChild(make('div.mouth', null, block.otherwise.map(drawBlock)));
        }
        element.appendChild(make('div.foot'));
    }
    return [note, element];
};

/** Draws blocks that are written as text. */
const drawScripts = code => make('div.scripts', {tabindex: 0, role: 'img', 'aria-label': `Scratch blocks: ${code.trim()}`},
    parseScripts(code).map(script => make('div.script', null, script.map(drawBlock))));

/** Draws a snippet of blocks, with a link to open it in the Block Translator. */
const drawSnippet = (code, onOpen) => make('div.snippet', null,
    drawScripts(code),
    onOpen ? make('button.link', {type: 'button', onClick: () => onOpen(code.trim())}, 'Open in Block Translator') : null
);

/** Draws a block that is mentioned in the middle of a sentence. */
const drawNamedBlock = block => {
    if (isValue(block)) return make('span.named', null, drawPart(block));
    const element = paint(make('span.block.lone'), block.category);
    element.appendChild(make('span.row', null, block.parts.map(drawPart)));
    return make('span.named', null, element);
};

const drawSpan = span => {
    switch (span.type) {
    case 'bold': return make('strong', null, span.text);
    case 'italic': return make('em', null, span.text);
    case 'code': return make('code', null, span.text);
    case 'block': return drawNamedBlock(span.block);
    default: return span.text;
    }
};

/**
 * Draws a reply into a bubble, replacing whatever was there.
 * @param {HTMLElement} bubble - where to draw it.
 * @param {string} text - the reply.
 * @param {object} [options] - how to draw it.
 * @param {boolean} [options.unfinished] - true while more text is on its way.
 * @param {function(string)} [options.onOpenSnippet] - called with a snippet to open in the Block Translator.
 * @returns {Array.<string>} the follow-up questions the tutor suggested.
 */
const drawMessage = (bubble, text, {unfinished = false, onOpenSnippet = null} = {}) => {
    const {sections, suggestions} = parseMessage(text, unfinished);
    bubble.textContent = '';
    sections.forEach(section => {
        switch (section.type) {
        case 'snippet':
            bubble.appendChild(drawSnippet(section.code, unfinished ? null : onOpenSnippet));
            break;
        case 'bullets':
        case 'numbered':
            bubble.appendChild(make(section.type === 'bullets' ? 'ul' : 'ol', {start: section.start},
                section.items.map(spans => make('li', null, spans.map(drawSpan)))));
            break;
        default:
            bubble.appendChild(make('p', null, section.spans.map(drawSpan)));
        }
    });
    return suggestions;
};

module.exports = {drawMessage, drawScripts, make, makeIcon};

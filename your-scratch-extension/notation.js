/**
 * Reads what the tutor writes: chat text with a little formatting, and Scratch blocks in "scratchblocks"
 * notation, such as `move (10) steps`. This file only works out the structure. message-view.js draws it.
 */
const {findBlock, findBlockByName} = require('./blocks');

const NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)$/;
const COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const BLANK = /^(\?+|_+|\.\.\.|…)$/;
const MAX_NESTING = 30;

/** `score v` is how a dropdown showing "score" is written. */
const readDropdown = text => {
    if (text === 'v') return '';
    return / v$/.test(text) ? text.slice(0, -2).trim() : null;
};

/**
 * `<` and `>` are both brackets and the "less than" and "greater than" blocks. They are the blocks when there is
 * a space on each side and, for `>`, when another `>` is still to come that can close the bracket.
 */
const isComparison = (text, index, hasContentBefore) => {
    if (text[index - 1] !== ' ' || text[index + 1] !== ' ') return false;
    return text[index] === '<' ? hasContentBefore : text.indexOf('>', index + 1) !== -1;
};

const wordingOf = parts => parts.map(part => (part.type === 'text' ? part.text : '_')).join(' ');

const describeParts = parts => findBlock(wordingOf(parts), parts.filter(part => part.type !== 'text')[0]);

/**
 * Reads words and inputs until a closing bracket or the end of the line.
 * @returns {?{parts: Array, end: number, comment: ?string}} null if a bracket is never closed.
 */
const readParts = (text, start, closer, depth) => {
    if (depth > MAX_NESTING) return null;
    const parts = [];
    let words = '';
    const saveWords = () => {
        if (words.trim()) parts.push({type: 'text', text: words.replace(/\s+/g, ' ').trim()});
        words = '';
    };

    let i = start;
    while (i < text.length) {
        const char = text[i];

        if (char === '\\' && i + 1 < text.length) {
            words += text[i + 1];
            i += 2;
        } else if (closer && char === closer && !(char === '>' && isComparison(text, i, true))) {
            saveWords();
            return {parts, end: i};
        } else if (char === '[') {
            const input = readSquare(text, i);
            if (!input) return null;
            saveWords();
            parts.push(input.part);
            i = input.end + 1;
        } else if (char === '(' || (char === '<' && !isComparison(text, i, closer && (parts.length || words.trim())))) {
            const input = readNested(text, i, depth);
            if (!input) return null;
            saveWords();
            parts.push(input.part);
            i = input.end + 1;
        } else if (!closer && char === '/' && text[i + 1] === '/') {
            saveWords();
            return {parts, end: i, comment: text.slice(i + 2).trim()};
        } else {
            words += char;
            i++;
        }
    }
    if (closer) return null;
    saveWords();
    return {parts, end: i};
};

/** Reads `[text]`, `[dropdown v]` or `[#ff0000]`. */
function readSquare (text, start) {
    let value = '';
    for (let i = start + 1; i < text.length; i++) {
        if (text[i] === '\\' && i + 1 < text.length) {
            value += text[++i];
        } else if (text[i] === ']') {
            const dropdown = readDropdown(value);
            let part = {type: 'string', text: value};
            if (dropdown !== null) part = {type: 'dropdown', text: dropdown};
            else if (COLOR.test(value)) part = {type: 'color', text: value};
            else if (BLANK.test(value)) part = {type: 'blank', text: '?', shape: 'reporter'};
            return {part, end: i};
        } else {
            value += text[i];
        }
    }
    return null;
}

/** Reads `(10)`, `(dropdown v)`, `(another block)` or `<true or false block>`. */
function readNested (text, start, depth) {
    const isBoolean = text[start] === '<';
    const inside = readParts(text, start + 1, isBoolean ? '>' : ')', depth + 1);
    if (!inside) return null;

    const {parts, end} = inside;
    const shape = isBoolean ? 'boolean' : 'reporter';
    const onlyText = parts.every(part => part.type === 'text') ? parts.map(part => part.text).join(' ') : null;

    let part;
    if (onlyText === '') {
        part = {type: 'empty', shape};
    } else if (onlyText !== null && BLANK.test(onlyText)) {
        part = {type: 'blank', text: '?', shape};
    } else if (!isBoolean && onlyText !== null && NUMBER.test(onlyText)) {
        part = {type: 'number', text: onlyText};
    } else if (!isBoolean && onlyText !== null && readDropdown(onlyText) !== null) {
        part = {type: 'dropdown', text: readDropdown(onlyText), round: true};
    } else {
        const block = describeParts(parts);
        // A round block that isn't in the palette is one of the learner's own variables.
        const category = block ? block.category : isBoolean ? 'unknown' : 'data';
        part = {type: 'block', shape, category, parts, text: onlyText || ''};
    }
    return {part, end};
}

/**
 * Reads one line of block notation.
 * @param {string} line - for example `move (10) steps // go forward`.
 * @returns {object} the block's shape, category, parts and comment.
 */
const parseLine = line => {
    const read = readParts(line, 0, null, 0) || {parts: [{type: 'text', text: line}]};
    const {parts, comment} = read;
    if (!parts.length) return {type: 'comment', text: comment || ''};

    const first = parts[0].type === 'text' ? parts[0].text.toLowerCase() : '';
    if (parts.length === 1 && (first === 'end' || first === 'else')) return {type: first};

    if (/^define( |$)/.test(first)) {
        return {type: 'block', shape: 'hat', category: 'custom', defines: true, parts, comment};
    }

    const block = describeParts(parts);
    if (block) {
        const {shape, category, wraps} = block;
        const keepsGoing = parts.some(part => part.text === 'other scripts in sprite');
        return {type: 'block', shape, category, wraps, cap: block.cap && !keepsGoing, parts, comment};
    }
    // A line holding a single value, such as `(score)`, is just that value.
    if (parts.length === 1 && parts[0].type === 'block') {
        return Object.assign({}, parts[0], {comment});
    }
    return {type: 'block', shape: 'stack', category: 'unknown', parts, comment};
};

/** Colours blocks the snippet defines for itself with `define`, along with the inputs they are given. */
const applyDefinitions = scripts => {
    const definitions = [];
    const collect = blocks => blocks.forEach(block => {
        if (block.defines) definitions.push(block);
        if (block.body) collect(block.body);
        if (block.otherwise) collect(block.otherwise);
    });
    scripts.forEach(collect);
    if (!definitions.length) return scripts;

    const callWordings = definitions.map(({parts}) => wordingOf(parts).toLowerCase().replace(/^define /, ''));
    const argumentNames = [];
    definitions.forEach(({parts}) => parts.forEach(part => {
        if (part.type === 'block' && part.text) argumentNames.push(part.text);
    }));

    const recolorParts = parts => parts.forEach(part => {
        if (part.type !== 'block') return;
        if (part.text && argumentNames.indexOf(part.text) !== -1) part.category = 'custom';
        recolorParts(part.parts);
    });
    const recolor = blocks => blocks.forEach(block => {
        if (block.type !== 'block') return;
        if (block.category === 'unknown' && callWordings.indexOf(wordingOf(block.parts).toLowerCase()) !== -1) {
            block.category = 'custom';
        }
        recolorParts(block.parts);
        if (block.body) recolor(block.body);
        if (block.otherwise) recolor(block.otherwise);
    });
    scripts.forEach(recolor);
    return scripts;
};

/**
 * Reads a whole snippet.
 * @param {string} code - block notation, one block per line.
 * @returns {Array.<Array>} the scripts in the snippet. Each one is a list of blocks, and blocks that wrap around
 *     others hold them in `body` and `otherwise`.
 */
const parseScripts = code => {
    const scripts = [];
    let open = []; // the wrapping blocks we are currently inside, outermost first
    let current = null;

    const add = block => {
        const parent = open[open.length - 1];
        if (parent) {
            (parent.otherwise || parent.body).push(block);
            return;
        }
        if (!current || block.shape === 'hat') {
            current = [];
            scripts.push(current);
        }
        current.push(block);
    };

    code.split('\n').forEach(rawLine => {
        const line = rawLine.trim();
        if (!line) {
            if (!open.length) current = null;
            return;
        }
        const block = parseLine(line);
        const parent = open[open.length - 1];
        if (block.type === 'end') {
            open.pop();
        } else if (block.type === 'else') {
            if (parent) parent.otherwise = parent.otherwise || [];
        } else {
            if (block.shape === 'hat') open = [];
            add(block);
            if (block.wraps) {
                block.body = [];
                open.push(block);
            }
        }
    });
    return applyDefinitions(scripts);
};

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\*(?!\s)([^*]+?)\*/g;

/** Splits a sentence into plain text, **bold**, *italic* and `block or code`. */
const parseInline = text => {
    const spans = [];
    let last = 0;
    text.replace(INLINE, (match, bold, code, italic, index) => {
        if (index > last) spans.push({type: 'text', text: text.slice(last, index)});
        if (bold) spans.push({type: 'bold', text: bold});
        else if (italic) spans.push({type: 'italic', text: italic});
        else spans.push(parseInlineCode(code));
        last = index + match.length;
        return match;
    });
    if (last < text.length) spans.push({type: 'text', text: text.slice(last)});
    return spans;
};

function parseInlineCode (code) {
    const parsed = parseLine(code.trim());
    if (parsed.type === 'block' && parsed.category !== 'unknown') return {type: 'block', block: parsed};
    const named = findBlockByName(code);
    if (named) {
        const {shape, category} = named;
        return {type: 'block', block: {type: 'block', shape, category, parts: [{type: 'text', text: code.trim()}]}};
    }
    return {type: 'code', text: code};
}

const SUGGESTION = /^[-*•\s]*\**\[suggestion\]\**\s*:?\s*(.+)$/i;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;

/** True while the last line could still turn into "[Suggestion]", so it isn't flashed up half-written. */
const isUnfinishedSuggestion = line => {
    const start = line.replace(/^[-*•\s]+/, '').toLowerCase();
    return start.length > 0 && '[suggestion]'.indexOf(start.slice(0, 12)) === 0;
};

/**
 * Reads a whole reply.
 * @param {string} text - the tutor's reply, possibly still being written.
 * @param {boolean} [unfinished] - true while more text is on its way.
 * @returns {{sections: Array, suggestions: Array.<string>}} the reply's paragraphs, lists and block snippets, and
 *     the follow-up questions it offered.
 */
const parseMessage = (text, unfinished) => {
    const sections = [];
    const suggestions = [];
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    let snippet = null;

    lines.forEach((line, index) => {
        const fence = line.trim().match(/^```\s*([\w-]*)/);
        if (snippet) {
            if (fence) {
                sections.push(snippet);
                snippet = null;
            } else {
                snippet.code += `${line}\n`;
            }
            return;
        }
        if (fence) {
            snippet = {type: 'snippet', code: ''};
            return;
        }

        const suggestion = line.match(SUGGESTION);
        if (suggestion) {
            const question = suggestion[1].replace(/^["“'*]+|["”'*]+$/g, '').trim();
            if (question) suggestions.push(question);
            return;
        }
        if (unfinished && index === lines.length - 1 && isUnfinishedSuggestion(line)) return;

        const previous = sections[sections.length - 1];
        const bullet = line.match(BULLET);
        const numbered = line.match(NUMBERED);
        if (bullet || numbered) {
            const type = numbered ? 'numbered' : 'bullets';
            const item = parseInline(numbered ? numbered[2] : bullet[1]);
            if (previous && previous.type === type) previous.items.push(item);
            else sections.push({type, items: [item], start: numbered ? Number(numbered[1]) : null});
            return;
        }
        const heading = line.match(HEADING);
        if (heading) {
            sections.push({type: 'paragraph', spans: [{type: 'bold', text: heading[1]}]});
        } else if (line.trim()) {
            sections.push({type: 'paragraph', spans: parseInline(line.trim())});
        }
    });
    if (snippet && snippet.code.trim()) sections.push(snippet);

    return {sections, suggestions: suggestions.slice(0, 3)};
};

module.exports = {parseLine, parseMessage, parseScripts};

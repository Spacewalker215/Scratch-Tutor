/**
 * Builds stand-ins for Scratch's own objects, so the tests can describe a project the way it looks in the chat:
 *
 *     sprite('Cat', `
 *         when flag clicked
 *         forever
 *           move (10) steps
 *         end
 *     `)
 */
const {DETAILS, PLACEHOLDER, findBlock} = require('../your-scratch-extension/blocks');
const {parseScripts} = require('../your-scratch-extension/notation');

const MENU_VALUES = {'mouse-pointer': '_mouse_', 'edge': '_edge_', 'random position': '_random_', 'myself': '_myself_'};

/** Turns block notation into the same kind of table that Scratch keeps for a sprite. */
const buildBlocks = code => {
    const table = {};
    const topIds = [];
    let count = 0;
    const add = block => {
        const id = `b${++count}`;
        table[id] = Object.assign({id, inputs: {}, fields: {}, next: null, shadow: false, topLevel: false}, block);
        return table[id];
    };
    const variable = name => ({VARIABLE: {name: 'VARIABLE', id: name, value: name}});

    const inputsOf = parts => parts.filter(({type}) => type !== 'text');
    const wordingOf = (parts, slot) => parts.map(part => (part.type === 'text' ? part.text : slot(part))).join(' ');

    const addValue = (parent, name, part) => {
        if (part.type === 'empty') return;
        if (part.type === 'block') {
            const inside = addBlock(part, true);
            parent.inputs[name] = {name, block: inside.id, shadow: null};
            return;
        }
        const opcode = {string: 'text', number: 'math_number', color: 'colour_picker', blank: 'text'}[part.type] || 'some_menu';
        const value = part.type === 'dropdown' ? MENU_VALUES[part.text] || part.text : part.text;
        const shadow = add({opcode, shadow: true, fields: {[name]: {name, value}}});
        parent.inputs[name] = {name, block: shadow.id, shadow: shadow.id};
    };

    const addBlock = (parsed, isValue = false) => {
        const inputs = inputsOf(parsed.parts);
        if (parsed.defines) {
            const words = wordingOf(parsed.parts, part => (part.shape === 'boolean' ? '%b' : '%s')).replace(/^define /, '');
            const prototype = add({
                opcode: 'procedures_prototype',
                shadow: true,
                mutation: {proccode: words, argumentnames: JSON.stringify(inputs.map(({text}) => text)), argumentids: '[]'}
            });
            return add({opcode: 'procedures_definition', inputs: {custom_block: {block: prototype.id, shadow: prototype.id}}});
        }
        const details = findBlock(wordingOf(parsed.parts, () => '_'), inputs[0]);
        if (!details) {
            if (isValue) return add({opcode: 'data_variable', fields: variable(parsed.text)});
            const ids = inputs.map((_, index) => `a${index}`);
            const call = add({
                opcode: 'procedures_call',
                mutation: {proccode: wordingOf(parsed.parts, () => '%s'), argumentids: JSON.stringify(ids)}
            });
            inputs.forEach((part, index) => addValue(call, ids[index], part));
            return call;
        }

        const block = add({opcode: parsed.otherwise ? 'control_if_else' : details.opcode});
        let index = 0;
        DETAILS[details.opcode].template.replace(PLACEHOLDER, (match, name, example) => {
            const part = inputs[index++];
            if (name === 'VARIABLE') block.fields = variable(part.text);
            else if (/^\[.* v\]$/.test(example)) block.fields[name] = {name, value: part.text};
            else addValue(block, name, part);
            return '';
        });
        [['SUBSTACK', parsed.body], ['SUBSTACK2', parsed.otherwise]].forEach(([name, inside]) => {
            const first = inside && addStack(inside);
            if (first) block.inputs[name] = {name, block: first.id, shadow: null};
        });
        return block;
    };

    const addStack = blocks => {
        let first = null;
        let previous = null;
        blocks.filter(({type}) => type === 'block').forEach(parsed => {
            const block = addBlock(parsed, parsed.shape === 'reporter' || parsed.shape === 'boolean');
            if (previous) previous.next = block.id;
            first = first || block;
            previous = block;
        });
        return first;
    };

    parseScripts(code).forEach(script => {
        const top = addStack(script);
        if (!top) return;
        top.topLevel = true;
        topIds.push(top.id);
    });
    return {_blocks: table, getBlock: id => table[id], getScripts: () => topIds};
};

/**
 * Makes a sprite.
 * @param {string} name - its name.
 * @param {string} [code] - its scripts, in block notation with an empty line between scripts.
 * @param {object} [extra] - anything that should be different, such as `{visible: false}`.
 */
const sprite = (name, code = '', extra = {}) => Object.assign({
    id: `id-${name}`,
    isOriginal: true,
    isStage: false,
    x: 0, y: 0, direction: 90, size: 100, visible: true, volume: 100, rotationStyle: 'all around',
    currentCostume: 0,
    variables: {},
    getName: () => name,
    getCostumes: () => [{name: 'costume1'}],
    getSounds: () => [{name: 'Meow'}],
    blocks: buildBlocks(code)
}, extra);

/** Makes a project out of some sprites. The first one is open in the editor. */
const project = (sprites, {variables = [], stage = ''} = {}) => {
    const table = {};
    variables.forEach(name => {
        table[name] = {id: name, name, type: ''};
    });
    const glows = [];
    return {
        targets: [sprite('Stage', stage, {isStage: true, variables: table})].concat(sprites),
        _blockInfo: [],
        getEditingTarget: () => sprites[0] || null,
        glows,
        threads: [],
        glowScript: (id, isGlowing) => glows.push([id, isGlowing])
    };
};

module.exports = {buildBlocks, project, sprite};

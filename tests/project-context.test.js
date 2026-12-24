const assert = require('node:assert/strict');
const test = require('node:test');

const {describeProject} = require('../your-scratch-extension/project-context');
const {parseScripts} = require('../your-scratch-extension/notation');

/** Builds a stand-in for a sprite, with the parts of Scratch's own objects that the tutor reads. */
const makeSprite = (name, blocks, extra = {}) => {
    const byId = {};
    blocks.forEach(block => {
        byId[block.id] = Object.assign({inputs: {}, fields: {}, next: null, shadow: false}, block);
    });
    return Object.assign({
        id: `id-${name}`,
        isOriginal: true,
        isStage: false,
        x: 0, y: 0, direction: 90, size: 100, visible: true, rotationStyle: 'all around',
        currentCostume: 0,
        variables: {},
        getName: () => name,
        getCostumes: () => [{name: 'costume1'}],
        getSounds: () => [{name: 'Meow'}],
        blocks: {
            getBlock: id => byId[id],
            getScripts: () => blocks.filter(block => block.topLevel).map(({id}) => id)
        }
    }, extra);
};
const makeStage = (extra = {}) => makeSprite('Stage', [], Object.assign({isStage: true}, extra));
const makeRuntime = (targets, editing = targets[1]) => ({targets, _blockInfo: [], getEditingTarget: () => editing});

const typed = (id, opcode, field, value) => ({id, opcode, shadow: true, fields: {[field]: {name: field, value}}});
const slot = (name, block, shadow = block) => ({[name]: {name, block, shadow}});

test('scripts are written out in block notation', () => {
    const cat = makeSprite('Cat', [
        {id: 'hat', opcode: 'event_whenflagclicked', topLevel: true, next: 'loop'},
        {id: 'loop', opcode: 'control_forever', inputs: slot('SUBSTACK', 'if', null)},
        {
            id: 'if',
            opcode: 'control_if_else',
            inputs: Object.assign(slot('CONDITION', 'touch', null), slot('SUBSTACK', 'move', null))
        },
        {id: 'touch', opcode: 'sensing_touchingobject', inputs: slot('TOUCHINGOBJECTMENU', 'menu')},
        typed('menu', 'sensing_touchingobjectmenu', 'TOUCHINGOBJECTMENU', '_edge_'),
        {id: 'move', opcode: 'motion_movesteps', inputs: slot('STEPS', 'score', 'ten')},
        {id: 'score', opcode: 'data_variable', fields: {VARIABLE: {name: 'VARIABLE', value: 'score'}}},
        typed('ten', 'math_number', 'NUM', '10')
    ]);
    const text = describeProject(makeRuntime([makeStage(), cat]));
    assert.ok(text.includes([
        'when flag clicked',
        'forever',
        '  if <touching (edge v)?> then',
        '    move (score) steps',
        '  else',
        '    // empty',
        '  end',
        'end'
    ].join('\n')), text);
    assert.equal(parseScripts(text.slice(text.indexOf('when flag')))[0][1].body[0].body.length, 1);
});

test('empty slots and loose blocks are pointed out', () => {
    const cat = makeSprite('Cat', [{id: 'wait', opcode: 'control_wait_until', topLevel: true}]);
    const text = describeProject(makeRuntime([makeStage(), cat]));
    assert.match(text, /no hat block on top/);
    assert.match(text, /wait until <>/);
});

test('custom blocks and extension blocks are written with their own words', () => {
    const cat = makeSprite('Cat', [
        {id: 'define', opcode: 'procedures_definition', topLevel: true, inputs: slot('custom_block', 'proto'), next: 'call'},
        {
            id: 'proto',
            opcode: 'procedures_prototype',
            shadow: true,
            mutation: {proccode: 'jump %s if %b', argumentnames: '["height","ready"]', argumentids: '["a","b"]'}
        },
        {
            id: 'call',
            opcode: 'procedures_call',
            mutation: {proccode: 'jump %s if %b', argumentids: '["a","b"]'},
            inputs: slot('a', 'five'),
            next: 'robot'
        },
        typed('five', 'text', 'TEXT', '5'),
        {id: 'robot', opcode: 'robot_dance', inputs: slot('MOVES', 'three'), next: 'broken'},
        typed('three', 'math_number', 'NUM', '3'),
        {id: 'broken', opcode: 'procedures_call', mutation: {proccode: 'oops %s', argumentids: 'not json'}}
    ]);
    const runtime = makeRuntime([makeStage(), cat]);
    runtime._blockInfo = [{id: 'robot', blocks: [
        {info: {opcode: 'dance', text: 'dance for [MOVES] moves', blockType: 'command'}}
    ]}];
    const text = describeProject(runtime);
    assert.ok(text.includes('define jump (height) if <ready>\njump [5] if <>\ndance for (3) moves\noops ()'), text);
});

test('the chosen sprite is described first, clones are left out, and names are listed', () => {
    const cat = makeSprite('Cat', []);
    const dog = makeSprite('Dog', [{id: 'show', opcode: 'looks_show', topLevel: true}], {
        variables: {a: {name: 'lives', type: ''}, b: {name: 'items', type: 'list'}}
    });
    const clone = makeSprite('Clone', [], {isOriginal: false});
    const runtime = makeRuntime([makeStage({variables: {s: {name: 'score', type: ''}}}), cat, dog, clone], cat);
    assert.match(describeProject(runtime), /^Looking at: the sprite "Cat"/);
    const text = describeProject(runtime, 'id-Dog');
    assert.match(text, /^Looking at: the sprite "Dog"/);
    assert.match(text, /Variables for all sprites: score/);
    assert.match(text, /Variables for this sprite only: lives/);
    assert.match(text, /Lists for this sprite only: items/);
    assert.doesNotMatch(text, /Clone/);
});

test('huge projects are cut down to a sensible size', () => {
    const blocks = [];
    for (let i = 0; i < 2000; i++) {
        blocks.push({id: `h${i}`, opcode: 'event_whenflagclicked', topLevel: true, next: `s${i}`});
        blocks.push({id: `s${i}`, opcode: 'looks_say', inputs: slot('MESSAGE', `t${i}`)});
        blocks.push(typed(`t${i}`, 'text', 'TEXT', 'x'.repeat(5000)));
    }
    const text = describeProject(makeRuntime([makeStage(), makeSprite('Cat', blocks), makeSprite('Dog', blocks)]));
    assert.ok(text.length < 13000, `${text.length} characters`);
    assert.match(text, /more scripts are too long to show/);
});

test('an empty project is fine', () => {
    assert.equal(describeProject(makeRuntime([], null)), 'The project is empty.');
});

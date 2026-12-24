const assert = require('node:assert/strict');
const test = require('node:test');

const {BLOCKS, DETAILS, PLACEHOLDER, findBlock, findBlockByName, listBlocks} = require('../your-scratch-extension/blocks');
const {parseLine, parseMessage, parseScripts} = require('../your-scratch-extension/notation');

test('every block in the table can be read back as the same category and shape', () => {
    Object.keys(BLOCKS).forEach(opcode => {
        const {template, shape, category} = DETAILS[opcode];
        const example = template.replace(PLACEHOLDER, '$2');
        const line = {reporter: `(${example})`, boolean: `<${example}>`}[shape] || example;
        const block = parseLine(line);
        assert.equal(block.category, category, `${opcode}: ${line}`);
        assert.equal(block.shape, shape, `${opcode}: ${line}`);
    });
});

test('comparisons are told apart from angle brackets', () => {
    ['if <(score) > (10)> then', 'if < touching (edge v)? > then', 'repeat until <(x position) < [-200]>',
        'if <<(a) > (1)> and <(b) < (2)>> then'].forEach(line => {
        const {category, parts} = parseLine(line);
        assert.equal(category, 'control', line);
        assert.equal(parts.filter(part => part.type === 'block').length, 1, line);
    });
});

test('blocks that share the same words are told apart', () => {
    assert.equal(parseLine('set [pitch v] effect to (100)').category, 'sound');
    assert.equal(parseLine('set [ghost v] effect to (100)').category, 'looks');
    assert.equal(parseLine('(length of [my list v])').category, 'list');
    assert.equal(parseLine('(length of [apple])').category, 'operator');
    assert.equal(parseLine('([sqrt v] of (9))').category, 'operator');
    assert.equal(parseLine('([x position v] of (Cat v))').category, 'sensing');
});

test('common alternative wordings are understood', () => {
    assert.equal(parseLine('when green flag clicked').shape, 'hat');
    assert.equal(findBlock('turn cw _ degrees').opcode, 'motion_turnright');
    assert.equal(findBlockByName('wait').opcode, 'control_wait');
    assert.equal(findBlockByName('change x by').opcode, 'motion_changexby');
    assert.equal(findBlockByName('banana split'), null);
});

test('wrapping blocks hold the blocks inside them', () => {
    const [[hat, loop]] = parseScripts(`
        when flag clicked
        forever
          if <touching (edge v)?> then
            turn right (?) degrees
          else
            move (10) steps
          end
        end`);
    assert.equal(hat.shape, 'hat');
    assert.equal(loop.body.length, 1);
    assert.equal(loop.body[0].body[0].category, 'motion');
    assert.equal(loop.body[0].body[0].parts[1].type, 'blank');
    assert.equal(loop.body[0].otherwise.length, 1);
});

test('separate scripts stay separate, and missing or extra ends are forgiven', () => {
    assert.equal(parseScripts('when flag clicked\nshow\n\nwhen this sprite clicked\nhide').length, 2);
    assert.equal(parseScripts('forever\nmove (10) steps')[0][0].body.length, 1);
    assert.equal(parseScripts('end\nend\nshow')[0].length, 1);
});

test('custom blocks in a snippet are colored as My Blocks', () => {
    const [[definition, change], [, call]] = parseScripts(
        'define jump (height)\nchange y by (height)\n\nwhen flag clicked\njump (50)');
    assert.equal(definition.category, 'custom');
    assert.equal(change.parts[1].category, 'custom');
    assert.equal(call.category, 'custom');
});

test('broken or hostile notation is shown as plain words instead of failing', () => {
    ['move (10 steps', ')(', '<<<', '[', '\\', '('.repeat(50000), '<'.repeat(50000), `${'('.repeat(500)}${')'.repeat(500)}`]
        .forEach(line => {
            const started = Date.now();
            assert.equal(parseLine(line).type, 'block');
            assert.ok(Date.now() - started < 1000, 'took too long');
        });
});

test('replies are split into text, lists, snippets and suggestions', () => {
    const {sections, suggestions} = parseMessage([
        'Nice **work**! Look for `change y by (10)`.',
        '',
        '1. First',
        '2. Second',
        '```scratch',
        'move (10) steps',
        '```',
        '3. Third',
        '[Suggestion] Why does it stop?',
        '- **[Suggestion]** "What is a loop?"'
    ].join('\n'));
    assert.deepEqual(sections.map(({type}) => type), ['paragraph', 'numbered', 'snippet', 'numbered']);
    assert.equal(sections[3].start, 3, 'a list carries on counting after a snippet');
    assert.equal(sections[0].spans[1].type, 'bold');
    assert.equal(sections[0].spans[3].block.category, 'motion');
    assert.deepEqual(suggestions, ['Why does it stop?', 'What is a loop?']);
});

test('a half-written suggestion is hidden until it is finished', () => {
    assert.equal(parseMessage('Try it!\n[Sugg', true).sections.length, 1);
    assert.equal(parseMessage('Try it!\n[Sugg', false).sections.length, 2);
});

test('the tutor is given every category of block', () => {
    const list = listBlocks();
    ['Motion', 'Looks', 'Sound', 'Events', 'Control', 'Sensing', 'Operators', 'Variables', 'Pen'].forEach(name => {
        assert.match(list, new RegExp(`^${name}`, 'm'));
    });
    assert.doesNotMatch(list, /[{}]/);
});

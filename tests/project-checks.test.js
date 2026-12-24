const assert = require('node:assert/strict');
const test = require('node:test');

const {CHECK_NAMES, checkSprite, findPraise} = require('../your-scratch-extension/project-checks');
const {parseMessage, parseScripts} = require('../your-scratch-extension/notation');
const {project, sprite} = require('./build-project');

/** Checks one sprite. The others are there because many mistakes are between two sprites. */
const check = (code, {others = {}, variables = ['score', 'lives'], live = {}, stage = '', checks} = {}) => {
    const sprites = [sprite('Cat', code, live)].concat(Object.keys(others).map(name => sprite(name, others[name])));
    return checkSprite(project(sprites, {variables, stage}), null, checks);
};
const checkFor = (name, [code, options]) => check(code, Object.assign({}, options, {checks: [name]}));

/** For each rule: projects it has to speak up about, and ones that look a bit like it but are fine. */
const CASES = {
    noStart: {
        finds: [['move (10) steps\nsay [Hi]']],
        ignores: [['when flag clicked\nmove (10) steps\n\nsay [Hi]'], ['(x position)'], ['']]
    },
    emptySlot: {
        finds: [
            ['when flag clicked\nif <> then\n  hide\nend'],
            ['when flag clicked\nwait until <>\nshow'],
            ['when flag clicked\nrepeat until <>\n  move (10) steps\nend'],
            ['when flag clicked\nforever\n  if <<touching (edge v)?> and <>> then\n    hide\n  end\nend']
        ],
        ignores: [
            ['when flag clicked\nwait until <mouse down?>'],
            ['when flag clicked\nforever\n  if <<touching (edge v)?> or <>> then\n    hide\n  end\nend'],
            ['when flag clicked\nwait until <not <>>']
        ]
    },
    missingBlock: {
        finds: [['when flag clicked\njump (10)'], ['when flag clicked\njump (10)', {others: {Dog: 'define jump (height)\nshow'}}]],
        ignores: [
            ['when flag clicked\njump (10)\n\ndefine jump (height)\nchange y by (height)'],
            ['when flag clicked\n\u200b\u200blog\u200b\u200b [hi]']
        ]
    },
    typedName: {
        finds: [
            ['when flag clicked\nforever\n  if <[score] > [10]> then\n    stop [all v]\n  end\nend'],
            ['when flag clicked\nset [lives v] to [Score]']
        ],
        ignores: [
            ['when flag clicked\nforever\n  if <(score) > [10]> then\n    stop [all v]\n  end\nend'],
            ['when flag clicked\nwait until <(costume [name v]) = [score]>'],
            ['when flag clicked\nset [score v] to [0]', {variables: ['score', '0', ' ']}]
        ]
    },
    once: {
        finds: [
            ['when flag clicked\nif <key (space v) pressed?> then\n  move (10) steps\nend'],
            ['when flag clicked\nset [score v] to [0]\nif <(score) = [10]> then\n  say [You win!]\nend\n\nwhen this sprite clicked\nchange [score v] by (1)'],
            ['when I start as a clone\nif <touching (edge v)?> then\n  play sound (Meow v) until done\nend']
        ],
        ignores: [
            ['when flag clicked\nforever\n  if <key (space v) pressed?> then\n    move (10) steps\n  end\nend'],
            ['when flag clicked\nwait (5) seconds\nif <touching (edge v)?> then\n  hide\nend'],
            ['when flag clicked\nask [Name?] and wait\nif <(answer) = [Bo]> then\n  say [Hi Bo]\nend'],
            ['when this sprite clicked\nif <key (space v) pressed?> then\n  hide\nend'],
            ['when I start as a clone\nif <(id) = [3]> then\n  hide\nend\n\nwhen flag clicked\nchange [id v] by (1)'],
            ['when I start as a clone\nif <touching (edge v)?> then\n  delete this clone\nend'],
            ['when flag clicked\nif <(clicks) > [10]> then\n  say [Wow]\nend\n\nwhen this sprite clicked\nchange [clicks v] by (1)']
        ]
    },
    noReceiver: {
        finds: [['when flag clicked\nbroadcast (start v)'], ['when flag clicked\nbroadcast (start v) and wait', {others: {Dog: 'when I receive [Star v]\nshow'}}]],
        ignores: [
            ['when flag clicked\nbroadcast (start v)', {others: {Dog: 'when I receive [START v]\nshow'}}],
            ['when flag clicked\nbroadcast (join [level] (score))']
        ]
    },
    noSender: {
        finds: [['when I receive [start v]\nshow']],
        ignores: [
            ['when I receive [start v]\nshow', {others: {Dog: 'when this sprite clicked\nbroadcast (start v)'}}],
            ['when I receive [start v]\nshow', {stage: 'when flag clicked\nbroadcast (start v) and wait'}],
            ['when I receive [level1 v]\nshow', {others: {Dog: 'when flag clicked\nbroadcast (join [level] [1])'}}],
            ['when I receive [start v]']
        ]
    },
    foreverInside: {
        finds: [['when flag clicked\nforever\n  move (10) steps\n  forever\n    next costume\n    wait (1) seconds\n  end\nend']],
        ignores: [
            ['when flag clicked\nforever\n  repeat (10)\n    move (10) steps\n  end\nend'],
            ['when flag clicked\nrepeat until <mouse down?>\n  move (10) steps\nend\nforever\n  turn right (15) degrees\nend'],
            ['when flag clicked\nforever\n  show\n  forever\n    if <mouse down?> then\n      stop [this script v]\n    end\n  end\nend']
        ]
    },
    manyPoints: {
        finds: [['when flag clicked\nforever\n  if <touching (Dog v)?> then\n    change [score v] by (1)\n    start sound (Meow v)\n  end\nend', {others: {Dog: ''}}]],
        ignores: [
            ['when flag clicked\nforever\n  if <touching (Dog v)?> then\n    change [score v] by (1)\n    go to (random position v)\n  end\nend'],
            ['when flag clicked\nforever\n  if <touching (Dog v)?> then\n    change [score v] by (1)\n    wait (1) seconds\n  end\nend'],
            ['when flag clicked\nforever\n  if <touching (Dog v)?> then\n    change [score v] by (1)\n  end\nend',
                {others: {Dog: 'when flag clicked\nforever\n  if <touching (Cat v)?> then\n    go to (random position v)\n  end\nend'}}],
            ['when flag clicked\nforever\n  if <not <touching color [#00ff00]?>> then\n    change [score v] by (-1)\n  end\nend'],
            ['when flag clicked\nwait until <touching (Dog v)?>\nchange [score v] by (1)']
        ]
    },
    soundRestarts: {
        finds: [['when flag clicked\nforever\n  start sound (Meow v)\nend']],
        ignores: [
            ['when flag clicked\nforever\n  play sound (Meow v) until done\nend'],
            ['when flag clicked\nforever\n  start sound (Meow v)\n  wait (2) seconds\nend'],
            ['when flag clicked\nforever\n  if <mouse down?> then\n    start sound (Meow v)\n  end\nend']
        ]
    },
    fixedAnswer: {
        finds: [['when flag clicked\nwait until <[points] > [10]>']],
        ignores: [['when flag clicked\nwait until <(score) > [10]>'], ['when flag clicked\nwait until <[1] = [1]>'],
            ['when flag clicked\nask [?] and wait\nwait until <(answer) = []>']]
    },
    cloneNever: {
        finds: [['when I start as a clone\nshow']],
        ignores: [
            ['when I start as a clone\nshow\n\nwhen flag clicked\ncreate clone of (myself v)'],
            ['when I start as a clone\nshow', {others: {Dog: 'when flag clicked\ncreate clone of (Cat v)'}}],
            ['when I start as a clone']
        ]
    },
    cloneIdle: {
        finds: [['when flag clicked\ncreate clone of (myself v)'], ['when flag clicked\ncreate clone of (Dog v)', {others: {Dog: ''}}]],
        ignores: [
            ['when flag clicked\ncreate clone of (myself v)\n\nwhen I start as a clone\nmove (50) steps'],
            ['when flag clicked\nrepeat (10)\n  create clone of (myself v)\n  move (20) steps\nend'],
            ['when flag clicked\ncreate clone of (myself v)\n\nwhen [space v] key pressed\nmove (10) steps']
        ]
    },
    cloneFlood: {
        finds: [
            ['when flag clicked\nforever\n  create clone of (myself v)\nend\n\nwhen I start as a clone\nglide (1) secs to (random position v)'],
            ['when I start as a clone\ncreate clone of (myself v)\n\nwhen flag clicked\ncreate clone of (myself v)']
        ],
        ignores: [
            ['when flag clicked\nforever\n  create clone of (myself v)\n  wait (1) seconds\nend\n\nwhen I start as a clone\nshow'],
            ['when flag clicked\nforever\n  create clone of (myself v)\n  go to (mouse-pointer v)\nend\n\nwhen I start as a clone\nrepeat (10)\n  change size by (-5)\nend\ndelete this clone']
        ]
    },
    neverReset: {
        finds: [['when this sprite clicked\nchange [score v] by (1)']],
        ignores: [
            ['when this sprite clicked\nchange [score v] by (1)', {stage: 'when flag clicked\nset [score v] to [0]'}],
            ['when this sprite clicked\nchange [high score v] by (1)', {variables: ['high score']}],
            ['when this sprite clicked\nchange [☁ visitors v] by (1)', {variables: ['☁ visitors']}]
        ]
    },
    staysHidden: {
        finds: [
            ['when flag clicked\nforever\n  if <touching (Dog v)?> then\n    hide\n  end\nend'],
            ['when this sprite clicked\nhide']
        ],
        ignores: [
            ['when flag clicked\nhide\nforever\n  move (1) steps\nend'],
            ['when this sprite clicked\nhide\n\nwhen flag clicked\nshow'],
            ['when I receive [start v]\nhide'],
            ['when I start as a clone\nwait until <touching (edge v)?>\nhide']
        ]
    },
    noQuestion: {
        finds: [['when flag clicked\nsay (join [Hi ] (answer))']],
        ignores: [['when flag clicked\nsay (join [Hi ] (answer))', {stage: 'when flag clicked\nask [Name?] and wait'}]]
    },
    backdropNever: {
        finds: [['when backdrop switches to [level 2 v]\nshow']],
        ignores: [
            ['when backdrop switches to [level 2 v]\nshow', {stage: 'when flag clicked\nswitch backdrop to (level 2 v)'}],
            ['when backdrop switches to [level 2 v]\nshow', {stage: 'when flag clicked\nnext backdrop'}],
            ['when backdrop switches to [level 2 v]\nshow', {stage: 'when flag clicked\nswitch backdrop to (next backdrop v)'}]
        ]
    },
    bounceOnce: {
        finds: [['when flag clicked\nmove (10) steps\nif on edge, bounce']],
        ignores: [['when flag clicked\nforever\n  if on edge, bounce\nend'], ['when [space v] key pressed\nif on edge, bounce']]
    },
    emptyLoop: {
        finds: [['when flag clicked\nforever\nend'], ['when flag clicked\nif <mouse down?> then\nend']],
        ignores: [['when flag clicked\nrepeat until <mouse down?>\nend'], ['when flag clicked\nif <mouse down?> then\nelse\n  hide\nend']]
    },
    penStays: {
        finds: [['when flag clicked\npen down\nmove (100) steps']],
        ignores: [['when flag clicked\npen down\nmove (100) steps', {stage: 'when flag clicked\nerase all'}]]
    },
    exactPlace: {
        finds: [
            ['when flag clicked\nforever\n  if <(x position) = [240]> then\n    stop [all v]\n  end\nend'],
            ['when flag clicked\nwait until <(timer) = [10]>']
        ],
        ignores: [
            ['when flag clicked\nforever\n  if <(x position) > [240]> then\n    stop [all v]\n  end\nend'],
            ['when flag clicked\nforever\n  if <<(x position) = [240]> or <(x position) > [240]>> then\n    stop [all v]\n  end\nend'],
            ['when flag clicked\nrepeat until <(y position) = [0]>\n  change y by (-1)\nend'],
            ['when flag clicked\nwait until <(x position) = (mouse x)>']
        ]
    },
    tooFast: {
        finds: [['when flag clicked\nforever\n  next costume\nend']],
        ignores: [['when flag clicked\nforever\n  next costume\n  wait (0.1) seconds\nend'], ['when flag clicked\nrepeat (3)\n  next costume\nend']]
    },
    jerky: {
        finds: [['when [right arrow v] key pressed\npoint in direction (90)\nmove (10) steps']],
        ignores: [
            ['when [space v] key pressed\nrepeat (10)\n  change y by (10)\nend'],
            ['when flag clicked\nforever\n  if <key (right arrow v) pressed?> then\n    move (10) steps\n  end\nend']
        ]
    },
    startPlace: {
        finds: [['when flag clicked\nforever\n  move (10) steps\nend']],
        ignores: [['when flag clicked\ngo to x: (0) y: (0)\nforever\n  move (10) steps\nend'], ['when flag clicked\nsay [Hi]']]
    },
    loose: {
        finds: [['when flag clicked\nshow\n\nmove (10) steps\nhide']],
        ignores: [['when flag clicked\nshow\n\nhide'], ['when flag clicked\nshow\n\ndefine jump\nchange y by (10)']]
    },
    hiddenNow: {finds: [['', {live: {visible: false}}]], ignores: [['when flag clicked\nhide']]},
    tiny: {finds: [['', {live: {size: 5}}]], ignores: [['', {live: {size: 20}}]]},
    offStage: {finds: [['', {live: {x: 239}}], ['', {live: {y: -179.6}}]], ignores: [['', {live: {x: 200, y: 150}}]]},
    silent: {finds: [['', {live: {volume: 0}}]], ignores: [['', {live: {volume: 50}}], ['', {live: {volume: undefined}}]]},
    movesOnce: {
        finds: [['when flag clicked\nmove (10) steps']],
        ignores: [['when flag clicked\nforever\n  move (10) steps\nend'], ['when [space v] key pressed\nmove (10) steps']]
    },
    stuckLoop: {
        finds: [['when flag clicked\nforever\n  move (10) steps\nend']],
        ignores: [['when flag clicked\nforever\n  if <mouse down?> then\n    stop [all v]\n  end\nend'], ['when flag clicked\nrepeat (10)\n  move (10) steps\nend']]
    }
};

test('every rule is tested', () => {
    assert.deepEqual(Object.keys(CASES).sort(), CHECK_NAMES.slice().sort());
});

Object.keys(CASES).forEach(name => {
    test(`"${name}" speaks up when it should`, () => {
        CASES[name].finds.forEach(args => assert.ok(checkFor(name, args).length, `missed it in:\n${args[0]}`));
    });
    test(`"${name}" stays quiet when it should`, () => {
        CASES[name].ignores.forEach(args => assert.equal(checkFor(name, args).length, 0, `false alarm in:\n${args[0]}`));
    });
});

test('everything a rule says uses blocks that exist', () => {
    const readBlocks = blocks => blocks.forEach(block => {
        if (block.type !== 'block') return;
        const isBlank = block.parts.length === 1 && /^\?$/.test(block.parts[0].text);
        assert.ok(isBlank || block.category !== 'unknown', JSON.stringify(block.parts));
        readBlocks(block.body || []);
        readBlocks(block.otherwise || []);
    });
    Object.keys(CASES).forEach(name => CASES[name].finds.forEach(args => {
        const [finding] = checkFor(name, args);
        ['notice', 'hint', 'fix'].forEach(part => {
            assert.ok(finding[part], `${name} has no ${part}`);
            parseMessage(finding[part]).sections.forEach(section => {
                if (section.type === 'snippet') parseScripts(section.code).forEach(readBlocks);
                (section.spans || []).forEach(span => assert.notEqual(span.type, 'code', `${name}: \`${span.text}\` is not a block`));
            });
        });
    }));
});

test('mistakes come before tips, and only one thing is said about each block', () => {
    const found = check('when flag clicked\nforever\n  move (10) steps\n  if <> then\n  end\nend\n\nwhen I receive [go v]\nhide');
    const isTip = found.map(finding => finding.isTip);
    assert.deepEqual(isTip, isTip.slice().sort());
    const blocks = found.map(({blockId}) => blockId).filter(Boolean);
    assert.equal(new Set(blocks).size, blocks.length);
});

test('names from the project cannot break the way answers are drawn', () => {
    const [finding] = check('when flag clicked\nbroadcast (a\\) `b` **c** \\] v)');
    assert.equal(finding.check, 'noReceiver');
    const {sections} = parseMessage(finding.hint);
    assert.equal(sections.length, 1);
    assert.ok(sections[0].spans.every(({type}) => type !== 'bold'));
});

test('an empty project is fine', () => {
    const empty = {targets: [], _blockInfo: [], getEditingTarget: () => null};
    assert.deepEqual(checkSprite(empty), []);
    assert.equal(findPraise(empty), null);
});

test('praise is only given for something that is really there', () => {
    const praise = code => findPraise(project([sprite('Cat', code)], {variables: ['score']}));
    assert.match(praise('when flag clicked\nset [score v] to [0]\nforever\n  wait (1) seconds\n  change [score v] by (1)\nend'), /score/);
    assert.match(praise('when flag clicked\nforever\n  if <key (space v) pressed?> then\n    move (10) steps\n  end\nend'), /loop/);
    assert.equal(praise('when flag clicked\nsay [Hi]'), null);
});

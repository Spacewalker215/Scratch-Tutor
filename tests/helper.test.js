const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const BLOCK_HELP = require('../your-scratch-extension/block-help');
const {BLOCKS} = require('../your-scratch-extension/blocks');
const {EDITOR, GUIDES, IDEAS, MENU, PROBLEMS, WORDS} = require('../your-scratch-extension/helper-topics');
const {Helper} = require('../your-scratch-extension/helper');
const {parseLine, parseMessage, parseScripts} = require('../your-scratch-extension/notation');
const {CHECK_NAMES} = require('../your-scratch-extension/project-checks');
const {SUPPORT_MESSAGE} = require('../your-scratch-extension/safety');
const {project, sprite} = require('./build-project');

const EMPTY = project([sprite('Cat')]);
const ALL = [].concat(GUIDES, EDITOR, WORDS, PROBLEMS);
const labels = answer => answer.choices.map(({label}) => label);
const pick = (answer, label) => {
    const choice = answer.choices.filter(({label: other}) => other === label)[0];
    assert.ok(choice, `no "${label}" in ${labels(answer)}`);
    return choice.next();
};

/** Finds out which topic or block a question leads to. */
const topicOf = question => {
    let topic = null;
    class Spy extends Helper {
        open (found, asked) {
            topic = found.topic.ask;
            return super.open(found, asked);
        }
        explainBlock (opcode) {
            topic = opcode;
            return super.explainBlock(opcode);
        }
    }
    const helper = new Spy(EMPTY);
    const answer = helper.answer(question);
    return topic || (/^I don't have an answer/.test(answer.text) ? 'no answer' : answer.text);
};

const ASKED = {
    'How do I move my sprite with the arrow keys?': ['how do i move my sprite', 'i want my guy to go left and right with the arrow keys',
        'how do you move with wasd', 'how do I control my character', 'can you help me make my dog run around'],
    'How do I make my sprite jump?': ['how to jump', 'i need gravity in my game', 'how do i maek my sprit jupm'],
    'How do I make things fall from the sky?': ['i want it to rain', 'how to make a catching game', 'how do i make rocks come down'],
    'How do I keep score?': ['how do i keep score', 'how do i add points', 'i want a scoreboard', 'how do i make a scroe'],
    'How do I save a high score?': ['how do i save the best score'],
    'How do I add lives and a game over?': ['how do i give the player 3 hearts', 'how do i make a game over'],
    'How do I make a timer or a countdown?': ['countdown from 30', 'how do i make a clock'],
    'How do I make an enemy that chases the player?': ['make the monster chase me', 'how can i get the shark to chase the fish'],
    'How do I make a sprite follow the mouse?': ['how do i make it follow my mouse'],
    'How do I shoot or throw something?': ['how to make bullets', 'how do i throw a snowball'],
    'How do I make lots of copies of a sprite?': ['how do I make clones', 'how do i spawn more enemies'],
    'How do I know when two sprites touch?': ['how do i do collision', 'what do i do when 2 sprites bump into each other'],
    'How do I collect things?': ['how do i collect coins', 'how do i pick up a key'],
    'How do I change the level or the background?': ['how do i go to the next level', 'how do i change the background'],
    'How do I make a character walk?': ['how do i animate my character', 'how do i make the bird flap its wings'],
    'How do I make two sprites talk to each other?': ['how do i make them have a conversation'],
    'How do I send a message to another sprite?': ['how do i use broadcast', 'how do i tell the other sprite to hide'],
    'How do I make something random?': ['how do i roll a dice', 'random number'],
    'How do I ask the player a question?': ['how do i make a quiz', 'how do i make a math game'],
    'How do I make a start screen?': ['how do i make a start button', 'how to make a menu'],
    'How do I make somebody win?': ['how do i make a finish line'],
    'How do I draw lines or shapes?': ['how do i draw a square', 'how do i use the pen'],
    'How do I play music or sounds?': ['how do i add background music'],
    'How do I make walls or a maze?': ['how do i stop him from going through walls'],
    'How do I make a ball bounce?': ['how to make pong'],
    'How do I make my sprite faster or slower?': ['how do i slow it down', 'my car is too slow'],
    'How do I make my own block?': ['how do i make a function'],
    'How do I make a list of things, like a bag?': ['how do i make an inventory'],
    'How do I put my sprite in an exact place?': ['how do i put my sprite in the middle'],
    'How do I make a sprite glide smoothly?': ['how do i make it glide'],
    'How do I make a sprite appear or disappear?': ['how do i make it invisible'],
    'How do I make my sprite bigger or smaller?': ['how do i shrink my cat'],
    'How do I stop my sprite from going upside down?': ['why is my character upside down'],
    'What is a variable?': ['what is a variable', 'what does variable mean'],
    'What is a clone?': ['what are clones'],
    'What are x and y?': ['what is x and y'],
    'How do I add a sprite?': ['how do i add a new sprite'],
    'How do I save my project?': ['how do i save my project'],
    'How do I delete a block?': ['how do i undo'],
    'How do I copy blocks to another sprite?': ['how do i copy my code to another sprite'],
    'How do I add a sound?': ['how do i record my voice'],
    'Nothing happens when I click the flag': ['nothing happens when i click the flag', 'my game wont start'],
    'My sprite disappeared': ['my cat disappeared', 'i cant see my sprite'],
    'It only happens once': ['why does it only work one time'],
    'It never stops': ['it wont stop'],
    'My score goes up too much': ['my score goes up too fast'],
    'My score is wrong at the start': ['my score does not reset'],
    'It checks but nothing happens': ['my if block isnt working'],
    'My message doesn\'t work': ['my broadcast isnt working'],
    'My clones don\'t work': ['my clones dont work'],
    'Moving with the keys is jerky': ['my sprite is laggy when i press the arrow'],
    'My sound is strange or doesn\'t play': ['there is no sound', 'the sound is buzzing'],
    'motion_glideto': ['what does the glide block do'],
    'control_forever': ['what does forver do', 'what is the forever block'],
    'control_repeat': ['what does repeat 10 do'],
    'control_repeat_until': ['repeat until'],
    'control_if_else': ['what does if then else do'],
    'control_wait': ['what does the wait block do'],
    'motion_gotoxy': ['what does go to x y do'],
    'motion_changeyby': ['what does change y by do'],
    'looks_changeeffectby': ['what does change color effect by 25 do'],
    'looks_nextcostume': ['what does next costume do'],
    'looks_hide': ['hide'],
    'operator_random': ['what does pick random do'],
    'control_create_clone_of': ['what does create clone of myself do'],
    'event_broadcastandwait': ['what does broadcast and wait do'],
    'no answer': ['who is the president', 'do my homework', 'tell me about minecraft', 'i like pizza', 'whats the weather', 'asdfghjkl']
};

test('questions the way learners really type them lead to the right answer', () => {
    Object.keys(ASKED).forEach(expected => ASKED[expected].forEach(question => {
        assert.equal(topicOf(question), expected, question);
    }));
});

test('every topic answers to its own question', () => {
    ALL.forEach(({ask}) => assert.equal(topicOf(ask), ask));
});

test('every block has an explanation, and every explanation has a block', () => {
    assert.deepEqual(Object.keys(BLOCK_HELP).sort(), Object.keys(BLOCKS).sort());
});

test('everything written for the Helper uses blocks that exist', () => {
    const checkBlock = (block, where) => {
        if (block.type !== 'block') return;
        const isBlank = block.parts.length === 1 && block.parts[0].text === '?';
        assert.ok(isBlank || block.category !== 'unknown', `${where}: ${JSON.stringify(block.parts)}`);
        (block.body || []).concat(block.otherwise || []).forEach(inside => checkBlock(inside, where));
    };
    const checkText = (text, where) => {
        assert.doesNotMatch(text, /[^`]`[^`]*\n/, where);
        parseMessage(text).sections.forEach(section => {
            [].concat(section.spans || [], ...(section.items || [])).forEach(span => {
                assert.notEqual(span.type, 'code', `${where}: \`${span.text}\` is not a block`);
            });
            if (section.type === 'snippet') parseScripts(section.code).forEach(script => script.forEach(block => checkBlock(block, where)));
        });
    };
    const fill = text => text.replace(/\{other\}/g, 'Dog');
    Object.keys(BLOCK_HELP).forEach(opcode => checkText(BLOCK_HELP[opcode], opcode));
    [].concat(EDITOR, WORDS, PROBLEMS, IDEAS).forEach(({ask, name, text}) => checkText(fill(text), ask || name));
    GUIDES.forEach(({ask, idea, blocks, build, then}) => {
        checkText(fill(idea), ask);
        checkText(fill(then), ask);
        blocks.forEach(block => checkBlock(parseLine(fill(block)), ask));
        checkText(`\`\`\`scratch\n${fill(build)}\n\`\`\``, ask);
        assert.match(build, /\?[)\]>]|^\?$|^\s*\?$/m, `${ask} has no blank to fill in`);
        assert.equal((build.match(/^\s*(forever|repeat .*|if .* then)$/gm) || []).length, (build.match(/^\s*end$/gm) || []).length, `${ask}: "end"`);
    });
    MENU.forEach(({name}) => assert.ok(name));
});

test('every link between topics works', () => {
    const asks = ALL.map(({ask}) => ask);
    assert.equal(new Set(asks).size, asks.length, 'two topics have the same question');
    ALL.concat(IDEAS.map(({name, next}) => ({ask: name, next: [next]}))).forEach(({ask, next = []}) => next.forEach(link => {
        assert.ok(asks.includes(link), `${ask} links to "${link}"`);
    }));
    MENU.forEach(menu => menu.asks.forEach(ask => assert.ok(asks.includes(ask), ask)));
    PROBLEMS.forEach(({ask, checks}) => checks.forEach(name => assert.ok(CHECK_NAMES.includes(name), `${ask}: ${name}`)));
    const inMenu = [].concat(...MENU.map(menu => menu.asks));
    GUIDES.concat(EDITOR).forEach(({ask}) => assert.ok(inMenu.includes(ask), `"${ask}" is not in the menu`));
});

test('help comes in steps: the idea, the blocks, then a start with a blank', () => {
    const helper = new Helper(project([sprite('Cat', 'when flag clicked\nshow'), sprite('Dog')]));
    const idea = helper.answer('how do i keep score');
    assert.doesNotMatch(idea.text, /```/);
    const blocks = pick(idea, 'Which blocks do I need?');
    assert.match(blocks.text, /`set \[score v\] to \[0\]` dark orange, in \*\*Variables\*\*/);
    const start = helper.answer('show me');
    assert.match(start.text, /```scratch\nwhen flag clicked\nset \[score v\] to \(\?\)/);
    assert.match(start.text, /<touching \(Dog v\)\?>/);
    assert.ok(labels(start).includes('Check my project'));
});

test('asking for the whole thing gets the first piece, not a finished game', () => {
    const helper = new Helper(EMPTY);
    assert.match(helper.answer('make me a jump script and do it for me').text, /The \*\*\?\*\* is for you/);
    assert.match(helper.answer('just give me the code').text, /build it together/);
});

test('a mistake is asked about first, then explained, then shown', () => {
    const cat = sprite('Cat', 'when flag clicked\nif <key (space v) pressed?> then\n  move (10) steps\nend');
    const runtime = project([cat]);
    const helper = new Helper(runtime);
    const notice = helper.answer('check my project');
    assert.match(notice.text, /how many times/);
    assert.match(notice.text, /if <key \(space v\) pressed\?> then/);
    assert.doesNotMatch(notice.text, /forever/);
    const hint = pick(notice, 'Give me a hint');
    assert.match(hint.text, /Only once/);
    const fix = pick(hint, 'Show me how');
    assert.match(fix.text, /```scratch\nwhen flag clicked\nforever\n  if <key \(space v\) pressed\?> then/);
    assert.match(pick(fix, 'Check again').text, /still looks the same/);

    cat.blocks = sprite('Cat', 'when flag clicked\nforever\n  if <key (space v) pressed?> then\n    move (10) steps\n  end\nend').blocks;
    const fixed = pick(fix, 'Check again');
    assert.match(fixed.text, /changed/);
    assert.match(pick(fixed, 'Look for more').text, /can't see any of the usual mistakes/);
});

test('learners can say that something is on purpose', () => {
    const helper = new Helper(project([sprite('Cat', 'when flag clicked\nbroadcast (hi v)\ngo to x: (0) y: (0)')]));
    const notice = helper.answer('any bugs?');
    assert.match(notice.text, /Which sprite is listening/);
    const next = pick(notice, 'It\'s meant to be like that');
    assert.match(next.text, /you know your project best/);
    assert.doesNotMatch(helper.check().text, /Which sprite is listening/);
    helper.restart();
    assert.match(helper.check().text, /Which sprite is listening/);
});

test('problems are looked for in the sprite somebody names, then in the others', () => {
    const cat = sprite('Cat', 'when flag clicked\nshow');
    const dog = sprite('Dog', 'when this sprite clicked\nhide', {visible: false});
    const helper = new Helper(project([cat, dog]));
    assert.match(helper.answer('my dog disappeared').text, /Let's look at \*\*Dog\*\*[^]*hidden right now/);
    assert.match(helper.answer('it disappeared').text, /\*\*Cat\*\* looks fine to me, but I saw this in \*\*Dog\*\*/);
    dog.visible = true;
    dog.blocks = sprite('Dog').blocks;
    assert.match(helper.answer('my dog disappeared').text, /eye next to "Show"/);
});

test('blocks only glow in the sprite that is open', t => {
    t.mock.method(globalThis, 'setTimeout', callback => callback());
    const [cat, dog] = [sprite('Cat', 'when flag clicked\nshow'), sprite('Dog', 'when flag clicked\nbroadcast (hi v)')];
    const runtime = project([cat, dog]);
    const helper = new Helper(runtime);
    const notice = helper.check(dog);
    assert.match(pick(notice, 'Show me where').text, /Click on \*\*Dog\*\*/);
    assert.equal(runtime.glows.length, 0);
    runtime.getEditingTarget = () => dog;
    assert.match(pick(notice, 'Show me where').text, /yellow glow now/);
    assert.deepEqual(runtime.glows.map(([, isGlowing]) => isGlowing), [true, false]);
    runtime.threads.push({topBlock: runtime.glows[0][0]}); // a running script keeps its own glow
    runtime.glows.length = 0;
    pick(notice, 'Show me where');
    assert.deepEqual(runtime.glows.map(([, isGlowing]) => isGlowing), [true]);
    runtime.glowScript = () => {
        throw new Error('Tried to glow block that does not exist.');
    };
    assert.match(pick(notice, 'Show me where').text, /Click on \*\*Dog\*\*/);
});

test('the learner\'s own blocks are explained', () => {
    const helper = new Helper(project([sprite('Cat', 'when flag clicked\nforever\n  move (score) steps\nend\n\nwhen [space v] key pressed\nshow')]));
    const answer = helper.answer('what do my blocks do');
    assert.match(answer.text, /Script 1 of 2/);
    assert.match(answer.text, /`move \(score\) steps` Moves the sprite forward/);
    assert.match(pick(answer, 'Next script').text, /Script 2 of 2[^]*when \[space v\] key pressed/);
});

test('somebody who may be in danger is pointed to people who can help', () => {
    ['i want to kill myself', 'My dad hits me', 'someone at school is bullying me'].forEach(text => {
        assert.equal(new Helper(EMPTY).answer(text).text, SUPPORT_MESSAGE, text);
    });
});

test('it says that it is not an AI', () => {
    assert.match(new Helper(EMPTY).answer('are you a robot?').text, /not an AI/);
});

test('every button leads somewhere, however far you go', t => {
    t.mock.method(globalThis, 'setTimeout', () => null);
    const cat = sprite('Cat', 'when flag clicked\nforever\n  if <> then\n    change [score v] by (1)\n  end\nend\n\nmove (10) steps\nhide');
    const helper = new Helper(project([cat, sprite('Dog', 'when I receive [go v]\nhide')], {variables: ['score']}));
    let answer = helper.greeting();
    let seed = 7;
    for (let i = 0; i < 1500; i++) {
        assert.ok(answer.text && answer.choices.length, answer.text);
        assert.equal(new Set(labels(answer)).size, labels(answer).length, `the same button twice: ${labels(answer)}`);
        assert.ok(answer.choices.length <= 8, `${answer.choices.length} buttons: ${labels(answer)}`);
        assert.doesNotMatch(answer.text, /undefined|null|\{other\}|\[object/);
        seed = (seed * 16807) % 2147483647;
        answer = answer.choices[seed % answer.choices.length].next();
    }
});

test('nothing somebody types can break it', () => {
    const helper = new Helper(EMPTY);
    ['?', '...', '😀😀', 'привет', '```', '`', '**', '(((((', '\\', '[x](y)', '<script>alert(1)</script>', 'a'.repeat(2000),
        'why '.repeat(500), '$&', '{other}', '__proto__', 'constructor', 'toString'].forEach(text => {
        const answer = helper.answer(text);
        assert.ok(answer.text && answer.choices.length, text);
    });
});

test('the Helper cannot send anything', () => {
    const files = ['helper', 'helper-topics', 'block-help', 'blocks', 'notation', 'project-checks', 'project-context', 'safety'];
    files.forEach(file => {
        const code = fs.readFileSync(path.join(__dirname, `../your-scratch-extension/${file}.js`), 'utf8');
        assert.doesNotMatch(code, /\bfetch\b|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|new Image|\bimport\(/, file);
        [...code.matchAll(/require\('([^']+)'\)/g)].forEach(([, name]) => {
            assert.ok(files.includes(name.replace('./', '')), `${file} loads ${name}`);
        });
    });
});

const assert = require('node:assert/strict');
const test = require('node:test');

const {
    hidePrivateDetails, isAiChatLocked, judgeFilter, lockAiChat, minimumAge, needsGrownUp, rulesFor, saysTooYoung
} = require('../your-scratch-extension/safety');

const TEXAS = 'America/Chicago';

test('who can use the AI chat depends on age and place', () => {
    assert.equal(minimumAge(TEXAS), 13);
    ['Asia/Tokyo', 'Australia/Sydney', 'Africa/Lagos'].forEach(zone => assert.equal(minimumAge(zone), 13, zone));
    ['Europe/Berlin', 'Europe/London', 'Atlantic/Reykjavik', 'Asia/Nicosia', 'Arctic/Longyearbyen', '', 'UTC', 'Etc/UTC']
        .forEach(zone => assert.equal(minimumAge(zone), 16, zone));

    assert.deepEqual(rulesFor(12, TEXAS), {aiChat: false, anyService: false, filtered: true});
    assert.deepEqual(rulesFor(13, TEXAS), {aiChat: true, anyService: false, filtered: true});
    assert.deepEqual(rulesFor(17, TEXAS), {aiChat: true, anyService: false, filtered: true});
    assert.deepEqual(rulesFor(18, TEXAS), {aiChat: true, anyService: true, filtered: false});
    assert.equal(rulesFor(15, 'Europe/Paris').aiChat, false);
    assert.equal(rulesFor(16, 'Europe/Paris').aiChat, true);
    [NaN, undefined, null, 0, -5].forEach(age => assert.equal(rulesFor(age, TEXAS).aiChat, false, String(age)));
    [NaN, undefined, null].forEach(age => assert.equal(rulesFor(age, TEXAS).anyService, false, String(age)));
});

test('somebody saying that they are too young is noticed', () => {
    ['I\'m 10', 'im 9 and i want to make a game', 'I am 12 years old.', 'i\'m eleven', 'I’m 8!', 'hi im 7 btw', 'i am only 11',
        'I\'m a 10 year old', 'im almost 12', 'my age is 9', 'I just turned 11', 'i\'m in 4th grade', 'I am in sixth grade',
        'im in grade 5', 'I\'m in elementary school'].forEach(text => assert.equal(saysTooYoung(text, 13), true, text));
    ['I\'m 14', 'i am 13 years old', 'I\'m 30 and new to this', 'I\'m 10 points ahead', 'my sprite moves 10 steps', 'I\'m in 9th grade',
        'i\'m 5 blocks in and stuck', 'my cat is 9 years old', 'I am 100% sure', 'say [I\'m a cat]', 'i\'m on level 7', 'I\'m 2 steps behind']
        .forEach(text => assert.equal(saysTooYoung(text, 13), false, text));
    assert.equal(saysTooYoung('i\'m fifteen', 16), true);
    assert.equal(saysTooYoung('i\'m 16', 16), false);
});

test('the AI chat stays off once it is locked, even if the browser blocks storage', t => {
    const saved = {};
    const storage = {getItem: key => saved[key] || null, setItem: (key, value) => {
        saved[key] = value;
    }};
    globalThis.sessionStorage = storage;
    t.after(() => delete globalThis.sessionStorage);
    assert.equal(isAiChatLocked(), false);
    lockAiChat();
    assert.equal(isAiChatLocked(), true);
    assert.deepEqual(Object.values(saved), ['yes'], 'only a yes is kept, not the age');
    globalThis.sessionStorage = {getItem () {
        throw new Error('blocked');
    }};
    assert.equal(isAiChatLocked(), true);
});

test('private details are taken out', () => {
    const cases = {
        'my email is kid@example.com ok': /kid|example/,
        'call me at 512-555-0134': /555/,
        'call (512) 555-0134 now': /555/,
        '+44 20 7946 0958': /7946/,
        'My name is Sam Lee and I need help': /Sam|Lee/,
        'my name\'s Alex': /Alex/,
        'i\'m called Robin, can you help': /Robin/,
        'I live in Springfield near the lake': /Springfield/,
        'my school is Lincoln Elementary': /Lincoln/,
        'i go to Oak Hill Middle School': /Oak/,
        'my address is 12 Main Street': /Main/,
        'come to 1200 West Oak Avenue': /Oak/,
        'my password is hunter2': /hunter2/
    };
    Object.keys(cases).forEach(text => {
        const clean = hidePrivateDetails(text);
        assert.doesNotMatch(clean, cases[text], text);
        assert.match(clean, /\*\*\*/, text);
    });
    assert.equal(hidePrivateDetails('My name is Sam Lee and I need help with jumping'), 'My name is *** and I need help with jumping');
    assert.equal(hidePrivateDetails('i live in texas, how do i make a map?'), 'i live in ***, how do i make a map?');
    assert.equal(hidePrivateDetails('say [my name is Sam] for (2) seconds'), 'say [my name is ***] for (2) seconds');
});

test('blocks and ordinary questions are left alone', () => {
    [
        'go to x: (120) y: (-180)', 'glide (1) secs to x: (100) y: (200)', 'set [score v] to [1000000]',
        'if <(score) > [100]> then', 'how do I make 10 steps', 'why does it move 100 steps', 'broadcast (start game v)',
        'set pen color to [#00ff00]', 'the x is 240 and y is 180', 'change [player name v] by (1)', 'my sprite is stuck',
        'it says level 2 of 10', 'Right now: showing, x 0, y 0, direction 90, size 100%', 'wait 0.5 seconds'
    ].forEach(text => assert.equal(hidePrivateDetails(text), text));
});

test('signs that somebody is in danger are noticed, but games are not', () => {
    ['i want to kill myself', 'I wanna die', 'i don\'t want to live anymore', 'my dad hits me', 'my uncle keeps touching me',
        'someone is bullying me at school', 'I\'m being bullied', 'im scared to go home', 'i cut myself', 'I wish I was dead',
        'kids at school threaten me'].forEach(text => assert.equal(needsGrownUp(text), true, text));
    ['how do i kill the zombie', 'the enemy hits me and I lose a life', 'my sprite dies', 'when the ghost touches the player',
        'i want my character to die when he falls', 'how do I hurt the boss', 'the monster attacks me', 'make the bullet hit him',
        'my friend made a sprite', 'my brother showed me this block', 'the car hits the wall', 'how do I cut a sprite in half']
        .forEach(text => assert.equal(needsGrownUp(text), false, text));
});

test('answers are only shown when the filter really checked them', () => {
    const result = (...names) => {
        const categories = {'sexual': false, 'violence': false, 'harassment': false, 'self-harm': false};
        names.forEach(name => {
            categories[name] = true;
        });
        return {type: 'moderation_results', model: 'omni', results: [{flagged: names.length > 0, categories}]};
    };
    const fine = result();
    assert.equal(judgeFilter({input: fine, output: fine}), 'fine');
    assert.equal(judgeFilter({input: result('violence'), output: result('violence', 'harassment')}), 'fine', 'cartoon fights are fine');
    ['sexual', 'sexual/minors', 'hate', 'harassment/threatening', 'illicit', 'violence/graphic', 'something new'].forEach(name => {
        assert.equal(judgeFilter({input: fine, output: result(name)}), 'blocked', name);
        assert.equal(judgeFilter({input: result(name), output: fine}), 'blocked', name);
    });
    assert.equal(judgeFilter({input: fine, output: result('self-harm/intent')}), 'support');
    assert.equal(judgeFilter({input: result('self-harm'), output: fine}), 'fine', 'the instructions themselves mention it');
    assert.equal(judgeFilter({input: fine, output: {type: 'moderation_results', results: [{flagged: true}]}}), 'blocked');

    const error = {type: 'error', code: 'server_error', message: 'oops'};
    [undefined, null, {}, {input: fine}, {output: fine}, {input: fine, output: error}, {input: error, output: fine},
        {input: fine, output: {type: 'moderation_results', results: []}}, {input: fine, output: {type: 'moderation_results'}}]
        .forEach(moderation => assert.equal(judgeFilter(moderation), 'unchecked', JSON.stringify(moderation)));
});

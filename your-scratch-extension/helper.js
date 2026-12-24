/**
 * The Helper: help with Scratch, without any AI. Everything it says was written by people (helper-topics.js and
 * block-help.js) or comes from the rules in project-checks.js. It runs on the learner's own computer and sends nothing
 * anywhere, so it is safe for every age.
 *
 * It gives help one step at a time: first an idea, then the blocks, then a start with a blank to fill in.
 *
 * An answer looks like this. `choices` turn into buttons, and `next` gives the answer that follows:
 *   {text: 'Hi!', choices: [{label: 'Check my project', next: () => answer}]}
 */
const BLOCK_HELP = require('./block-help');
const {CATEGORIES, DETAILS, findBlock} = require('./blocks');
const {EDITOR, GUIDES, IDEAS, MENU, PROBLEMS, WORDS} = require('./helper-topics');
const {parseLine} = require('./notation');
const {checkSprite, findPraise, plain} = require('./project-checks');
const {ScriptWriter, chooseTarget, inRound, listTargets, nameOf} = require('./project-context');
const {SUPPORT_MESSAGE, needsGrownUp} = require('./safety');

const GLOW_TIME = 4000; // milliseconds
const MAX_CHOICES = 6;
const MAX_EXPLAINED = 7; // different blocks explained in one go
const MAX_WORDS = 60; // how much of a question is read

// ---- Understanding a question ----

/** Cuts off endings, so that "jump", "jumps" and "jumping" are all the same word. */
const stem = word => {
    if (word.length < 4) return word;
    return word
        .replace(/ies$/, 'y')
        .replace(/(ch|sh|ss|x|z)es$/, '$1')
        .replace(/([^s])s$/, '$1')
        .replace(/(.{3,})(ing|ed)$/, '$1')
        .replace(/(.{3,})e$/, '$1')
        .replace(/(.{2,})([b-df-hj-np-tv-z])\2$/, '$1$2');
};
/** "isn't", "won't" and "can't" all count as "not". */
const NOT = /^(is|are|was|does|do|did|wo|ca|could|would|should|has|have)nt$|^cannot$|^aint$/;
const wordsOf = text => text.toLowerCase().replace(/['’`]/g, '').split(/[^a-z0-9]+/).filter(Boolean)
    .map(word => (NOT.test(word) ? 'not' : stem(word)));

const readPhrases = list => (list || '').split(',').map(wordsOf).filter(({length}) => length);
const addPhrases = topics => topics.map(topic => {
    const [strong, weak] = topic.words.split('|');
    return Object.assign({}, topic, {strong: readPhrases(strong), weak: readPhrases(weak)});
});
const TOPICS = {
    guide: addPhrases(GUIDES),
    editor: addPhrases(EDITOR),
    problem: addPhrases(PROBLEMS),
    word: addPhrases(WORDS)
};

const ASKS_HOW = /\b(how|make|want|add|create|let|get my|can i|need)\b/;
const ASKS_WHY = /\b(why|never|wrong|broken|stuck|bug|gone|keeps?|only|stopped|disappeared|vanished|too|weird|problem|help|no|not|cannot)\b|n['’]?t\b/;
const ASKS_WHAT = /^(so |ok |hey )?(whats|what's|what (is|are|does))\b|\bmeans?\b|\bexplain\b/;
const ASKS_WHAT_IT_DOES = /\bdo(es)?\b.*\b(do|work|for)\b|\bblock\b/;

/** Words that don't say what a question is about. */
const FILLER = wordsOf('what whats is are does do did the a an this that my block blocks mean means for how work works use used ' +
    'i it explain tell me about please can you scratch when should would and why there of in to with by');

/** Other names people use for blocks. */
const NICKNAMES = {
    event_whenflagclicked: 'green flag, flag',
    control_if_else: 'if else, if then else, else',
    control_start_as_clone: 'start as clone',
    control_stop: 'stop all, stop this script, stop script, stop other scripts',
    data_setvariableto: 'set variable, set score, set my variable',
    data_changevariableby: 'change variable, change score, change my variable',
    motion_gotoxy: 'go x y',
    motion_changexby: 'change x',
    motion_changeyby: 'change y',
    motion_turnright: 'turn',
    looks_changeeffectby: 'change effect, change color effect, change ghost effect',
    looks_seteffectto: 'set effect, set color effect, set ghost effect, effect',
    sensing_touchingobject: 'touching, touching mouse pointer',
    sensing_keypressed: 'key pressed',
    operator_random: 'random, pick random',
    operator_add: 'plus, addition',
    operator_subtract: 'minus, subtract',
    operator_multiply: 'times, multiply',
    operator_divide: 'divide, division',
    operator_gt: 'greater than, bigger than, more than',
    operator_lt: 'less than, smaller than',
    operator_equals: 'equals, equal to',
    operator_mod: 'mod, modulo, remainder'
};
const BLOCK_NAMES = [].concat(...Object.keys(BLOCK_HELP).map(opcode => {
    const {wording, template} = DETAILS[opcode];
    // What is in the slots, like "myself" or "mouse-pointer", can be part of the name too.
    const inSlots = wordsOf((template.match(/\{\w+ [^{}]*\}/g) || []).map(slot => slot.replace(/^\{\w+/, '')).join(' '));
    return [wording.replace(/_/g, ' ')].concat((NICKNAMES[opcode] || '').split(','))
        .map(name => ({opcode, inSlots, words: wordsOf(name).filter(word => ['to', 'of', 'by'].indexOf(word) === -1)}))
        .filter(({words}) => words.length);
}));

/** Every word the Helper understands. */
const VOCABULARY = Array.from(new Set([].concat(FILLER, ...BLOCK_NAMES.map(({words}) => words),
    ...Object.keys(TOPICS).map(kind => [].concat(...TOPICS[kind].map(({strong, weak}) => [].concat(...strong, ...weak)))))));

/** Counts how many letters are wrong, missing, extra or swapped. Stops counting after `most`. */
const countMistakes = (word, other, most) => {
    if (Math.abs(word.length - other.length) > most) return most + 1;
    const rows = [Array.from({length: other.length + 1}, (_, index) => index)];
    for (let i = 1; i <= word.length; i++) {
        rows[i] = [i];
        for (let j = 1; j <= other.length; j++) {
            const isSame = word[i - 1] === other[j - 1];
            rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (isSame ? 0 : 1));
            const isSwapped = i > 1 && j > 1 && word[i - 1] === other[j - 2] && word[i - 2] === other[j - 1];
            if (isSwapped) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
        }
    }
    return rows[word.length][other.length];
};

/** Splits a question into words and fixes the spelling of the ones that are nearly right, like "jupm" and "forver". */
const readQuestion = question => wordsOf(question).slice(0, MAX_WORDS).map(word => {
    if (word.length < 4 || !isNaN(word) || VOCABULARY.indexOf(word) !== -1) return word;
    const most = word.length < 7 ? 1 : 2;
    const close = VOCABULARY.filter(other => other.length > 3 && other[0] === word[0] && countMistakes(word, other, most) <= most);
    return close.length === 1 ? close[0] : close.filter(other => countMistakes(word, other, 1) === 1)[0] || word;
});

/** "Why does it..." is about a problem, and "How do I..." is about building something. */
const problemBonus = text => {
    if (/^how (do|can|to)\b/.test(text)) return -1.5;
    if (ASKS_WHY.test(text)) return 1.5;
    return ASKS_HOW.test(text) ? -1.5 : 0.5;
};

/** Finds the topics that fit a question, with the best first. */
const findTopics = question => {
    const text = question.toLowerCase();
    const words = readQuestion(question);
    const isIn = phrase => phrase.every(word => words.indexOf(word) !== -1);
    // "How do I move my sprite?" isn't asking what a sprite is.
    const isAboutWords = ASKS_WHAT.test(text) ||
        (!ASKS_HOW.test(text) && words.filter(word => FILLER.indexOf(word) === -1).length < 2);
    const bonus = {
        guide: ASKS_HOW.test(text) ? 1 : 0,
        editor: ASKS_HOW.test(text) ? 1 : 0,
        problem: problemBonus(text),
        word: 2.5
    };
    const found = [];
    Object.keys(TOPICS).filter(kind => kind !== 'word' || isAboutWords).forEach(kind => TOPICS[kind].forEach(topic => {
        const strong = topic.strong.filter(isIn);
        const used = [].concat(...strong);
        const weak = topic.weak.filter(phrase => isIn(phrase) && !phrase.every(word => used.indexOf(word) !== -1));
        if (!strong.length && !weak.length) return;
        const longest = Math.max(0, ...strong.map(({length}) => length + 2));
        const extra = Math.min(2, Math.max(0, strong.length - 1) * 0.5 + weak.length * 0.5);
        found.push({kind, topic, isSure: strong.length > 0, score: longest + extra + bonus[kind]});
    }));
    return found.sort((a, b) => b.score - a.score);
};

/**
 * Finds the block a question is about, if it doesn't say much more than the name of a block.
 * @returns {?{opcode: string, share: number}} the block, and how much of its name was used (1 is all of it).
 */
const findBlockInQuestion = question => {
    const words = readQuestion(question);
    const meaning = words.filter(word => FILLER.indexOf(word) === -1 && isNaN(word));
    if (!meaning.length) return null;
    let best = null;
    BLOCK_NAMES.forEach(({opcode, inSlots, words: name}) => {
        if (!meaning.every(word => name.indexOf(word) !== -1 || inSlots.indexOf(word) !== -1)) return;
        const share = name.filter(word => words.indexOf(word) !== -1).length / name.length;
        if (share >= 0.5 && (!best || share > best.share)) best = {opcode, share};
    });
    return best;
};

const CONTINUE = /^(yes|yeah|yep|ok|okay|sure|please|next|more|go on|keep going|continue|hint|a hint|another hint|give me a hint|show me|show me how|tell me|i (still )?(do ?n['’]?t|dont) (know|get it|understand)|i do not know|idk|not sure|no idea|what next|then what|and then)( please)?[.!?]*$/;
const COMMANDS = [
    [/\b(check|fix|debug|test|review)\b.*\b(project|code|blocks?|scripts?|game|it|this)\b|\b(find|spot|check|fix|any|for)\b.*\b(bugs?|mistakes?|errors?)\b|\bwhat(['’]?s| is) wrong\b/,
        helper => helper.check()],
    [/\bwhat (do|does|are|is) (my|these|this|the) (blocks?|scripts?|code|project)( do| doing)?\s*\??$|\bexplain (my|this|the) (blocks?|code|scripts?|project)/,
        helper => helper.explainScripts()],
    [/\bwhat (else )?(can|could|should) i (add|do) (next|now|to)|\bwhat next\b|\badd next\b|\bmake it (better|more fun|cooler)\b|\bimprove\b/,
        helper => helper.suggestNext()],
    [/\bideas?\b|\bbored\b|\bwhat (can|could|should) i (make|build|create|do)\b|\bdon['’]?t know what to (make|do|build)\b/,
        helper => helper.giveIdea()]
];
const SMALL_TALK = [
    [/^(hi+|hello|hey+|hiya|yo|howdy|good (morning|afternoon|evening))\b[^?]{0,20}$/, 'Hi! What are you making today?'],
    [/\b(thanks|thank you|thx|ty)\b/, 'You\'re welcome! What do you want to do next?'],
    [/^(bye|goodbye|see you|cya)\b/, 'Bye! Save your project before you go: click **File**, then "Save to your computer".'],
    [/\bare (you|u) (an? )?(ai|robot|bot|real|human|person|computer|chatgpt|alive)\b|\b(who|what) are (you|u)\b|\bis this (an? )?(ai|chatgpt)\b/,
        'I\'m a helper made of rules and answers that people wrote. I\'m not an AI, and I\'m not a person. That\'s why I only ' +
        'know about Scratch!'],
    [/\bhow are (you|u)\b|\bhow r u\b/, 'Ready to build something! What are you working on?'],
    [/\bjoke\b/, 'Why did the sprite cross the stage? Because somebody forgot to put `if on edge, bounce` in the loop!'],
    [/\b(too hard|give up|hate this|frustrat\w*|so annoying|this sucks|you suck|(this|you|ur|you're|scratch) (is |are )?(so )?(dumb|stupid|useless|bad))\b/,
        'That sounds frustrating. Everybody who makes things gets stuck, and one small step usually helps. Shall I look for a ' +
        'mistake, or do you want to build something new?']
];
const WANTS_IT_DONE = /\b(for me|give me the (code|answer|blocks)|just (tell|show|give) me|the whole (code|game|thing)|make me a|build me a)\b/;

/** What to add next, going by what the project doesn't have yet. */
const NEXT_STEPS = [
    [/sensing_keypressed|event_whenkeypressed|sensing_mouse/, 'How do I move my sprite with the arrow keys?'],
    [/sensing_touching/, 'How do I know when two sprites touch?'],
    [/data_changevariableby/, 'How do I keep score?'],
    [/^sound_play/, 'How do I play music or sounds?'],
    [/looks_(next|switch)costume/, 'How do I make a character walk?'],
    [/backdrop/, 'How do I change the level or the background?'],
    [/operator_random/, 'How do I make something random?'],
    [/broadcast/, 'How do I make a start screen?'],
    [/clone/, 'How do I make lots of copies of a sprite?'],
    [/timer/, 'How do I make a timer or a countdown?'],
    [/askandwait/, 'How do I ask the player a question?'],
    [/data_.*list/, 'How do I make a list of things, like a bag?'],
    [/procedures_definition/, 'How do I make my own block?']
];

const ALL_TOPICS = [].concat(...Object.keys(TOPICS).map(kind => TOPICS[kind].map(topic => ({kind, topic}))));
const snippet = code => `\`\`\`scratch\n${code}\n\`\`\``;

/**
 * Puts a yellow glow around a block in the editor, and whatever is attached below it, for a few seconds. It only works for
 * the sprite that is open.
 */
const glowBlock = (runtime, targetId, blockId) => {
    const editing = runtime.getEditingTarget();
    if (!editing || editing.id !== targetId || !editing.blocks.getBlock(blockId)) return false;
    const glow = isGlowing => {
        try {
            runtime.glowScript(blockId, isGlowing);
            return true;
        } catch (e) {
            return false; // the block isn't on the screen any more
        }
    };
    if (!glow(true)) return false;
    setTimeout(() => {
        // Scripts that are running glow too, so leave those alone.
        if (!runtime.threads.some(({topBlock}) => topBlock === blockId)) glow(false);
    }, GLOW_TIME);
    return true;
};

class Helper {
    /**
     * @param {object} runtime - the Scratch runtime, used to read the project.
     * @param {function(): ?string} [getTargetId] - gives the sprite the learner picked, or null for the one that is open.
     */
    constructor (runtime, getTargetId = () => null) {
        this.runtime = runtime;
        this.getTargetId = getTargetId;
        this.restart();
    }

    restart () {
        this.onPurpose = []; // things the learner said are meant to be that way
        this.ideas = [];
        this.last = null;
    }

    get target () {
        return chooseTarget(this.runtime, this.getTargetId());
    }

    get spriteName () {
        return this.target ? plain(nameOf(this.target)) : 'your sprite';
    }

    get hasScripts () {
        return listTargets(this.runtime).some(({blocks}) => blocks.getScripts().length > 0);
    }

    // ---- Answers ----

    greeting () {
        return this.reply('Hi! I\'m your Scratch helper. I can look for mistakes, tell you what blocks do, and show you how to make ' +
            'things, one step at a time. What do you want to do?', this.mainChoices());
    }

    /**
     * Answers something the learner typed.
     * @param {string} question - what they typed.
     * @returns {object} the answer.
     */
    answer (question) {
        const text = question.toLowerCase().trim();
        if (needsGrownUp(question)) return this.reply(SUPPORT_MESSAGE);

        const label = this.last && this.last.choices.filter(choice => choice.label.toLowerCase() === text)[0];
        const further = CONTINUE.test(text) && this.last && this.last.choices.filter(({isNextStep}) => isNextStep)[0];
        if (label || further) return (label || further).next();
        if (!/[a-z]/.test(text)) {
            return this.reply('I can only read English, sorry! The buttons still work, though.', this.mainChoices());
        }

        const command = COMMANDS.filter(([pattern]) => pattern.test(text))[0];
        if (command) return command[1](this);

        const [best, ...others] = findTopics(question);
        const block = findBlockInQuestion(question);
        const isAboutBlock = (ASKS_WHAT_IT_DOES.test(text) && !/^(how (do|can|to)|i want|can (i|you))\b/.test(text)) ||
            (block && block.share === 1 && !ASKS_HOW.test(text));
        // "What is a clone?" asks for the word, and "what does the clone block do?" asks for the block.
        const isAboutWord = best && best.kind === 'word' && (/^what(['’]?s| is| are)\b/.test(text) || !ASKS_WHAT_IT_DOES.test(text));
        if (block && !isAboutWord && (isAboutBlock || !(best && best.isSure))) return this.explainBlock(block.opcode);
        if (best && best.isSure) {
            const rivals = others.filter(({score, isSure}) => isSure && score === best.score);
            if (rivals.length) {
                return this.reply('I can help with that! Which one is the closest?',
                    this.askChoices([best, ...rivals].map(({topic}) => topic.ask)));
            }
            if (best.kind === 'guide' && WANTS_IT_DONE.test(text)) return this.buildTogether(best.topic);
            return this.open(best, question);
        }
        const talk = SMALL_TALK.filter(([pattern]) => pattern.test(text))[0];
        if (talk) return this.reply(talk[1], this.mainChoices());
        if (WANTS_IT_DONE.test(text)) {
            return this.reply('Let\'s build it together, one small piece at a time. What should it do first?', this.menuChoices());
        }

        const maybe = [best].concat(others).filter(Boolean).slice(0, 3).map(({topic}) => topic.ask);
        return this.reply(`I don't have an answer for that. I'm not an AI, so I only know what people have taught me about Scratch.\n\n${
            maybe.length ? 'Is it one of these?' : 'Try other words, like the name of a block, or pick one of these.'}`,
        this.askChoices(maybe).concat(this.mainChoices()));
    }

    /** Opens a topic, such as "How do I keep score?" */
    open ({kind, topic}, question = '') {
        if (kind === 'guide') return this.startGuide(topic);
        if (kind === 'problem') return this.findReason(topic, question);
        return this.reply(topic.text, this.askChoices(topic.next || []).concat(this.somethingElse()));
    }

    ask (label) {
        return this.open(ALL_TOPICS.filter(({topic}) => topic.ask === label)[0]);
    }

    // ---- Building something, in three steps ----

    startGuide (guide) {
        return this.reply(this.fill(guide.idea), [
            this.nextStep('Which blocks do I need?', () => this.showGuideBlocks(guide)),
            {label: 'Show me how to start', next: () => this.buildTogether(guide)},
            this.somethingElse()
        ]);
    }

    showGuideBlocks (guide) {
        const lines = guide.blocks.map(block => {
            const {name, colorName} = CATEGORIES[parseLine(this.fill(block)).category];
            return `- \`${this.fill(block)}\` ${colorName}, in **${name}**`;
        });
        return this.reply(`These blocks help. How could they fit together?\n${lines.join('\n')}`, [
            this.nextStep('Show me how to start', () => this.buildTogether(guide)),
            {label: 'What do these blocks do?', next: () => this.explainGuideBlocks(guide)},
            this.somethingElse()
        ]);
    }

    explainGuideBlocks (guide) {
        const opcodes = this.opcodesIn(guide.blocks.concat(guide.build.split('\n')));
        return this.reply(this.explainAll(opcodes.slice(0, MAX_EXPLAINED)), [
            this.nextStep('Show me how to start', () => this.buildTogether(guide)),
            this.somethingElse()
        ]);
    }

    buildTogether (guide) {
        return this.reply(`Here is a start. The **?** is for you to work out.\n\n${snippet(this.fill(guide.build))}\n\n${
            this.fill(guide.then)}`, [
            {label: 'Check my project', next: () => this.check()},
            {label: 'What do these blocks do?', next: () => this.explainGuideBlocks(guide)}
        ].concat(this.askChoices(guide.next.slice(0, 2))));
    }

    /** Puts the name of another sprite into a guide, so that it is about the learner's own project. */
    fill (text) {
        const others = listTargets(this.runtime).filter(target => !target.isStage && target !== this.target);
        return text.replace(/\{other\}/g, () => (others.length ? inRound(plain(nameOf(others[0]))) : 'Sprite2'));
    }

    // ---- Explaining blocks ----

    explainBlock (opcode) {
        const {name, colorName} = CATEGORIES[DETAILS[opcode].category];
        const uses = this.guidesUsing(opcode).length ? [{label: 'Where could I use it?', next: () => this.showUses(opcode)}] : [];
        return this.reply(`${this.describeBlock(opcode)}\n\nIt's ${colorName}, in **${name}**. Drag it out and click on it to see what ` +
            'it does!', uses.concat(this.somethingElse()));
    }

    describeBlock (opcode) {
        return `${this.exampleOf(opcode)} ${BLOCK_HELP[opcode]}`;
    }

    exampleOf (opcode) {
        const {template, shape} = DETAILS[opcode];
        const text = template.replace(/\{\w+ ([^{}]*)\}/g, '$1');
        return `\`${shape === 'reporter' ? `(${text})` : shape === 'boolean' ? `<${text}>` : text}\``;
    }

    guidesUsing (opcode) {
        return GUIDES.filter(({build}) => this.opcodesIn(build.split('\n')).indexOf(opcode) !== -1).map(({ask}) => ask);
    }

    showUses (opcode) {
        return this.reply('People often use it for things like these. Pick one to see how:',
            this.askChoices(this.guidesUsing(opcode).slice(0, 4)).concat(this.somethingElse()));
    }

    /** Finds which blocks some lines of notation use, in order and without repeats. */
    opcodesIn (lines) {
        const found = [];
        const read = ({parts = []}) => {
            const inputs = parts.filter(({type}) => type !== 'text');
            const block = findBlock(parts.map(part => (part.type === 'text' ? part.text : '_')).join(' '), inputs[0]);
            if (block && found.indexOf(block.opcode) === -1) found.push(block.opcode);
            inputs.forEach(read);
        };
        lines.map(line => line.trim()).filter(Boolean).forEach(line => read(parseLine(line)));
        return found.filter(opcode => BLOCK_HELP[opcode]);
    }

    explainAll (opcodes) {
        return opcodes.map(opcode => `- ${this.describeBlock(opcode)}`).join('\n');
    }

    /** Explains the learner's own scripts, one at a time. */
    explainScripts (index = 0) {
        const {target} = this;
        const tops = target ? target.blocks.getScripts().map(id => target.blocks.getBlock(id)).filter(top => top && !top.shadow) : [];
        if (!tops.length) {
            const busy = listTargets(this.runtime).filter(({blocks}) => blocks.getScripts().length);
            return this.reply(`**${this.spriteName}** doesn't have any blocks yet.${busy.length ?
                ` Click on **${plain(nameOf(busy[0]))}** under the stage to look at its blocks.` : ' Shall we build something?'}`,
            this.mainChoices());
        }
        const writer = new ScriptWriter(this.runtime, target);
        const top = tops[index % tops.length];
        const lines = writer.writeStack(top.id, '', []);
        const used = [];
        const seen = [];
        const look = block => {
            if (!block) return;
            if (seen.indexOf(block.opcode) === -1 && BLOCK_HELP[block.opcode]) {
                seen.push(block.opcode);
                const words = writer.write(block);
                used.push(`- \`${words.length > 60 ? this.exampleOf(block.opcode).slice(1, -1) : words}\` ${BLOCK_HELP[block.opcode]}`);
            }
            const inputs = block.inputs || {};
            Object.keys(inputs).forEach(name => {
                const inside = target.blocks.getBlock(inputs[name].block);
                if (inside && !inside.shadow) look(inside);
            });
            look(block.next ? target.blocks.getBlock(block.next) : null);
        };
        look(top);

        const shown = lines.length > 14 ? lines.slice(0, 13).concat('// and more') : lines;
        const more = used.length - MAX_EXPLAINED;
        const count = tops.length > 1 ? ` Script ${(index % tops.length) + 1} of ${tops.length}:` : '';
        return this.reply(`This is what **${this.spriteName}** has.${count}\n\n${snippet(shown.join('\n'))}\n\n${
            used.slice(0, MAX_EXPLAINED).join('\n')}${more > 0 ? `\n\n...and ${more} more. Ask me about any block by its name.` : ''}` +
            '\n\nClick on the script to run it. Does it do what you expected?', [
            tops.length > 1 ? this.nextStep('Next script', () => this.explainScripts((index + 1) % tops.length)) : null,
            {label: 'Check it for mistakes', next: () => this.check()},
            this.somethingElse()
        ].filter(Boolean));
    }

    // ---- Finding mistakes ----

    /** Finds things to look at in a sprite, leaving out what the learner said is on purpose. */
    findingsIn (target, checks) {
        return checkSprite(this.runtime, target.id, checks).filter(({id}) => this.onPurpose.indexOf(id) === -1);
    }

    check (target = this.target) {
        if (!target || !this.hasScripts) {
            return this.reply('Your project doesn\'t have any blocks yet, so there is nothing to check. Shall we make something?',
                this.mainChoices());
        }
        const name = plain(nameOf(target));
        const [finding] = this.findingsIn(target);
        const others = listTargets(this.runtime).filter(other => other !== target &&
            this.findingsIn(other).some(({isTip}) => !isTip)).map(other => ({
            label: `Look at ${plain(nameOf(other))}`,
            next: () => this.check(other)
        })).slice(0, 2);

        if (finding && !finding.isTip) {
            return this.showFinding(finding, target, `I found something to look at in **${name}**.`);
        }
        if (!target.blocks.getScripts().length) {
            return this.reply(`**${name}** doesn't have any blocks yet.${others.length ? ' I did see something in another sprite.' : ''}`,
                others.concat(this.somethingElse()));
        }
        if (finding) {
            return this.showFinding(finding, target, `I can't see any of the usual mistakes in **${name}**. Here is something that could ` +
                'make it even better.', others);
        }
        const praise = findPraise(this.runtime, target.id);
        return this.reply(`I can't see any of the usual mistakes in **${name}**. ${praise ? `${praise} ` : ''}\n\nOnly you know what it ` +
            `should do, though! What happens when you run it?${others.length ? ' I also saw something in another sprite.' : ''}`,
        others.concat([
            {label: 'It works!', next: () => this.suggestNext()},
            {label: 'Something is wrong', next: () => this.listProblems()}
        ]));
    }

    showFinding (finding, target, intro, extra = []) {
        const picture = finding.blocks ? `\n\n${snippet(finding.blocks)}` : '';
        return this.reply(`${intro}\n\n${finding.notice}${picture}`,
            [this.nextStep('Give me a hint', () => this.giveHint(finding, target))]
                .concat(this.showWhere(finding, target), this.itsOnPurpose(finding, target), extra));
    }

    giveHint (finding, target, intro = '') {
        return this.reply(`${intro}${finding.hint}`, [
            this.nextStep('Show me how', () => this.showFix(finding, target)),
            {label: 'Check again', next: () => this.checkAgain(finding, target, true)}
        ].concat(this.showWhere(finding, target)));
    }

    showFix (finding, target, intro = '') {
        return this.reply(`${intro}${finding.fix}`, [
            this.nextStep('Check again', () => this.checkAgain(finding, target, false)),
            this.somethingElse()
        ]);
    }

    checkAgain (finding, target, canGoFurther) {
        const isStillThere = this.findingsIn(target, [finding.check]).some(({id}) => id === finding.id);
        if (isStillThere) {
            return canGoFurther ? this.showFix(finding, target, 'It still looks the same to me.\n\n') :
                this.reply('It still looks the same to me. Did you change the blocks in the picture? If it\'s tricky, ask somebody ' +
                    'near you to look at it with you.', [
                    this.nextStep('Show me how', () => this.showFix(finding, target)),
                    ...this.itsOnPurpose(finding, target),
                    this.somethingElse()
                ]);
        }
        return this.reply('That part has changed! Click the green flag and try it. Does it do what you want now?', [
            this.nextStep('Look for more', () => this.check(target)),
            {label: 'It works!', next: () => this.suggestNext()}
        ]);
    }

    itsOnPurpose (finding, target) {
        return [{
            label: 'It\'s meant to be like that',
            next: () => {
                this.onPurpose.push(finding.id);
                const next = this.check(target);
                return Object.assign(next, {text: `OK, you know your project best!\n\n${next.text}`});
            }
        }];
    }

    /** A button that makes the block glow in the editor. */
    showWhere (finding, target) {
        if (!finding.blockId) return [];
        return [{
            label: 'Show me where',
            next: () => {
                const isGlowing = glowBlock(this.runtime, target.id, finding.blockId);
                return this.reply(isGlowing ? 'It has a yellow glow now, starting at the block to look at. Can\'t see it? Scroll around in the blocks area.' :
                    `Click on **${plain(nameOf(target))}** under the stage first, to see its blocks. Then press the button again.`, [
                    this.nextStep('Give me a hint', () => this.giveHint(finding, target))
                ].concat(this.showWhere(finding, target)));
            }
        }];
    }

    /** Looks for the reason behind something like "my sprite disappeared". */
    findReason (problem, question = '') {
        const words = wordsOf(question);
        const targets = listTargets(this.runtime);
        const named = targets.filter(target => {
            const name = wordsOf(nameOf(target));
            return !target.isStage && name.length && name.every(word => words.indexOf(word) !== -1);
        })[0];
        const first = named || this.target;
        const order = [first].concat(targets.filter(target => target !== first)).filter(Boolean);
        for (const target of order) {
            const [finding] = this.findingsIn(target, problem.checks);
            if (finding) {
                return this.showFinding(finding, target, target === first ? `Let's look at **${plain(nameOf(target))}**.` :
                    `**${plain(nameOf(first))}** looks fine to me, but I saw this in **${plain(nameOf(target))}**.`);
            }
        }
        return this.reply(this.fill(problem.text), [{label: 'Check everything', next: () => this.check()}]
            .concat(this.askChoices(problem.next || []), this.somethingElse()));
    }

    listProblems () {
        return this.reply('Which one sounds most like it?', this.pages(PROBLEMS.map(({ask}) => ask)));
    }

    // ---- Ideas and menus ----

    giveIdea () {
        if (!this.ideas.length) this.ideas = IDEAS.slice();
        const [idea] = this.ideas.splice(Math.floor(Math.random() * this.ideas.length), 1);
        return this.reply(`**${idea.name}**: ${idea.text}`, [
            this.nextStep('How do I start?', () => this.ask(idea.next)),
            {label: 'Another idea', next: () => this.giveIdea()},
            this.somethingElse()
        ]);
    }

    suggestNext () {
        const used = [].concat(...listTargets(this.runtime).map(({blocks}) =>
            Object.keys(blocks._blocks || {}).map(id => blocks._blocks[id].opcode)));
        const missing = NEXT_STEPS.filter(([pattern]) => !used.some(opcode => pattern.test(opcode))).slice(0, 3).map(([, ask]) => ask);
        return this.reply(missing.length ? 'Great! What would make it more fun? Here are some things your project doesn\'t have yet.' :
            'Great! You already use lots of different blocks. What would make it more fun?',
        this.askChoices(missing).concat({label: 'Give me an idea', next: () => this.giveIdea()}, this.somethingElse()));
    }

    mainChoices () {
        const check = {label: 'Check my project', next: () => this.check()};
        const explain = {label: 'What do my blocks do?', next: () => this.explainScripts()};
        const howTo = {label: 'How do I...?', next: () => this.showMenu()};
        const idea = {label: 'Give me an idea', next: () => this.giveIdea()};
        return this.hasScripts ? [check, explain, howTo, idea] : [idea, howTo].concat(this.askChoices(['What is a sprite?']));
    }

    showMenu () {
        return this.reply('What is it about? You can also type your question.', this.menuChoices());
    }

    menuChoices () {
        return MENU.map(({name, asks}) => ({label: name, next: () => this.reply(`**${name}**. Pick one:`, this.pages(asks))}));
    }

    /** Splits a long list of questions into pages, so it never fills the whole chat. */
    pages (asks, start = 0) {
        const page = asks.slice(start, start + MAX_CHOICES);
        const rest = asks.length > start + MAX_CHOICES;
        return this.askChoices(page).concat(rest ? this.nextStep('More', () =>
            this.reply('Here are some more:', this.pages(asks, start + MAX_CHOICES))) : this.somethingElse());
    }

    // ---- Small pieces ----

    askChoices (asks) {
        return asks.map(ask => ({label: ask, next: () => this.ask(ask)}));
    }

    somethingElse () {
        return {label: 'Something else', next: () => this.reply('Sure! What do you want to do?', this.mainChoices())};
    }

    /** A choice that is also picked by typing "ok", "hint" or "I don't know". */
    nextStep (label, next) {
        return {label, next, isNextStep: true};
    }

    reply (text, choices = []) {
        this.last = {text, choices};
        return this.last;
    }
}

module.exports = {Helper};

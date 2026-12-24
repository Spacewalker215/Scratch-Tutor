/**
 * Looks for common mistakes in a project. There is no AI here: these are plain rules, so they run on the learner's own
 * computer and give the same answer every time.
 *
 * Most of the rules come from "Common Bugs in Scratch Programs", a study of 74,830 projects:
 * https://arxiv.org/abs/2112.00858. Blocks that look odd can still be on purpose, so a rule only speaks up when it is
 * fairly sure, and it asks before it tells:
 *
 *   notice   something to look at or try
 *   hint     the idea behind it
 *   fix      blocks that help, often with a blank to fill in
 */
const {DETAILS} = require('./blocks');
const {ScriptWriter, chooseTarget, firstField, inRound, inSquare, listTargets, nameOf} = require('./project-context');

const INSIDE = ['SUBSTACK', 'SUBSTACK2']; // where a block keeps the blocks it wraps around
const LOOPS = ['control_forever', 'control_repeat', 'control_repeat_until'];
const QUESTIONS = ['control_if', 'control_if_else', 'control_wait_until', 'control_repeat_until'];
const COMPARISONS = ['operator_gt', 'operator_lt', 'operator_equals'];
const TOUCHING = ['sensing_touchingobject', 'sensing_touchingcolor', 'sensing_coloristouchingcolor'];
const SENSES = TOUCHING.concat('sensing_keypressed', 'sensing_mousedown', 'sensing_distanceto');
const STEPS = ['motion_movesteps', 'motion_changexby', 'motion_changeyby'];
const PLACES = ['motion_goto', 'motion_gotoxy', 'motion_setx', 'motion_sety', 'motion_glideto', 'motion_glidesecstoxy'];

/** Blocks that take a while, so whatever comes after them happens later. */
const PAUSES = [
    'control_wait', 'control_wait_until', 'motion_glideto', 'motion_glidesecstoxy', 'looks_sayforsecs',
    'looks_thinkforsecs', 'looks_switchbackdroptoandwait', 'sound_playuntildone', 'sensing_askandwait',
    'event_broadcastandwait', 'music_playDrumForBeats', 'music_restForBeats', 'music_playNoteForBeats',
    'text2speech_speakAndWaitBlock'
];

/** Blocks that can sit next to `change score` without stopping two sprites from touching. */
const LEAVES_TOUCHING = /^(data_|sound_(?!playuntildone)|looks_(say|think|changesizeby|setsizeto|changeeffectby|seteffectto|cleargraphiceffects|nextcostume|switchcostumeto|gotofrontback)$)/;

const KINDS = {
    event_whenflagclicked: 'flag',
    event_whenbackdropswitchesto: 'backdrop',
    event_whenbroadcastreceived: 'message',
    event_whenkeypressed: 'key',
    control_start_as_clone: 'clone',
    procedures_definition: 'definition'
};
/** What makes these scripts start. They run through once, and then they are over. */
const ONE_TIME = {
    flag: 'When you click the flag',
    clone: 'When a clone starts',
    backdrop: 'When the backdrop changes'
};

const isValue = (writer, opcode) => /^(data_variable|data_listcontents|argument_reporter_\w+)$/.test(opcode) ||
    ['reporter', 'boolean'].indexOf(writer.detailsOf(opcode).shape) !== -1;

/** Names are the learner's own words, so take out anything that would be read as formatting. */
const plain = name => {
    const text = String(name).replace(/[*`\s]+/g, ' ').trim();
    return text.length > 40 ? `${text.slice(0, 40)}...` : text;
};

const snippet = (...lines) => `\n\n\`\`\`scratch\n${lines.join('\n')}\n\`\`\``;

// ---- Reading the project ----

/** Reads one sprite into lists that are easy to search. */
const readSprite = (runtime, target) => {
    const {blocks} = target;
    const writer = new ScriptWriter(runtime, target);
    const sprite = {target, blocks, writer, name: plain(nameOf(target)), scripts: [], steps: []};

    const readValues = (block, found) => {
        Object.keys(block.inputs || {}).filter(name => INSIDE.indexOf(name) === -1).forEach(name => {
            const inside = blocks.getBlock(block.inputs[name].block);
            if (!inside || inside.shadow) return;
            found.push(inside);
            readValues(inside, found);
        });
        return found;
    };
    const readStack = (blockId, script, parents) => {
        let block = blocks.getBlock(blockId);
        while (block) {
            const step = {block, opcode: block.opcode, sprite, script, parents, values: readValues(block, [])};
            script.steps.push(step);
            const inputs = block.inputs || {};
            INSIDE.map(name => inputs[name] && inputs[name].block).filter(Boolean)
                .forEach(id => readStack(id, script, parents.concat(step)));
            block = block.next ? blocks.getBlock(block.next) : null;
        }
    };

    blocks.getScripts().map(id => blocks.getBlock(id))
        .filter(top => top && !top.shadow && !isValue(writer, top.opcode))
        .forEach(top => {
            const kind = KINDS[top.opcode] || (writer.startsByItself(top) ? 'other' : 'loose');
            const script = {top, kind, steps: []};
            readStack(top.id, script, []);
            sprite.scripts.push(script);
            sprite.steps.push(...script.steps);
        });
    return sprite;
};

/** What was typed or picked in a slot. Null means another block is in it, so it can change while the project runs. */
const typedIn = ({blocks}, block, name) => {
    if (block.fields && block.fields[name]) return String(block.fields[name].value);
    const input = (block.inputs || {})[name];
    const inside = input && blocks.getBlock(input.block || input.shadow);
    if (!inside) return '';
    const field = inside.shadow ? firstField(inside) : null;
    return field ? String(field.value) : null;
};

const variableKey = ({fields: {VARIABLE}}) => VARIABLE.id || VARIABLE.value;
const variableName = ({fields: {VARIABLE}}) => VARIABLE.value;

/** Reads the whole project, because many mistakes are between two sprites. */
const readProject = runtime => {
    const sprites = listTargets(runtime).map(target => readSprite(runtime, target));
    const steps = [].concat(...sprites.map(sprite => sprite.steps));
    const using = (...opcodes) => steps.filter(({opcode}) => opcodes.indexOf(opcode) !== -1);
    const project = {
        sprites,
        steps,
        using,
        usesValue: opcode => steps.some(({values}) => values.some(value => value.opcode === opcode)),
        sent: using('event_broadcast', 'event_broadcastandwait')
            .map(({sprite, block}) => typedIn(sprite, block, 'BROADCAST_INPUT')),
        received: using('event_whenbroadcastreceived')
            .map(({sprite, block}) => typedIn(sprite, block, 'BROADCAST_OPTION')),
        variables: [].concat(...sprites.map(({target}) => Object.keys(target.variables || {})
            .map(id => target.variables[id]).filter(({type}) => type === '').map(({name}) => name)))
    };
    return project;
};

const same = (one, other) => String(one).toUpperCase() === String(other).toUpperCase();
const includes = (names, name) => names.some(other => other !== null && same(other, name));

const mayPause = opcode => PAUSES.indexOf(opcode) !== -1 || opcode === 'procedures_call' || !DETAILS[opcode];
const isLoop = ({opcode}) => LOOPS.indexOf(opcode) !== -1;
const isInLoop = ({parents}) => parents.some(isLoop);
const nearestLoop = ({parents}) => parents.filter(isLoop).pop();
const isInside = (step, parent) => step.parents.indexOf(parent) !== -1;
const stepsInside = parent => parent.script.steps.filter(step => isInside(step, parent));
const senses = ({values}, opcodes) => values.some(({opcode}) => opcodes.indexOf(opcode) !== -1);

/** True if a loop goes around without stopping for anything, about 30 times a second. */
const isRacing = loop => loop && loop.opcode !== 'control_repeat' &&
    !stepsInside(loop).some(step => mayPause(step.opcode) || isLoop(step));

/** True if the script gets to this block straight away and then never comes back to it. */
const runsOnceAtStart = step => {
    const {script, opcode} = step;
    if (!ONE_TIME[script.kind] || isInLoop(step) || mayPause(opcode)) return false;
    const before = script.steps.slice(1, script.steps.indexOf(step));
    return !before.some(other => mayPause(other.opcode) || isLoop(other));
};

// ---- The rules ----

/** Mistakes, with the ones that stop a project from working at all first. Each rule returns every place it finds. */
const RULES = {
    noStart: ({sprite}) => {
        if (sprite.scripts.some(({kind}) => kind !== 'loose')) return [];
        return sprite.scripts.sort((a, b) => b.steps.length - a.steps.length).slice(0, 1).map(({top, steps}) => ({
            step: steps[0],
            wholeScript: true,
            notice: 'Click the green flag and watch. Do these blocks run? Look closely at the very top of them.',
            hint: 'Blocks only start by themselves when there is a **hat block** on top. Hat blocks have a round top. They are ' +
                'yellow, in **Events**.',
            fix: `Drag \`when flag clicked\` to the top so they snap together:${
                snippet('when flag clicked', sprite.writer.write(top))}`
        }));
    },

    emptySlot: ({sprite, other}) => {
        const isEmpty = (block, name) => !sprite.blocks.getBlock(((block.inputs || {})[name] || {}).block);
        const why = {
            control_if: 'the answer is always no, and the blocks inside never run',
            control_if_else: 'the answer is always no, and only the bottom part runs',
            control_wait_until: 'it waits forever, and nothing under it runs',
            control_repeat_until: 'it never stops'
        };
        const example = {
            control_if: ['if <key (space v) pressed?> then', '  // your blocks stay here', 'end'],
            control_if_else: ['if <key (space v) pressed?> then', '  // your blocks stay here', 'else', 'end'],
            control_wait_until: [`wait until <touching (${other} v)?>`],
            control_repeat_until: ['repeat until <touching (edge v)?>', '  // your blocks stay here', 'end']
        };
        const empty = sprite.steps.filter(({opcode, block}) => QUESTIONS.indexOf(opcode) !== -1 && isEmpty(block, 'CONDITION'))
            .map(step => ({
                step,
                notice: 'This block asks a question, but the question is missing. Can you spot the empty slot?',
                hint: `With nothing in the pointy slot, ${why[step.opcode]}. What do you want to check? Pointy blocks are in ` +
                    '**Sensing** (light blue) and **Operators** (green).',
                fix: `Drag a pointy block over the slot until the slot lights up, then let go. For example:${
                    snippet(...example[step.opcode])}`
            }));
        const halfEmpty = sprite.steps.filter(({values}) => values.some(value =>
            value.opcode === 'operator_and' && (isEmpty(value, 'OPERAND1') || isEmpty(value, 'OPERAND2')))).map(step => ({
            step,
            notice: 'Part of this question is still missing. Can you spot the empty slot?',
            hint: 'The green "and" block only says yes when *both* sides are yes, and an empty side is always a no. What else did ' +
                'you want to check?',
            fix: 'Drag a pointy block into the empty slot. If you only have one thing to check, take the green block out and ' +
                'put your question straight into the slot.'
        }));
        return empty.concat(halfEmpty);
    },

    missingBlock: ({sprite, project}) => {
        const defines = ({blocks, scripts}) => scripts.filter(({kind}) => kind === 'definition').map(({top}) => {
            const prototype = blocks.getBlock(((top.inputs || {}).custom_block || {}).block);
            return ((prototype || {}).mutation || {}).proccode;
        });
        const known = defines(sprite);
        return sprite.steps.filter(({opcode, block}) =>
            opcode === 'procedures_call' && block.mutation && known.indexOf(block.mutation.proccode) === -1 &&
            // Other editors add blocks of their own, with an invisible character in front of the name.
            !/^\u200b/.test(block.mutation.proccode)
        ).map(step => {
            const {proccode} = step.block.mutation;
            const home = project.sprites.filter(other => defines(other).indexOf(proccode) !== -1)[0];
            return {
                step,
                notice: `This is one of your own blocks. Can you find the script in **${sprite.name}** that says what it does?`,
                hint: 'There isn\'t one, so this block does nothing. Your own blocks only work in the sprite you made them in.',
                fix: home ? `The script is in **${home.name}**. Click on ${home.name}, find the red-pink \`define\` block, and ` +
                    `drag the whole script onto ${sprite.name}'s picture under the stage.` :
                    'Go to **My Blocks**, click "Make a Block" and use the same name. Then put blocks under `define` to say what ' +
                    'it does.'
            };
        });
    },

    typedName: ({sprite, project}) => {
        const isName = text => text && isNaN(text) && project.variables.some(name => same(name.trim(), text.trim()));
        const found = [];
        const look = (step, block, slots) => slots.forEach((slot, index) => {
            const text = typedIn(sprite, block, slot);
            if (!isName(text)) return;
            // `(costume name) = [menu]` really does compare words.
            if (block.opcode === 'operator_equals' && typedIn(sprite, block, slots[1 - index]) === null) return;
            const round = `(${inRound(text.trim())})`;
            found.push({
                step,
                notice: `This uses the *word* "${plain(text)}". Did you want the word, or the number inside your variable?`,
                hint: 'When you type a name, Scratch only sees letters. The number is inside the round orange block, in ' +
                    '**Variables**.',
                fix: `Find \`${round}\` in **Variables** and drag it on top of the word you typed.`
            });
        });
        sprite.steps.forEach(step => {
            if (step.opcode === 'data_setvariableto') look(step, step.block, ['VALUE']);
            step.values.filter(({opcode}) => COMPARISONS.indexOf(opcode) !== -1)
                .forEach(value => look(step, value, ['OPERAND1', 'OPERAND2']));
        });
        return found;
    },

    once: ({sprite, project}) => sprite.steps.filter(step => {
        if (['control_if', 'control_if_else'].indexOf(step.opcode) === -1 || !runsOnceAtStart(step)) return false;
        // Clones often check once where they appeared, or which number they are.
        if (step.script.kind === 'clone') {
            return senses(step, SENSES) && !stepsInside(step).some(({opcode}) => /^motion_|delete_this_clone/.test(opcode));
        }
        // A variable that was only just set can't have changed yet.
        const isTooSoon = value => value.opcode === 'data_variable' && step.script.kind === 'flag' &&
            project.using('data_setvariableto').some(({script, block}) =>
                script.kind === 'flag' && variableKey(block) === variableKey(value)) &&
            project.using('data_changevariableby').some(({script, block}) =>
                script !== step.script && variableKey(block) === variableKey(value));
        return senses(step, SENSES) || step.values.some(isTooSoon);
    }).map(step => ({
        step,
        notice: `${ONE_TIME[step.script.kind]}, how many times does Scratch ask this question?`,
        hint: 'Only once, right at the start. That is over in a blink, and then it never looks again. Which orange block in ' +
            '**Control** does things over and over?',
        fix: `Put the \`if <> then\` inside a \`forever\`, so it keeps asking:${snippet(
            sprite.writer.write(step.script.top), 'forever', `  ${sprite.writer.write(step.block)}`,
            '    // your blocks stay in here', '  end', 'end')}`
    })),

    noReceiver: ({sprite, project}) => sprite.steps.filter(({opcode}) => /^event_broadcast/.test(opcode)).map(step => {
        const message = typedIn(sprite, step.block, 'BROADCAST_INPUT');
        if (message === null || includes(project.received, message)) return null;
        const waiting = project.received.filter(name => !includes(project.sent, name))[0];
        return {
            step,
            notice: `This sends the message "${plain(message)}". Which sprite is listening for it?`,
            hint: `None of them is. A message only does something when a script starts with \`when I receive [${inSquare(message)} v]\`.${
                waiting ? ` One script is waiting for "${plain(waiting)}". Should the two be the same?` : ''}`,
            fix: `Click on the sprite that should react and build a script like this. What should it do?${
                snippet(`when I receive [${inSquare(message)} v]`, '?')}`
        };
    }).filter(Boolean),

    noSender: ({sprite, project}) => (includes(project.sent.map(name => (name === null ? 'changes' : '')), 'changes') ? [] :
        sprite.scripts.filter(({kind, steps}) => kind === 'message' && steps.length > 1).map(({top, steps}) => {
            const message = typedIn(sprite, top, 'BROADCAST_OPTION');
            if (includes(project.sent, message)) return null;
            const unheard = project.sent.filter(name => !includes(project.received, name))[0];
            return {
                step: steps[0],
                wholeScript: true,
                notice: `This script waits for the message "${plain(message)}". Which block sends that message?`,
                hint: 'None of them does, so this script never starts. The block that sends a message is yellow, in ' +
                    `**Events**.${unheard ? ` One script sends "${plain(unheard)}". Should the two be the same?` : ''}`,
                fix: `Put this in a script that runs, at the moment it should happen:${
                    snippet(`broadcast (${inRound(message)} v)`)}`
            };
        }).filter(Boolean)),

    foreverInside: ({sprite}) => sprite.steps.filter(step => {
        const outer = nearestLoop(step);
        return step.opcode === 'control_forever' && outer &&
            !stepsInside(step).some(({opcode}) => opcode === 'control_stop') &&
            stepsInside(outer).some(other => other !== step && !isInside(other, step));
    }).map(step => ({
        step,
        notice: 'This `forever` is inside another loop. How many times does the outside loop go around?',
        hint: 'Only once! The inside `forever` never finishes, so the outside loop never gets another turn.',
        fix: 'One `forever` is enough here. Drag the blocks out of the inside one and throw it away. If both things have to ' +
            'happen at the same time, give each its own script with its own `when flag clicked`.'
    })),

    manyPoints: ({sprite, project}) => sprite.steps.filter(step => {
        const question = step.parents[step.parents.length - 1];
        if (step.opcode !== 'data_changevariableby' || !question || !/^control_if/.test(question.opcode)) return false;
        // Only the simple case: "if touching, change score by 1". Anything longer is probably thought through.
        if (question.values.length !== 1 || !senses(question, TOUCHING) || !isRacing(nearestLoop(question))) return false;
        if (typedIn(sprite, step.block, 'VALUE') === null || /speed|veloc|gravity|time/i.test(variableName(step.block))) return false;
        if (!stepsInside(question).every(({opcode}) => LEAVES_TOUCHING.test(opcode))) return false;
        // The other sprite may be the one that moves away.
        const touched = question.values.filter(({opcode}) => opcode === 'sensing_touchingobject')
            .map(value => typedIn(sprite, value, 'TOUCHINGOBJECTMENU'));
        return !project.sprites.some(other => includes(touched, nameOf(other.target)) && other.steps.some(theirs =>
            theirs.values.some(value => value.opcode === 'sensing_touchingobject' &&
                same(typedIn(other, value, 'TOUCHINGOBJECTMENU'), nameOf(sprite.target)))));
    }).map(step => ({
        step: step.parents[step.parents.length - 1],
        notice: `When they touch, does **${plain(variableName(step.block))}** change once, or lots of times? Try it and watch ` +
            'the number.',
        hint: 'Scratch asks about 30 times a second, and every yes counts. What could happen right after the change, so they ' +
            'stop touching?',
        fix: `Move one of them away, \`hide\` it, or wait a moment. For example:${snippet(
            sprite.writer.write(step.parents[step.parents.length - 1].block), `  ${sprite.writer.write(step.block)}`,
            '  go to (?)', 'end')}`
    })),

    soundRestarts: ({sprite}) => sprite.steps.filter(step => step.opcode === 'sound_play' && isRacing(nearestLoop(step)) &&
        step.parents[step.parents.length - 1] === nearestLoop(step)).map(step => ({
        step: nearestLoop(step),
        notice: 'Click the flag and listen. Does the sound play the way you want?',
        hint: 'The loop starts it again about 30 times a second, and each start cuts off the last one. There is another pink ' +
            'block in **Sound** that waits until the sound is finished.',
        fix: `Swap it for this one:${snippet('forever',
            `  ${sprite.writer.write(step.block).replace(/^start sound/, 'play sound')} until done`, 'end')}`
    })),

    fixedAnswer: ({sprite, project}) => sprite.steps.filter(({block, values}) => values.some(value => {
        if (COMPARISONS.indexOf(value.opcode) === -1) return false;
        const sides = ['OPERAND1', 'OPERAND2'].map(name => typedIn(sprite, value, name));
        if (sides.some(side => side === null || includes(project.variables, side.trim()))) return false;
        // Comparing two typed numbers is a trick for "always", so leave that alone.
        return block && sides.some(side => !side.trim() || isNaN(side));
    })).map(step => ({
        step,
        notice: 'Look at the green block. Can its answer ever change while the project runs?',
        hint: 'Both sides are typed in, so the answer is always the same. One side needs a round block that can change, like a ' +
            'variable, `(answer)` or `(x position)`.',
        fix: `Drag a round block onto one side until the slot lights up. For example:${snippet('<(answer) = (?)>')}`
    })),

    cloneNever: ({sprite, project}) => {
        const made = project.using('control_create_clone_of').map(step => {
            const name = typedIn(step.sprite, step.block, 'CLONE_OPTION');
            return name === '_myself_' ? step.sprite.target : name;
        });
        if (made.some(who => who === null || who === sprite.target || same(who, nameOf(sprite.target)))) return [];
        return sprite.scripts.filter(({kind, steps}) => kind === 'clone' && steps.length > 1).map(({steps}) => ({
            step: steps[0],
            wholeScript: true,
            notice: 'This script is for clones. Which block makes the clones?',
            hint: 'There isn\'t one yet, so this never starts. The block that makes a clone is orange, in **Control**.',
            fix: `Put it in a script that runs, like this:${snippet('when flag clicked', 'create clone of (myself v)')}`
        }));
    },

    cloneIdle: ({sprite, project}) => sprite.steps.filter(step => {
        if (step.opcode !== 'control_create_clone_of') return false;
        const name = typedIn(sprite, step.block, 'CLONE_OPTION');
        const isMyself = name === '_myself_';
        const cloned = isMyself ? sprite : project.sprites.filter(({target}) => name !== null && same(nameOf(target), name))[0];
        // Clones also answer to keys, messages and clicks. And a sprite that moves between clones leaves them behind.
        return cloned && cloned.scripts.every(({kind}) => ['flag', 'loose', 'definition'].indexOf(kind) !== -1) &&
            !(isMyself && step.script.steps.some(({opcode}) => /^(motion|looks)_/.test(opcode) || mayPause(opcode)));
    }).map(step => ({
        step,
        notice: 'This makes a clone. What does the clone do when it appears?',
        hint: 'Nothing yet! It sits exactly on top of the real one, so you can\'t even see it. Clones have a hat block of their ' +
            'own, in **Control**.',
        fix: `Build a script like this for the sprite that gets cloned:${
            snippet('when I start as a clone', 'go to (random position v)', '?')}`
    })),

    cloneFlood: ({sprite, project}) => sprite.steps.filter(step => {
        if (step.opcode !== 'control_create_clone_of' || step.parents.some(({opcode}) => /^control_if/.test(opcode))) return false;
        const name = typedIn(sprite, step.block, 'CLONE_OPTION');
        const cloned = name === '_myself_' ? sprite : project.sprites.filter(({target}) => name && same(nameOf(target), name))[0];
        // A trail makes lots of clones, but they delete themselves again.
        if (!cloned || cloned.steps.some(({opcode}) => opcode === 'control_delete_this_clone')) return false;
        return isRacing(nearestLoop(step)) || (cloned === sprite && step.script.kind === 'clone' && runsOnceAtStart(step));
    }).map(step => (isInLoop(step) ? {
        step: nearestLoop(step),
        notice: 'How many clones does this make in one second?',
        hint: 'About 30! Scratch stops at 300 clones, and after that no new ones appear. What could you put in the loop to slow ' +
            'it down?',
        fix: `A short wait helps. How long should it be?${
            snippet('forever', `  ${sprite.writer.write(step.block)}`, '  wait (?) seconds', 'end')}`
    } : {
        step,
        notice: 'Every new clone runs this. What does each one do?',
        hint: 'Each clone makes another clone, and that one makes another, until there are 300. Should every clone do that, or ' +
            'only the real sprite?',
        fix: 'If only the real sprite should make clones, move this block to a script that starts with `when flag clicked`.'
    })),

    neverReset: ({sprite, project}) => {
        const set = project.using('data_setvariableto').map(({block}) => variableKey(block));
        const seen = [];
        return sprite.steps.filter(({opcode, block}) => {
            if (opcode !== 'data_changevariableby' || set.indexOf(variableKey(block)) !== -1) return false;
            if (/^☁|high|best|record|total/i.test(variableName(block))) return false;
            if (seen.indexOf(variableKey(block)) !== -1) return false;
            seen.push(variableKey(block));
            return true;
        }).map(step => {
            const name = variableName(step.block);
            return {
                step,
                notice: `Play two times in a row. What is **${plain(name)}** at the start of the second game?`,
                hint: 'It still has the number from last time. Which orange block in **Variables** puts a new number *into* a ' +
                    'variable, instead of adding to it?',
                fix: `Set it when the game starts. Which number should it start with?${
                    snippet('when flag clicked', `set [${inSquare(name)} v] to (?)`)}`
            };
        });
    },

    staysHidden: ({sprite}) => {
        if (sprite.steps.some(({opcode}) => opcode === 'looks_show')) return [];
        // A sprite that hides as soon as a script starts is usually meant to stay hidden, so look for "if touching, hide".
        const happensLater = step => step.parents.some(({opcode}) => /^control_if/.test(opcode)) ||
            step.script.steps.slice(0, step.script.steps.indexOf(step)).some(({opcode}) =>
                /_until$|^event_whenthisspriteclicked$/.test(opcode));
        return sprite.steps.filter(step => step.opcode === 'looks_hide' && step.script.kind !== 'clone' && happensLater(step))
            .slice(0, 1).map(step => ({
            step,
            notice: `After this, which block brings **${sprite.name}** back? Play two times in a row and see if it's there the ` +
                'second time.',
            hint: 'A sprite stays hidden, even in the next game, until a `show` runs. Where would be a good place for one?',
            fix: `The start of the game is a good place:${snippet('when flag clicked', 'show')}`
        }));
    },

    noQuestion: ({sprite, project}) => (project.using('sensing_askandwait').length ? [] :
        sprite.steps.filter(step => senses(step, ['sensing_answer'])).slice(0, 1).map(step => ({
            step,
            notice: 'This uses `(answer)`. Where does the answer come from?',
            hint: '`(answer)` holds what somebody typed the last time your project asked a question. It doesn\'t ask one yet. ' +
                'Look in **Sensing**, with the light blue blocks.',
            fix: `Ask the question first, higher up in the script:${snippet('ask [?] and wait')}`
        }))),

    backdropNever: ({sprite, project}) => {
        const picked = project.using('looks_switchbackdropto', 'looks_switchbackdroptoandwait')
            .map(step => typedIn(step.sprite, step.block, 'BACKDROP'));
        const isMixed = picked.some(name => name === null || /^(next|previous|random) backdrop$/.test(name));
        if (isMixed || project.using('looks_nextbackdrop').length) return [];
        return sprite.scripts.filter(({kind, top, steps}) => kind === 'backdrop' && steps.length > 1 &&
            !includes(picked, typedIn(sprite, top, 'BACKDROP'))).map(({top, steps}) => {
            const name = typedIn(sprite, top, 'BACKDROP');
            return {
                step: steps[0],
                wholeScript: true,
                notice: `This script waits for the backdrop "${plain(name)}". Which block changes the backdrop to that one?`,
                hint: 'None of them does, so this never starts. The block that changes the backdrop is purple, in **Looks**.',
                fix: `Put this in a script that runs, at the moment it should happen:${
                    snippet(`switch backdrop to (${inRound(name)} v)`)}`
            };
        });
    },

    bounceOnce: ({sprite}) => sprite.steps.filter(step => step.opcode === 'motion_ifonedgebounce' && ONE_TIME[step.script.kind] &&
        !isInLoop(step)).map(step => ({
        step,
        notice: `${ONE_TIME[step.script.kind]}, how many times does this check for the edge?`,
        hint: 'Only once. By the time the sprite gets to the edge, nobody is checking any more. Where could you put the block so ' +
            'it keeps checking?',
        fix: `Put it in the same loop that moves the sprite:${
            snippet('forever', '  move (?) steps', '  if on edge, bounce', 'end')}`
    })),

    emptyLoop: ({sprite}) => sprite.steps.filter(({opcode, block: {inputs = {}}}) =>
        ['control_forever', 'control_repeat', 'control_if', 'control_if_else'].indexOf(opcode) !== -1 &&
        !INSIDE.some(name => inputs[name] && inputs[name].block)).map(step => ({
        step,
        notice: 'There is nothing inside this block yet. What should happen in there?',
        hint: 'This block works like a mouth: it only runs the blocks inside it. Blocks under it don\'t count.',
        fix: 'Drag blocks into the gap. It opens up to make room for them.'
    })),

    penStays: ({sprite, project}) => (project.using('pen_clear').length ? [] :
        sprite.steps.filter(({opcode}) => opcode === 'pen_penDown' || opcode === 'pen_stamp').slice(0, 1).map(step => ({
            step,
            notice: 'Run it two times in a row. What happens to the old drawing?',
            hint: 'It stays there until a block wipes it away. That block is dark green, in **Pen**.',
            fix: `Start with a clean stage:${snippet('when flag clicked', 'erase all')}`
        })))
};

/** Things that work, but could be better. They only come up when there are no mistakes left. */
const TIPS = {
    exactPlace: ({sprite}) => {
        const exact = {
            motion_xposition: 'x position',
            motion_yposition: 'y position',
            sensing_mousex: 'mouse x',
            sensing_mousey: 'mouse y',
            sensing_timer: 'timer'
        };
        const found = [];
        const slowly = step => stepsInside(step).some(({opcode, block}) => STEPS.indexOf(opcode) !== -1 &&
            ['DX', 'DY', 'STEPS'].some(name => Math.abs(typedIn(sprite, block, name)) === 1));
        const questions = sprite.steps.filter(step => QUESTIONS.indexOf(step.opcode) !== -1 && !slowly(step) &&
            // Somebody who also checks < or > has already thought of this.
            !step.values.some(({opcode}) => opcode === 'operator_gt' || opcode === 'operator_lt'));
        questions.forEach(step => step.values.filter(({opcode}) => opcode === 'operator_equals').forEach(value => {
            const sides = ['OPERAND1', 'OPERAND2'];
            const number = sides.map(name => typedIn(sprite, value, name)).filter(side => side !== null)[0];
            const block = sides.map(name => sprite.blocks.getBlock((value.inputs[name] || {}).block))
                .filter(inside => inside && exact[inside.opcode])[0];
            if (!number || isNaN(number) || !block) return;
            const name = exact[block.opcode];
            found.push({
                step,
                notice: name === 'timer' ?
                    `The timer counts in tiny steps, like 2.98 and 3.01. How often is it *exactly* ${number}?` :
                    `How often is the ${name} *exactly* ${number}? If it changes by 10 each time, could it jump right past?`,
                hint: `It's safer to check if it has gone past ${number}. The "bigger than" and "smaller than" blocks are green, ` +
                    'in **Operators**.',
                fix: `Swap the = block for one of these. Which one fits?${
                    snippet(`<(${name}) > [${number}]>`)}${snippet(`<(${name}) < [${number}]>`)}`
            });
        }));
        return found;
    },

    tooFast: ({sprite}) => sprite.steps.filter(step => step.opcode === 'looks_nextcostume' && isRacing(nearestLoop(step)))
        .map(step => ({
            step: nearestLoop(step),
            notice: 'How many costumes does this show in one second? Can you see each one?',
            hint: 'About 30, which is too fast for your eyes. What could you add to the loop to slow it down?',
            fix: `A short wait helps. Try different numbers:${
                snippet('forever', '  next costume', '  wait (?) seconds', 'end')}`
        })),

    jerky: ({sprite}) => sprite.scripts.filter(({kind, steps}) => kind === 'key' && steps.some(({opcode}) => STEPS.indexOf(opcode) !== -1) &&
        steps.slice(1).every(({opcode}) => STEPS.indexOf(opcode) !== -1 ||
            /^(motion_pointindirection|motion_ifonedgebounce|looks_nextcostume|looks_switchcostumeto)$/.test(opcode)))
        .slice(0, 1).map(({top, steps}) => {
            const key = typedIn(sprite, top, 'KEY_OPTION');
            return {
                step: steps[0],
                wholeScript: true,
                notice: 'Hold the key down and watch closely. Does the sprite stop for a moment before it keeps going?',
                hint: 'Keyboards wait a little before they repeat a key. It gets smoother if your project keeps asking "is the key ' +
                    'down?" by itself, inside a `forever`.',
                fix: `It looks like this. You can put all your keys in the same \`forever\`:${snippet('when flag clicked', 'forever',
                    `  if <key (${inRound(key)} v) pressed?> then`, `    ${sprite.writer.write(steps[1].block)}`, '  end', 'end')}`
            };
        }),

    startPlace: ({sprite}) => {
        const moving = sprite.steps.filter(({opcode, script}) => STEPS.indexOf(opcode) !== -1 &&
            ['loose', 'clone'].indexOf(script.kind) === -1)[0];
        if (!moving || sprite.steps.some(({opcode}) => PLACES.indexOf(opcode) !== -1)) return [];
        return [{
            step: moving,
            notice: `Play two times in a row. Does **${sprite.name}** start in the same place both times?`,
            hint: 'Sprites stay where the last game left them. Which blue block in **Motion** puts a sprite in an exact place?',
            fix: `Drag the sprite to where it should start, look at the numbers under the stage, and use them here:${
                snippet('when flag clicked', 'go to x: (?) y: (?)')}`
        }];
    },

    loose: ({sprite}) => sprite.scripts.filter(({kind, steps}) => kind === 'loose' && steps.length > 1).map(({steps}) => ({
        step: steps[0],
        wholeScript: true,
        notice: 'Are these blocks waiting for something? They have no hat block on top, so nothing starts them.',
        hint: 'If you are saving them for later, that\'s fine! If they should run, they need a yellow block from **Events** on top.',
        fix: 'Snap a hat block like `when flag clicked` on top, or drag them back to the block list to throw them away.'
    }))
};

/** Reasons for things people ask about, like "my sprite disappeared". They look at how things are right now. */
const REASONS = {
    hiddenNow: ({sprite}) => {
        const {target} = sprite;
        if (target.isStage || target.visible) return [];
        return [{
            step: sprite.steps.filter(({opcode}) => opcode === 'looks_hide')[0] || null,
            notice: `**${sprite.name}** is hidden right now. Which block makes a sprite come back?`,
            hint: 'It stays hidden, even in the next game, until a `show` runs. You can find it in **Looks**, with the purple ' +
                'blocks. Click it once to try it!',
            fix: `If it should be there when the game starts, use this:${snippet('when flag clicked', 'show')}`
        }];
    },

    tiny: ({sprite}) => (sprite.target.isStage || sprite.target.size > 8 ? [] : [{
        step: sprite.steps.filter(({opcode}) => /^looks_(changesizeby|setsizeto)$/.test(opcode))[0] || null,
        notice: `**${sprite.name}** is only ${Math.round(sprite.target.size)}% of its normal size. Can you see a tiny dot?`,
        hint: 'A sprite keeps its size from the last game. Which purple block in **Looks** sets the size?',
        fix: `100 is normal:${snippet('when flag clicked', 'set size to (100) %')}`
    }]),

    offStage: ({sprite}) => {
        const {isStage, x, y} = sprite.target;
        if (isStage || (Math.abs(x) < 225 && Math.abs(y) < 165)) return [];
        return [{
            step: null,
            notice: `**${sprite.name}** is at x ${Math.round(x)}, y ${Math.round(y)} right now. Where on the stage is that?`,
            hint: 'That is right at the edge, so you may only see a small piece of it. The middle of the stage is x 0, y 0.',
            fix: `This brings it back to the middle:${snippet('go to x: (0) y: (0)')}`
        }];
    },

    silent: ({sprite}) => (sprite.target.volume > 4 || typeof sprite.target.volume === 'undefined' ? [] : [{
        step: sprite.steps.filter(({opcode}) => /^sound_(changevolumeby|setvolumeto)$/.test(opcode))[0] || null,
        notice: `The volume of **${sprite.name}** is ${Math.round(sprite.target.volume)} right now. How loud is that?`,
        hint: '0 is silent and 100 is full. The block that sets it is pink, in **Sound**.',
        fix: `This makes it loud again:${snippet('set volume to (100) %')}`
    }]),

    movesOnce: ({sprite}) => sprite.steps.filter(step => ONE_TIME[step.script.kind] && !isInLoop(step) &&
        (STEPS.indexOf(step.opcode) !== -1 || /^(motion_turn|looks_nextcostume|looks_change)/.test(step.opcode)))
        .slice(0, 1).map(step => ({
            step,
            notice: `${ONE_TIME[step.script.kind]}, how many times does this block run?`,
            hint: 'Just once, because a script goes from top to bottom and then it is over. Which orange blocks in **Control** ' +
                'run the blocks inside them again and again?',
            fix: `Put it inside a loop. Use \`forever\` to never stop, or \`repeat (10)\` to do it a few times:${
                snippet('repeat (?)', `  ${sprite.writer.write(step.block)}`, 'end')}`
        })),

    stuckLoop: ({sprite}) => sprite.steps.filter(step => step.opcode === 'control_forever' &&
        !stepsInside(step).some(({opcode}) => /^control_(stop|delete_this_clone)$/.test(opcode))).slice(0, 1).map(step => ({
        step,
        notice: 'What would make this loop stop?',
        hint: 'Nothing would! A `forever` only stops when the whole project stops. There is another loop in **Control** that stops ' +
            'when something happens.',
        fix: `It has a pointy slot for a question. What should make yours stop?${
            snippet('repeat until <?>', '  // your blocks stay in here', 'end')}`
    }))
};

const EVERY_RULE = Object.assign({}, RULES, TIPS, REASONS);

// ---- Using the rules ----

const toFinding = (check, {step, wholeScript, notice, hint, fix}) => {
    const {sprite, block} = step || {};
    let blocks = '';
    if (block) {
        blocks = wholeScript ? sprite.writer.writeStack(block.id, '', []).slice(0, 6).join('\n') : sprite.writer.excerpt(block.id);
    }
    return {check, id: `${check}:${block ? block.id : ''}`, blockId: block ? block.id : null, blocks, notice, hint, fix};
};

/**
 * Looks for things to fix or improve in one sprite.
 * @param {object} runtime - the Scratch runtime.
 * @param {?string} [targetId] - the sprite, or null for the one open in the editor.
 * @param {Array.<string>} [checks] - the names of the rules to use. Leave it out for all the mistakes, then the tips.
 * @returns {Array.<object>} what was found, with the most important first.
 */
const checkSprite = (runtime, targetId = null, checks = Object.keys(RULES).concat(Object.keys(TIPS))) => {
    const target = chooseTarget(runtime, targetId);
    const project = readProject(runtime);
    const sprite = project.sprites.filter(other => other.target === target)[0];
    if (!sprite) return [];
    const others = project.sprites.filter(other => other !== sprite && !other.target.isStage);
    const other = others.length ? inRound(nameOf(others[0].target)) : 'edge';

    const found = [];
    checks.forEach(check => EVERY_RULE[check]({sprite, project, other}).forEach(result => {
        const finding = toFinding(check, result);
        finding.isTip = Boolean(TIPS[check]);
        // Two rules can notice the same block. The first one is the more important.
        if (!found.some(({blockId}) => blockId && blockId === finding.blockId)) found.push(finding);
    }));
    return found;
};

/** Something good to say about a sprite, or null. It has to be true, so each one looks for something specific. */
const findPraise = (runtime, targetId = null) => {
    const target = chooseTarget(runtime, targetId);
    const project = readProject(runtime);
    const sprite = project.sprites.filter(other => other.target === target)[0];
    if (!sprite) return null;

    const changed = project.using('data_changevariableby').map(({block}) => variableKey(block));
    const reset = sprite.steps.filter(({opcode, block, script}) => opcode === 'data_setvariableto' && script.kind === 'flag' &&
        changed.indexOf(variableKey(block)) !== -1)[0];
    if (reset) return `You set **${plain(variableName(reset.block))}** at the start of the game. Lots of people forget that!`;
    if (sprite.steps.some(({opcode, script}) => opcode === 'control_delete_this_clone' && script.kind === 'clone')) {
        return 'Your clones delete themselves when they are finished. That keeps the project fast.';
    }
    if (sprite.steps.some(step => senses(step, ['sensing_keypressed']) && isInLoop(step))) {
        return 'You check the keys inside a loop, and that makes moving nice and smooth.';
    }
    const calls = sprite.steps.filter(({opcode}) => opcode === 'procedures_call').map(({block}) => (block.mutation || {}).proccode);
    if (calls.some((name, index) => calls.indexOf(name) !== index)) {
        return 'You made your own block and used it more than once. That saves a lot of building.';
    }
    const message = project.received.filter(name => includes(project.sent, name))[0];
    if (message && sprite.steps.some(({opcode}) => /broadcast/.test(opcode))) {
        return `Your scripts talk to each other with the message "${plain(message)}". That keeps things tidy.`;
    }
    if (sprite.steps.some(step => senses(step, ['operator_random']))) {
        return 'The random number makes your project different every time.';
    }
    if (sprite.steps.some(({opcode, script}) => PLACES.indexOf(opcode) !== -1 && script.kind === 'flag')) {
        return `You put **${sprite.name}** in its place at the start, so every game begins the same way.`;
    }
    return null;
};

/** The names of every rule, for the tests. */
const CHECK_NAMES = Object.keys(EVERY_RULE);

module.exports = {CHECK_NAMES, checkSprite, findPraise, plain};

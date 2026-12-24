/**
 * Describes the open project in words, so the tutor can talk about what the learner has really built.
 * Scripts are written out as block notation, for example:
 *
 *     when flag clicked
 *     forever
 *       move (10) steps
 *     end
 */
const {DETAILS, PLACEHOLDER, isHat} = require('./blocks');

const MAX_MAIN_SCRIPTS = 6000; // characters of scripts for the sprite being looked at
const MAX_OTHER_SCRIPTS = 5000; // characters shared by all the other sprites
const MAX_TEXT = 100; // longest single piece of text or name
const MAX_NAMES = 30; // longest list of costumes, sounds, variables...
const MAX_DEPTH = 60; // blocks nested inside blocks

const MENU_LABELS = {
    _mouse_: 'mouse-pointer',
    _edge_: 'edge',
    _random_: 'random position',
    _myself_: 'myself',
    _stage_: 'Stage'
};
const FIELD_LABELS = {PAN: 'pan left/right', DAYOFWEEK: 'day of week'};
const UPPERCASE_FIELDS = ['EFFECT', 'WHENGREATERTHANMENU', 'CURRENTMENU'];

const tidy = value => {
    const text = String(value === null || typeof value === 'undefined' ? '' : value).replace(/\s+/g, ' ');
    return text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}...` : text;
};
const inSquare = value => tidy(value).replace(/[\\\]]/g, '\\$&');
const inRound = value => tidy(value).replace(/[\\()]/g, '\\$&');

const fieldLabel = (name, value) => {
    if (UPPERCASE_FIELDS.indexOf(name) !== -1) return FIELD_LABELS[value] || String(value).toLowerCase();
    return MENU_LABELS[value] || value;
};

/** Custom blocks keep their input names as a list written out in text. */
const readList = text => {
    try {
        return JSON.parse(text) || [];
    } catch (e) {
        return [];
    }
};

const firstField = block => {
    const name = Object.keys(block.fields || {})[0];
    return name ? {name, value: block.fields[name].value} : null;
};

const listNames = names => {
    if (!names.length) return 'none';
    const shown = names.slice(0, MAX_NAMES).map(tidy).join(', ');
    return names.length > MAX_NAMES ? `${shown} and ${names.length - MAX_NAMES} more` : shown;
};

/** Writes out the blocks of one sprite. */
class ScriptWriter {
    constructor (runtime, target) {
        this.blocks = target.blocks;
        this.extensionBlocks = {};
        (runtime._blockInfo || []).forEach(category => {
            (category.blocks || []).forEach(({info}) => {
                if (info && info.opcode && info.text) {
                    this.extensionBlocks[`${category.id}_${info.opcode}`] = info;
                }
            });
        });
    }

    /** Finds the wording of a block, including blocks from any extension that has been added. */
    detailsOf (opcode) {
        if (DETAILS[opcode]) return DETAILS[opcode];
        const info = this.extensionBlocks[opcode];
        if (!info) return {template: opcode.replace(/_/g, ' '), shape: 'stack'};
        const text = Array.isArray(info.text) ? info.text[0] : info.text;
        const shapes = {reporter: 'reporter', Boolean: 'boolean', hat: 'hat', event: 'hat'};
        return {
            template: String(text).replace(/\[(\w+)\]/g, '{$1 ()}'),
            shape: shapes[info.blockType] || 'stack'
        };
    }

    /** Writes the value sitting in one slot of a block. */
    slot (block, name, example, depth) {
        const field = block.fields && block.fields[name];
        if (field) return `[${inSquare(fieldLabel(name, field.value))} v]`;

        const input = block.inputs && block.inputs[name];
        const inside = input && this.blocks.getBlock(input.block || input.shadow);
        if (!inside) return example[0] === '<' ? '<>' : '()';
        return inside.shadow ? this.typedValue(inside) : this.write(inside, depth + 1);
    }

    /** Writes a value the learner typed or picked from a menu. */
    typedValue (block) {
        const field = firstField(block);
        if (!field) return this.write(block, MAX_DEPTH);
        if (block.opcode === 'text') return `[${inSquare(field.value)}]`;
        if (block.opcode === 'colour_picker') return `[${field.value}]`;
        if (block.opcode === 'note' || block.opcode.indexOf('math_') === 0) return `(${inRound(field.value)})`;
        const label = block.opcode === 'motion_pointtowards_menu' && field.value === '_random_' ?
            'random direction' : fieldLabel(field.name, field.value);
        return `(${inRound(label)} v)`;
    }

    /** Writes a "My Blocks" block, whose words are stored on the block itself. */
    customBlock (block, writeSlot) {
        const mutation = block.mutation || {};
        let index = 0;
        return tidy(mutation.proccode || 'custom block').replace(/%([snb])/g, (match, kind) => writeSlot(kind, index++));
    }

    /** Writes a single block, with everything inside its slots. */
    write (block, depth = 0) {
        if (depth > MAX_DEPTH) return '(...)';
        const {opcode} = block;

        if (opcode === 'procedures_definition') {
            const prototype = this.blocks.getBlock((block.inputs.custom_block || {}).block);
            if (!prototype) return 'define custom block';
            const names = readList((prototype.mutation || {}).argumentnames);
            return `define ${this.customBlock(prototype, (kind, index) => {
                const name = inRound(names[index] || 'input');
                return kind === 'b' ? `<${name}>` : `(${name})`;
            })}`;
        }
        if (opcode === 'procedures_call') {
            const ids = readList((block.mutation || {}).argumentids);
            return this.customBlock(block, (kind, index) => this.slot(block, ids[index], kind === 'b' ? '<>' : '()', depth));
        }
        if (opcode === 'data_variable' || opcode === 'data_listcontents' || opcode === 'argument_reporter_string_number') {
            return `(${inRound(firstField(block).value)})`;
        }
        if (opcode === 'argument_reporter_boolean') return `<${inRound(firstField(block).value)}>`;

        const {template, shape} = this.detailsOf(opcode);
        const text = template.replace(PLACEHOLDER, (match, name, example) => this.slot(block, name, example, depth));
        if (shape === 'reporter') return `(${text})`;
        if (shape === 'boolean') return `<${text}>`;
        return text;
    }

    /** Writes a block with everything inside it, one block per line. */
    writeWhole (block, indent, lines, depth = 0) {
        lines.push(`${indent}${this.write(block)}`);
        const inputs = block.inputs || {};
        const details = DETAILS[block.opcode];
        if ((details && details.wraps) || inputs.SUBSTACK) {
            this.writeInside(inputs.SUBSTACK, indent, lines, depth);
            if (block.opcode === 'control_if_else') {
                lines.push(`${indent}else`);
                this.writeInside(inputs.SUBSTACK2, indent, lines, depth);
            }
            lines.push(`${indent}end`);
        }
        return lines;
    }

    /** Writes a block and everything attached below it. */
    writeStack (blockId, indent, lines, depth = 0) {
        let block = this.blocks.getBlock(blockId);
        while (block) {
            this.writeWhole(block, indent, lines, depth);
            block = block.next ? this.blocks.getBlock(block.next) : null;
        }
        return lines;
    }

    /**
     * Writes one block, with everything inside it but nothing below it.
     * @param {string} blockId - the block.
     * @param {number} [maxLines] - how much to show. The rest turns into a note that says there is more.
     * @returns {string} the block in notation.
     */
    excerpt (blockId, maxLines = 8) {
        const block = this.blocks.getBlock(blockId);
        if (!block) return '';
        const lines = this.writeWhole(block, '', []);
        if (lines.length <= maxLines) return lines.join('\n');
        return lines.slice(0, maxLines - 1).concat('// and more').join('\n');
    }

    writeInside (input, indent, lines, depth) {
        const inner = `${indent}  `;
        if (!input || !input.block) lines.push(`${inner}// empty`);
        else if (depth > MAX_DEPTH) lines.push(`${inner}...`);
        else this.writeStack(input.block, inner, lines, depth + 1);
    }

    startsByItself (block) {
        return isHat(block.opcode) || block.opcode === 'procedures_definition' ||
            this.detailsOf(block.opcode).shape === 'hat';
    }

    /** @returns {Array.<string>} each script of the sprite, ready to read. */
    scripts () {
        return this.blocks.getScripts()
            .map(id => this.blocks.getBlock(id))
            .filter(block => block && !block.shadow)
            .map(block => {
                const lines = this.writeStack(block.id, '', []);
                if (!this.startsByItself(block)) {
                    lines.unshift('// Loose blocks: no hat block on top, so nothing starts them.');
                }
                return lines.join('\n');
            });
    }
}

const nameOf = target => (target.isStage ? 'Stage' : target.getName());

/** @returns {Array.<object>} the stage and sprites, leaving out clones. */
const listTargets = runtime => runtime.targets.filter(target => target.isOriginal);

/**
 * Picks the sprite to talk about.
 * @param {object} runtime - the Scratch runtime.
 * @param {?string} targetId - the chosen sprite, or null for whichever one is open in the editor.
 * @returns {?object} the sprite.
 */
const chooseTarget = (runtime, targetId) => {
    const targets = listTargets(runtime);
    return targets.filter(target => target.id === targetId)[0] ||
        runtime.getEditingTarget() || targets.filter(target => !target.isStage)[0] || targets[0] || null;
};

const variableNames = (target, type) => Object.keys(target.variables || {})
    .map(id => target.variables[id])
    .filter(variable => variable.type === type)
    .map(variable => variable.name);

/** Joins scripts until the space runs out, and says so if any had to be left out. */
const joinScripts = (scripts, room) => {
    let used = 0;
    const kept = [];
    scripts.forEach(script => {
        if (used + script.length > room) return;
        used += script.length;
        kept.push(script);
    });
    const missing = scripts.length - kept.length;
    if (missing) kept.push(`(${missing} more ${missing === 1 ? 'script is' : 'scripts are'} too long to show here)`);
    return kept.join('\n\n');
};

const describeLooks = target => {
    const costumes = target.getCostumes();
    const current = costumes[target.currentCostume];
    const word = target.isStage ? 'Backdrops' : 'Costumes';
    return `${word}: ${listNames(costumes.map(({name}) => name))}${current ? ` (showing "${tidy(current.name)}")` : ''}`;
};

/**
 * Describes the project for the tutor.
 * @param {object} runtime - the Scratch runtime.
 * @param {?string} [targetId] - the sprite the learner picked, or null for the one open in the editor.
 * @returns {string} a plain-text description.
 */
const describeProject = (runtime, targetId = null) => {
    const target = chooseTarget(runtime, targetId);
    if (!target) return 'The project is empty.';

    const targets = listTargets(runtime);
    const stage = targets.filter(({isStage}) => isStage)[0];
    const others = targets.filter(other => other !== target);
    const lines = [`Looking at: ${target.isStage ? 'the Stage' : `the sprite "${tidy(nameOf(target))}"`}`];

    if (!target.isStage) {
        const {x, y, direction, size, visible, rotationStyle} = target;
        lines.push(`Right now: ${visible ? 'showing' : 'hidden'}, x ${Math.round(x)}, y ${Math.round(y)}, ` +
            `direction ${Math.round(direction)}, size ${Math.round(size)}%, rotation style ${rotationStyle}`);
    }
    lines.push(describeLooks(target));
    lines.push(`Sounds: ${listNames(target.getSounds().map(({name}) => name))}`);
    if (stage) {
        lines.push(`Variables for all sprites: ${listNames(variableNames(stage, ''))}`);
        lines.push(`Lists for all sprites: ${listNames(variableNames(stage, 'list'))}`);
    }
    if (!target.isStage) {
        lines.push(`Variables for this sprite only: ${listNames(variableNames(target, ''))}`);
        lines.push(`Lists for this sprite only: ${listNames(variableNames(target, 'list'))}`);
    }

    const scripts = new ScriptWriter(runtime, target).scripts();
    lines.push('', `Scripts in "${tidy(nameOf(target))}":`, scripts.length ?
        joinScripts(scripts, MAX_MAIN_SCRIPTS) : 'none yet');

    let room = MAX_OTHER_SCRIPTS;
    others.forEach(other => {
        const otherScripts = new ScriptWriter(runtime, other).scripts();
        const text = otherScripts.length ? joinScripts(otherScripts, room) : 'no scripts';
        room = Math.max(0, room - text.length);
        lines.push('', `Also in the project, "${tidy(nameOf(other))}":`, text);
    });
    return lines.join('\n');
};

module.exports = {
    ScriptWriter,
    chooseTarget,
    describeProject,
    firstField,
    inRound,
    inSquare,
    listTargets,
    nameOf
};

/**
 * Scratch Tutor: an extension for the Scratch editor that helps people work out their own projects.
 *
 *   panel.js            the tutor's window, which puts all of this together
 *   chat-view.js        messages, buttons and the box to type in
 *   message-view.js     draws replies and Scratch blocks
 *   translator-view.js  the Block Translator
 *   settings-view.js    the age question and the key for the AI chat
 *   safety.js           who can use the AI chat, and what never gets sent
 *
 *   helper.js           the Helper, which works without AI
 *   helper-topics.js    what the Helper knows
 *   block-help.js       what every block does
 *   project-checks.js   finds common mistakes
 *
 *   ai-client.js        talks to the AI service
 *   prompt.js           what the AI is told about how to teach
 *
 *   project-context.js  writes the learner's project out in words
 *   notation.js         reads blocks that are written as text
 *   blocks.js           the wording and colors of every Scratch block
 */
const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');

const {LYNX, TILE} = require('./images');
const TutorPanel = require('./panel');

class ScratchTutor {
    constructor (runtime) {
        this.runtime = runtime;
        this.panel = typeof document === 'undefined' ? null : new TutorPanel(runtime);

        // Somebody who has just added the extension wants the tutor, so open it. When a saved project brings the
        // extension along instead, no sprites have loaded yet, and only the button in the menu bar appears.
        if (this.panel && runtime.targets.length) this.panel.open();
    }

    getInfo () {
        return {
            // Saved projects refer to this id and to the opcodes below, so changing them breaks those projects.
            id: 'scratchAIHelper',
            name: 'Scratch Tutor',
            color1: '#0fbd8c',
            color2: '#0da57a',
            color3: '#0b8e69',
            blockIconURI: LYNX,
            menuIconURI: TILE,
            blocks: [
                {
                    opcode: 'openTutor',
                    blockType: BlockType.COMMAND,
                    text: 'open tutor'
                },
                {
                    opcode: 'openChatPopup',
                    blockType: BlockType.COMMAND,
                    text: 'open tutor for sprite [SpriteIdx]',
                    arguments: {
                        SpriteIdx: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    }
                }
            ]
        };
    }

    /** Opens the tutor, looking at whichever sprite is open in the editor. */
    openTutor () {
        if (this.panel) this.panel.open(null);
    }

    /**
     * Opens the tutor for one sprite.
     * @param {object} args - the block's inputs.
     * @param {number|string} args.SpriteIdx - 1 for the first sprite, 2 for the second, or 0 for the stage.
     */
    openChatPopup ({SpriteIdx}) {
        const target = this.runtime.targets[Math.round(Number(SpriteIdx))];
        if (this.panel) this.panel.open(target && target.isOriginal ? target.id : null);
    }
}

module.exports = ScratchTutor;

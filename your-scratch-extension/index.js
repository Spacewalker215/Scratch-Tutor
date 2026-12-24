/**
 * Scratch AI Tutor: an extension for the Scratch editor that helps kids work out their own projects.
 *
 *   panel.js            the tutor's window: settings, chat and Block Translator
 *   prompt.js           what the tutor is told about how to teach
 *   ai-client.js        talks to the AI service
 *   project-context.js  describes the learner's project in words
 *   notation.js         reads block notation and chat formatting
 *   message-view.js     draws replies and Scratch blocks
 *   blocks.js           the wording and colors of every Scratch block
 */
const ArgumentType = require('../../extension-support/argument-type');
const BlockType = require('../../extension-support/block-type');

const {LYNX, TILE} = require('./images');
const TutorPanel = require('./panel');

class ScratchAITutor {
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
            name: 'Scratch AI Tutor',
            color1: '#0fbd8c',
            color2: '#0da57a',
            color3: '#0b8e69',
            blockIconURI: LYNX,
            menuIconURI: TILE,
            blocks: [
                {
                    opcode: 'openTutor',
                    blockType: BlockType.COMMAND,
                    text: 'open AI tutor'
                },
                {
                    opcode: 'openChatPopup',
                    blockType: BlockType.COMMAND,
                    text: 'open AI tutor for sprite [SpriteIdx]',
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

module.exports = ScratchAITutor;

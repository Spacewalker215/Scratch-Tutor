/**
 * The Block Translator: turns blocks written as text into pictures, and the learner's own blocks into text. It all happens
 * on this page, so it doesn't send anything anywhere.
 */
const {drawScripts, make} = require('./message-view');
const {parseScripts} = require('./notation');

const MAX_TEXT = 8000;
const EXAMPLE = `when flag clicked
forever
  move (10) steps
  if on edge, bounce
end`;

/** True if some of the text isn't a block that Scratch has. */
const hasUnknownBlock = blocks => blocks.some(block => (block.type === 'block' && block.category === 'unknown' &&
    !(block.parts.length === 1 && block.parts[0].text === '?')) ||
    hasUnknownBlock(block.body || []) || hasUnknownBlock(block.otherwise || []));

class TranslatorView {
    /**
     * @param {object} options - where to get blocks from.
     * @param {function(): string} options.getMyBlocks - gives the scripts of the sprite being looked at, as text.
     */
    constructor ({getMyBlocks}) {
        this.text = make('textarea', {
            rows: '6',
            maxlength: MAX_TEXT,
            spellcheck: 'false',
            autocapitalize: 'off',
            'aria-label': 'Blocks as text',
            onInput: () => this.update()
        });
        this.picture = make('div.picture');
        this.hint = make('p.small-print', {hidden: true},
            'Gray means that Scratch doesn\'t have a block like that. Check the spelling and the brackets.');
        this.element = make('div.view.translator', {role: 'tabpanel', 'aria-label': 'Block Translator', hidden: true},
            make('div.translator-text', null,
                make('div.translator-title', null,
                    make('span', null, 'Write blocks here and they turn into a picture.'),
                    make('button.link', {type: 'button', onClick: () => this.open(getMyBlocks())}, 'Use my blocks')),
                this.text,
                this.hint),
            this.picture);
        this.open(EXAMPLE);
    }

    /** Shows some blocks. */
    open (text) {
        this.text.value = text.slice(0, MAX_TEXT);
        this.text.scrollTop = 0;
        this.update();
    }

    update () {
        const text = this.text.value;
        this.picture.textContent = '';
        this.picture.appendChild(drawScripts(text));
        this.hint.hidden = !parseScripts(text).some(hasUnknownBlock);
    }

    focus () {
        this.text.focus();
    }
}

module.exports = TranslatorView;

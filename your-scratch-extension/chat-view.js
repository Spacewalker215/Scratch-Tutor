/**
 * The conversation part of the panel: the messages, the buttons under them, and the box to type in. The Helper and the
 * AI chat each have one.
 */
const {LYNX} = require('./images');
const {make, makeIcon} = require('./message-view');

const MAX_QUESTION = 2000;

const SEND = 'M12 19V5M5.5 11.5L12 5l6.5 6.5';
const STOP = 'M7 7h10v10H7z';

/** The lynx, on its round blue background. */
const makeFace = () => make('img.face', {src: LYNX, alt: '', draggable: 'false'});

class ChatView {
    /**
     * @param {object} options - how this conversation works.
     * @param {string} options.label - its name, for screen readers.
     * @param {string} options.placeholder - what to show in the empty box.
     * @param {string} options.smallPrint - a line under the box.
     * @param {function(string)} options.onAsk - called with what the learner typed.
     */
    constructor ({label, placeholder, smallPrint, onAsk}) {
        this.onAsk = onAsk;
        this.stop = null; // while an answer is being written, the function that stops it
        this.messages = make('div.messages', {tabindex: '0', role: 'group', 'aria-label': label});
        this.turn = this.messages;
        this.box = make('textarea', {
            rows: '1',
            maxlength: MAX_QUESTION,
            placeholder,
            'aria-label': 'Your question',
            onInput: () => this.update(),
            onKeydown: event => {
                // Enter also confirms a word in Japanese, Chinese and Korean keyboards. Leave that alone.
                if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
                event.preventDefault();
                if (!this.stop) this.send();
            }
        });
        this.button = make('button.send', {type: 'button', onClick: () => (this.stop ? this.stop() : this.send())});
        this.announcer = make('div.for-screen-readers', {'aria-live': 'polite'});
        this.element = make('div.view', {role: 'tabpanel', 'aria-label': label},
            this.messages,
            make('div.composer', null,
                make('div.box', null, this.box, this.button),
                make('p.small-print', null, smallPrint)),
            this.announcer);
        this.update();
    }

    /** True once somebody has asked something. */
    get hasStarted () {
        return this.turn !== this.messages;
    }

    send () {
        const text = this.box.value.trim();
        if (text) this.onAsk(text);
    }

    focus () {
        this.box.focus();
    }

    clear () {
        this.messages.textContent = '';
        this.turn = this.messages;
        this.choices = null;
        this.box.value = '';
        this.update();
    }

    /** Shows that an answer is on its way, with a button that calls `stop`. Null means that it is finished. */
    setBusy (stop) {
        this.stop = stop;
        this.update();
    }

    /** Makes the box as tall as the text in it, and picks the right button. */
    update () {
        const {box, button} = this;
        box.style.height = '30px';
        if (box.scrollHeight > 32) box.style.height = `${Math.min(box.scrollHeight, 120)}px`;
        const label = this.stop ? 'Stop' : 'Send';
        if (button.title !== label) {
            button.title = label;
            button.setAttribute('aria-label', label);
            button.textContent = '';
            button.appendChild(this.stop ? makeIcon(STOP, '0 0 24 24', 'currentColor') : makeIcon(SEND));
        }
        button.disabled = !this.stop && !box.value.trim();
    }

    /**
     * Starts a question and answer. The question moves to the top with room for the answer below it, so the answer can be
     * read from its beginning while the rest is still arriving.
     * @param {string} question - what the learner asked.
     * @returns {HTMLElement} the empty bubble for the answer.
     */
    startTurn (question) {
        this.removeChoices();
        if (this.hasStarted) this.turn.style.minHeight = '';
        this.turn = make('div.turn');
        this.messages.appendChild(this.turn);
        this.addMessage('learner').textContent = question;
        const bubble = this.addMessage('tutor');
        this.turn.style.minHeight = `${this.messages.clientHeight - 24}px`;
        this.messages.scrollTop = this.turn.offsetTop - this.messages.offsetTop - 12;
        this.box.value = '';
        this.update();
        return bubble;
    }

    addMessage (from) {
        const bubble = make('div.bubble');
        this.turn.appendChild(make(`div.message.from-${from}`, null, from === 'tutor' ? makeFace() : null, bubble));
        return bubble;
    }

    /**
     * Shows buttons under the last message.
     * @param {Array.<string>} labels - what they say.
     * @param {function(string, number)} onPick - called with the label and position of the one that was picked.
     */
    addChoices (labels, onPick) {
        this.removeChoices();
        if (!labels.length) return;
        this.choices = make('div.choices', null, labels.map((label, index) =>
            make('button.choice', {type: 'button', onClick: () => onPick(label, index)}, label)));
        this.turn.appendChild(this.choices);
    }

    removeChoices () {
        if (this.choices) this.choices.remove();
        this.choices = null;
    }

    /** Reads an answer out loud for people who use a screen reader. */
    announce (text) {
        this.announcer.textContent = text;
    }
}

module.exports = {ChatView, makeFace};

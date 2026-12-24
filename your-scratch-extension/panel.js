/**
 * The tutor's window inside the Scratch editor: a button in the menu bar and a panel with the settings, the chat and
 * the Block Translator.
 */
const {OPENAI_MODEL, PROVIDERS, askTutor, checkSettings} = require('./ai-client');
const {LYNX} = require('./images');
const {drawMessage, make, makeIcon} = require('./message-view');
const {chooseTarget, describeProject, listTargets, nameOf} = require('./project-context');
const {buildMessages} = require('./prompt');
const styles = require('./styles');

const HOST_ID = 'scratch-ai-tutor';
const TRANSLATOR = 'https://scratchblocks.github.io/#?style=scratch3&script=';
const MAX_QUESTION = 2000;
const MIN_WIDTH = 300;
const MIN_HEIGHT = 340;
const MENU_BAR = 48; // height of Scratch's menu bar, which should always stay reachable

const ICONS = {
    settings: 'M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5v5M8.5 14.5v5',
    minimize: 'M6 9l6 6 6-6',
    send: 'M12 19V5M5.5 11.5L12 5l6.5 6.5',
    stop: 'M7 7h10v10H7z'
};

const makeFace = () => make('img.face', {src: LYNX, alt: '', draggable: 'false'});

const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

class TutorPanel {
    /**
     * @param {object} runtime - the Scratch runtime, used to read the project.
     */
    constructor (runtime) {
        this.runtime = runtime;
        this.settings = null; // holds the API key, in memory only: closing or reloading the page forgets it
        this.history = [];
        this.targetId = null; // null follows whichever sprite is open in the editor
        this.reply = null; // the reply being written, if there is one
        this.frame = null; // where the panel is on the screen

        const old = document.getElementById(HOST_ID);
        if (old) old.remove();
        this.host = make('div', {id: HOST_ID});
        this.root = this.host.attachShadow({mode: 'open'});
        this.root.appendChild(make('style', null, styles));
        this.build();
        document.body.appendChild(this.host);
        this.keepKeysToOurselves();
        window.addEventListener('resize', () => this.place(this.frame));
    }

    // ---- Building the page ----

    build () {
        this.launcher = make('button.launcher', {
            type: 'button',
            'aria-expanded': 'false',
            onClick: () => this.toggle()
        }, makeFace(), 'AI Tutor');

        this.spriteMenu = make('select', {
            'aria-label': 'Sprite the tutor looks at',
            onChange: () => {
                this.targetId = this.spriteMenu.value || null;
            }
        });
        // The list of sprites can change at any time, so bring it up to date just before it opens.
        ['pointerdown', 'focus'].forEach(event => {
            this.spriteMenu.addEventListener(event, () => this.refreshSprites());
        });

        this.restartButton = make('button.link.new-chat', {
            type: 'button',
            onClick: () => {
                this.restart();
                this.question.focus();
            }
        }, 'New chat');
        this.settingsButton = this.makeIconButton('settings', 'Settings', () => this.showSettings());
        const header = make('div.header', null,
            makeFace(),
            make('div.title', null,
                make('strong', null, 'Scratch AI Tutor'),
                make('label.looking', null, 'Looking at', this.spriteMenu)),
            this.settingsButton,
            this.makeIconButton('minimize', 'Hide the tutor', () => this.close()));

        this.chatTab = this.makeTab('Chat', () => this.showTab('chat'));
        this.blocksTab = this.makeTab('Block Translator', () => this.showTab('blocks'));
        this.tabs = make('div.tabs', null,
            make('div', {role: 'tablist'}, this.chatTab, this.blocksTab), this.restartButton);

        this.messages = make('div.messages', {tabindex: '0', role: 'group', 'aria-label': 'Chat with the tutor'});
        this.question = make('textarea', {
            rows: '1',
            maxlength: MAX_QUESTION,
            placeholder: 'Ask about your project...',
            'aria-label': 'Your question',
            onInput: () => this.updateComposer(),
            onKeydown: event => {
                // Enter also confirms a word in Japanese, Chinese and Korean keyboards. Leave that alone.
                if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
                event.preventDefault();
                if (!this.reply) this.ask(this.question.value);
            }
        });
        this.sendButton = make('button.send', {
            type: 'button',
            onClick: () => (this.reply ? this.reply.stop() : this.ask(this.question.value))
        });
        this.chatView = make('div.view', {role: 'tabpanel', 'aria-label': 'Chat'},
            this.messages,
            make('div.composer', null,
                make('div.box', null, this.question, this.sendButton),
                make('p.small-print', null,
                    'I\'m an AI, so I can be wrong. Don\'t share your real name, school or address.')));
        this.blocksView = make('div.view', {role: 'tabpanel', 'aria-label': 'Block Translator', hidden: true});
        this.settingsView = make('div.settings', {hidden: true});
        this.announcer = make('div.for-screen-readers', {'aria-live': 'polite'});

        const edges = [['left', 'edge-left'], ['top', 'edge-top'], ['corner', 'edge-corner']]
            .map(([side, name]) => {
                const edge = make(`div.edge.${name}`);
                this.makeDraggable(edge, side);
                return edge;
            });
        this.makeDraggable(header, 'move');

        this.panel = make('section.panel', {hidden: true, role: 'dialog', 'aria-label': 'Scratch AI Tutor'},
            edges, header, this.tabs, this.chatView, this.blocksView, this.settingsView, this.announcer);
        this.root.appendChild(this.launcher);
        this.root.appendChild(this.panel);

        this.updateComposer();
        this.restart();
        this.showSettings();
    }

    makeIconButton (icon, label, onClick) {
        return make('button.icon-button', {type: 'button', title: label, 'aria-label': label, onClick},
            makeIcon(ICONS[icon]));
    }

    makeTab (label, onClick) {
        return make('button.tab', {type: 'button', role: 'tab', 'aria-selected': 'false', onClick}, label);
    }

    /**
     * The editor has its own keyboard shortcuts. Without this, pressing Backspace in the chat would delete the
     * selected block.
     */
    keepKeysToOurselves () {
        this.host.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !event.isComposing) this.close();
            event.stopPropagation();
        });
        this.host.addEventListener('keypress', event => event.stopPropagation());
        // Clicking back on the stage hands the keyboard back to the project.
        document.addEventListener('pointerdown', event => {
            const focused = this.root.activeElement;
            if (focused && event.composedPath().indexOf(this.host) === -1) focused.blur();
        }, true);
    }

    // ---- Opening, closing and moving ----

    get isOpen () {
        return !this.panel.hidden;
    }

    /**
     * Shows the panel.
     * @param {?string} [targetId] - a sprite to look at. Leave it out to keep the current choice.
     */
    open (targetId) {
        if (typeof targetId !== 'undefined') this.targetId = targetId;
        this.refreshSprites();
        if (this.isOpen) return;
        this.panel.hidden = false;
        this.launcher.setAttribute('aria-expanded', 'true');
        this.place(this.frame);
        this.focusFirstField();
    }

    close () {
        this.panel.hidden = true;
        this.launcher.setAttribute('aria-expanded', 'false');
    }

    toggle () {
        if (this.isOpen) this.close();
        else this.open();
    }

    focusFirstField () {
        const field = this.settingsView.hidden ? this.question : this.settingsView.querySelector('.secret');
        if (field) field.focus();
    }

    /** Puts the panel somewhere it fits on the screen, starting in the bottom right corner. */
    place (frame) {
        const {innerWidth, innerHeight} = window;
        const width = clamp(frame ? frame.width : 390, MIN_WIDTH, innerWidth - 8);
        const height = clamp(frame ? frame.height : innerHeight * 0.76, MIN_HEIGHT, innerHeight - MENU_BAR - 8);
        const left = clamp(frame ? frame.left : innerWidth - width - 12, 4, innerWidth - width - 4);
        const top = clamp(frame ? frame.top : innerHeight - height - 12, MENU_BAR + 4, innerHeight - height - 4);
        Object.assign(this.panel.style, {
            width: `${width}px`,
            height: `${height}px`,
            left: `${left}px`,
            top: `${top}px`
        });
        if (frame) this.frame = {width, height, left, top};
    }

    /** Lets a part of the panel be dragged, either to move the panel or to resize it from one side. */
    makeDraggable (handle, action) {
        handle.addEventListener('pointerdown', start => {
            if (start.button !== 0 || start.target.closest('button, label')) return;
            start.preventDefault();
            handle.setPointerCapture(start.pointerId);
            const {left, top, width, height} = this.panel.getBoundingClientRect();
            const drag = event => {
                const dx = event.clientX - start.clientX;
                const dy = event.clientY - start.clientY;
                if (action === 'move') {
                    this.place({left: left + dx, top: top + dy, width, height});
                    return;
                }
                const newWidth = action === 'top' ? width : clamp(width - dx, MIN_WIDTH, left + width - 4);
                const newHeight = action === 'left' ? height : clamp(height - dy, MIN_HEIGHT, top + height - MENU_BAR - 4);
                this.place({
                    left: left + width - newWidth,
                    top: top + height - newHeight,
                    width: newWidth,
                    height: newHeight
                });
            };
            const drop = () => {
                handle.removeEventListener('pointermove', drag);
                handle.removeEventListener('pointerup', drop);
                handle.removeEventListener('pointercancel', drop);
            };
            handle.addEventListener('pointermove', drag);
            handle.addEventListener('pointerup', drop);
            handle.addEventListener('pointercancel', drop);
        });
    }

    showTab (tab) {
        const isChat = tab === 'chat';
        this.settingsView.hidden = true;
        this.tabs.hidden = false;
        this.chatView.hidden = !isChat;
        this.blocksView.hidden = isChat;
        this.chatTab.setAttribute('aria-selected', String(isChat));
        this.blocksTab.setAttribute('aria-selected', String(!isChat));
        this.restartButton.hidden = !isChat;
        this.settingsButton.hidden = false;
        // The translator is another website, so it is only loaded once somebody wants it.
        if (!isChat && !this.blocksView.firstChild) this.openTranslator('when flag clicked\nsay [Hello!]');
        if (isChat) this.question.focus();
    }

    openTranslator (code) {
        this.blocksView.textContent = '';
        this.blocksView.appendChild(make('iframe', {
            src: TRANSLATOR + encodeURIComponent(code),
            title: 'Block Translator',
            sandbox: 'allow-scripts allow-same-origin allow-popups allow-downloads',
            referrerpolicy: 'no-referrer'
        }));
    }

    refreshSprites () {
        const editing = chooseTarget(this.runtime, null);
        const targets = listTargets(this.runtime);
        if (!targets.some(target => target.id === this.targetId)) this.targetId = null;
        this.spriteMenu.textContent = '';
        this.spriteMenu.appendChild(make('option', {value: ''},
            editing ? `${nameOf(editing)} (open now)` : 'the open sprite'));
        targets.forEach(target => {
            this.spriteMenu.appendChild(make('option', {value: target.id}, nameOf(target)));
        });
        this.spriteMenu.value = this.targetId || '';
    }

    // ---- Settings ----

    showSettings () {
        if (this.reply) this.reply.stop();
        const saved = this.settings || {provider: 'openai', key: '', url: '', model: ''};
        const isCustom = () => custom.checked;
        const openai = make('input', {type: 'radio', name: 'provider', onChange: () => update()});
        const custom = make('input', {type: 'radio', name: 'provider', onChange: () => update()});
        const field = (label, props, hint) => {
            // Not a password box on purpose: browsers offer to save those, which is risky on a shared computer.
            const input = make(props.secret ? 'input.secret' : 'input', Object.assign({
                type: 'text',
                autocomplete: 'off',
                autocapitalize: 'off',
                spellcheck: 'false'
            }, props, {secret: null}));
            const row = make('div.field', null, make('label', null, label, input), hint ? make('small', null, hint) : null);
            return {input, row};
        };

        const key = field('API key', {secret: true, placeholder: 'Paste it here'});
        const url = field('Web address', {placeholder: 'https://openrouter.ai/api/v1'},
            'Works with any service that uses OpenAI\'s chat format, like OpenRouter or Groq.');
        const model = field('Model', {});
        const keyLink = make('small', null, 'Get one from ',
            make('a', {
                href: 'https://platform.openai.com/api-keys',
                target: '_blank',
                rel: 'noopener noreferrer'
            }, 'platform.openai.com/api-keys'));
        key.row.appendChild(keyLink);
        const wrong = make('p.wrong', {role: 'alert', hidden: true});
        // Most people never need to pick a model, so it stays out of the way until asked for.
        let showModel = Boolean(saved.model) && saved.model !== OPENAI_MODEL;
        const modelButton = make('button.link', {
            type: 'button',
            onClick: () => {
                showModel = true;
                update();
                model.input.focus();
            }
        }, 'Change the AI model');

        const update = () => {
            url.row.hidden = !isCustom();
            keyLink.hidden = isCustom();
            model.row.hidden = !isCustom() && !showModel;
            modelButton.hidden = !model.row.hidden;
            model.input.placeholder = isCustom() ? 'The model\'s name' : OPENAI_MODEL;
        };
        const save = () => {
            try {
                this.settings = checkSettings({
                    provider: isCustom() ? 'custom' : 'openai',
                    key: key.input.value,
                    url: url.input.value,
                    model: model.input.value
                });
            } catch (error) {
                wrong.textContent = error.message;
                wrong.hidden = false;
                return;
            }
            this.settingsView.textContent = '';
            if (!this.history.length) this.restart();
            this.showTab('chat');
        };

        openai.checked = saved.provider !== 'custom';
        custom.checked = !openai.checked;
        key.input.value = saved.key;
        if (custom.checked) url.input.value = saved.url;
        if (saved.model !== OPENAI_MODEL) model.input.value = saved.model;
        [key, url, model].forEach(({input}) => input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.isComposing) save();
        }));
        update();

        this.settingsView.textContent = '';
        [
            make('h2', null, this.settings ? 'Settings' : 'Hi! Let\'s get set up'),
            make('p', null, 'Ask a grown-up to help with this part.'),
            make('fieldset', null,
                make('legend', null, 'AI service'),
                make('div.switch', null,
                    make('label', null, openai, make('span', null, PROVIDERS.openai.name)),
                    make('label', null, custom, make('span', null, PROVIDERS.custom.name)))),
            url.row, key.row, model.row, wrong,
            make('div.actions', null,
                make('button.primary', {type: 'button', onClick: save}, this.settings ? 'Save' : 'Start chatting'),
                this.settings ? make('button.secondary', {type: 'button', onClick: () => this.forgetKey()}, 'Forget key') :
                    null),
            modelButton,
            make('div.good-to-know', null,
                make('strong', null, 'Good to know'),
                make('ul', null,
                    make('li', null, 'The tutor is an AI, not a person. It can make mistakes.'),
                    make('li', null, 'Questions and the project\'s blocks and names are sent to the AI service you pick, ' +
                        'so leave out private things like full names and addresses.'),
                    make('li', null, 'The key is only kept while this page is open.')))
        ].forEach(part => this.settingsView.appendChild(part));

        this.chatView.hidden = true;
        this.blocksView.hidden = true;
        this.tabs.hidden = !this.settings;
        this.chatTab.setAttribute('aria-selected', 'false');
        this.blocksTab.setAttribute('aria-selected', 'false');
        this.restartButton.hidden = true;
        this.settingsButton.hidden = true;
        this.settingsView.hidden = false;
        if (this.isOpen) this.focusFirstField();
    }

    forgetKey () {
        this.settings = null;
        this.restart();
        this.showSettings();
    }

    // ---- Chatting ----

    restart () {
        if (this.reply) this.reply.stop();
        this.history = [];
        this.messages.textContent = '';
        this.turn = this.messages;
        const bubble = this.addMessage('tutor');
        drawMessage(bubble, 'Hi! I\'m your Scratch tutor. I can see your blocks, so ask me anything about your ' +
            'project. I\'ll help you work it out!');
        const target = chooseTarget(this.runtime, this.targetId);
        const hasScripts = target && target.blocks.getScripts().length > 0;
        this.addChoices(hasScripts ?
            ['What do my blocks do?', 'Help me find a bug', 'What could I add next?'] :
            ['Give me an idea for a project', 'How do I make my sprite move?', 'What is a hat block?']);
    }

    /**
     * Starts a question and answer. The question moves to the top with room for the answer below it, so the answer
     * can be read from its beginning while the rest is still arriving.
     */
    startTurn (question) {
        this.removeChoices();
        if (this.turn !== this.messages) this.turn.style.minHeight = '';
        this.turn = make('div.turn');
        this.messages.appendChild(this.turn);
        this.addMessage('learner').textContent = question;
        const bubble = this.addMessage('tutor');
        this.turn.style.minHeight = `${this.messages.clientHeight - 24}px`;
        this.messages.scrollTop = this.turn.offsetTop - this.messages.offsetTop - 12;
        return bubble;
    }

    addMessage (from) {
        const bubble = make('div.bubble');
        this.turn.appendChild(make(`div.message.from-${from}`, null, from === 'tutor' ? makeFace() : null, bubble));
        return bubble;
    }

    /** Shows buttons under the last message. Picking one asks that question, unless told to do something else. */
    addChoices (labels, onPick = label => this.ask(label)) {
        this.removeChoices();
        if (!labels.length) return;
        this.choices = make('div.choices', null, labels.map(label =>
            make('button.choice', {type: 'button', onClick: () => onPick(label)}, label)));
        this.turn.appendChild(this.choices);
    }

    removeChoices () {
        if (this.choices) this.choices.remove();
        this.choices = null;
    }

    updateComposer () {
        const {question, sendButton} = this;
        question.style.height = '30px';
        if (question.scrollHeight > 32) question.style.height = `${Math.min(question.scrollHeight, 120)}px`;
        const label = this.reply ? 'Stop' : 'Send';
        if (sendButton.title !== label) {
            sendButton.title = label;
            sendButton.setAttribute('aria-label', label);
            sendButton.textContent = '';
            sendButton.appendChild(this.reply ? makeIcon(ICONS.stop, '0 0 24 24', 'currentColor') : makeIcon(ICONS.send));
        }
        sendButton.disabled = !this.reply && !question.value.trim();
    }

    describe () {
        try {
            return describeProject(this.runtime, this.targetId);
        } catch (error) {
            // A damaged project shouldn't stop the learner from asking for help.
            console.warn('Scratch AI Tutor could not read the project:', error); // eslint-disable-line no-console
            return 'The project could not be read. Ask the learner to describe their blocks.';
        }
    }

    /**
     * Asks the tutor a question and shows the answer as it arrives.
     * @param {string} text - the question.
     * @returns {?Promise} settles once the answer is finished.
     */
    ask (text) {
        const question = text.trim().slice(0, MAX_QUESTION);
        if (!question || this.reply) return null;
        if (!this.settings) {
            this.showSettings();
            return null;
        }

        const bubble = this.startTurn(question);
        bubble.appendChild(make('div.thinking', {role: 'img', 'aria-label': 'Thinking'}, make('i'), make('i'), make('i')));
        this.question.value = '';

        const controller = new AbortController();
        const reply = {stop: () => controller.abort()};
        this.reply = reply;
        this.updateComposer();

        // Redraw at most once per frame, however quickly the text arrives.
        let latest = '';
        let drawing = 0;
        const draw = unfinished => {
            drawing = 0;
            return drawMessage(bubble, latest, {
                unfinished,
                onOpenSnippet: code => {
                    this.openTranslator(code);
                    this.showTab('blocks');
                }
            });
        };
        const finish = () => {
            cancelAnimationFrame(drawing);
            if (this.reply === reply) this.reply = null;
            this.updateComposer();
        };

        const {history} = this;
        return askTutor({
            settings: this.settings,
            messages: buildMessages({
                question,
                project: this.describe(),
                history,
                promptRole: this.settings.promptRole
            }),
            signal: controller.signal,
            onText: soFar => {
                latest = soFar;
                if (!drawing) drawing = requestAnimationFrame(() => draw(true));
            }
        }).then(({text: answer, stopped}) => {
            finish();
            latest = answer;
            const suggestions = draw(false);
            if (stopped) bubble.appendChild(make('p.stopped', null, answer ? 'Stopped.' : 'Stopped before I could answer.'));
            if (answer) {
                history.push({role: 'user', content: question}, {role: 'assistant', content: answer});
                this.announcer.textContent = bubble.textContent;
            }
            // The chat may have been restarted while this was finishing.
            if (history === this.history && !stopped) this.addChoices(suggestions);
        }, error => {
            finish();
            bubble.parentNode.classList.add('problem');
            bubble.textContent = '';
            bubble.appendChild(make('p', {role: 'alert'}, error.message));
            if (error.detail) bubble.appendChild(make('p.detail', null, `For grown-ups: ${error.detail}`));
            if (history === this.history) {
                this.addChoices(['Try again', 'Open settings'], label => {
                    if (label === 'Try again') this.ask(question);
                    else this.showSettings();
                });
            }
        });
    }
}

module.exports = TutorPanel;

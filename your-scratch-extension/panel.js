/**
 * The tutor's window inside the Scratch editor: a button in the menu bar, and a panel with three tabs. The Helper is always
 * there and uses no AI. The Block Translator is too. The AI chat only shows up once somebody has turned it on.
 */
const {askTutor} = require('./ai-client');
const {ChatView, makeFace} = require('./chat-view');
const {Helper} = require('./helper');
const {drawMessage, make, makeIcon} = require('./message-view');
const {ScriptWriter, chooseTarget, describeProject, listTargets, nameOf} = require('./project-context');
const {buildMessages} = require('./prompt');
const {SUPPORT_MESSAGE, hidePrivateDetails, isAiChatLocked, needsGrownUp, saysTooYoung, lockAiChat} = require('./safety');
const SettingsView = require('./settings-view');
const styles = require('./styles');
const TranslatorView = require('./translator-view');

const HOST_ID = 'scratch-tutor';
const MIN_WIDTH = 300;
const MIN_HEIGHT = 340;
const MENU_BAR = 48; // height of Scratch's menu bar, which should always stay reachable

const ICONS = {
    settings: 'M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5v5M8.5 14.5v5',
    minimize: 'M6 9l6 6 6-6'
};

const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

/** A damaged project shouldn't stop anybody from getting help. */
const tryToRead = (read, otherwise) => {
    try {
        return read();
    } catch (error) {
        console.warn('Scratch Tutor could not read the project:', error); // eslint-disable-line no-console
        return otherwise;
    }
};

class TutorPanel {
    /**
     * @param {object} runtime - the Scratch runtime, used to read the project.
     */
    constructor (runtime) {
        this.runtime = runtime;
        this.targetId = null; // the sprite to look at. Null follows whichever one is open in the editor
        this.helper = new Helper(runtime, () => this.targetId);
        this.settings = null; // for the AI chat. Holds the key, in memory only: reloading the page forgets it
        this.history = []; // what has been said in the AI chat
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
        }, makeFace(), 'Tutor');

        this.spriteMenu = make('select', {
            'aria-label': 'Sprite to look at',
            onChange: () => {
                this.targetId = this.spriteMenu.value || null;
            }
        });
        // The list of sprites can change at any time, so bring it up to date just before it opens.
        ['pointerdown', 'focus'].forEach(event => {
            this.spriteMenu.addEventListener(event, () => this.refreshSprites());
        });
        this.settingsButton = this.makeIconButton('settings', 'Settings', () => this.showSettings());
        const header = make('div.header', null,
            makeFace(),
            make('div.title', null,
                make('strong', null, 'Scratch Tutor'),
                make('label.looking', null, 'Looking at', this.spriteMenu)),
            this.settingsButton,
            this.makeIconButton('minimize', 'Hide the tutor', () => this.close()));

        this.helperView = new ChatView({
            label: 'Helper',
            placeholder: 'Ask about Scratch...',
            smallPrint: 'The Helper isn\'t an AI. It runs on your computer and doesn\'t send anything.',
            onAsk: text => this.askHelper(text)
        });
        this.aiView = new ChatView({
            label: 'AI chat',
            placeholder: 'Ask about your project...',
            smallPrint: 'I\'m an AI, so I can be wrong. Don\'t share your real name, school or address.',
            onAsk: text => this.askAi(text)
        });
        this.translator = new TranslatorView({getMyBlocks: () => this.writeBlocks()});
        this.settingsView = new SettingsView({
            onSave: settings => this.turnOnAi(settings),
            onHelper: () => this.showTab('helper'),
            onTurnOff: () => this.turnOffAi()
        });

        this.tabs = {
            helper: {label: 'Helper', view: this.helperView},
            ai: {label: 'AI chat', view: this.aiView},
            blocks: {label: 'Block Translator', view: this.translator}
        };
        Object.keys(this.tabs).forEach(name => {
            const tab = this.tabs[name];
            tab.button = make('button.tab', {
                type: 'button',
                role: 'tab',
                'aria-selected': 'false',
                onClick: () => this.showTab(name)
            }, tab.label);
        });
        const eachTab = part => Object.keys(this.tabs).map(name => part(this.tabs[name]));
        this.restartButton = make('button.link.new-chat', {
            type: 'button',
            onClick: () => {
                if (this.tab === 'ai') this.restartAi();
                else this.restartHelper();
                this.tabs[this.tab].view.focus();
            }
        }, 'New chat');

        const edges = [['left', 'edge-left'], ['top', 'edge-top'], ['corner', 'edge-corner']]
            .map(([side, name]) => {
                const edge = make(`div.edge.${name}`);
                this.makeDraggable(edge, side);
                return edge;
            });
        this.makeDraggable(header, 'move');

        this.panel = make('section.panel', {hidden: true, role: 'dialog', 'aria-label': 'Scratch Tutor'},
            edges, header,
            make('div.tabs', null, make('div', {role: 'tablist'}, eachTab(({button}) => button)), this.restartButton),
            eachTab(({view}) => view.element),
            this.settingsView.element);
        this.root.appendChild(this.launcher);
        this.root.appendChild(this.panel);

        this.restartHelper();
        this.showTab('helper');
    }

    makeIconButton (icon, label, onClick) {
        return make('button.icon-button', {type: 'button', title: label, 'aria-label': label, onClick},
            makeIcon(ICONS[icon]));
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
        // The project may have been loaded since the last hello.
        if (!this.helperView.hasStarted) this.restartHelper();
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
        // On a tablet this would bring up the keyboard and cover half of the screen.
        if (!this.isOpen || window.matchMedia('(pointer: coarse)').matches) return;
        if (this.settingsView.element.hidden) this.tabs[this.tab].view.focus();
        else this.settingsView.focus();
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

    /** Shows one of the tabs. */
    showTab (name) {
        this.tab = name;
        Object.keys(this.tabs).forEach(other => {
            const {button, view} = this.tabs[other];
            view.element.hidden = other !== name;
            button.setAttribute('aria-selected', String(other === name));
        });
        this.tabs.ai.button.hidden = !this.settings;
        this.restartButton.hidden = name === 'blocks';
        this.settingsView.element.hidden = true;
        this.settingsButton.hidden = isAiChatLocked();
        this.focusFirstField();
    }

    showSettings () {
        if (isAiChatLocked()) return;
        if (this.aiView.stop) this.aiView.stop();
        this.settingsView.show(this.settings);
        Object.keys(this.tabs).forEach(name => {
            this.tabs[name].view.element.hidden = true;
            this.tabs[name].button.setAttribute('aria-selected', 'false');
        });
        this.restartButton.hidden = true;
        this.settingsButton.hidden = true;
        this.settingsView.element.hidden = false;
        this.focusFirstField();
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

    /** Draws an answer. Its blocks can be opened in the Block Translator. */
    draw (bubble, text, unfinished = false) {
        return drawMessage(bubble, text, {
            unfinished,
            onOpenSnippet: code => {
                this.translator.open(code);
                this.showTab('blocks');
            }
        });
    }

    /** Writes out the scripts of the sprite being looked at, for the Block Translator. */
    writeBlocks () {
        return tryToRead(() => {
            const target = chooseTarget(this.runtime, this.targetId);
            const scripts = target ? new ScriptWriter(this.runtime, target).scripts() : [];
            return scripts.join('\n\n') || '// This sprite doesn\'t have any blocks yet.';
        }, '// The blocks could not be read.');
    }

    // ---- The Helper ----

    restartHelper () {
        this.helper.restart();
        this.helperView.clear();
        this.showAnswer(this.helperView.addMessage('tutor'), () => this.helper.greeting());
    }

    /**
     * Asks the Helper something.
     * @param {string} question - what was typed, or the button that was pressed.
     * @param {function(): object} [getAnswer] - gives the answer, if a button already knows it.
     */
    askHelper (question, getAnswer = () => this.helper.answer(question)) {
        const bubble = this.helperView.startTurn(question);
        this.showAnswer(bubble, getAnswer);
        this.helperView.announce(bubble.textContent);
    }

    showAnswer (bubble, getAnswer) {
        const {text, choices} = tryToRead(getAnswer, {
            text: 'I had trouble reading your project just now. Try again, or ask me something else.',
            choices: [{label: 'Start again', next: () => this.helper.greeting()}]
        });
        this.draw(bubble, text);
        this.helperView.addChoices(choices.map(({label}) => label), (label, index) => this.askHelper(label, choices[index].next));
    }

    // ---- The AI chat ----

    turnOnAi (settings) {
        this.settings = settings;
        if (!this.history.length) this.restartAi();
        this.showTab('ai');
    }

    /** Turns the AI chat off, and forgets the key and everything that was said. */
    turnOffAi () {
        this.settings = null;
        this.restartAi();
        this.showTab('helper');
    }

    restartAi () {
        if (this.aiView.stop) this.aiView.stop();
        this.history = [];
        this.aiView.clear();
        this.draw(this.aiView.addMessage('tutor'), 'Hi! I\'m an AI tutor. I can see your blocks, so ask me anything about your ' +
            'project. I\'ll help you work it out!');
        const target = chooseTarget(this.runtime, this.targetId);
        this.offerQuestions(target && target.blocks.getScripts().length ?
            ['What do my blocks do?', 'Help me find a bug', 'What could I add next?'] :
            ['Give me an idea for a project', 'How do I make my sprite move?', 'What is a hat block?']);
    }

    offerQuestions (questions) {
        this.aiView.addChoices(questions, question => this.askAi(question));
    }

    /**
     * Asks the AI a question and shows the answer as it arrives.
     * @param {string} typed - the question.
     * @returns {?Promise} settles once the answer is finished.
     */
    askAi (typed) {
        if (this.aiView.stop || !this.settings) return null;
        if (saysTooYoung(typed)) {
            this.moveToHelper(typed);
            return null;
        }
        const question = hidePrivateDetails(typed);
        const bubble = this.aiView.startTurn(question);
        if (question !== typed) {
            bubble.parentNode.before(make('p.taken-out', null, 'I took out something that looked private before sending this.'));
        }
        if (needsGrownUp(typed)) {
            this.draw(bubble, SUPPORT_MESSAGE); // nothing is sent
            this.aiView.announce(bubble.textContent);
            return null;
        }
        return this.sendToAi(question, bubble);
    }

    /** Somebody has just said that they are too young for the AI chat, so turn it off. What they typed isn't sent. */
    moveToHelper (typed) {
        lockAiChat();
        this.turnOffAi();
        this.askHelper(typed, () => {
            const answer = this.helper.answer(typed);
            return Object.assign(answer, {text: 'Thanks for telling me! The AI chat is for older kids and grown-ups, so I\'ve ' +
                `turned it off, and I didn't send what you typed. I'm the Helper, and I can help you right here.\n\n${answer.text}`});
        });
    }

    sendToAi (question, bubble) {
        bubble.appendChild(make('div.thinking', {role: 'img', 'aria-label': 'Thinking'}, make('i'), make('i'), make('i')));
        const controller = new AbortController();
        const stop = () => controller.abort();
        this.aiView.setBusy(stop);

        // Redraw at most once per frame, however quickly the text arrives.
        let latest = '';
        let drawing = 0;
        const draw = unfinished => {
            drawing = 0;
            return this.draw(bubble, latest, unfinished);
        };
        const finish = () => {
            cancelAnimationFrame(drawing);
            if (this.aiView.stop === stop) this.aiView.setBusy(null);
        };

        const {history, settings} = this;
        const project = tryToRead(() => describeProject(this.runtime, this.targetId),
            'The project could not be read. Ask the learner to describe their blocks.');
        return askTutor({
            settings,
            messages: buildMessages({
                question,
                project: hidePrivateDetails(project),
                history,
                promptRole: settings.promptRole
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
                this.aiView.announce(bubble.textContent);
            }
            // The chat may have been restarted while this was finishing.
            if (history === this.history && !stopped) this.offerQuestions(suggestions);
        }, error => {
            finish();
            bubble.parentNode.classList.add('problem');
            bubble.textContent = '';
            bubble.appendChild(make('p', {role: 'alert'}, error.message));
            if (error.detail) bubble.appendChild(make('p.detail', null, `For grown-ups: ${error.detail}`));
            if (history === this.history) {
                this.aiView.addChoices(['Try again', 'Open settings', 'Ask the Helper'], label => {
                    if (label === 'Try again') this.askAi(question);
                    else if (label === 'Open settings') this.showSettings();
                    else this.askTheHelperInstead(question);
                });
            }
        });
    }

    askTheHelperInstead (question) {
        this.showTab('helper');
        this.askHelper(question);
    }
}

module.exports = TutorPanel;

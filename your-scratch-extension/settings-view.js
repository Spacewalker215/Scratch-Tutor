/**
 * The page for turning on the AI chat: first an age question, then the key. The rules behind it are in safety.js.
 *
 * The age question has to stay neutral: nothing filled in already, and no hint about what happens at which age. That is
 * what the US rules on children's privacy ask for, and it keeps the answers honest:
 * https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions (questions D.6 and D.7)
 */
const {PROVIDERS, checkSettings, defaultModel} = require('./ai-client');
const {make} = require('./message-view');
const {lockAiChat, rulesFor} = require('./safety');

const OLDEST = 120;

/** Makes a labelled text box. */
const makeField = (label, props, ...below) => {
    // Never a password box: browsers offer to save those, which is risky on a shared computer.
    const input = make(props.isSecret ? 'input.secret' : 'input', Object.assign({
        type: 'text',
        autocomplete: 'off',
        autocapitalize: 'off',
        spellcheck: 'false'
    }, props, {isSecret: null}));
    return {input, row: make('div.field', null, make('label', null, label, input), below)};
};

const onEnter = (input, action) => input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault(); // or the same key press would also push the first button of the next page
    action();
});

class SettingsView {
    /**
     * @param {object} options - what to do next.
     * @param {function(object)} options.onSave - called with the settings once the AI chat is ready.
     * @param {function()} options.onHelper - called to go to the Helper.
     * @param {function()} options.onTurnOff - called to turn the AI chat off and forget the key.
     */
    constructor ({onSave, onHelper, onTurnOff}) {
        Object.assign(this, {onSave, onHelper, onTurnOff});
        this.rules = null; // what this person can use, once they have said how old they are
        this.element = make('div.settings', {hidden: true});
    }

    /** Shows the right page. `settings` are the ones in use now, if the AI chat is on. */
    show (settings) {
        if (this.rules && this.rules.aiChat) this.showKeyForm(settings);
        else this.askAge();
    }

    draw (...parts) {
        this.element.textContent = '';
        this.element.appendChild(make('div', null, parts));
    }

    focus () {
        const field = this.element.querySelector('input:not([type=radio]), button');
        if (field) field.focus();
    }

    askAge () {
        const wrong = make('p.wrong', {role: 'alert', hidden: true});
        const age = makeField('How old are you?', {inputmode: 'numeric', maxlength: '3', class: 'age'},
            make('small', null, 'Setting this up for somebody else? Type their age. It isn\'t saved or sent anywhere.'));
        const next = () => {
            const years = Number(age.input.value.trim());
            if (!Number.isInteger(years) || years < 1 || years > OLDEST) {
                wrong.textContent = 'Type the age as a number.';
                wrong.hidden = false;
                return;
            }
            this.rules = rulesFor(years);
            if (this.rules.aiChat) {
                this.showKeyForm(null);
            } else {
                lockAiChat();
                this.showHelperOnly();
            }
            this.focus();
        };
        onEnter(age.input, next);
        this.draw(
            make('h2', null, 'AI chat'),
            make('p', null, 'The Helper works without AI, and it\'s ready to use. This page can also connect to an AI service, if you ' +
                'have a key for one.'),
            age.row, wrong,
            make('div.actions', null,
                make('button.primary', {type: 'button', onClick: next}, 'Next'),
                make('button.secondary', {type: 'button', onClick: () => this.onHelper()}, 'Not now'))
        );
    }

    showHelperOnly () {
        this.draw(
            make('h2', null, 'The Helper is the one for you'),
            make('p', null, 'It finds mistakes in your project, tells you what blocks do, and shows you how to make things, one step at a ' +
                'time. It doesn\'t need a key.'),
            make('div.actions', null, make('button.primary', {type: 'button', onClick: () => this.onHelper()}, 'Go to the Helper'))
        );
    }

    showKeyForm (settings) {
        const {rules} = this;
        const saved = settings || {provider: 'openai', key: '', url: '', model: ''};
        const openai = make('input', {type: 'radio', name: 'provider', onChange: () => update()});
        const custom = make('input', {type: 'radio', name: 'provider', onChange: () => update()});
        const isCustom = () => custom.checked;

        const keyLink = make('small', null, 'Get one from ', make('a', {
            href: 'https://platform.openai.com/api-keys',
            target: '_blank',
            rel: 'noopener noreferrer'
        }, 'platform.openai.com/api-keys'));
        const key = makeField('API key', {isSecret: true, placeholder: 'Paste it here'}, keyLink);
        const url = makeField('Web address', {placeholder: 'https://example.com/v1'},
            make('small', null, 'Works with services that use OpenAI\'s chat format and allow requests from web pages. Many of them are ' +
                'only for adults, so check their rules before anybody else uses this.'));
        const model = makeField('Model', {});
        const wrong = make('p.wrong', {role: 'alert', hidden: true});
        // Most people never need to pick a model, so it stays out of the way until asked for.
        let showModel = Boolean(saved.model) && saved.model !== defaultModel(rules);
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
            model.row.hidden = !rules.anyService || (!isCustom() && !showModel);
            modelButton.hidden = !rules.anyService || !model.row.hidden;
            model.input.placeholder = isCustom() ? 'The model\'s name' : defaultModel(rules);
        };
        const save = () => {
            let checked;
            try {
                checked = checkSettings({
                    provider: isCustom() ? 'custom' : 'openai',
                    key: key.input.value,
                    url: url.input.value,
                    model: model.input.value
                }, rules);
            } catch (error) {
                wrong.textContent = error.message;
                wrong.hidden = false;
                return;
            }
            this.element.textContent = '';
            this.onSave(checked);
        };

        openai.checked = saved.provider !== 'custom';
        custom.checked = !openai.checked;
        key.input.value = saved.key;
        if (custom.checked) url.input.value = saved.url;
        if (saved.model !== defaultModel(rules)) model.input.value = saved.model;
        [key, url, model].forEach(({input}) => onEnter(input, save));
        update();

        this.draw(
            make('h2', null, settings ? 'AI chat settings' : 'Set up the AI chat'),
            make('p', null, rules.filtered ?
                'Ask a parent or guardian to help with this part. The chat uses OpenAI, with its content filter switched on.' :
                'The key goes to the AI service you pick, and nowhere else.'),
            rules.anyService ? make('fieldset', null,
                make('legend', null, 'AI service'),
                make('div.switch', null,
                    make('label', null, openai, make('span', null, PROVIDERS.openai.name)),
                    make('label', null, custom, make('span', null, PROVIDERS.custom.name)))) : null,
            url.row, key.row, model.row, wrong,
            make('div.actions', null,
                make('button.primary', {type: 'button', onClick: save}, settings ? 'Save' : 'Start chatting'),
                settings ? make('button.secondary', {type: 'button', onClick: () => this.onTurnOff()}, 'Turn off AI chat') :
                    make('button.secondary', {type: 'button', onClick: () => this.onHelper()}, 'Not now')),
            modelButton,
            make('div.good-to-know', null,
                make('strong', null, 'Good to know'),
                make('ul', null,
                    make('li', null, 'An AI isn\'t a person, and it can be wrong. Try out what it tells you.'),
                    make('li', null, 'Your questions and your project\'s blocks and names are sent to the AI service. Leave out private ' +
                        'things, like full names, addresses and passwords.'),
                    rules.filtered ? make('li', null, 'Every answer is checked before you see it, so it can take a little while.') : null,
                    make('li', null, 'The key is only kept while this page is open.')))
        );
    }
}

module.exports = SettingsView;

/**
 * Talks to the AI service, straight from the learner's browser. The API key goes to that service and nowhere else.
 *
 * To change the default model, edit OPENAI_MODEL. OpenAI lists the current ones, and when old ones shut down, at
 * https://developers.openai.com/api/docs/deprecations
 */
const OPENAI_MODEL = 'gpt-6-luna';

const PROVIDERS = {
    openai: {
        name: 'OpenAI',
        url: 'https://api.openai.com/v1/chat/completions',
        model: OPENAI_MODEL,
        promptRole: 'developer'
    },
    // Any service that copies OpenAI's chat format, such as OpenRouter, Groq or a school's own server.
    custom: {
        name: 'Another service',
        url: '',
        model: '',
        promptRole: 'system'
    }
};

const MAX_REPLY_TOKENS = 2000; // includes the model's private thinking, so well above the length of a reply
const QUIET_LIMIT = 45000; // milliseconds to wait for the next piece of a reply

/** An error with a message that is ready to show to the learner. `detail` is for the grown-up helping them. */
class TutorError extends Error {
    constructor (message, detail) {
        super(message);
        this.name = 'TutorError';
        this.detail = detail || '';
    }
}

const isReasoningModel = model => /^(gpt-([5-9]|\d\d)|o\d)/.test(model);

const buildBody = ({provider, model}, messages) => {
    const body = {model, messages, stream: true};
    if (provider === 'openai') {
        body.max_completion_tokens = MAX_REPLY_TOKENS;
        body.store = false;
        if (isReasoningModel(model)) body.reasoning_effort = 'low';
    }
    return body;
};

/**
 * Checks what was typed into the settings form and fills in the gaps.
 * @param {object} form - provider, key, url and model as typed.
 * @returns {object} settings ready for `askTutor`.
 * @throws {TutorError} if something needs fixing.
 */
const checkSettings = ({provider, key, url, model}) => {
    const {url: defaultUrl, model: defaultModel, promptRole} = PROVIDERS[provider];
    const settings = {
        provider,
        promptRole,
        key: key.trim(),
        url: defaultUrl,
        model: model.trim() || defaultModel
    };
    if (!settings.key) throw new TutorError('Paste an API key first.');
    if (!/^[\x21-\x7e]+$/.test(settings.key)) {
        throw new TutorError('That key has a space or an unusual character in it. Try copying it again.');
    }
    if (provider === 'custom') {
        let address;
        try {
            address = new URL(url.trim());
        } catch (e) {
            throw new TutorError('Enter the full web address of the service, starting with https://');
        }
        const isThisComputer = ['localhost', '127.0.0.1'].indexOf(address.hostname) !== -1;
        if (address.protocol !== 'https:' && !(address.protocol === 'http:' && isThisComputer)) {
            throw new TutorError('The web address has to start with https:// to keep the key safe.');
        }
        if (!/\/chat\/completions\/?$/.test(address.pathname)) {
            address.pathname = `${address.pathname.replace(/\/+$/, '')}/chat/completions`;
        }
        settings.url = address.href;
        if (!settings.model) throw new TutorError('Enter the name of the model to use.');
    }
    return settings;
};

/** Turns an error from the AI service into something a learner can act on. */
const explainFailure = (status, error) => {
    const detail = String((error && error.message) || `Error ${status}`).slice(0, 300);
    const code = (error && (error.code || error.type)) || '';
    if (status === 401 || status === 403) {
        return new TutorError('That API key didn\'t work. Check it in settings, or ask a grown-up to help.', detail);
    }
    if (status === 404 || code === 'model_not_found') {
        return new TutorError('That AI model isn\'t available. Pick a different one in settings.', detail);
    }
    if (code === 'insufficient_quota' || status === 402) {
        return new TutorError('This API key has run out of credit. Ask a grown-up to check the account.', detail);
    }
    if (status === 429) return new TutorError('Lots of questions at once! Wait a moment, then try again.', detail);
    if (status >= 500) return new TutorError('The AI service is having trouble. Try again in a minute.', detail);
    return new TutorError('The AI service couldn\'t answer that. Try asking another way.', detail);
};

const readError = response => response.text().then(text => {
    try {
        const {error} = JSON.parse(text);
        return typeof error === 'string' ? {message: error} : error;
    } catch (e) {
        return {message: text};
    }
}, () => null);

/** Collects a reply as it arrives, whether it comes in pieces or all at once. */
class ReplyReader {
    constructor (onText) {
        this.onText = onText;
        this.text = '';
        this.unread = '';
        this.finishReason = null;
    }

    /** Takes the next piece of a streamed reply. Pieces can end anywhere, even halfway through a line. */
    push (piece) {
        const lines = (this.unread + piece).split(/\r\n|\n|\r/);
        this.unread = lines.pop();
        lines.forEach(line => this.readLine(line));
    }

    readLine (line) {
        if (line.indexOf('data:') !== 0) return;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') return;
        let message;
        try {
            message = JSON.parse(data);
        } catch (e) {
            return;
        }
        this.readMessage(message);
    }

    readMessage (message) {
        if (message.error) throw explainFailure(Number(message.error.code) || 500, message.error);
        const choice = (message.choices || [])[0];
        if (!choice) return;
        const {content, refusal} = choice.delta || choice.message || {};
        if (content || refusal) {
            this.text += content || refusal;
            this.onText(this.text);
        }
        this.finishReason = choice.finish_reason || this.finishReason;
    }

    finish () {
        this.push('\n');
        const text = this.text.trim();
        if (this.finishReason === 'content_filter') {
            throw new TutorError('I can\'t help with that one. Let\'s get back to your Scratch project!');
        }
        if (!text) throw new TutorError('I didn\'t get an answer that time. Try asking again.');
        return text;
    }
}

const readReply = (response, reader, stillAlive) => {
    const type = response.headers.get('content-type') || '';
    if (type.indexOf('application/json') !== -1) {
        return response.json().then(message => {
            reader.readMessage(message);
            return reader.finish();
        });
    }
    if (!response.body) {
        return response.text().then(text => {
            reader.push(text);
            return reader.finish();
        });
    }
    const stream = response.body.getReader();
    const decoder = new TextDecoder();
    const next = () => stream.read().then(({done, value}) => {
        stillAlive();
        if (done) return reader.finish();
        reader.push(decoder.decode(value, {stream: true}));
        return next();
    });
    return next();
};

/**
 * Sends a question and reads the answer.
 * @param {object} options - what to send.
 * @param {object} options.settings - from `checkSettings`.
 * @param {Array} options.messages - from prompt.js.
 * @param {function(string)} options.onText - called with the whole reply so far, each time more of it arrives.
 * @param {AbortSignal} [options.signal] - stops the reply early.
 * @returns {Promise.<{text: string, stopped: boolean}>} the reply. `stopped` is true if it was cut short.
 */
const askTutor = ({settings, messages, onText, signal}) => {
    const request = new AbortController();
    const reader = new ReplyReader(onText);
    let timedOut = false;
    let timer = null;
    const stillAlive = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            timedOut = true;
            request.abort();
        }, QUIET_LIMIT);
    };
    const stop = () => request.abort();
    if (signal) {
        if (signal.aborted) stop();
        signal.addEventListener('abort', stop);
    }
    const cleanUp = () => {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', stop);
    };

    stillAlive();
    return fetch(settings.url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.key}`},
        body: JSON.stringify(buildBody(settings, messages)),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: request.signal
    }).then(response => {
        stillAlive();
        if (response.ok) return readReply(response, reader, stillAlive);
        return readError(response).then(error => {
            throw explainFailure(response.status, error);
        });
    }).then(text => {
        cleanUp();
        return {text, stopped: false};
    }, error => {
        cleanUp();
        request.abort(); // stop listening to whatever is left of the reply
        if (timedOut) throw new TutorError('That took too long. Check your internet connection and try again.');
        if (signal && signal.aborted) return {text: reader.text.trim(), stopped: true};
        if (error instanceof TutorError) throw error;
        throw new TutorError(settings.provider === 'custom' ?
            'I couldn\'t reach the AI service. Check the internet connection and the web address in settings.' :
            'I couldn\'t reach the AI service. Check your internet connection and try again.', error.message);
    });
};

module.exports = {OPENAI_MODEL, PROVIDERS, ReplyReader, TutorError, askTutor, buildBody, checkSettings};

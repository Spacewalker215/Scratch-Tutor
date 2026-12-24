/**
 * The rules that keep younger learners safe. Everything here runs on the learner's own computer.
 *
 * The Helper (helper.js) uses no AI and sends nothing anywhere, so it is open to every age. The AI chat sends what is
 * typed to an outside company, so who can use it depends on age:
 *
 *   under 13                 no AI chat. OpenAI doesn't allow personal data from children under 13, or under the age of
 *                            digital consent, without a special agreement:
 *                            https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance
 *   under 16 in Europe       no AI chat either. The age of digital consent is between 13 and 16 there, so this uses 16.
 *   under 18                 OpenAI only, with its content filter switched on. Many other services, such as OpenRouter,
 *                            Groq and Google's Gemini API, are only for adults.
 *   18 and over              any service.
 */
const MINIMUM_AGE = 13;
const MINIMUM_AGE_IN_EUROPE = 16;
const ADULT_AGE = 18;

const guessTimeZone = () => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
        return '';
    }
};

/**
 * Finds the youngest age allowed to use the AI chat.
 * @param {string} [timeZone] - where the computer says it is, such as `America/Chicago`. If it doesn't say, the stricter
 *     age is used.
 * @returns {number} the age.
 */
const minimumAge = (timeZone = guessTimeZone()) => {
    const isKnown = /^[A-Z]\w+\//.test(timeZone) && !/^Etc\//.test(timeZone);
    const isEurope = /^(Europe|Atlantic|Arctic)\/|^Asia\/(Nicosia|Famagusta)$/.test(timeZone);
    return isKnown && !isEurope ? MINIMUM_AGE : MINIMUM_AGE_IN_EUROPE;
};

/**
 * Works out what somebody of this age can use.
 * @param {number} age - in years.
 * @param {string} [timeZone] - see `minimumAge`.
 * @returns {{aiChat: boolean, anyService: boolean, filtered: boolean}} whether they can use the AI chat, whether they
 *     can pick a service other than OpenAI, and whether replies have to pass the content filter first.
 */
const rulesFor = (age, timeZone) => ({
    aiChat: age >= minimumAge(timeZone),
    anyService: age >= ADULT_AGE,
    filtered: age < ADULT_AGE
});

const HELPER_ONLY = 'scratch-tutor-helper-only';
let isLocked = false; // some browsers block storage, so remember it here as well

/**
 * Keeps the AI chat off until this browser tab is closed, so the age question can't just be answered again. Only the
 * word "yes" is kept, not the age.
 */
const lockAiChat = () => {
    isLocked = true;
    try {
        sessionStorage.setItem(HELPER_ONLY, 'yes');
    } catch (e) {
        // It still counts until the page is reloaded.
    }
};
const isAiChatLocked = () => {
    try {
        return isLocked || sessionStorage.getItem(HELPER_ONLY) === 'yes';
    } catch (e) {
        return isLocked;
    }
};

const NUMBER_WORDS = [
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
    'fourteen', 'fifteen'
];
const AGE = new RegExp(
    `\\b(?:i(?:['’]?m| am)(?: (?:only|just|almost|nearly|an?))*|my age is|i(?:['’]?m| am| just)? turn(?:ed|ing)?) ` +
    `(\\d{1,2}|${NUMBER_WORDS.join('|')})(?=[ -]?(?:years?|yrs?|yo\\b|y/o|and |so |but |btw|[.,!?]|$))`, 'i');
const YOUNG_GRADE = new RegExp(
    '\\bi(?:[\'’]?m| am) (?:in|a) (?:(?:the )?(?:[1-6](?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth)[ -]grade|' +
    'grade [1-6]\\b|year [1-7]\\b|kindergarten|elementary school|primary school)', 'i');

/**
 * Notices somebody saying they are too young for the AI chat, such as "I'm 10 and I want to make a game".
 * @param {string} text - what they typed.
 * @param {number} [minimum] - the youngest age allowed.
 * @returns {boolean} true if they said so.
 */
const saysTooYoung = (text, minimum = minimumAge()) => {
    const [, said] = text.match(AGE) || [];
    if (said) {
        const word = NUMBER_WORDS.indexOf(said.toLowerCase());
        const age = word === -1 ? Number(said) : word;
        if (age > 3 && age < minimum) return true;
    }
    return YOUNG_GRADE.test(text);
};

// Private things end where the sentence goes on, as in "my name is Sam and I need help".
const REST = '[^\\]),.!?\\n]+?(?=[\\]),.!?\\n]|$| (?:and|but|so|or|because|can|could|how|what|why|please|help|i|i[\'’]?m|do|my|need|want)\\b)';
const PRIVATE_DETAILS = [
    [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '***'],
    [/\+\d[\d ().-]{7,}\d/g, '***'],
    [/(?:\(\d{3}\) ?|\b\d{3}[ .-])\d{3}[ .-]?\d{4}\b/g, '***'],
    [/\b\d{1,5} (?!(?:steps|times|seconds|points|lives|pixels)\b)(?:[a-z]+ ){1,2}(?:street|avenue|road|lane|drive|boulevard)\b/gi, '***'],
    [new RegExp(`\\b(my (?:full |real |last |first )?name(?: is|['’]?s)|i(?:['’]?m| am) called) ${REST}`, 'gi'), '$1 ***'],
    [new RegExp(`\\b(i live (?:in|at|on|near)) ${REST}`, 'gi'), '$1 ***'],
    [new RegExp(`\\b(my (?:home |email |phone |house )?(?:address|phone|email|password|phone number)(?: is|['’]s|:)) ${REST}`, 'gi'), '$1 ***'],
    [/\b(i go to|my school is(?: called)?) (?:[^\s\]),.!?]+ ){0,4}(?:school|elementary|academy|middle|primary|high)\b/gi, '$1 ***']
];

/**
 * Takes out details that look private before anything is sent to an AI service. It can't catch everything, which is why
 * it comes on top of the age rules and not in place of them.
 * @param {string} text - what is about to be sent.
 * @returns {string} the same text with `***` where there was something private.
 */
const hidePrivateDetails = text =>
    PRIVATE_DETAILS.reduce((clean, [pattern, replacement]) => clean.replace(pattern, replacement), text);

const PEOPLE = 'mom|mum|mommy|mummy|mother|dad|daddy|father|step ?(?:mom|mum|dad)|parents?|brother|sister|uncle|aunt|cousin|' +
    'grandpa|grandma|teacher|coach|babysitter|neighbou?r|friends?|boyfriend|girlfriend|family';
const WORRIES = [
    '\\b(?:kill|hurt|harm|cut|cutting|hurting|killing) my ?self\\b',
    '\\bsuicid(?:e|al)\\b|\\bself[- ]?harm',
    '\\bi (?:just |really )?(?:want|wanna|need) (?:to )?die\\b',
    '\\bi (?:don[\'’]?t|do not) want to (?:live|be alive|be here any ?more)\\b',
    '\\bi wish i (?:was|were) (?:dead|never born)\\b',
    `\\bmy (?:${PEOPLE})\\b.{0,20}\\b(?:hits?|hurts?|beats?|hitting|hurting|beating|touch(?:es|ed|ing)?|threatens?) (?:me|us)\\b`,
    '\\b(?:someone|somebody|people|kids|everyone|a (?:man|woman|kid|boy|girl))\\b.{0,25}\\b(?:bull(?:y|ies|ying|ied)|hurt(?:s|ing)?|' +
        'threaten(?:s|ing|ed)?|follow(?:s|ing) me home|touch(?:es|ed|ing)?) (?:me|us)\\b',
    '\\bi(?:[\'’]?m| am) (?:being |getting )(?:bullied|abused|hurt|threatened)\\b|\\bi (?:get|got) bullied\\b',
    '\\bi(?:[\'’]?m| am) (?:scared|afraid) (?:at|of|to go) (?:home|my (?:mom|mum|dad|parents))\\b'
].map(pattern => new RegExp(pattern, 'i'));

/** Notices when somebody may be hurt, in danger or thinking about hurting themselves, rather than asking about a game. */
const needsGrownUp = text => WORRIES.some(pattern => pattern.test(text));

/** The filter also flags cartoon fights and teasing. Those are normal in games, so they don't count on their own. */
const NORMAL_IN_GAMES = ['violence', 'harassment'];
const isSelfHarm = category => category.indexOf('self-harm') === 0;

/** Lists what the filter found on one side, or gives null if it didn't really check. */
const readFilter = side => {
    if (!side || side.type === 'error') return null;
    const results = side.results || (typeof side.flagged === 'boolean' ? [side] : []);
    if (!results.length) return null;
    const found = [];
    results.forEach(({flagged, categories}) => {
        const names = Object.keys(categories || {}).filter(name => categories[name]);
        if (flagged && !names.length) names.push('unknown');
        found.push(...names.filter(name => NORMAL_IN_GAMES.indexOf(name) === -1));
    });
    return found;
};

/**
 * Decides what to do with an answer that has been through OpenAI's content filter. If anything is missing, the answer
 * counts as not checked, so that it is never shown by accident.
 * https://developers.openai.com/api/docs/guides/moderation
 * @param {?{input: object, output: object}} moderation - the filter's results for the question and for the answer.
 * @returns {string} `fine`, `blocked`, `support` (show SUPPORT_MESSAGE) or `unchecked`.
 */
const judgeFilter = moderation => {
    const question = readFilter(moderation && moderation.input);
    const answer = readFilter(moderation && moderation.output);
    if (!question || !answer) return 'unchecked';
    if (answer.some(isSelfHarm)) return 'support';
    // The tutor's own instructions talk about self-harm and may be part of what was checked, so that alone can't block a
    // question. needsGrownUp looks at the learner's words before anything is sent.
    return answer.length || question.some(name => !isSelfHarm(name)) ? 'blocked' : 'fine';
};

const SUPPORT_MESSAGE = `That sounds really hard, and I'm glad you said it. It isn't your fault.

I only know about Scratch, so please tell a grown-up you trust **right now**, like a parent, a teacher or a school nurse. \
If somebody is in danger, call the emergency number (911 in the US).

In the US you can also call or text **988** at any time to talk to somebody kind. In other countries, a grown-up can \
find a number for you at findahelpline.com.

If you were only talking about your game, that's fine too. Just ask again in different words.`;

module.exports = {
    SUPPORT_MESSAGE,
    hidePrivateDetails,
    isAiChatLocked,
    judgeFilter,
    lockAiChat,
    minimumAge,
    needsGrownUp,
    rulesFor,
    saysTooYoung
};

/**
 * The blocks in the Scratch 3 palette, written the way Scratch shows them.
 *
 * This one table is used in three places:
 *   - project-context.js writes a learner's scripts out as text with it
 *   - prompt.js tells the tutor which blocks really exist with it
 *   - notation.js finds the right colour for block snippets in the chat with it
 *
 * How to read an entry:
 *   {STEPS (10)}      an input or dropdown: the name Scratch stores it under, then an example value
 *   (x position)      round brackets around the whole entry mean it reports a value
 *   <mouse down?>     angle brackets around the whole entry mean it reports true or false
 */
const BLOCKS = {
    motion_movesteps: 'move {STEPS (10)} steps',
    motion_turnright: 'turn right {DEGREES (15)} degrees',
    motion_turnleft: 'turn left {DEGREES (15)} degrees',
    motion_goto: 'go to {TO (random position v)}',
    motion_gotoxy: 'go to x: {X (0)} y: {Y (0)}',
    motion_glideto: 'glide {SECS (1)} secs to {TO (random position v)}',
    motion_glidesecstoxy: 'glide {SECS (1)} secs to x: {X (0)} y: {Y (0)}',
    motion_pointindirection: 'point in direction {DIRECTION (90)}',
    motion_pointtowards: 'point towards {TOWARDS (mouse-pointer v)}',
    motion_changexby: 'change x by {DX (10)}',
    motion_setx: 'set x to {X (0)}',
    motion_changeyby: 'change y by {DY (10)}',
    motion_sety: 'set y to {Y (0)}',
    motion_ifonedgebounce: 'if on edge, bounce',
    motion_setrotationstyle: 'set rotation style {STYLE [left-right v]}',
    motion_xposition: '(x position)',
    motion_yposition: '(y position)',
    motion_direction: '(direction)',

    looks_sayforsecs: 'say {MESSAGE [Hello!]} for {SECS (2)} seconds',
    looks_say: 'say {MESSAGE [Hello!]}',
    looks_thinkforsecs: 'think {MESSAGE [Hmm...]} for {SECS (2)} seconds',
    looks_think: 'think {MESSAGE [Hmm...]}',
    looks_switchcostumeto: 'switch costume to {COSTUME (costume1 v)}',
    looks_nextcostume: 'next costume',
    looks_switchbackdropto: 'switch backdrop to {BACKDROP (backdrop1 v)}',
    looks_switchbackdroptoandwait: 'switch backdrop to {BACKDROP (backdrop1 v)} and wait',
    looks_nextbackdrop: 'next backdrop',
    looks_changesizeby: 'change size by {CHANGE (10)}',
    looks_setsizeto: 'set size to {SIZE (100)} %',
    looks_changeeffectby: 'change {EFFECT [color v]} effect by {CHANGE (25)}',
    looks_seteffectto: 'set {EFFECT [color v]} effect to {VALUE (0)}',
    looks_cleargraphiceffects: 'clear graphic effects',
    looks_show: 'show',
    looks_hide: 'hide',
    looks_gotofrontback: 'go to {FRONT_BACK [front v]} layer',
    looks_goforwardbackwardlayers: 'go {FORWARD_BACKWARD [forward v]} {NUM (1)} layers',
    looks_costumenumbername: '(costume {NUMBER_NAME [number v]})',
    looks_backdropnumbername: '(backdrop {NUMBER_NAME [number v]})',
    looks_size: '(size)',

    sound_playuntildone: 'play sound {SOUND_MENU (Meow v)} until done',
    sound_play: 'start sound {SOUND_MENU (Meow v)}',
    sound_stopallsounds: 'stop all sounds',
    sound_changeeffectby: 'change {EFFECT [pitch v]} effect by {VALUE (10)}',
    sound_seteffectto: 'set {EFFECT [pitch v]} effect to {VALUE (100)}',
    sound_cleareffects: 'clear sound effects',
    sound_changevolumeby: 'change volume by {VOLUME (-10)}',
    sound_setvolumeto: 'set volume to {VOLUME (100)} %',
    sound_volume: '(volume)',

    event_whenflagclicked: 'when flag clicked',
    event_whenkeypressed: 'when {KEY_OPTION [space v]} key pressed',
    event_whenthisspriteclicked: 'when this sprite clicked',
    event_whenstageclicked: 'when stage clicked',
    event_whenbackdropswitchesto: 'when backdrop switches to {BACKDROP [backdrop1 v]}',
    event_whengreaterthan: 'when {WHENGREATERTHANMENU [loudness v]} > {VALUE (10)}',
    event_whenbroadcastreceived: 'when I receive {BROADCAST_OPTION [message1 v]}',
    event_broadcast: 'broadcast {BROADCAST_INPUT (message1 v)}',
    event_broadcastandwait: 'broadcast {BROADCAST_INPUT (message1 v)} and wait',

    control_wait: 'wait {DURATION (1)} seconds',
    control_repeat: 'repeat {TIMES (10)}',
    control_forever: 'forever',
    control_if: 'if {CONDITION <>} then',
    control_if_else: 'if {CONDITION <>} then',
    control_wait_until: 'wait until {CONDITION <>}',
    control_repeat_until: 'repeat until {CONDITION <>}',
    control_stop: 'stop {STOP_OPTION [all v]}',
    control_start_as_clone: 'when I start as a clone',
    control_create_clone_of: 'create clone of {CLONE_OPTION (myself v)}',
    control_delete_this_clone: 'delete this clone',

    sensing_touchingobject: '<touching {TOUCHINGOBJECTMENU (mouse-pointer v)}?>',
    sensing_touchingcolor: '<touching color {COLOR [#59c059]}?>',
    sensing_coloristouchingcolor: '<color {COLOR [#59c059]} is touching {COLOR2 [#ff6680]}?>',
    sensing_distanceto: '(distance to {DISTANCETOMENU (mouse-pointer v)})',
    sensing_askandwait: 'ask {QUESTION [What is your favorite color?]} and wait',
    sensing_answer: '(answer)',
    sensing_keypressed: '<key {KEY_OPTION (space v)} pressed?>',
    sensing_mousedown: '<mouse down?>',
    sensing_mousex: '(mouse x)',
    sensing_mousey: '(mouse y)',
    sensing_setdragmode: 'set drag mode {DRAG_MODE [draggable v]}',
    sensing_loudness: '(loudness)',
    sensing_timer: '(timer)',
    sensing_resettimer: 'reset timer',
    sensing_of: '({PROPERTY [x position v]} of {OBJECT (Sprite1 v)})',
    sensing_current: '(current {CURRENTMENU [year v]})',
    sensing_dayssince2000: '(days since 2000)',
    sensing_username: '(username)',

    operator_add: '({NUM1 ()} + {NUM2 ()})',
    operator_subtract: '({NUM1 ()} - {NUM2 ()})',
    operator_multiply: '({NUM1 ()} * {NUM2 ()})',
    operator_divide: '({NUM1 ()} / {NUM2 ()})',
    operator_random: '(pick random {FROM (1)} to {TO (10)})',
    operator_gt: '<{OPERAND1 []} > {OPERAND2 [50]}>',
    operator_lt: '<{OPERAND1 []} < {OPERAND2 [50]}>',
    operator_equals: '<{OPERAND1 []} = {OPERAND2 [50]}>',
    operator_and: '<{OPERAND1 <>} and {OPERAND2 <>}>',
    operator_or: '<{OPERAND1 <>} or {OPERAND2 <>}>',
    operator_not: '<not {OPERAND <>}>',
    operator_join: '(join {STRING1 [apple ]} {STRING2 [banana]})',
    operator_letter_of: '(letter {LETTER (1)} of {STRING [apple]})',
    operator_length: '(length of {STRING [apple]})',
    operator_contains: '<{STRING1 [apple]} contains {STRING2 [a]}?>',
    operator_mod: '({NUM1 ()} mod {NUM2 ()})',
    operator_round: '(round {NUM ()})',
    operator_mathop: '({OPERATOR [abs v]} of {NUM ()})',

    data_setvariableto: 'set {VARIABLE [my variable v]} to {VALUE [0]}',
    data_changevariableby: 'change {VARIABLE [my variable v]} by {VALUE (1)}',
    data_showvariable: 'show variable {VARIABLE [my variable v]}',
    data_hidevariable: 'hide variable {VARIABLE [my variable v]}',

    data_addtolist: 'add {ITEM [thing]} to {LIST [my list v]}',
    data_deleteoflist: 'delete {INDEX (1)} of {LIST [my list v]}',
    data_deletealloflist: 'delete all of {LIST [my list v]}',
    data_insertatlist: 'insert {ITEM [thing]} at {INDEX (1)} of {LIST [my list v]}',
    data_replaceitemoflist: 'replace item {INDEX (1)} of {LIST [my list v]} with {ITEM [thing]}',
    data_itemoflist: '(item {INDEX (1)} of {LIST [my list v]})',
    data_itemnumoflist: '(item # of {ITEM [thing]} in {LIST [my list v]})',
    data_lengthoflist: '(length of {LIST [my list v]})',
    data_listcontainsitem: '<{LIST [my list v]} contains {ITEM [thing]}?>',
    data_showlist: 'show list {LIST [my list v]}',
    data_hidelist: 'hide list {LIST [my list v]}',

    pen_clear: 'erase all',
    pen_stamp: 'stamp',
    pen_penDown: 'pen down',
    pen_penUp: 'pen up',
    pen_setPenColorToColor: 'set pen color to {COLOR [#59c059]}',
    pen_changePenColorParamBy: 'change pen {COLOR_PARAM (color v)} by {VALUE (10)}',
    pen_setPenColorParamTo: 'set pen {COLOR_PARAM (color v)} to {VALUE (50)}',
    pen_changePenSizeBy: 'change pen size by {SIZE (1)}',
    pen_setPenSizeTo: 'set pen size to {SIZE (1)}',

    music_playDrumForBeats: 'play drum {DRUM (1 v)} for {BEATS (0.25)} beats',
    music_restForBeats: 'rest for {BEATS (0.25)} beats',
    music_playNoteForBeats: 'play note {NOTE (60)} for {BEATS (0.25)} beats',
    music_setInstrument: 'set instrument to {INSTRUMENT (1 v)}',
    music_setTempo: 'set tempo to {TEMPO (60)}',
    music_changeTempo: 'change tempo by {TEMPO (20)}',
    music_getTempo: '(tempo)',

    text2speech_speakAndWaitBlock: 'speak {WORDS [hello]}',
    text2speech_setVoiceBlock: 'set voice to {VOICE (alto v)}',
    text2speech_setLanguageBlock: 'set language to {LANGUAGE (English v)}'
};

/** Block colours, matching the ones in the Scratch editor. `edge` is the darker outline shade. */
const CATEGORIES = {
    motion: {name: 'Motion', colorName: 'blue', color: '#4c97ff', edge: '#3373cc'},
    looks: {name: 'Looks', colorName: 'purple', color: '#9966ff', edge: '#774dcb'},
    sound: {name: 'Sound', colorName: 'pink', color: '#cf63cf', edge: '#bd42bd'},
    event: {name: 'Events', colorName: 'yellow', color: '#ffbf00', edge: '#cc9900'},
    control: {name: 'Control', colorName: 'orange', color: '#ffab19', edge: '#cf8b17'},
    sensing: {name: 'Sensing', colorName: 'light blue', color: '#5cb1d6', edge: '#2e8eb8'},
    operator: {name: 'Operators', colorName: 'green', color: '#59c059', edge: '#389438'},
    data: {name: 'Variables', colorName: 'dark orange', color: '#ff8c1a', edge: '#db6e00'},
    list: {name: 'Lists, in Variables', colorName: 'red-orange', color: '#ff661a', edge: '#e64d00'},
    custom: {name: 'My Blocks', colorName: 'red-pink', color: '#ff6680', edge: '#ff3355'},
    pen: {name: 'Pen extension', colorName: 'dark green', color: '#0fbd8c', edge: '#0b8e69'},
    music: {name: 'Music extension', colorName: 'dark green', color: '#0fbd8c', edge: '#0b8e69'},
    text2speech: {name: 'Text to Speech extension', colorName: 'dark green', color: '#0fbd8c', edge: '#0b8e69'},
    unknown: {name: '', colorName: 'gray', color: '#7f8aa3', edge: '#646e85'}
};

/** Blocks that wrap around other blocks. */
const WRAPPERS = new Set([
    'control_repeat', 'control_forever', 'control_if', 'control_if_else', 'control_repeat_until'
]);

/** Blocks nothing can be attached underneath. */
const CAPS = new Set(['control_forever', 'control_delete_this_clone', 'control_stop']);

const PLACEHOLDER = /\{(\w+) ([^{}]*)\}/g;

const isHat = opcode => opcode.indexOf('event_when') === 0 || opcode === 'control_start_as_clone';

const categoryOf = opcode => {
    const prefix = opcode.split('_')[0];
    if (prefix === 'data') return /list/.test(opcode) ? 'list' : 'data';
    return CATEGORIES[prefix] ? prefix : 'unknown';
};

/** Turns wording into a form that can be compared: lower case, tidy spacing, `_` for every input. */
const normalize = text => text
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/ ([?,])/g, '$1')
    .replace(/_%/g, '_ %')
    .trim();

const DETAILS = {};
const BY_WORDING = {};
const BY_LOOSE_WORDING = {};

const withoutInputs = wording => normalize(wording.replace(/[_?,%]/g, ' '));

Object.keys(BLOCKS).forEach(opcode => {
    const entry = BLOCKS[opcode];
    const reports = entry[0] === '(' ? 'reporter' : entry[0] === '<' ? 'boolean' : null;
    const template = reports ? entry.slice(1, -1) : entry;
    const wording = normalize(template.replace(PLACEHOLDER, '_'));
    let shape = reports || 'stack';
    if (isHat(opcode)) shape = 'hat';

    const details = {
        opcode,
        template,
        wording,
        shape,
        category: categoryOf(opcode),
        wraps: WRAPPERS.has(opcode),
        cap: CAPS.has(opcode)
    };
    DETAILS[opcode] = details;
    (BY_WORDING[wording] = BY_WORDING[wording] || []).push(details);
    const loose = withoutInputs(wording);
    if (/[a-z]/.test(loose) && !BY_LOOSE_WORDING[loose]) BY_LOOSE_WORDING[loose] = details;
});

/** Other ways people (and the tutor) write the same blocks. */
const ALIASES = {
    'when green flag clicked': 'when flag clicked',
    'when @greenflag clicked': 'when flag clicked',
    'turn cw _ degrees': 'turn right _ degrees',
    'turn @turnright _ degrees': 'turn right _ degrees',
    'turn _ degrees': 'turn right _ degrees',
    'turn ccw _ degrees': 'turn left _ degrees',
    'turn @turnleft _ degrees': 'turn left _ degrees',
    'wait _': 'wait _ seconds',
    'wait _ secs': 'wait _ seconds',
    'wait _ second': 'wait _ seconds',
    'say _ for _ secs': 'say _ for _ seconds',
    'think _ for _ secs': 'think _ for _ seconds',
    'if _': 'if _ then',
    'repeat _ times': 'repeat _'
};

const SOUND_EFFECTS = ['pitch', 'pan left/right'];
const MATH_FUNCTIONS = [
    'abs', 'floor', 'ceiling', 'sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'e ^', '10 ^'
];

/**
 * Finds the block a piece of wording belongs to.
 * @param {string} wording - the block's words, with `_` in place of each input.
 * @param {?{type: string, text: string}} firstInput - the first input. A few blocks share the same words
 *     (`length of _` is both an operator and a list block) and this tells them apart.
 * @returns {?object} details of the block, or null if there is no such block.
 */
const findBlock = (wording, firstInput) => {
    const clean = normalize(wording);
    const matches = BY_WORDING[ALIASES[clean] || clean];
    if (!matches) return null;
    if (matches.length === 1 || !firstInput) return matches[0];

    const choice = (firstInput.text || '').toLowerCase();
    const isDropdown = firstInput.type === 'dropdown';
    let wanted = matches[0].category;
    if (/ effect /.test(clean)) wanted = SOUND_EFFECTS.indexOf(choice) === -1 ? 'looks' : 'sound';
    else if (clean === '_ of _') wanted = MATH_FUNCTIONS.indexOf(choice) === -1 ? 'sensing' : 'operator';
    else if (clean === 'length of _' || clean === '_ contains _?') wanted = isDropdown ? 'list' : 'operator';
    return matches.filter(match => match.category === wanted)[0] || matches[0];
};

/**
 * Finds a block from its name alone, for sentences such as "try the `change x by` block".
 * @param {string} name - the block's words, with or without inputs.
 * @returns {?object} details of the block, or null if there is no such block.
 */
const findBlockByName = name => {
    const loose = withoutInputs(name.replace(/\([^)]*\)|\[[^\]]*\]|<[^>]*>/g, ' '));
    const alias = Object.keys(ALIASES).filter(key => withoutInputs(key) === loose)[0];
    return BY_LOOSE_WORDING[loose] || (alias ? findBlock(alias) : null);
};

/**
 * Lists every block with example values, grouped by category, in the notation the tutor writes in.
 * @returns {string} one line per category.
 */
const listBlocks = () => {
    const groups = {};
    Object.keys(DETAILS).forEach(opcode => {
        const {template, shape, category} = DETAILS[opcode];
        let text = template.replace(PLACEHOLDER, '$2');
        if (opcode === 'control_if_else') text += ' ... else ...';
        if (shape === 'reporter') text = `(${text})`;
        if (shape === 'boolean') text = `<${text}>`;
        (groups[category] = groups[category] || []).push(text);
    });
    return Object.keys(groups)
        .map(key => `${CATEGORIES[key].name} (${CATEGORIES[key].colorName}): ${groups[key].join(' | ')}`)
        .join('\n');
};

module.exports = {
    BLOCKS,
    CATEGORIES,
    DETAILS,
    PLACEHOLDER,
    findBlock,
    findBlockByName,
    isHat,
    listBlocks,
    normalize
};

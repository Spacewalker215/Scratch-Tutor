/**
 * Styles for the tutor. They live inside a shadow root, so they can't affect the Scratch editor or be affected by it.
 * The panel itself stays quiet: the Scratch blocks in the chat are the colorful part.
 */
module.exports = `
:host {
    all: initial;
    position: fixed;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    /* Above the menu bar, below Scratch's own pop-ups and the full screen stage. */
    z-index: 495;

    --ink: #2c3354;
    --ink-soft: #5b6385;
    --paper: #ffffff;
    --mist: #f1f5fd;
    --line: #d5ddef;
    --brand: #3d5fd9;
    --brand-dark: #2f4cb8;
    --alert: #b3261e;
    --alert-paper: #fdeeec;
    font: 15px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif;
    color: var(--ink);
}

*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input, select, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus:not(:focus-visible) { outline: none; }
:focus-visible { outline: 3px solid #8fa8ff; outline-offset: 1px; }

/* The button in the menu bar */
.launcher {
    position: fixed;
    top: 7px;
    right: 216px;
    height: 34px;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 0 14px 0 4px;
    border: 0;
    border-radius: 17px;
    background: var(--paper);
    color: var(--brand-dark);
    font-size: 13px;
    font-weight: bold;
    white-space: nowrap;
    box-shadow: 0 1px 4px rgba(0, 0, 0, .25);
    transition: transform .15s;
}
.launcher:hover { transform: translateY(-1px); }
.launcher .face { width: 27px; height: 27px; }
@media (max-width: 1190px) { .launcher { right: 10px; } }

.face {
    flex: none;
    display: block;
    width: 36px;
    height: 36px;
    padding: 3px;
    border-radius: 50%;
    background: var(--brand);
    object-fit: contain;
}

/* The panel */
.panel {
    position: fixed;
    display: flex;
    flex-direction: column;
    max-width: 100vw;
    max-height: 100vh;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--paper);
    box-shadow: 0 12px 40px rgba(32, 44, 92, .28);
    overflow: hidden;
    animation: appear .16s ease-out;
}
@keyframes appear { from { opacity: 0; transform: translateY(10px); } }

.edge { position: absolute; z-index: 2; touch-action: none; }
.edge-left { top: 14px; bottom: 14px; left: 0; width: 7px; cursor: ew-resize; }
.edge-top { left: 14px; right: 14px; top: 0; height: 6px; cursor: ns-resize; }
.edge-corner { top: 0; left: 0; width: 15px; height: 15px; cursor: nwse-resize; }

.header {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 10px 9px 14px;
    cursor: move;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
}
.title { flex: 1; min-width: 0; }
.title strong { display: block; font-size: 15px; line-height: 1.25; }
.looking { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--ink-soft); white-space: nowrap; }
.looking select {
    flex: 0 1 auto;
    min-width: 0;
    text-overflow: ellipsis;
    padding: 1px 2px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    font-weight: bold;
    color: var(--brand-dark);
    cursor: pointer;
}
.looking select:hover { background: var(--mist); }

.icon-button {
    flex: none;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--ink-soft);
}
.icon-button:hover { background: var(--mist); color: var(--ink); }
.icon-button svg { width: 19px; height: 19px; }

.tabs { flex: none; display: flex; gap: 4px; padding: 0 14px; border-bottom: 1px solid var(--line); }
.tab {
    white-space: nowrap;
    padding: 7px 10px 8px;
    border: 0;
    border-bottom: 3px solid transparent;
    background: none;
    font-size: 13px;
    font-weight: bold;
    color: var(--ink-soft);
}
.tab:hover { color: var(--ink); }
.tab[aria-selected="true"] { color: var(--brand-dark); border-bottom-color: var(--brand); }

.new-chat { margin-left: auto; white-space: nowrap; }

.view { flex: 1; min-height: 0; display: flex; flex-direction: column; }

/* Messages */
.messages {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px 14px 8px;
    display: flex;
    flex-direction: column;
    gap: 14px;
}
.turn { flex: none; display: flex; flex-direction: column; gap: 14px; }
.message { display: flex; gap: 9px; max-width: 100%; }
.message .face { width: 30px; height: 30px; margin-top: 2px; }
.bubble { min-width: 0; padding: 9px 13px; border-radius: 14px; overflow-wrap: anywhere; }
.from-tutor .bubble { background: var(--mist); border-top-left-radius: 4px; }
.from-learner { align-self: flex-end; max-width: 85%; }
.from-learner .bubble { background: var(--brand); color: #fff; border-bottom-right-radius: 4px; white-space: pre-wrap; }
.from-learner .bubble::selection { background: #fff; color: var(--brand-dark); }
.problem .bubble { background: var(--alert-paper); color: var(--alert); }
.problem .detail { margin-top: 4px; font-size: 12px; opacity: .85; }

.bubble > * + * { margin-top: 8px; }
.bubble p, .bubble ul, .bubble ol { margin: 0; }
.bubble > * + p, .bubble > * + ul, .bubble > * + ol { margin-top: 8px; }
.bubble ul, .bubble ol { padding-left: 20px; }
.bubble li + li { margin-top: 3px; }
.bubble code {
    padding: 1px 5px;
    border-radius: 4px;
    background: #e1e7f6;
    font: 13px ui-monospace, Menlo, Consolas, monospace;
}
.stopped { font-size: 12px; color: var(--ink-soft); }
.taken-out { align-self: flex-end; max-width: 85%; margin: -8px 0 0; font-size: 12px; text-align: right; color: var(--ink-soft); }

.thinking { display: flex; align-items: center; gap: 5px; height: 23px; }
.thinking i { width: 7px; height: 7px; border-radius: 50%; background: #8b98c4; animation: bounce 1.1s infinite; }
.thinking i:nth-child(2) { animation-delay: .15s; }
.thinking i:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%, 60%, 100% { transform: none; } 30% { transform: translateY(-5px); } }

.choices { display: flex; flex-wrap: wrap; gap: 7px; padding-left: 39px; }
.choice {
    padding: 6px 12px;
    border: 1.5px solid #b9c6ee;
    border-radius: 16px;
    background: var(--paper);
    font-size: 13px;
    line-height: 1.35;
    text-align: left;
    color: var(--brand-dark);
}
.choice:hover { border-color: var(--brand); background: var(--mist); }

/* Writing a question */
.composer { flex: none; padding: 8px 12px 10px; }
.box {
    display: flex;
    align-items: flex-end;
    gap: 6px;
    padding: 5px 5px 5px 13px;
    border: 1.5px solid #b9c6ee;
    border-radius: 21px;
    background: var(--paper);
}
.box:focus-within { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(61, 95, 217, .16); }
.box textarea {
    flex: 1;
    min-width: 0;
    height: 30px;
    max-height: 120px;
    padding: 4px 0;
    border: 0;
    resize: none;
    background: none;
    line-height: 22px;
}
.box textarea:focus-visible { outline: none; }
.box textarea::placeholder { color: #737b9b; }
.send {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--brand);
    color: #fff;
}
.send:hover { background: var(--brand-dark); }
.send:disabled { background: #c3cbe0; cursor: default; }
.send svg { width: 17px; height: 17px; }
.small-print { margin: 6px 4px 0; font-size: 11.5px; line-height: 1.35; text-align: center; color: var(--ink-soft); }

/* The Block Translator */
.translator-text { flex: none; padding: 12px 14px 10px; border-bottom: 1px solid var(--line); }
.translator-title { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 6px; font-size: 13px; color: var(--ink-soft); }
.translator-title .link { flex: none; }
.translator textarea {
    display: block;
    width: 100%;
    min-height: 90px;
    max-height: 45vh;
    padding: 8px 11px;
    border: 1.5px solid #b9c6ee;
    border-radius: 9px;
    resize: vertical;
    background: var(--paper);
    font: 13px/1.5 ui-monospace, Menlo, Consolas, monospace;
    white-space: pre;
}
.translator textarea:focus { border-color: var(--brand); outline: none; box-shadow: 0 0 0 3px rgba(61, 95, 217, .16); }
.picture { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 12px 14px; background: var(--mist); }
.picture .scripts { overflow: visible; }

/* Settings */
.settings { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 18px 18px; border-top: 1px solid var(--line); }
.settings h2 { margin: 0 0 4px; font-size: 18px; line-height: 1.3; }
.settings p { margin: 0 0 12px; color: var(--ink-soft); font-size: 14px; }
.settings label, .settings legend { display: block; padding: 0; margin: 0 0 4px; font-size: 13px; font-weight: bold; }
.settings fieldset { border: 0; margin: 0 0 14px; padding: 0; }
.field { margin-bottom: 14px; }
.field input {
    display: block;
    width: 100%;
    height: 40px;
    margin-top: 4px;
    font-size: 15px;
    font-weight: normal;
    padding: 0 12px;
    border: 1.5px solid #b9c6ee;
    border-radius: 9px;
    background: var(--paper);
}
.field input:focus { border-color: var(--brand); outline: none; box-shadow: 0 0 0 3px rgba(61, 95, 217, .16); }
.field .secret { -webkit-text-security: disc; }
.field .secret::placeholder { -webkit-text-security: none; }
.field small { display: block; margin-top: 5px; font-size: 12px; line-height: 1.4; color: var(--ink-soft); }
.field .age { width: 90px; }
.settings a { color: var(--brand-dark); }
.switch { display: flex; gap: 4px; padding: 4px; border-radius: 11px; background: var(--mist); }
.switch label { flex: 1; margin: 0; position: relative; }
.switch input { position: absolute; opacity: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
.switch span { display: block; padding: 7px 8px; border-radius: 8px; text-align: center; font-size: 13px; color: var(--ink-soft); }
.switch input:checked + span { background: var(--paper); color: var(--brand-dark); box-shadow: 0 1px 3px rgba(32, 44, 92, .22); }
.switch input:focus-visible + span { outline: 3px solid #8fa8ff; }
.wrong { margin: 0 0 12px !important; padding: 8px 12px; border-radius: 9px; background: var(--alert-paper); color: var(--alert) !important; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.settings .link { margin-bottom: 12px; }
.primary, .secondary { height: 40px; padding: 0 18px; border-radius: 20px; font-weight: bold; white-space: nowrap; }
.primary { flex: 1; border: 0; background: var(--brand); color: #fff; }
.primary:hover { background: var(--brand-dark); }
.secondary { border: 1.5px solid #b9c6ee; background: var(--paper); color: var(--brand-dark); }
.secondary:hover { background: var(--mist); }
.good-to-know { padding: 11px 14px; border-radius: 11px; background: var(--mist); font-size: 13px; }
.good-to-know strong { display: block; margin-bottom: 3px; }
.good-to-know ul { margin: 0; padding-left: 18px; }
.good-to-know li + li { margin-top: 3px; }

/* Scratch blocks */
.snippet { margin: 10px 0 2px; }
.scripts { overflow-x: auto; padding: 4px 2px 8px; }
.script { display: flex; flex-direction: column; align-items: flex-start; width: max-content; }
.script + .script { margin-top: 14px; }
.block, .value, .slot { font-size: 12.5px; font-weight: bold; line-height: 1.2; color: #fff; }
.block { position: relative; border: 1px solid var(--edge); border-radius: 4px; background: var(--fill); white-space: nowrap; }
.block + .block { margin-top: -1px; }
.row { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; min-height: 34px; padding: 4px 9px; }
/* The bump underneath that slots into the next block */
.block::after {
    content: "";
    position: absolute;
    z-index: 1;
    left: 13px;
    bottom: -5px;
    width: 22px;
    height: 5px;
    border: 1px solid var(--edge);
    border-top: 0;
    border-radius: 0 0 5px 5px;
    background: var(--fill);
}
.block.cap::after, .block.lone::after { display: none; }
.block.hat { margin-top: 12px; }
.block.hat::before {
    content: "";
    position: absolute;
    left: -1px;
    top: -12px;
    width: 84px;
    height: 13px;
    border: 1px solid var(--edge);
    border-bottom: 0;
    border-radius: 50px 50px 0 0 / 13px 13px 0 0;
    background: var(--fill);
}
.block.wraps { min-width: 130px; }
.mouth {
    margin: 0 0 0 13px;
    min-height: 22px;
    padding: 0 0 7px;
    border: 1px solid var(--edge);
    border-right: 0;
    border-radius: 4px 0 0 4px;
    background: var(--mist);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
}
.mouth > .block:first-child { margin: -1px 0 0 -1px; }
.mouth > .block + .block { margin-left: -1px; }
.foot { height: 15px; }
.value, .slot { display: inline-flex; align-items: center; gap: 4px; min-height: 24px; }
.value { padding: 2px 8px; border: 1px solid var(--edge); border-radius: 13px; background: var(--fill); white-space: nowrap; }
.value.boolean, .slot.boolean { border-radius: 0; border: 0; padding: 2px 14px; clip-path: polygon(11px 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0 50%); }
.value.boolean { background: var(--edge); }
.slot { min-width: 32px; justify-content: center; padding: 2px 9px; border-radius: 12px; background: #fff; color: #575e75; font-weight: normal; white-space: pre; }
.slot.boolean { min-width: 42px; background: rgba(0, 0, 0, .22); color: #fff; }
.slot.menu { background: rgba(0, 0, 0, .16); color: #fff; }
.slot.menu.square { border-radius: 4px; }
.slot.menu::after { content: ""; border: 4px solid transparent; border-top-color: currentColor; margin: 4px 0 0 2px; }
.slot.blank { background: #fff3b8; color: #6b4e00; font-weight: bold; box-shadow: 0 0 0 2px #ffd84d; }
.flag { width: 15px; height: 17px; }
.note { max-width: 230px; white-space: normal; font-size: 12px; font-weight: normal; color: #5f5633; background: #fef49c; border-radius: 4px; padding: 3px 8px; }
.script > .note, .mouth > .note { margin: 5px 0 5px 6px; }
.named { display: inline-flex; vertical-align: middle; max-width: 100%; margin: 1px 0; }
.named .row { min-height: 25px; padding: 1px 8px; gap: 4px; }
.named .slot, .named .value { min-height: 19px; padding-top: 0; padding-bottom: 0; }
.named .slot { min-width: 24px; }
.named .block { max-width: 100%; white-space: normal; }
.named .block.hat { margin-top: 0; }
.named .block.hat::before { display: none; }
.link { padding: 2px 0; border: 0; background: none; font-size: 12px; font-weight: bold; color: var(--brand-dark); }
.link:hover { text-decoration: underline; }

.for-screen-readers { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
}
`;

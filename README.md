# Scratch Tutor

A tutor that lives inside the [Scratch](https://scratch.mit.edu/) editor. It helps kids and teens work out their own projects, with hints and questions instead of finished answers.

**[Open the live demo](https://spacewalker215.github.io/Scratch-Tutor/scratch/)**

## What it does

**The Helper** is for everybody. It isn't an AI, it needs no key, and it sends nothing anywhere.

- **Checks your project.** It looks for common mistakes, like a question that is only asked once or a message nobody receives, and makes the block glow so you can find it.
- **Shows you how, one step at a time.** Ask "how do I make my cat jump?" and it starts with an idea, then the blocks, then a start with a blank to fill in.
- **Explains blocks.** Ask about any block, or let it explain the ones in your project.

**The Block Translator** turns written blocks into pictures, and your own blocks into text. It uses the way of writing blocks from [scratchblocks](https://github.com/scratchblocks/scratchblocks).

**The AI chat** is optional, and only for ages 13 and up (16 and up in Europe). It reads the scripts in your project, so it can answer questions the Helper can't.

## Using it

1. Click the **Add Extension** button in the bottom left corner of the editor.
2. Pick **Scratch Tutor**. The Helper opens.
3. Ask something, or pick one of the buttons.

Hide the tutor whenever you like. The **Tutor** button in the menu bar brings it back.

### Turning on the AI chat

Open the settings in the top right corner of the tutor, answer the age question, and paste in an [OpenAI key](https://platform.openai.com/api-keys). Under 18, ask a parent or guardian to help.

Adults can also pick **Another service**: anything that uses OpenAI's chat format and allows requests from web pages. Check its age rules before anybody else uses it, because many of them are only for adults.

The key is kept in memory while the page is open and is only sent to the service you picked. Closing or reloading the page forgets it. Set a spending limit on the key if your service has one.

Never put a key in the code. Everything in this project ends up on a public website.

## Ages and privacy

| Age | What works |
| --- | --- |
| Under 13 (under 16 in Europe) | The Helper and the Block Translator |
| Up to 17 | Also the AI chat, with OpenAI only. It uses OpenAI's flagship model, as OpenAI recommends for minors, and every answer has to pass OpenAI's content filter before it is shown. |
| 18 and up | Also the AI chat with any service or model |

Why it works like this: OpenAI [doesn't allow](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance) personal data of children under 13, or under the age of digital consent in their country, unless zero data retention is set up. That age is between 13 and 16 in Europe, so the tutor uses 16 there. It goes by the computer's time zone.

- **The age isn't saved or sent.** If somebody is too young for the AI chat, the browser tab only remembers that it stays off. If a wrong age was typed by accident, open the page in a new tab.
- **What the AI chat sends:** the question, the chat so far, and a description of the project (its scripts, and the names of its sprites, costumes, sounds, variables and lists). Things that look like names, addresses, phone numbers or emails are taken out first, but that can't catch everything.
- **If somebody types that they are too young,** the AI chat turns itself off and the message isn't sent.
- **If somebody types that they may be in danger,** the tutor points them to a grown-up and a helpline, and nothing is sent.
- **The rest of the page:** the site is on GitHub Pages, and GitHub keeps a log of visitors' internet addresses. Scratch's own library of sprites and sounds, and its Text to Speech and Translate blocks, use the Scratch team's servers. Tutorials show pictures in place of videos, because the videos come from a company that keeps viewing statistics.

These are careful defaults, not legal advice. If you run this for a school or a club, check the rules that apply to you. The ages are at the top of `safety.js`.

## Working on it

Open the repo in a Codespace (**Code**, then **Codespaces**) and run:

```bash
./5-compile.sh
```

That adds the tutor to Scratch, builds the editor and serves it on port 8000. Open it from the **Ports** tab. Run it again after changing the code.

| Script | What it does |
| --- | --- |
| `0-setup.sh` | Adds the tutor to the copy of Scratch in the Codespace. Safe to run again. |
| `1-test.sh` | Runs the tests. |
| `2-build.sh` | Builds the editor. |
| `3-run-private.sh` | Serves the built editor on port 8000. |
| `4-publish.sh` | Tests, builds and updates the live site. |
| `5-compile.sh` | Setup, build and serve in one go. |
| `6-commit.sh "Message"` | Commits everything with that message and pushes it. |

### Where things are

| File in `your-scratch-extension/` | What it does |
| --- | --- |
| `index.js` | The extension and its blocks |
| `helper.js` | The Helper: understands a question and picks an answer |
| `helper-topics.js` | What the Helper knows: how-tos, problems, words and ideas |
| `block-help.js` | What every block does |
| `project-checks.js` | Finds common mistakes |
| `safety.js` | Who can use the AI chat, and what never gets sent |
| `ai-client.js` | Talks to the AI service. The models are set at the top. |
| `prompt.js` | How the AI teaches. Change this to change its personality or rules. |
| `project-context.js` | Describes the project in words |
| `panel.js`, `styles.js` | The tutor's window |
| `chat-view.js`, `settings-view.js`, `translator-view.js` | The pages inside the window |
| `message-view.js`, `notation.js` | Draw replies and Scratch blocks |
| `blocks.js` | The wording and color of every block |

`patches/` holds the small changes made to Scratch itself, and `scratch-updates/` decides which package versions it is built with.

### Teaching the Helper something new

Add an entry to the `GUIDES` list in `helper-topics.js`, copying one that is there. `words` are the words in a question that should lead to it, and `build` is the start it shows, with a `?` as the blank. Then run `./1-test.sh`, which checks that every block in it is real and that the Helper finds the topic by its own title.

### Updating packages

The tutor has no npm packages of its own. Scratch does, and the copy of it in the Codespace is from March 2023. `scratch-updates/` lists current versions of the packages that end up in the page people visit, and the build uses those in place of the old ones.

To update one:

1. Change its version in `scratch-updates/package.json`.
2. Run `npm install` in that folder.
3. Run `./5-compile.sh`, then open a project, edit a costume and save, to check that the editor still works.

Keep Scratch's own `package.json` and `package-lock.json` out of this repo. They list hundreds of packages that are only needed to develop Scratch itself.

## License

See [LICENSE](LICENSE).

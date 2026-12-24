# Scratch AI Tutor

An AI tutor that lives inside the [Scratch](https://scratch.mit.edu/) editor. It helps kids aged 9 to 13 work out their own projects, with hints and questions instead of finished answers.

**[Open the live demo](https://spacewalker215.github.io/Scratch-Tutor/scratch/)**

## What it does

- **Knows your project.** The tutor reads the scripts in your project, so it can talk about your sprites, your variables and your bugs.
- **Gives hints first.** It starts with an idea, then points to the right block, then shows a short snippet with a blank to fill in. Simple questions like "what does this block do?" get a straight answer.
- **Shows real blocks.** Blocks in the chat look like the ones in the editor, in the same colors, so they are easy to find.
- **Suggests what to ask next.** Tap a suggestion to keep going.
- **Translates blocks.** The Block Translator tab, powered by [scratchblocks](https://github.com/scratchblocks/scratchblocks), turns written blocks into pictures.

## Using it

1. Click the **Add Extension** button in the bottom left corner of the editor.
2. Pick **Scratch AI Tutor**. The tutor opens.
3. Ask a grown-up to paste in an API key (see below), then press **Start chatting**.

Hide the tutor whenever you like. The **AI Tutor** button in the menu bar brings it back.

## API keys

The tutor needs a key for an AI service:

- **OpenAI**: [get a key here](https://platform.openai.com/api-keys).
- **Another service**: anything that uses OpenAI's chat format and allows requests from web pages, such as OpenRouter or Groq. You need its web address and a model name.

The key is kept in memory while the page is open and is only sent to the service you picked. Closing or reloading the page forgets it. Set a spending limit on the key if your service has one.

Never put a key in the code. Everything in this project ends up on a public website.

## Privacy and safety

Each question is sent to the AI service along with a description of the project: its scripts, and the names of its sprites, costumes, sounds, variables and lists. The tutor tells kids not to share private details, never asks for them, and points kids to a trusted grown-up if something is wrong.

If you run this for children, check the rules of the AI service you use. OpenAI, for example, has [requirements for users under 18](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance), with stricter ones for personal data of children under 13.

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
| `prompt.js` | How the tutor teaches. Change this to change its personality or rules. |
| `ai-client.js` | Talks to the AI service. The default model is set at the top. |
| `project-context.js` | Describes the project for the tutor |
| `panel.js`, `styles.js` | The tutor's window |
| `message-view.js`, `notation.js` | Draw replies and Scratch blocks |
| `blocks.js` | The wording and color of every block |

`patches/` holds the small changes made to Scratch itself, and `scratch-updates/` decides which package versions it is built with.

### Updating packages

The tutor has no npm packages of its own. Scratch does, and the copy of it in the Codespace is from March 2023. `scratch-updates/` lists current versions of the packages that end up in the page people visit, and the build uses those in place of the old ones.

To update one:

1. Change its version in `scratch-updates/package.json`.
2. Run `npm install` in that folder.
3. Run `./5-compile.sh`, then open a project, edit a costume and save, to check that the editor still works.

Keep Scratch's own `package.json` and `package-lock.json` out of this repo. They list hundreds of packages that are only needed to develop Scratch itself.

## License

See [LICENSE](LICENSE).

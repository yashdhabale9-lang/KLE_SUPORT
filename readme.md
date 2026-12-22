# KLE Support Bot

A Telegram support bot built with Node.js. It answers users' questions with Google's Gemini AI model and can share a location pin on request.

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the bot](#running-the-bot)
- [Bot commands](#bot-commands)
- [Code walkthrough](#code-walkthrough)
- [Customization](#customization)
- [Troubleshooting](#troubleshooting)
- [Known limitations and next steps](#known-limitations-and-next-steps)
- [License](#license)

---

## Features

- **Welcome message**: `/start` greets the user.
- **Location sharing**: `/location` sends a map pin (latitude `15.5553`, longitude `73.7517`).
- **AI answers**: any other text message goes to Google Gemini (`gemini-3.5-flash-lite`), and the bot replies with Gemini's answer.
- **Secrets kept out of the code**: the API keys live in a `.env` file, which git ignores.

---

## How it works

```
┌──────────────┐   message    ┌──────────────┐   prompt    ┌──────────────────┐
│ Telegram user│ ───────────▶ │    bot.js    │ ──────────▶ │    gemini.js     │
│              │              │  (Telegraf)  │             │ (@google/genai)  │
│              │ ◀─────────── │              │ ◀────────── │                  │
└──────────────┘    reply     └──────────────┘ answer text └────────┬─────────┘
                                                                    │
                                                                    ▼
                                                           Google Gemini API
```

1. A user sends a message to the bot on Telegram.
2. `bot.js` receives it through Telegraf, which uses long polling.
3. Commands (`/start`, `/location`) get a fixed reply.
4. Any other text goes to `apicall()` in `gemini.js`.
5. `apicall()` sends the text to Gemini and returns the reply text.
6. The bot sends that text back to the user.

---

## Project structure

```
klesupportbot/
├── bot.js             # Entry point: creates the Telegram bot and its handlers
├── gemini.js          # Calls the Gemini API: apicall(query) → answer text
├── package.json       # Project details and dependencies
├── package-lock.json  # Exact installed dependency versions
├── .env               # Secret keys (you create this; git ignores it)
├── .gitignore         # Keeps .env and node_modules/ out of git
└── readme.md          # This file
```

---

## Tech stack

| Package | Version | Purpose |
|---|---|---|
| [telegraf](https://telegraf.js.org/) | ^4.16.3 | Telegram Bot API framework |
| [@google/genai](https://www.npmjs.com/package/@google/genai) | ^3.12.0 | Official Google Gemini SDK |
| [dotenv](https://www.npmjs.com/package/dotenv) | ^18.0.10 | Loads variables from `.env` into `process.env` |
| express | ^5.3.0 | Installed but **not used yet** |
| axios | ^1.22.0 | Installed but **not used yet** |

The module system is CommonJS (`require` / `module.exports`).

---

## Prerequisites

- **Node.js** 18 or newer, and **npm**
- A **Telegram bot token**: in Telegram, message [@BotFather](https://t.me/BotFather), send `/newbot`, and follow the steps
- A **Gemini API key**: create one in [Google AI Studio](https://aistudio.google.com/apikey)

---

## Installation

```bash
# 1. Go to the project folder
cd klesupportbot

# 2. Install the dependencies
npm install
```

---

## Configuration

Create a `.env` file in the project root:

```env
BOTTOKEN=your_telegram_bot_token_here
GEMINIKEY=your_gemini_api_key_here
```

| Variable | Used in | Description |
|---|---|---|
| `BOTTOKEN` | `bot.js` | Telegram bot token from BotFather |
| `GEMINIKEY` | `gemini.js` | Google Gemini API key |

> ⚠️ Never commit `.env`. `.gitignore` already excludes it. If a key does leak, revoke it and create a new one.

---

## Running the bot

```bash
node bot.js
```

When the bot is up, the terminal prints:

```
bot is started
```

Open your bot in Telegram and send `/start`. Press `Ctrl + C` to stop the bot.

> Tip: add a start script to `package.json` so you can run `npm start`:
> ```json
> "scripts": {
>   "start": "node bot.js"
> }
> ```

---

## Bot commands

| Input | What the bot does |
|---|---|
| `/start` | Replies "Hi,I am kle support bot" |
| `/location` | Sends a location pin at `15.5553, 73.7517` |
| Any other text | Sends the text to Gemini and replies with the answer |

To show these commands in Telegram's menu, register them with BotFather using `/setcommands`:

```
start - Start the bot
location - Get our location
```

---

## Code walkthrough

### `bot.js`: entry point

```js
const { Telegraf } = require('telegraf')
const apicall = require('./gemini')
const dotenv = require('dotenv')
dotenv.config()                                   // load .env

const bot = new Telegraf(process.env.BOTTOKEN)    // connect with the bot token

bot.start((ctx) => ctx.reply('Hi,I am kle support bot'))          // /start

bot.command('location', (ctx) =>
  ctx.replyWithLocation(15.5553, 73.7517))                         // /location

bot.on('text', async (ctx) => {                                    // any other text
  let response = await apicall(ctx.message.text)
  ctx.reply(response)
})

bot.launch()                                      // start long polling
console.log("bot is started")
```

Handlers are registered in this order: `start`, then `command('location')`, then `on('text')`. Telegraf runs the first handler that matches, so commands never reach the Gemini handler.

### `gemini.js`: Gemini client

```js
const { GoogleGenAI } = require("@google/genai")
const ai = new GoogleGenAI({ apiKey: process.env.GEMINIKEY })

async function apicall(query) {
  const interaction = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: query,
  })
  return interaction.output_text
}

module.exports = apicall
```

- It uses the Interactions API (`ai.interactions.create`) from the `@google/genai` SDK.
- It sends the user's message unchanged as `input`, with no system prompt and no chat history.
- It returns only the reply text (`output_text`).

---

## Customization

**Change the welcome message**: edit the text in `bot.start(...)` in `bot.js`.

**Change the location**: edit the coordinates in `replyWithLocation(lat, lng)`.

**Change the Gemini model**: edit `model` in `gemini.js`.

**Keep answers on support topics**: put instructions in front of the user's message, for example:

```js
const SYSTEM = `You are the KLE support assistant. Answer briefly and politely.
If a question is not about KLE, say you can only help with KLE-related queries.`;

const interaction = await ai.interactions.create({
  model: "gemini-3.5-flash-lite",
  input: `${SYSTEM}\n\nUser question: ${query}`,
});
```

**Add a command**:

```js
bot.command('contact', (ctx) => ctx.reply('Email: support@example.com'))
```

Register a new command before `bot.on('text', ...)`. If it comes after, the Gemini handler catches the message first.

---

## Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| `401 Unauthorized` / bot does not start | `BOTTOKEN` is missing or wrong. Check `.env`. |
| `409 Conflict: terminated by other getUpdates request` | Another copy of the bot is running. Stop it first. |
| Bot starts but crashes on a message | Gemini rejected the request: the key is wrong, the quota is used up, or the model name is invalid. Read the error in the terminal. |
| Bot replies with nothing or an error | `output_text` was empty, for example because a safety filter blocked the answer. Add a fallback (see below). |
| `Cannot find module ...` | Run `npm install`. |

---

## Known limitations and next steps

These are suggested improvements to the current code:

1. **No error handling**: if the Gemini call fails, the text handler throws and the user gets no reply. Wrap it like this:
   ```js
   bot.on('text', async (ctx) => {
     try {
       const response = await apicall(ctx.message.text)
       await ctx.reply(response || "Sorry, I couldn't come up with an answer.")
     } catch (err) {
       console.error(err)
       await ctx.reply("Sorry, something went wrong. Please try again.")
     }
   })
   ```
2. **No typing indicator**: call `ctx.sendChatAction('typing')` before the Gemini call so users can see the bot is working.
3. **No conversation memory**: each message is answered on its own. Store recent messages for each `ctx.chat.id` to keep context.
4. **No shutdown handling**: add the following so the bot stops cleanly:
   ```js
   process.once('SIGINT', () => bot.stop('SIGINT'))
   process.once('SIGTERM', () => bot.stop('SIGTERM'))
   ```
5. **Unused dependencies**: `express` and `axios` are installed but not used. Remove them, or use Express to switch to webhooks when you deploy.
6. **Long replies**: Telegram limits a message to 4096 characters. Split longer Gemini answers into several messages.
7. **No `start` script or tests**: add `"start": "node bot.js"` and some basic tests.
8. **`dotenv.config()` runs twice** (once in each file). This does no harm, but calling it once at the top of `bot.js` is enough.

---

## License

ISC. Author: rohan.
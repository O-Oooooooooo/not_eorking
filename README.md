# AI Chatbot

A full-stack AI chatbot application built with React, Express, and the Poe API (OpenAI-compatible chat completions). Features streaming responses, conversation history, and a modern dark-mode UI.

## Prerequisites

- **Node.js 18+** (recommended: use [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm) for version management)

## Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ai-chatbot
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```
   This installs dependencies for the root, client, and server.

3. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add your Poe API key (from `poe.com/api/keys`):
   ```
   POE_API_KEY=your_poe_api_key_here
   PORT=3001
   ```

4. **Run the application**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   Navigate to [http://localhost:5173](http://localhost:5173)

## Project Structure

```
ai-chatbot/
├── client/          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── types/
│   └── ...
├── server/          # Express + TypeScript backend
│   └── src/
│       ├── routes/
│       └── services/
├── .env.example
└── package.json
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install all dependencies (root, client, server) |
| `npm run dev` | Start client (port 5173) and server (port 3001) concurrently |
| `npm run build` | Build both client and server for production |

## Features

- **Streaming responses** — Real-time token streaming from Claude
- **Conversation history** — Saved in localStorage, persists across sessions
- **Settings panel** — System prompt, temperature, max tokens, model selection
- **Dark/light mode** — Toggle with persistence
- **Mobile responsive** — Collapsible sidebar, hamburger menu
- **Markdown rendering** — Bold, code blocks, lists in messages

## API Key

Get your Poe API key from `poe.com/api/keys`.

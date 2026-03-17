# VeloFrank

Ebike finder powered by ElevenLabs voice AI + Claude recommendations.

## Stack

- React (Create React App)
- ElevenLabs Conversational AI (`@11labs/client`)
- Vercel (hosting + serverless API)
- Anthropic Claude (recommendation engine)

## Local dev

```bash
npm install
npm start
```

For local API testing, create `.env.local`:
```
ANTHROPIC_API_KEY=sk-ant-...
```

## Deploy to Vercel via GitHub

1. Push this repo to GitHub
2. Go to vercel.com → New Project → Import your repo
3. Framework: **Create React App** (auto-detected)
4. Before deploying, add environment variable:
   - Key: `ANTHROPIC_API_KEY`
   - Value: your Anthropic API key (sk-ant-...)
5. Hit Deploy

## Project structure

```
velofrank/
  api/
    recommend.js   ← serverless function, keeps API key server-side
  src/
    App.jsx        ← full React app
  public/
    index.html
```

## Swap the ElevenLabs agent

In `src/App.jsx`:
```js
const AGENT_ID = "agent_9201kkyt2s3mf2mapxx9e1dd9zrv";
```

# VeloFrank

Ebike finder powered by ElevenLabs voice AI. Short conversation → personalised recommendation link.

## Stack

- React (Create React App)
- ElevenLabs Conversational AI (`@11labs/client`)
- Vercel (hosting)

## Local dev

```bash
npm install
npm start
```

## Deploy to Vercel via GitHub

1. Push this repo to GitHub
2. Go to vercel.com → New Project → Import your repo
3. Framework: Create React App (auto-detected)
4. Build command: `npm run build`
5. Output directory: `build`
6. Hit Deploy

No environment variables needed — agent ID is hardcoded in src/App.jsx.

## Swap the agent

In src/App.jsx, update this line:

const AGENT_ID = "agent_9201kkyt2s3mf2mapxx9e1dd9zrv";

## Email delivery

The EmailStep onSubmit currently just advances the step.
Wire in your preferred delivery method (Resend, webhook, Zapier, etc.) before go-live.

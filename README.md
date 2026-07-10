# Voice Note Studio

Turn any voice note into a clean transcript and a clear summary.

- **Transcription** runs entirely in the browser (audio never leaves the device).
- **Summary** is written by a secure serverless function that holds the API key, so the key is never exposed to the browser. An on-device fallback summary is available for offline use.

## How it works
- `index.html` — the whole front end (upload, in-browser transcription via Whisper, calls `/api/summarize`).
- `api/summarize.js` — serverless summary function for **Vercel**.
- `netlify/functions/summarize.js` — the same function for **Netlify**.
- `netlify.toml` — Netlify config (publish `.`, functions in `netlify/functions`, rewrites `/api/summarize`).

## Deploy
1. Push this repo to your host (Netlify or Vercel), connected to GitHub.
2. Add one environment variable in the host dashboard:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** a Google Gemini API key from https://aistudio.google.com/apikey
3. Trigger a deploy so the function picks up the key.
4. Open the site URL, add an audio file, and click **Transcribe & summarize**.

The key lives only in the host's environment settings, never in this repo or in the browser.

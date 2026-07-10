// Vercel serverless function. Reads the secret key from the environment,
// so the key is never sent to the browser. Set GEMINI_API_KEY in the
// project's Environment Variables in the Vercel dashboard.
export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.status(500).json({ error: 'Server is missing GEMINI_API_KEY. Add it in the hosting dashboard.' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const transcript = ((body && body.transcript) || '').toString().slice(0, 20000).trim();
  if (!transcript) { res.status(400).json({ error: 'No transcript provided' }); return; }

  const prompt =
    'You summarize voice notes (transcribed audio) into a clear, faithful summary. ' +
    'The transcript may contain small errors.\n\n' +
    'Summarize what the speaker is saying in 1 to 3 short, clear sentences. Capture the message and any instruction, ' +
    'request, or decision in it. Do not invent anything, keep the meaning exactly, and include no greetings or preamble. ' +
    'Reply with only the summary.\n\nTranscript:\n"""' + transcript + '"""';

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-2.0-flash-lite'];
  let lastErr = '';
  for (const model of models) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(key), {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      if (!r.ok) { try { lastErr = (await r.json()).error?.message || ('status ' + r.status); } catch (e) { lastErr = 'status ' + r.status; } continue; }
      const data = await r.json();
      const cand = (data.candidates || [])[0] || {};
      const text = ((cand.content || {}).parts || []).map(p => p.text || '').join('').trim();
      if (text) { res.status(200).json({ summary: text, model }); return; }
      lastErr = 'empty response';
    } catch (e) { lastErr = (e && e.message) || String(e); }
  }
  res.status(502).json({ error: 'Summary service could not complete: ' + lastErr });
}

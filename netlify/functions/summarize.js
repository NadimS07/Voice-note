// Netlify function equivalent. Set GEMINI_API_KEY in Site settings ->
// Environment variables. The netlify.toml redirect maps /api/summarize here.
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { statusCode: 500, body: JSON.stringify({ error: 'Server is missing GEMINI_API_KEY. Add it in the hosting dashboard.' }) };

  let body = {};
  try { body = JSON.parse(event.body || '{}'); } catch (e) { body = {}; }
  const transcript = ((body.transcript) || '').toString().slice(0, 20000).trim();
  if (!transcript) return { statusCode: 400, body: JSON.stringify({ error: 'No transcript provided' }) };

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
      if (text) return { statusCode: 200, body: JSON.stringify({ summary: text, model }) };
      lastErr = 'empty response';
    } catch (e) { lastErr = (e && e.message) || String(e); }
  }
  return { statusCode: 502, body: JSON.stringify({ error: 'Summary service could not complete: ' + lastErr }) };
};

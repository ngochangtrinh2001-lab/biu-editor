export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY' });
  }

  try {
    const { prompt = '', images = [] } = req.body || {};
    const parts = [];

    for (const img of images) {
      if (img?.data && img?.mimeType) {
        parts.push({ inline_data: { mime_type: img.mimeType, data: img.data } });
      }
    }
    if (prompt) parts.push({ text: prompt });

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] })
      }
    );

    const data = await r.json();
    if (!r.ok) {
      const code = r.status === 429 ? 'rate_limited' : 'upstream_error';
      return res.status(r.status).json({ error: data?.error?.message || 'AI error', code });
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('') || '';

    return res.status(200).json({ text, truncated: false });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
}

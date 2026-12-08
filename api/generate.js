export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { notes } = req.body || {};
  if (!notes || typeof notes !== 'string' || !notes.trim()) {
    return res.status(400).json({ error: 'Please paste some study notes first.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing in Vercel.' });
  }

  const prompt = `Create 4 concise study flashcards from these notes. Return ONLY a JSON array in this exact format:
[{"q":"question","a":"short answer","options":["option 1","option 2","option 3"],"correct":0}]
Notes:
${notes.slice(0, 4000)}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gemini API error' });
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const cards = JSON.parse(rawText);
    return res.status(200).json({ cards });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to generate flashcards.' });
  }
}

// api/chat.js - Vercel Serverless Function (CommonJS)
// Model: google/gemini-2.5-flash via OpenRouter (سريع جداً ومتوافق مع Vercel 10s timeout)

module.exports = async function handler(req, res) {

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'OPENROUTER_API_KEY missing', code: 'NO_API_KEY' });
  }

  let userMessage = '';
  let conversationHistory = [];
  try {
    userMessage = req.body.message || '';
    conversationHistory = req.body.history || [];
  } catch (e) {
    return res.status(400).json({ error: 'Invalid body', code: 'INVALID_BODY' });
  }

  if (!userMessage.trim()) {
    return res.status(400).json({ error: 'Empty message', code: 'EMPTY_MESSAGE' });
  }

  // إعداد الرسائل وتضمين سجل المحادثة إن وجد
  const messages = [...conversationHistory];
  messages.push({ role: 'user', content: userMessage });

  try {
    // إرسال الطلب إلى OpenRouter واستهداف نموذج سريع يتفادى الـ Timeout
    const response = await fetch("https://openrouter.ai", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://vercel.com", // اختياري لتصنيفات OpenRouter
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash", 
        messages: messages,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json({ error: errorData, code: 'OPENROUTER_ERROR' });
    }

    const data = await response.json();
    const botReply = data.choices[0].message.content;

    // إرجاع الإجابة الناجحة للمتصفح
    return res.status(200).json({ reply: botReply });

  } catch (error) {
    return res.status(500).json({ error: error.message, code: 'SERVER_FETCH_ERROR' });
  }
};

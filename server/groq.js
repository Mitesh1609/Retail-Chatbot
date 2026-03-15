import Groq from 'groq-sdk';
import dotenv from 'dotenv';
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const parseOrder = async (userMessage, products, language = 'en') => {
  try {
    const productList = products
      .map(p => `- ID:${p.id} | ${p.name} | ₹${p.price} | ${p.unit}`)
      .join('\n');

    const prompt = `You are an order parser for a retail shop in India.
You understand both English and Hindi messages.

Available products:
${productList}

Customer message: "${userMessage}"

Rules:
1. Match items to closest product (handle typos, Hindi names)
2. Extract quantities (default 1 if not mentioned)
3. Return ONLY valid JSON, nothing else

If it's an order:
{"type": "order", "items": [{"id": 1, "name": "Rice 1kg", "price": 60, "unit": "kg", "quantity": 2}], "notFound": []}

If it's a greeting or question (in English or Hindi):
{"type": "chat", "reply": "friendly response in same language as customer"}

If asking for product list:
{"type": "catalog"}`;

    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 500,
    });

    const raw = response.choices[0].message.content;
    const clean = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);

  } catch (error) {
    console.error('Groq error:', error);
    return { type: 'chat', reply: 'Sorry, I could not understand. Please try again!' };
  }
};
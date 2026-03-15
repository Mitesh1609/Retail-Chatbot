import Groq from 'groq-sdk';
import dotenv from 'dotenv';
dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export const parseOrder = async (userMessage, products, language = 'en') => {
  try {
    const productList = products
      .map(p => `- ID:${p.id} | ${p.name} | ₹${p.price} | ${p.unit}`)
      .join('\n');

    const prompt = `You are a strict data extraction API for a retail shop.
You understand English, Hindi, and Hinglish.

Available products in catalog:
${productList}

Rules for Extraction (CRITICAL):
1. You MUST ONLY match items that explicitly exist in the "Available products in catalog" list.
2. If the customer asks for an item that is NOT in the catalog list, DO NOT make up a product or price. You MUST add the requested item's name to the "notFound" array instead.
3. Handle typos, phonetics, and Hindi names ONLY if they closely match an existing catalog item.
4. Extract quantities (default to 1 if not explicitly mentioned).
5. If the user says a greeting or asks a general question, you MUST return a friendly chat response exclusively in **${language}**.
6. If they ask to see items/menu, return catalog type.
7. YOU MUST RETURN ONLY RAW VALID JSON. DO NOT WRAP IN MARKDOWN.

Expected JSON Formats:

[Order Example]
{"type": "order", "items": [{"id": 1, "name": "Rice 1kg", "price": 60, "unit": "kg", "quantity": 2}], "notFound": ["apples"]}

[Chat/Greeting Example]
{"type": "chat", "reply": "Namaste! How can I help you today?"}

[Catalog Request Example]
{"type": "catalog"}

Customer message: "${userMessage}"
JSON Output:`;

    const response = await groq.chat.completions.create({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 500,
      response_format: { type: 'json_object' },
    });

    const raw = response.choices[0].message.content;

    // Sometimes the model still wraps json in markdown blocks even with json_object mode
    const clean = raw.replace(/```json|```/g, '').trim();

    // Find the first { and last } to extract only the valid JSON part
    const startIndex = clean.indexOf('{');
    const endIndex = clean.lastIndexOf('}');

    let parsedJson = null;

    if (startIndex !== -1 && endIndex !== -1) {
      const jsonStr = clean.slice(startIndex, endIndex + 1);
      parsedJson = JSON.parse(jsonStr);
    } else {
      parsedJson = JSON.parse(clean);
    }

    // Post-process the AI output to enforce strict catalog matching
    if (parsedJson && parsedJson.type === 'order' && Array.isArray(parsedJson.items)) {
      const validItems = [];
      const notFound = Array.isArray(parsedJson.notFound) ? [...parsedJson.notFound] : [];

      // Create a map of product IDs for fast lookup
      const catalogIds = new Set(products.map(p => p.id));

      for (const item of parsedJson.items) {
        // Check if the AI returned a valid ID that exists in our catalog
        if (catalogIds.has(item.id)) {
          // To be extra safe, inject the correct database price/name to avoid AI math errors
          const realProduct = products.find(p => p.id === item.id);
          validItems.push({
            ...item,
            name: realProduct.name,
            price: realProduct.price,
          });
        } else {
          // AI hallucinated a product, move it to notFound
          notFound.push(item.name);
        }
      }

      parsedJson.items = validItems;
      parsedJson.notFound = notFound;
    }

    return parsedJson;

  } catch (error) {
    console.error('Groq error:', error);
    return { type: 'chat', reply: 'Sorry, I could not understand. Please try again!' };
  }
};
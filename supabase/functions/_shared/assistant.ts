export type AssistantReply = { explanation: string; actions: string[] };

export function parseAssistantReply(value: unknown): AssistantReply {
  if (!value || typeof value !== 'object') throw new Error('Invalid assistant response');
  const { explanation, actions } = value as Record<string, unknown>;
  if (typeof explanation !== 'string' || !explanation.trim() || explanation.length > 2000 ||
    !Array.isArray(actions) || actions.length > 5 || actions.some(a => typeof a !== 'string' || !a.trim() || a.length > 500)) {
    throw new Error('Invalid assistant response');
  }
  return { explanation, actions };
}

// The caller supplies already computed facts. The model only explains them.
export async function explainInventory(apiKey: string, question: string, facts: unknown, fetcher: typeof fetch = fetch): Promise<AssistantReply> {
  const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: 'Отвечай по-русски о запасах. Объясняй только предоставленные расчёты. Не вычисляй новые числа и не придумывай факты. Верни JSON с explanation (строка) и actions (массив строк). Укажи упрощённость модели.' }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify({ question, calculatedFacts: facts }) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT', properties: { explanation: { type: 'STRING' }, actions: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['explanation', 'actions'] } },
    }),
  });
  if (!response.ok) throw new Error('Gemini request failed');
  const body = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = body.candidates?.[0]?.content?.parts?.map(p => p.text ?? '').join('');
  if (!text) throw new Error('Empty Gemini response');
  return parseAssistantReply(JSON.parse(text));
}

import { createServerFn } from '@tanstack/react-start';
import { products, productForecasts } from './demo-data';
import { explainInventory } from '../../supabase/functions/_shared/assistant';

export const askFreshMind = createServerFn({ method: 'POST' })
  .inputValidator((input: { question: string }) => {
    if (typeof input?.question !== 'string' || !input.question.trim() || input.question.length > 1000) {
      throw new Error('Введите вопрос длиной до 1000 символов');
    }
    return { question: input.question.trim() };
  })
  .handler(async ({ data }) => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) return { mode: 'unavailable' as const, text: 'Gemini пока недоступен. Обратитесь к разработчику проекта.' };
    try {
      const reply = await explainInventory(key, data.question, {
        source: 'Синтетические демонстрационные данные FreshMind',
        products: products.map(p => ({
          name: p.name, quantity: p.quantity, price: p.price, cost: p.cost,
          expiry: p.expiry, risk: p.risk, exampleForecast: productForecasts[p.id],
          exampleDiscount: p.discount, exampleRecommendedPrice: p.recommendedPrice,
        })),
      });
      return { mode: 'gemini' as const, text: [reply.explanation, ...reply.actions].join('\n') };
    } catch {
      return { mode: 'unavailable' as const, text: 'Не удалось получить ответ Gemini. Попробуйте позже.' };
    }
  });

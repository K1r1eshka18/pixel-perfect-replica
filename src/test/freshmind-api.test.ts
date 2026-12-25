import { describe, expect, it } from 'vitest';
import { createApi, parseCsv, type InventoryRepository } from '../../supabase/functions/_shared/api.ts';
import { parseAssistantReply } from '../../supabase/functions/_shared/assistant.ts';

describe('FreshMind API helpers', () => {
  it('parses quoted CSV fields and rejects invalid dates', () => {
    const header = 'sku,name,category,price,cost,quantity,expires_on';
    expect(parseCsv(`${header}\nA,"Milk, 1 L",Dairy,100,70,5,2026-12-25`)[0]?.name).toBe('Milk, 1 L');
    expect(() => parseCsv(`${header}\nA,Milk,Dairy,100,70,5,2026-02-31`)).toThrow();
  });
  it('returns product lists and rejects malformed assistant replies', async () => {
    const repo: InventoryRepository = { list: async () => [], importRows: async rows => ({ imported: rows.length }) };
    const response = await createApi(repo, '')(new Request('https://example.test/products'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
    expect(() => parseAssistantReply({ explanation: 'ok', actions: [42] })).toThrow();
  });
});

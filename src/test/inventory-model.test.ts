import { describe, expect, it } from 'vitest';
import { analyzeInventory, forecastDemand, recommendDiscount } from '../../supabase/functions/_shared/inventory-model';

describe('demand forecast', () => {
  it('returns seven calendar days and flags sparse history', () => {
    const result = forecastDemand([{ date: '2026-12-24', quantity: 28 }], '2026-12-25');
    expect(result.points).toHaveLength(7);
    expect(result.points[0]?.date).toBe('2026-12-25');
    expect(result.confidence).toBe('low');
  });
  it('predicts constant demand for a complete flat history', () => {
    const sales = Array.from({ length: 28 }, (_, i) => ({ date: new Date(Date.UTC(2026, 10, 27 + i)).toISOString().slice(0, 10), quantity: 10 }));
    expect(forecastDemand(sales, '2026-12-25').points.map(p => p.quantity)).toEqual(Array(7).fill(10));
  });
});

describe('inventory risk', () => {
  it('allocates demand to the earliest expiry first', () => {
    const result = analyzeInventory([{ quantity: 20, expiresOn: '2026-12-26' }, { quantity: 10, expiresOn: '2026-12-25' }], 5, '2026-12-25');
    expect(result.quantity).toBe(30);
    expect(result.batches[0]?.surplus).toBe(5);
    expect(result.batches[0]?.risk).toBe('high');
    expect(result.surplus).toBe(20);
  });
  it('marks expired stock as surplus', () => {
    expect(analyzeInventory([{ quantity: 3, expiresOn: '2026-12-24' }], 10, '2026-12-25').surplus).toBe(3);
  });
});

describe('discounts', () => {
  it('limits discounts to cost and returns none if no candidate is feasible', () => {
    expect(recommendDiscount({ price: 100, cost: 88 }, 1, 80, 100)?.percent).toBe(10);
    expect(recommendDiscount({ price: 100, cost: 99 }, 1, 80, 100)).toBeNull();
  });
  it('does not discount without surplus', () => {
    expect(recommendDiscount({ price: 100, cost: 50 }, 1, 0, 10)).toBeNull();
  });
});

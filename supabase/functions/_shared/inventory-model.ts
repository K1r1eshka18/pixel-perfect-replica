export type Sale = { date: string; quantity: number };
export type Batch = { quantity: number; expiresOn: string };
export type ProductEconomics = { price: number; cost: number };

const DAY = 86_400_000;

// Dates are UTC calendar dates, formatted YYYY-MM-DD.
function dayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY);
}

export function forecastDemand(sales: Sale[], today: string) {
  const end = dayNumber(today);
  const daily = new Map<number, number>();
  for (const sale of sales) {
    const day = dayNumber(sale.date);
    if (day >= end - 28 && day < end) daily.set(day, (daily.get(day) ?? 0) + sale.quantity);
  }
  // Missing days in the observation window count as zero sales.
  const days = Array.from({ length: 28 }, (_, i) => daily.get(end - 28 + i) ?? 0);
  const observedDays = daily.size;
  const mean = days.reduce((a, b) => a + b, 0) / 28;
  const points = Array.from({ length: 7 }, (_, i) => {
    const weekday = days.filter((_, j) => j % 7 === i);
    const seasonal = weekday.reduce((a, b) => a + b, 0) / 4;
    const quantity = Math.round((mean + seasonal) / 2);
    return { date: new Date((end + i) * DAY).toISOString().slice(0, 10), quantity };
  });
  return { points, observedDays, method: '28-day weekday blended mean', confidence: observedDays < 14 ? 'low' : 'limited' };
}

export function analyzeInventory(batches: Batch[], dailyDemand: number, today: string) {
  const current = dayNumber(today);
  let quantity = 0;
  let remainingDemand = Math.max(0, dailyDemand);
  let elapsed = 0;
  const details = [...batches].sort((a, b) => dayNumber(a.expiresOn) - dayNumber(b.expiresOn)).map(batch => {
    const daysLeft = dayNumber(batch.expiresOn) - current;
    quantity += batch.quantity;
    // Allocate expected demand to earliest-expiring batches first.
    const horizon = Math.max(0, daysLeft + 1);
    remainingDemand += Math.max(0, horizon - elapsed) * Math.max(0, dailyDemand);
    if (elapsed === 0) remainingDemand -= Math.max(0, dailyDemand);
    elapsed = Math.max(elapsed, horizon);
    const expectedSales = daysLeft < 0 ? 0 : Math.min(batch.quantity, Math.max(0, remainingDemand));
    remainingDemand -= expectedSales;
    const surplus = Math.max(0, Math.ceil(batch.quantity - expectedSales));
    const risk = surplus === 0 ? 'low' : daysLeft <= 2 ? 'high' : daysLeft <= 7 ? 'medium' : 'low';
    return { ...batch, daysLeft, surplus, risk };
  });
  return { quantity, surplus: details.reduce((sum, b) => sum + b.surplus, 0), batches: details };
}

export function recommendDiscount(product: ProductEconomics, daysLeft: number, surplus: number, quantity: number) {
  if (daysLeft < 0 || surplus <= 0 || quantity <= 0 || product.price <= 0) return null;
  const share = surplus / quantity;
  const target = daysLeft <= 1 ? (share >= 0.5 ? 20 : 15) : daysLeft <= 3 ? (share >= 0.5 ? 15 : 10) : 5;
  const candidates = [5, 10, 15, 20].filter(percent => percent <= target && Math.floor(product.price * (100 - percent)) / 100 >= product.cost);
  const percent = candidates.at(-1);
  if (!percent) return null;
  return { percent, price: Math.floor(product.price * (100 - percent)) / 100, model: 'simplified heuristic' };
}

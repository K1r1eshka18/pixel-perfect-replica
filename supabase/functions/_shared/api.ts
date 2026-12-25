import { analyzeInventory, forecastDemand, recommendDiscount, type Batch, type Sale } from './inventory-model.ts';
import { explainInventory } from './assistant.ts';

export type Product = { id: string; sku: string; name: string; category: string; price: number; cost: number };
export type ProductData = { product: Product; batches: Batch[]; sales: Sale[] };
export type ImportRow = { sku: string; name: string; category: string; price: number; cost: number; quantity: number; expiresOn: string };

// Implement this interface with the project's Supabase data access layer.
export interface InventoryRepository {
  list(): Promise<ProductData[]>;
  importRows(rows: ImportRow[]): Promise<{ imported: number }>;
}

export function calculate(data: ProductData, today: string) {
  const forecast = forecastDemand(data.sales, today);
  const daily = forecast.points.reduce((sum, p) => sum + p.quantity, 0) / 7;
  const inventory = analyzeInventory(data.batches, daily, today);
  const recommendations = inventory.batches.map(batch => ({
    expiresOn: batch.expiresOn,
    discount: recommendDiscount(data.product, batch.daysLeft, batch.surplus, batch.quantity),
  })).filter(item => item.discount !== null);
  return { product: data.product, inventory, forecast, recommendations, model: 'Упрощённая статистическая модель' };
}

// CSV with a header row, comma delimiters, quoted fields and escaped quotes.
export function parseCsv(csv: string): ImportRow[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (c === '"') {
      if (quoted && csv[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ',') { row.push(field); field = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && csv[i + 1] === '\n') i++;
      row.push(field); if (row.some(Boolean)) rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (quoted) throw new Error('Unclosed CSV field');
  row.push(field); if (row.some(Boolean)) rows.push(row);
  const header = rows.shift()?.map(s => s.replace(/^\uFEFF/, '').trim());
  const keys = ['sku', 'name', 'category', 'price', 'cost', 'quantity', 'expires_on'];
  if (!header || keys.some(k => !header.includes(k))) throw new Error('Invalid CSV header');
  return rows.map((values, index) => {
    const get = (key: string) => values[header.indexOf(key)]?.trim() ?? '';
    const price = Number(get('price')), cost = Number(get('cost')), quantity = Number(get('quantity'));
    const expiresOn = get('expires_on');
    if (!get('sku') || !get('name') || !get('category') || !get('price') || !get('cost') || !get('quantity') ||
      !Number.isFinite(price) || !Number.isFinite(cost) || price < 0 || cost < 0 || !Number.isInteger(quantity) || quantity < 0 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || !Number.isFinite(Date.parse(expiresOn)) || new Date(expiresOn).toISOString().slice(0, 10) !== expiresOn) {
      throw new Error(`Invalid CSV row ${index + 2}`);
    }
    return { sku: get('sku'), name: get('name'), category: get('category'), price, cost, quantity, expiresOn };
  });
}

// HTTP adapter for a future Edge Function entry point.
export function createApi(repo: InventoryRepository, geminiKey: string) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const route = url.pathname.split('/').filter(Boolean).at(-1);
    try {
      if (request.method === 'POST' && route === 'import') {
        let rows: ImportRow[];
        try { rows = parseCsv(await request.text()); }
        catch { return Response.json({ error: 'Некорректный CSV' }, { status: 400 }); }
        return Response.json(await repo.importRows(rows));
      }
      if (request.method === 'GET' && ['products', 'analytics', 'forecast', 'recommendations'].includes(route ?? '')) {
        const data = await repo.list();
        const today = new Date().toISOString().slice(0, 10);
        const calculated = data.map(item => calculate(item, today));
        if (route === 'products') return Response.json(data.map(item => item.product));
        if (route === 'forecast') return Response.json(calculated.map(item => ({ productId: item.product.id, ...item.forecast })));
        if (route === 'recommendations') return Response.json(calculated.map(item => ({ productId: item.product.id, recommendations: item.recommendations, model: item.model })));
        return Response.json(calculated.map(item => ({ productId: item.product.id, inventory: item.inventory, model: item.model })));
      }
      if (request.method === 'POST' && route === 'assistant') {
        let body: { question?: unknown };
        try { body = await request.json(); } catch { return Response.json({ error: 'Некорректный JSON' }, { status: 400 }); }
        if (!body || typeof body.question !== 'string' || !body.question.trim() || body.question.length > 1000) return Response.json({ error: 'Некорректный вопрос' }, { status: 400 });
        const today = new Date().toISOString().slice(0, 10);
        const facts = (await repo.list()).map(item => calculate(item, today));
        return Response.json(await explainInventory(geminiKey, body.question, facts));
      }
      return Response.json({ error: 'Маршрут не найден' }, { status: 404 });
    } catch {
      return Response.json({ error: 'Не удалось обработать запрос' }, { status: 500 });
    }
  };
}

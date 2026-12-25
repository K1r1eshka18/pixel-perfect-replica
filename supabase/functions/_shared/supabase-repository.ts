import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { InventoryRepository, ImportRow, ProductData } from './api.ts';

// The caller supplies the database client for the current request.
export function createRepository(client: SupabaseClient): InventoryRepository {
  async function allRows(table: string, columns: string, since?: string) {
    const result: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += 1000) {
      let query = client.from(table).select(columns).order('id').range(offset, offset + 999);
      if (since) query = query.gte('sold_on', since);
      const { data, error } = await query;
      if (error) throw new Error('Database query failed');
      const page = (data ?? []) as unknown as Record<string, unknown>[];
      result.push(...page);
      if (page.length < 1000) return result;
    }
  }
  return {
    async list(): Promise<ProductData[]> {
      const since = new Date(Date.now() - 28 * 86_400_000).toISOString().slice(0, 10);
      const [products, batches, sales] = await Promise.all([
        allRows('products', 'id,sku,name,category,price,cost'),
        allRows('inventory_batches', 'product_id,quantity,expires_on'),
        allRows('sales', 'product_id,quantity,sold_on', since),
      ]);
      return products.map(p => ({
        product: { id: String(p.id), sku: String(p.sku), name: String(p.name), category: String(p.category), price: Number(p.price), cost: Number(p.cost) },
        batches: batches.filter(b => b.product_id === p.id).map(b => ({ quantity: Number(b.quantity), expiresOn: String(b.expires_on) })),
        sales: sales.filter(s => s.product_id === p.id).map(s => ({ quantity: Number(s.quantity), date: String(s.sold_on) })),
      }));
    },
    async importRows(rows: ImportRow[]) {
      const { data, error } = await client.rpc('freshmind_import', { rows: rows.map(r => ({ ...r, expires_on: r.expiresOn })) });
      if (error) throw new Error('Database import failed');
      return { imported: Number(data) };
    },
  };
}

-- Proposed PostgreSQL schema. Review and apply through Lovable's database workflow.
-- This draft is not a deployment migration.
create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null,
  category text not null,
  price numeric(12,2) not null check (price >= 0),
  cost numeric(12,2) not null check (cost >= 0),
  created_at timestamptz not null default now()
);

create table public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity >= 0),
  expires_on date not null,
  created_at timestamptz not null default now()
);
create index inventory_batches_product_expiry_idx on public.inventory_batches(product_id, expires_on);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  batch_id uuid references public.inventory_batches(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  sold_on date not null
);
create index sales_product_date_idx on public.sales(product_id, sold_on);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  batch_id uuid references public.inventory_batches(id),
  discount_percent integer check (discount_percent in (5,10,15,20)),
  recommended_price numeric(12,2) check (recommended_price >= 0),
  facts jsonb not null,
  explanation text,
  created_at timestamptz not null default now()
);
create index recommendations_product_created_idx on public.recommendations(product_id, created_at desc);

-- Import is one transaction. Re-importing a row creates a new batch.
create function public.freshmind_import(rows jsonb) returns integer
language plpgsql as $$
declare item jsonb; product_uuid uuid; total integer := 0;
begin
  for item in select * from jsonb_array_elements(rows) loop
    insert into public.products (sku, name, category, price, cost)
    values (item->>'sku', item->>'name', item->>'category', (item->>'price')::numeric, (item->>'cost')::numeric)
    on conflict (sku) do update set name = excluded.name, category = excluded.category,
      price = excluded.price, cost = excluded.cost
    returning id into product_uuid;
    insert into public.inventory_batches (product_id, quantity, expires_on)
    values (product_uuid, (item->>'quantity')::integer, (item->>'expires_on')::date);
    total := total + 1;
  end loop;
  return total;
end;
$$;

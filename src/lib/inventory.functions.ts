import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { productInput, profileInput } from './inventory-schema';
export const getInventory = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(z.object({offset:z.number().int().min(0).default(0)})).handler(async({context,data})=>{
 const result=await context.supabase.from('products').select('id,name,sku,category,price,cost,inventory_batches(id,quantity,expires_on)',{count:'exact'}).order('created_at',{ascending:false}).order('id').range(data.offset,data.offset+24);
 if(result.error) throw new Error('Не удалось загрузить товары.');
 return {items:result.data,total:result.count??0};
});
export const addProduct = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(productInput).handler(async({context,data})=>{
 const result=await context.supabase.rpc('add_inventory_product',{p_name:data.name,p_sku:data.sku,p_category:data.category,p_price:data.price,p_cost:data.cost,p_quantity:data.quantity,p_expires_on:data.expires_on});
 if(result.error) throw new Error('Не удалось сохранить товар. Проверьте артикул и значения полей.');
 return {id:result.data};
});
export const getProfile = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const {data,error}=await context.supabase.from('profiles').select('display_name,avatar_url').eq('id',context.userId).maybeSingle();if(error)throw new Error('Не удалось загрузить профиль.');return data??{display_name:'',avatar_url:''};});
export const saveProfile = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(profileInput).handler(async({context,data})=>{const {error}=await context.supabase.from('profiles').upsert({id:context.userId,...data});if(error)throw new Error('Не удалось сохранить профиль.');return {ok:true};});

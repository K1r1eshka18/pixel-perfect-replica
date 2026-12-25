import { z } from 'zod';
export const productInput = z.object({name:z.string().trim().min(1).max(160),sku:z.string().trim().min(1).max(80),category:z.string().trim().min(1).max(100),price:z.number().finite().min(0),cost:z.number().finite().min(0),quantity:z.number().int().min(0),expires_on:z.iso.date()});
export const profileInput = z.object({display_name:z.string().trim().max(100),avatar_url:z.union([z.literal(''),z.url().refine(v=>v.startsWith('https://'))])});
export const chatInput = z.object({messages:z.array(z.object({role:z.enum(['user','assistant']),text:z.string().trim().min(1).max(8000)})).min(1).max(20)}).refine(v=>v.messages.at(-1)?.role==='user');
export const geminiChunk = z.object({candidates:z.array(z.object({content:z.object({parts:z.array(z.object({text:z.string().optional(),thought:z.boolean().optional()}))}).optional(),finishReason:z.string().optional()})).optional(),promptFeedback:z.object({blockReason:z.string().optional()}).optional()});

import { describe, it, expect } from 'vitest';
import { demoAnswer, filterProducts } from '@/lib/demo-data';
describe('Fixture-backed demo assistant',()=>{
 it('answers stock questions using the actual catalog fixture',()=>{expect(demoAnswer('Сколько молока осталось на складе?')).toContain('84 шт.');expect(demoAnswer('Сколько молока осталось на складе?')).toContain('демонстрационным данным');});
 it('only names fixture high-risk products when asked about risk',()=>{const answer=demoAnswer('Какие товары имеют высокий риск списания?');expect(answer).toContain('Клубника');expect(answer).toContain('Хлеб');expect(answer).not.toContain('Сыр Гауда');});
 it('does not claim arbitrary analysis or a connected model',()=>{expect(demoAnswer('Какая будет прибыль в следующем году?')).toContain('без подключения ИИ');});
});
describe('Inventory filters',()=>{it('combines search, category and risk',()=>{expect(filterProducts('молоко','Молочные продукты','high').map(p=>p.id)).toEqual(['milk']);expect(filterProducts('молоко','Молочные продукты','low')).toEqual([]);});});

/** Static, synthetic fixtures. Replace the provider with a backend adapter; never forecast in the browser. */
export type Product = { id: string; name: string; category: string; quantity: number; price: number; cost: number; expiry: string; risk: 'high' | 'medium' | 'low'; emoji: string; discount: number; recommendedPrice: number; reason: string };
export const products: Product[] = [
 {id:'milk',name:'Молоко 3,2%, 1 л',category:'Молочные продукты',quantity:84,price:650,cost:440,expiry:'26.12.2026',risk:'high',emoji:'🥛',discount:25,recommendedPrice:490,reason:'Срок годности истекает завтра. Демонстрационная рекомендация: ускорить продажи оставшейся партии.'},
 {id:'strawberry',name:'Клубника, 500 г',category:'Фрукты и овощи',quantity:32,price:1890,cost:1250,expiry:'26.12.2026',risk:'high',emoji:'🍓',discount:30,recommendedPrice:1320,reason:'Короткий срок хранения и высокий остаток. Пример рекомендации для скоропортящейся продукции.'},
 {id:'bread',name:'Хлеб цельнозерновой',category:'Хлеб и выпечка',quantity:56,price:450,cost:280,expiry:'27.12.2026',risk:'high',emoji:'🍞',discount:20,recommendedPrice:360,reason:'Партия требует внимания в ближайшие 48 часов. Скидка приведена как демонстрационный пример.'},
 {id:'yogurt',name:'Йогурт натуральный, 200 г',category:'Молочные продукты',quantity:120,price:380,cost:250,expiry:'29.12.2026',risk:'medium',emoji:'🥣',discount:15,recommendedPrice:320,reason:'Пример умеренной скидки для поддержания оборачиваемости запасов.'},
 {id:'tomato',name:'Томаты свежие, 1 кг',category:'Фрукты и овощи',quantity:68,price:990,cost:640,expiry:'30.12.2026',risk:'medium',emoji:'🍅',discount:10,recommendedPrice:890,reason:'Демонстрационный пример стимулирования продаж свежих овощей.'},
 {id:'cheese',name:'Сыр Гауда, 250 г',category:'Молочные продукты',quantity:95,price:1450,cost:980,expiry:'08.01.2027',risk:'low',emoji:'🧀',discount:0,recommendedPrice:1450,reason:'В демонстрационном сценарии скидка не требуется.'},
 {id:'apple',name:'Яблоки Гала, 1 кг',category:'Фрукты и овощи',quantity:145,price:790,cost:510,expiry:'05.01.2027',risk:'low',emoji:'🍎',discount:0,recommendedPrice:790,reason:'В демонстрационном сценарии скидка не требуется.'},
 {id:'chicken',name:'Куриное филе, 1 кг',category:'Мясо и птица',quantity:42,price:2490,cost:1700,expiry:'28.12.2026',risk:'medium',emoji:'🍗',discount:15,recommendedPrice:2120,reason:'Пример рекомендации для партии с ограниченным сроком хранения.'},
];
export const sales = [
 {day:'19 дек',actual:310,forecast:330},{day:'20 дек',actual:395,forecast:365},{day:'21 дек',actual:350,forecast:380},{day:'22 дек',actual:465,forecast:420},{day:'23 дек',actual:420,forecast:450},{day:'24 дек',actual:530,forecast:485},{day:'25 дек',actual:485,forecast:510},{day:'26 дек',forecast:570},{day:'27 дек',forecast:540},{day:'28 дек',forecast:610},{day:'29 дек',forecast:575},{day:'30 дек',forecast:650},{day:'31 дек',forecast:720},{day:'1 янв',forecast:620},
];
export const productForecasts: Record<string, number[]> = {milk:[28,32,30,35,38,42,34],strawberry:[12,15,14,16,18,22,15],bread:[35,38,32,40,42,46,38],yogurt:[30,34,32,36,38,40,35],tomato:[18,20,22,23,26,28,21],cheese:[15,18,17,20,22,24,19],apple:[30,35,32,38,40,45,34],chicken:[12,15,14,18,20,24,17]};
export const writeoffs = [{month:'Июл',before:285,after:225},{month:'Авг',before:310,after:210},{month:'Сен',before:275,after:185},{month:'Окт',before:320,after:170},{month:'Ноя',before:295,after:145},{month:'Дек',before:305,after:125}];
export const money = (n: number) => `${new Intl.NumberFormat('ru-RU').format(n)} ₸`;
export const riskLabels = {high:'Высокий',medium:'Средний',low:'Низкий'};
export function filterProducts(q: string, category: string, risk: string) { return products.filter(p => p.name.toLocaleLowerCase('ru').includes(q.toLocaleLowerCase('ru')) && (category === 'all' || p.category === category) && (risk === 'all' || p.risk === risk)); }
export function demoAnswer(question: string): string {
 const q = question.toLocaleLowerCase('ru');
 const product = products.find(p => q.includes(p.name.split(',')[0]?.toLocaleLowerCase('ru') ?? p.id) || (p.id === 'milk' && q.includes('молок')));
 if (product) return `По демонстрационным данным: ${product.name} — ${product.quantity} шт., цена ${money(product.price)}, срок годности ${product.expiry}. Риск: ${riskLabels[product.risk].toLowerCase()}. ${product.reason}`;
 if (/риск|списан|сроч|вниман/.test(q)) return `В демонстрационном каталоге высокий риск указан у ${products.filter(p=>p.risk==='high').map(p=>`${p.name} (${p.quantity} шт.)`).join(', ')}. Сроки годности: 26–27 декабря 2026. Это пример данных, а не реальная оценка риска.`;
 if (/скид|цен/.test(q)) return 'Примеры готовых рекомендаций: молоко — 25%, 490 ₸; клубника — 30%, 1 320 ₸; хлеб — 20%, 360 ₸. Эти значения заданы в демонстрационном наборе, а не рассчитаны ИИ.';
 return 'Я работаю в демонстрационном режиме без подключения ИИ. Могу показать остатки конкретного товара, товары с высоким риском и готовые примеры скидок. Для произвольного анализа потребуется подключение backend API.';
}
export const demoProvider = { getInventory: async () => products, getSales: async () => sales, getDiscounts: async () => products.filter(p=>p.discount>0) };
export function pageHead(title: string) { const full = `${title} — FreshMind AI`; const description='Демонстрационная система управления запасами супермаркета и сокращения пищевых отходов.'; return {meta:[{title:full},{name:'description',content:description},{property:'og:title',content:full},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}; }

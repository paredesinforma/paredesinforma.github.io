// Nome único por loja: o nome da ficha (site/data/stores.json) substitui as variantes que aparecem
// no calendário ou nas listas dos RCQs («Magus Gamestore», «EndTurn», «Mulligan Games» em Quarteira…).
// A correspondência é a mesma do site (app.js → storeKeyFor): nome sem palavras genéricas nem a localidade.

const normalize = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const STORE_STOPWORDS = /\b(games?|gamestore|gamecenter|gaming|store|loja|de|jogos)\b/g;
const CITY_ALIAS = { benfica: 'lisboa' };
const slug = v => normalize(v).replace(/[^a-z0-9]+/g, '');

export function storeKeyFor(name, city) {
  if (!name || !city) return null;
  const c = CITY_ALIAS[slug(city)] || slug(city);
  let n = normalize(name).replace(/['’]/g, '').replace(STORE_STOPWORDS, ' ');
  n = n.replace(new RegExp('\\b' + normalize(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g'), ' ');
  const core = n.replace(/[^a-z0-9]+/g, '');
  return core ? `${core}-${c}` : null;
}

/** Devolve uma função (nome, localidade) → nome da ficha, ou o nome original se a loja não estiver na ficha. */
export function storeNamer(stores) {
  const map = new Map();
  for (const s of stores?.lojas || []) for (const n of [s.nome, ...(s.aliases || [])]) {
    const k = storeKeyFor(n, s.localidade);
    if (k && !map.has(k)) map.set(k, s.nome);
  }
  return (name, city) => map.get(storeKeyFor(name, city)) || name;
}

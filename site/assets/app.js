'use strict';
/* Torneios MTG Portugal — agenda gerada a partir do Google Calendar (data/events.json). */

/* ---------- Tema (igual à POC) ---------- */
(function () {
  const toggle = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function updateTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro');
    toggle.setAttribute('title', dark ? 'Ativar modo claro' : 'Ativar modo escuro');
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#11151e' : '#ffffff');
  }
  updateTheme(document.documentElement.getAttribute('data-theme'));
  toggle.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    updateTheme(next);
    try { localStorage.setItem('torneios-portugal-theme', next); } catch (e) {}
  });
})();

/* ---------- Logótipo: cabe sempre ao lado da navegação ---------- */
// O CSS dá um tamanho aproximado; aqui reduz-se só se, com a fonte do aparelho, o logótipo não couber.
(function () {
  const identity = document.querySelector('.identity');
  const brand = document.querySelector('.brand');
  const MIN = 10;
  const overflows = () => identity.scrollWidth > identity.clientWidth + 0.5;
  function shrink() {
    let size = parseFloat(getComputedStyle(brand).fontSize);
    while (overflows() && size > MIN) { size = Math.max(MIN, size - 0.25); brand.style.fontSize = size + 'px'; }
  }
  function fit() {
    brand.classList.remove('brand-wrap');
    brand.style.fontSize = '';
    shrink();
    // Último recurso (ecrãs muito estreitos com fontes largas): logótipo em duas linhas.
    if (overflows()) { brand.classList.add('brand-wrap'); brand.style.fontSize = '13px'; shrink(); }
  }
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.querySelector('.site-header .wrapper'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

/* ---------- Utilitários ---------- */
const months_ = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const shortWeek = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const asDate = s => new Date(s + 'T12:00:00');
const mon3 = d => months_[d.getMonth()].slice(0, 3);
const formatDate = s => { const d = asDate(s); return `${d.getDate()} ${months_[d.getMonth()]} ${d.getFullYear()} · ${weekdays[d.getDay()]}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normalize = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const euro = n => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
const todayLisbon = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const daysBetween = (a, b) => Math.round((asDate(b) - asDate(a)) / 86400000);
const safeUrl = u => (/^https?:\/\//i.test(u || '') ? u : null);

/** «Hoje», «Amanhã» ou «Este fim de semana» (sábado/domingo dos próximos 6 dias), em relação a hoje em Lisboa. */
function relativeDay(date) {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Amanhã';
  const wd = asDate(date).getDay();
  if (diff > 1 && diff <= 6 && (wd === 6 || wd === 0)) return 'Este fim de semana';
  return null;
}

/** «daqui a 5 dias», «daqui a 3 semanas», «daqui a 4 meses» (só para dias futuros sem «Hoje/Amanhã/Fim de semana»). */
function countdown(date) {
  const diff = daysBetween(today, date);
  if (diff < 2) return null;
  if (diff < 14) return `daqui a ${diff} dias`;
  if (diff < 60) { const w = Math.round(diff / 7); return `daqui a ${w} semanas`; }
  const m = Math.round(diff / 30.4);
  return m === 1 ? 'daqui a 1 mês' : `daqui a ${m} meses`;
}

/* ---------- Países e bandeiras (eventos internacionais) ---------- */
const COUNTRY_CODES = {
  portugal: 'PT', espanha: 'ES', spain: 'ES', franca: 'FR', france: 'FR', italia: 'IT', italy: 'IT', alemanha: 'DE', germany: 'DE',
  'reino unido': 'GB', inglaterra: 'GB', 'united kingdom': 'GB', uk: 'GB', irlanda: 'IE', 'paises baixos': 'NL', holanda: 'NL', netherlands: 'NL',
  belgica: 'BE', belgium: 'BE', suica: 'CH', austria: 'AT', polonia: 'PL', poland: 'PL', 'republica checa': 'CZ', chequia: 'CZ',
  croacia: 'HR', croatia: 'HR', grecia: 'GR', suecia: 'SE', dinamarca: 'DK', noruega: 'NO', finlandia: 'FI', hungria: 'HU', romenia: 'RO', turquia: 'TR',
  'estados unidos': 'US', eua: 'US', usa: 'US', 'united states': 'US', canada: 'CA', mexico: 'MX', brasil: 'BR', brazil: 'BR', argentina: 'AR', chile: 'CL',
  japao: 'JP', japan: 'JP', china: 'CN', taiwan: 'TW', 'taipe chines': 'TW', 'coreia do sul': 'KR', tailandia: 'TH', thailand: 'TH', singapura: 'SG', singapore: 'SG',
  australia: 'AU', 'nova zelandia': 'NZ',
};
// Cidades habituais do circuito internacional, para quando o calendário só tem a cidade (o ideal é «Cidade, País»).
const CITY_COUNTRY = {
  lille: 'França', paris: 'França', lyon: 'França', ghent: 'Bélgica', gante: 'Bélgica', bruxelas: 'Bélgica', utrecht: 'Países Baixos', amesterdao: 'Países Baixos', amsterdam: 'Países Baixos',
  bilbau: 'Espanha', bilbao: 'Espanha', valencia: 'Espanha', barcelona: 'Espanha', madrid: 'Espanha', sevilha: 'Espanha', zagrebe: 'Croácia', zagreb: 'Croácia',
  londres: 'Reino Unido', london: 'Reino Unido', birmingham: 'Reino Unido', milao: 'Itália', bolonha: 'Itália', frankfurt: 'Alemanha', dortmund: 'Alemanha', praga: 'Chéquia',
  atlanta: 'EUA', detroit: 'EUA', minneapolis: 'EUA', 'las vegas': 'EUA', chicago: 'EUA', seattle: 'EUA', 'nova iorque': 'EUA', orlando: 'EUA', 'st. louis': 'EUA', toquio: 'Japão', tokyo: 'Japão',
};
const countryOf = e => {
  if (e.pais && e.pais !== 'Portugal') return e.pais;
  const local = e.local || '';
  if (local.includes(',')) return local.split(',').pop().trim();
  return CITY_COUNTRY[normalize(local).trim()] || '';
};
function flagFor(country) {
  const code = COUNTRY_CODES[normalize(country).trim()];
  return code ? String.fromCodePoint(...[...code].map(c => 0x1f1e6 + c.charCodeAt(0) - 65)) : '';
}

/* ---------- Adicionar ao calendário (Google Calendar ou ficheiro .ics) ---------- */
// Converte data + hora de Lisboa para UTC (as horas do events.json estão em hora de Lisboa).
function lisbonToUtc(date, time) {
  const [y, mo, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Lisbon', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess)).map(p => [p.type, p.value]));
  const asLisbon = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asLisbon - guess));
}
const icsStamp = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsDate = s => s.replace(/-/g, '');
const nextDay = s => { const d = asDate(s); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function calendarData(e) {
  const timed = !e.allDay && e.timeStart && e.dateStart === e.dateEnd;
  let start, end;
  if (timed) {
    start = lisbonToUtc(e.dateStart, e.timeStart);
    end = e.timeEnd && e.timeEnd > e.timeStart ? lisbonToUtc(e.dateStart, e.timeEnd) : new Date(start.getTime() + 4 * 3600000);
  }
  const local = e.scope === 'portugal' ? addressOf(e) || e.local || e.localidade || '' : placeLine(e) || e.local || '';
  const where = e.scope === 'portugal' && e.loja && !local.toLowerCase().includes(e.loja.toLowerCase()) ? [e.loja, local].filter(Boolean).join(', ') : (local || placeLine(e) || '');
  const info = [
    e.tipo + (e.ronda ? ' · ' + e.ronda : '') + (e.fase ? ' · ' + e.fase : ''),
    e.formato ? 'Formato: ' + e.formato + (e.set ? ' · ' + e.set : '') : null,
    e.checkin ? 'Check-in: ' + e.checkin : null,
    e.scope === 'portugal' ? 'Inscrição: ' + (e.preco != null ? (e.preco === 0 ? 'Grátis' : euro(e.preco)) : (e.precoTexto || 'a confirmar')) : null,
    safeUrl(e.ligacao) ? 'Inscrição / anúncio: ' + e.ligacao : null,
    'Torneios MTG Portugal: ' + eventUrl(e.id),
  ].filter(Boolean).join('\n');
  return { title: e.title, timed, start, end, where, info };
}

function googleCalendarUrl(e) {
  const c = calendarData(e);
  const dates = c.timed ? `${icsStamp(c.start)}/${icsStamp(c.end)}` : `${icsDate(e.dateStart)}/${icsDate(nextDay(e.dateEnd))}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: c.title, dates, details: c.info, location: c.where, ctz: 'Europe/Lisbon' });
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}

function icsFile(e) {
  const c = calendarData(e);
  const txt = v => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  // Linhas de no máximo 75 octetos (RFC 5545), contando os acentos em UTF-8.
  const enc = new TextEncoder();
  const fold = line => { const out = []; let cur = '', size = 0; for (const ch of line) { const n = enc.encode(ch).length; if (size + n > 75) { out.push(cur); cur = ' '; size = 1; } cur += ch; size += n; } out.push(cur); return out.join('\r\n'); };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Torneios MTG Portugal//PT', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${e.id}@torneios-mtg-portugal`, `DTSTAMP:${icsStamp(new Date())}`,
    ...(c.timed ? [`DTSTART:${icsStamp(c.start)}`, `DTEND:${icsStamp(c.end)}`] : [`DTSTART;VALUE=DATE:${icsDate(e.dateStart)}`, `DTEND;VALUE=DATE:${icsDate(nextDay(e.dateEnd))}`]),
    `SUMMARY:${txt(c.title)}`, ...(c.where ? [`LOCATION:${txt(c.where)}`] : []), `DESCRIPTION:${txt(c.info)}`,
    ...(safeUrl(e.ligacao) ? [`URL:${e.ligacao}`] : []), 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}


/** "24–26 Outubro" ou "31 Outubro – 2 Novembro" (com ano se mudar). */
function rangeLabel(e, short) {
  const a = asDate(e.dateStart), b = asDate(e.dateEnd);
  const m = d => (short ? mon3(d) : months_[d.getMonth()]);
  if (e.dateStart === e.dateEnd) return `${a.getDate()} ${m(a)}`;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()}–${b.getDate()} ${m(a)}`;
  return `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)}${a.getFullYear() !== b.getFullYear() ? ' ' + b.getFullYear() : ''}`;
}

/* ---------- Cor por tipo de evento ---------- */
// Cada tipo tem a sua cor (definida em styles.css como .t-<chave>); tipos novos usam o estilo genérico .t-outro.
const TYPE_CLASS = {
  rcq: 'rcq', lpp: 'lpp', lll: 'lll', 'road to nationals': 'rtn', cedh: 'cedh', prerelease: 'prerelease', qualificador: 'qualificador',
  spotlight: 'spotlight', 'regional championship': 'rc', 'pro tour': 'pt', 'world championship': 'worlds',
  'campeonato / evento especial': 'especial', paupergeddon: 'paupergeddon', anuncio: 'anuncio',
};
const typeClass = e => 't-' + (TYPE_CLASS[e.typeKey] || 'outro');
const TYPE_LABEL = { 'campeonato / evento especial': 'Evento especial' };
const typeLabel = e => TYPE_LABEL[e.typeKey] || e.tipo || 'Outro';
const longWeek = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

/* ---------- Estado ---------- */
let events = [];
let milestones = [];
let showPast = false;
// Texto da pesquisa de cada vista (a caixa é a mesma na Agenda e nos Vencedores).
let agendaQuery = '', winQuery = '';
const SEARCH_PH = { agenda: 'Pesquisar loja, local ou formato', winners: 'Pesquisar jogador, loja ou deck' };
const $ = s => document.querySelector(s);
const eventsEl = $('#events');

const isInfo = e => e.scope === 'informativo';
// Torneio de um evento maior (campo EVENTO, ex.: Eternal Weekend): o nome é só o do torneio
// («Legacy Championship»); o nome do evento vai na linha de baixo, junto ao local.
const subTitle = e => {
  const g = e.evento, t = e.title || '';
  if (!g || !t.toLowerCase().startsWith(g.toLowerCase())) return t;
  return t.slice(g.length).replace(/^\s*[-—–:·]\s*/, '').trim() || t;
};
const displayName = e => (e.scope === 'portugal' && e.loja ? e.loja : e.evento ? subTitle(e) : e.title);
const placeLine = e => {
  if (e.scope === 'portugal') {
    if (!e.localidade) return e.local || '';
    return e.distrito && normalize(e.distrito) !== normalize(e.localidade) ? `${e.localidade} · ${e.distrito}` : e.localidade;
  }
  // Internacionais: «Cidade, País» (o país vem da localização ou das cidades habituais).
  const country = countryOf(e);
  const city = (e.local || '').includes(',') ? e.local.split(',').slice(0, -1).join(',').trim() : (e.local || '');
  return [city && normalize(city) !== normalize(country) ? city : null, country].filter(Boolean).join(', ');
};
const flagHtml = e => { const f = e.scope === 'internacional' ? flagFor(countryOf(e)) : ''; return f ? ` <span class="flag" aria-hidden="true">${f}</span>` : ''; };

const byCount = (list, key) => {
  const counts = new Map();
  for (const e of list) { const k = key(e); if (k) counts.set(k, (counts.get(k) || 0) + 1); }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt')).map(([k]) => k);
};
// Filtro de formato: um só valor por torneio, por ordem lógica (construídos do mais recente ao mais antigo,
// Commander (inclui cEDH), e por fim «Limited», que junta Draft, Sealed, Team Sealed, etc.).
// Torneios com dois formatos («Draft + Standard») ficam no formato que não é limitado (Standard).
// Na agenda e no modal o formato continua a aparecer tal como está escrito no calendário.
const FORMAT_ORDER = ['standard', 'pioneer', 'modern', 'legacy', 'vintage', 'pauper', 'premodern', 'commander'];
// cEDH, EDH e Duel Commander entram todos em «Commander».
const FORMAT_NAME = { standard: 'Standard', pioneer: 'Pioneer', modern: 'Modern', legacy: 'Legacy', vintage: 'Vintage', pauper: 'Pauper', premodern: 'Premodern', commander: 'Commander', cedh: 'Commander', edh: 'Commander', 'duel commander': 'Commander' };
const isLimitedFormat = k => /sealed|draft|limited|cube|jumpstart|booster/.test(k);
function filterFormat(e) {
  if (!e.formato) return null;
  const parts = String(e.formato).split(/\s*(?:\+|\/|,|&|\be\b|\band\b)\s*/i).map(p => p.trim()).filter(Boolean);
  const main = parts.find(p => !isLimitedFormat(normalize(p)));
  if (!main) return 'Limited';
  const k = normalize(main);
  if (/commander|\bc?edh\b/.test(k)) return 'Commander';
  return FORMAT_NAME[k] || main;
}
function formatRank(f) {
  if (f === 'Limited') return 2000;
  const i = FORMAT_ORDER.indexOf(normalize(f));
  return i >= 0 ? i : 1000;
}
const byFormatOrder = (a, b) => formatRank(a) - formatRank(b) || a.localeCompare(b, 'pt');

/* ---------- Filtros: listas com escolha múltipla e subopções (Portugal → distritos, RCQ → rounds) ---------- */
// Cada filtro guarda um conjunto de «fichas». Cada torneio tem uma ficha por filtro; passa se o filtro
// estiver vazio ou se a sua ficha estiver escolhida. Um grupo (Portugal, RCQ) representa todas as fichas filhas.
const sel = { format: new Set(), place: new Set(), circuit: new Set() };

/* ---------- Perto de mim: distância à loja (coordenadas aproximadas da ficha das lojas) ----------
   A localização fica só neste browser: não vai para o endereço, para o servidor nem para lado nenhum. */
let near = null; // { lat, lon, km, label? } (label só quando a pessoa escolhe um distrito)
const NEAR_KM = [25, 50, 100, 200];
const NEAR_TIMEOUT = 10000; // ms; passado este tempo oferece-se a escolha do distrito
const NEAR_DISTRICTS = ['Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra', 'Évora', 'Faro', 'Funchal', 'Guarda', 'Leiria', 'Lisboa', 'Ponta Delgada', 'Portalegre', 'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu'];
function coordsOf(e) {
  if (e.scope !== 'portugal') return null;
  return storeInfo(e)?.coords || PLACE_COORDS.get(normalize(e.localidade || '')) || null;
}
function distanceKm(e) {
  const c = near && coordsOf(e);
  if (!c) return null;
  const rad = x => x * Math.PI / 180, R = 6371;
  const dLat = rad(c[0] - near.lat), dLon = rad(c[1] - near.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(near.lat)) * Math.cos(rad(c[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
const kmText = d => (d < 1.5 ? 'a menos de 2 km' : `a ${Math.round(d)} km`);
const PLACEHOLDER = { format: 'Formato', place: 'Onde', circuit: 'Tipo' };
let trees = { format: [], place: [], circuit: [] };
const TOKEN = {
  format: e => filterFormat(e),
  place: e => e.scope === 'portugal' ? 'pt:' + (e.distrito || '') : 'intl:' + countryOf(e),
  circuit: e => e.typeKey === 'rcq' ? 'RCQ:' + roundKey(e) : 'type:' + e.tipo,
};
// Round com época (R2 de 2026/27 ≠ R2 de 2027/28).
const roundKey = e => (e.ronda ? e.ronda + (e.epoca ? ' ' + e.epoca : '') : '');
const roundText = e => (e.ronda ? e.ronda + (e.epoca ? ' ' + e.epoca : '') : '');
const typeName = t => (t === 'Campeonato / Evento especial' ? 'Evento especial' : t);
const leaf = (value, label, extra = {}) => ({ label, values: [value], ...extra });
const group = (id, label, children) => ({ id, label, children, values: children.flatMap(c => c.values) });
const allValues = key => trees[key].flatMap(n => n.values);

function buildFilters() {
  const pool = events.filter(e => !isInfo(e) && (showPast || !isPastEvent(e)));
  // Formatos: lista fixa dos habituais (mesmo sem torneios marcados) + formatos novos que apareçam no calendário.
  const formats = [...new Set([...FORMAT_ORDER.map(k => FORMAT_NAME[k]), 'Limited', ...pool.map(filterFormat).filter(Boolean)])].sort(byFormatOrder);
  // «Limited» junta Sealed, Draft, etc. (os cartões mostram o nome exato); a dica diz o que inclui.
  trees.format = formats.map(f => leaf(f, f, f === 'Limited' ? { hint: 'Sealed, Draft' } : {}));
  const pt = [...new Set(pool.filter(e => e.scope === 'portugal').map(e => e.distrito || ''))].sort((a, b) => (!a) - (!b) || a.localeCompare(b, 'pt'));
  const intl = [...new Set(pool.filter(e => e.scope !== 'portugal').map(countryOf))].sort((a, b) => (!a) - (!b) || a.localeCompare(b, 'pt'));
  trees.place = [
    group('pt', 'Portugal', pt.map(d => leaf('pt:' + d, d || 'Outros locais'))),
    group('intl', 'Internacional', intl.map(c => leaf('intl:' + c, c || 'Vários locais', { flag: flagFor(c) }))),
  ].filter(g => g.children.length);
  const types = byCount(events.filter(e => showPast || !isPastEvent(e)), e => e.tipo);
  // Rounds por época e depois por número (época 2026/27 antes de 2027/28).
  const roundSort = k => { const [r, ep = ''] = k.split(' '); return ep + ' ' + r; };
  const rounds = [...new Set(pool.filter(e => e.typeKey === 'rcq').map(roundKey))].sort((a, b) => (!a) - (!b) || roundSort(a).localeCompare(roundSort(b)));
  trees.circuit = types.map(t => (t === 'RCQ' && rounds.length > 1)
    ? group('rcq', 'RCQ', rounds.map(r => leaf('RCQ:' + r, r ? `Round ${r.split(' ')[0].replace(/\D/g, '')}${r.includes(' ') ? ' · ' + r.split(' ')[1] : ''}` : 'Sem round')))
    : t === 'RCQ' ? leaf('RCQ:' + (rounds[0] || ''), 'RCQ') : leaf('type:' + t, typeName(t)));
  // Escolhas que deixaram de existir (por exemplo ao esconder os passados) saem do filtro.
  for (const key of Object.keys(sel)) { const ok = new Set(allValues(key)); for (const v of sel[key]) if (!ok.has(v)) sel[key].delete(v); }
  for (const key of Object.keys(sel)) renderPanel(key);
}

/** Eventos que passam em todos os filtros menos `skip` (para os números ao lado de cada opção). */
const facetPool = (skip, q) => events.filter(e => matches(e, q, skip));
const nodeState = (key, n) => { const c = n.values.filter(v => sel[key].has(v)).length; return c === 0 ? 'off' : c === n.values.length ? 'on' : 'some'; };

function optionHtml(key, n, counts, child, collapsed) {
  const count = n.values.reduce((s, v) => s + (counts.get(v) || 0), 0);
  const st = nodeState(key, n);
  const id = `${key}-opt-${n.id || n.values[0]}`.replace(/[^\w-]/g, '_');
  return `<label class="ms-opt${child ? ' child' : ''}${collapsed ? ' collapsed' : ''}${n.children ? ' parent' : ''}${count ? '' : ' zero'}" for="${id}">`
    + `<input type="checkbox" id="${id}" data-values="${esc(JSON.stringify(n.values))}"${st === 'on' ? ' checked' : ''}${st === 'some' ? ' data-some="1"' : ''}>`
    + `<span class="ms-text"${n.hint ? ` data-hint="${esc(n.hint)}"` : ''}>${n.flag ? `<span class="flag" aria-hidden="true">${n.flag}</span>` : ''}${esc(n.label)}</span><span class="ms-count">${count}</span></label>`;
}

function renderPanel(key) {
  const root = document.querySelector(`.ms[data-key="${key}"]`);
  const q = normalize($('#search').value.trim());
  const counts = new Map();
  for (const e of facetPool(key, q)) { if (key !== 'circuit' && isInfo(e)) continue; /* os números contam torneios, como o contador */ const t = TOKEN[key](e); counts.set(t, (counts.get(t) || 0) + 1); }
  root.querySelector('.ms-list').innerHTML = trees[key].map(n => n.children
    ? optionHtml(key, n, counts, false) + n.children.map(c => optionHtml(key, c, counts, true, nodeState(key, n) === 'off')).join('')
    : optionHtml(key, n, counts, false)).join('');
  root.querySelectorAll('input[data-some]').forEach(i => { i.indeterminate = true; });
  // Texto do botão: o nome escolhido (um grupo completo conta como um só nome) ou «nome +N».
  const names = [];
  for (const n of trees[key]) {
    const st = nodeState(key, n);
    if (st === 'on') names.push(n.label);
    else if (st === 'some') n.children.forEach(c => { if (nodeState(key, c) === 'on') names.push(c.label); });
  }
  const btn = root.querySelector('.ms-btn');
  btn.classList.toggle('active', names.length > 0);
  // Nome curto no botão (rounds: «R3 2026/27»); o «+N» fica fora do corte para nunca desaparecer.
  const short = names.map(n => n.replace(/^Round (\d+) · /, 'R$1 '));
  btn.querySelector('.ms-label').innerHTML = !names.length ? esc(PLACEHOLDER[key]) : `<span class="ms-main">${esc(short[0])}</span>${names.length > 1 ? ` <span class="ms-more">+${names.length - 1}</span>` : ''}`;
  const hintOf = n => { const h = trees[key].flatMap(t => t.children ? [t, ...t.children] : [t]).find(t => t.label === n)?.hint; return h ? `${n} (${h})` : n; };
  const full = names.map(hintOf);
  btn.title = names.length ? full.join(', ') : '';
  btn.setAttribute('aria-label', names.length ? `${PLACEHOLDER[key]}: ${full.join(', ')}` : PLACEHOLDER[key]);
  updateFiltersBadge();
}

// Telemóvel: Formato/Onde/Tipo ficam atrás do botão «Filtros»; o número diz quantos estão ativos.
function updateFiltersBadge() {
  const badge = document.getElementById('filters-badge');
  if (!badge) return;
  const n = document.querySelectorAll('#filters-controls .ms-btn.active').length;
  badge.textContent = n ? String(n) : '';
  badge.hidden = !n;
}
// Telemóvel: «Filtros» abre uma folha encostada ao fundo com as três listas; «Ver N torneios» fecha-a.
const filtersBar = document.querySelector('.toolbar'), filtersToggle = document.getElementById('filters-toggle'), filtersSheet = document.getElementById('filters-controls');
function setFiltersOpen(open, focus = true) {
  filtersBar.classList.toggle('filters-open', open);
  filtersToggle.setAttribute('aria-expanded', String(open));
  if (open) { filtersSheet.setAttribute('role', 'dialog'); filtersSheet.setAttribute('aria-label', 'Filtros'); filtersSheet.tabIndex = -1; if (focus) filtersSheet.focus({ preventScroll: true }); }
  else { filtersSheet.removeAttribute('role'); filtersSheet.removeAttribute('aria-label'); filtersSheet.removeAttribute('tabindex'); if (focus) filtersToggle.focus({ preventScroll: true }); }
}
filtersToggle.addEventListener('click', () => setFiltersOpen(!filtersBar.classList.contains('filters-open')));
document.getElementById('sheet-ok').addEventListener('click', () => setFiltersOpen(false));
document.getElementById('sheet-clear').addEventListener('click', () => { for (const k of Object.keys(sel)) sel[k].clear(); renderEvents(); });
// Tocar fora da folha (na película por trás) fecha-a; o Esc também.
filtersBar.addEventListener('click', ev => { if (ev.target === filtersBar && filtersBar.classList.contains('filters-open')) setFiltersOpen(false); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && filtersBar.classList.contains('filters-open') && matchMedia('(max-width:760px)').matches) { ev.preventDefault(); setFiltersOpen(false); } });

let openMs = null;
function closePanel(focusButton) {
  if (!openMs) return;
  const btn = openMs.querySelector('.ms-btn');
  openMs.querySelector('.ms-panel').hidden = true;
  btn.setAttribute('aria-expanded', 'false');
  openMs.classList.remove('open');
  if (focusButton) btn.focus();
  openMs = null;
}
function openPanel(root, focusFirst) {
  closePanel(false);
  openMs = root;
  root.classList.add('open');
  root.querySelector('.ms-panel').hidden = false;
  root.querySelector('.ms-btn').setAttribute('aria-expanded', 'true');
  fitPanel(root);
  const first = root.querySelector('.ms-list input');
  if (first && focusFirst) first.focus({ preventScroll: true });
}
/** A lista nunca passa do fundo do ecrã: «Limpar/Feito» ficam sempre visíveis (ecrãs baixos, telemóvel deitado). */
function fitPanel(root) {
  const list = root.querySelector('.ms-list'), foot = root.querySelector('.ms-foot');
  const avail = () => innerHeight - list.getBoundingClientRect().top - foot.offsetHeight - 12;
  list.style.maxHeight = '';
  if (avail() < 180) {
    // Sobe a página o necessário (sem esconder o botão debaixo do cabeçalho fixo).
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
    const room = root.querySelector('.ms-btn').getBoundingClientRect().top - header - 8;
    window.scrollBy({ top: Math.max(0, Math.min(180 - avail(), room)), behavior: 'instant' });
  }
  list.style.maxHeight = Math.max(120, Math.min(360, avail())) + 'px';
}
window.addEventListener('resize', () => { if (openMs) fitPanel(openMs); });
document.querySelectorAll('.ms').forEach(root => {
  const key = root.dataset.key;
  // Com o rato o foco fica no botão; com o teclado (detail 0) passa para a primeira opção.
  root.querySelector('.ms-btn').addEventListener('click', ev => (openMs === root ? closePanel(true) : openPanel(root, ev.detail === 0)));
  root.querySelector('.ms-list').addEventListener('change', ev => {
    const input = ev.target.closest('input[type=checkbox]');
    if (!input) return;
    const values = JSON.parse(input.dataset.values);
    const allOn = values.every(v => sel[key].has(v));
    for (const v of values) allOn ? sel[key].delete(v) : sel[key].add(v);
    const focusId = input.id;
    renderEvents();
    const again = document.getElementById(focusId);
    if (again) again.focus({ preventScroll: true });
  });
  root.querySelector('.ms-clear').addEventListener('click', () => { sel[key].clear(); renderEvents(); const f = root.querySelector('.ms-list input'); if (f) f.focus({ preventScroll: true }); });
  root.querySelector('.ms-done').addEventListener('click', () => closePanel(true));
  root.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && openMs === root) { ev.preventDefault(); ev.stopPropagation(); closePanel(true); return; }
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && openMs === root) {
      const inputs = [...root.querySelectorAll('.ms-list input')];
      const i = inputs.indexOf(document.activeElement);
      const next = inputs[Math.max(0, Math.min(inputs.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))];
      if (next) { ev.preventDefault(); next.focus(); }
    }
  });
});
document.addEventListener('pointerdown', ev => { if (openMs && !openMs.contains(ev.target)) closePanel(false); });
// Carregar no nome da opção (e não só no quadrado) também a escolhe: o clique no texto não pode tirar o foco
// para um contentor de fora (ex.: o .wrapper com tabindex), senão o painel fechava antes de marcar (pedido do Mário, 25/11).
document.addEventListener('focusin', ev => { if (openMs && !openMs.contains(ev.target) && !ev.target.contains(openMs)) closePanel(false); });
document.querySelectorAll('.ms-panel').forEach(p => p.addEventListener('mousedown', ev => { if (!ev.target.closest('input, button')) ev.preventDefault(); }));
const hasFilters = () => Object.values(sel).some(s => s.size);

let today = todayLisbon();
const isPastEvent = e => e.dateEnd < today;

function matchesQuery(e, q) {
  return !q || [e.title, e.loja, e.localidade, e.distrito, e.formato, e.set, e.tipo, e.ronda, e.epoca, roundText(e), e.fase, e.local, e.pais, countryOf(e), e.qualifica].some(v => normalize(v).includes(q));
}
function matches(e, q, skip) {
  const on = k => k !== skip && sel[k].size;
  if (!showPast && isPastEvent(e)) return false;
  if (!matchesQuery(e, q)) return false;
  if (near && skip !== 'near') { const d = distanceKm(e); if (d == null || d > near.km) return false; }
  if (on('circuit') && !sel.circuit.has(TOKEN.circuit(e))) return false;
  // Datas informativas: sem filtro de local; com filtro de formato só as que têm formato (pré-releases → Limited).
  if (isInfo(e)) return !on('place') && (!on('format') || (!!e.formato && sel.format.has(TOKEN.format(e))));
  if (on('format') && !sel.format.has(TOKEN.format(e))) return false;
  if (on('place') && !sel.place.has(TOKEN.place(e))) return false;
  return true;
}

/* ---------- Agenda: cartões por dia ---------- */
const spanDays = e => daysBetween(e.dateStart, e.dateEnd) + 1;
const formatText = e => (e.formato ? `${e.formato}${e.set ? ' · ' + e.set : ''}` : null);

function typePillHtml(e, bare) {
  const extra = [bare ? '' : roundText(e), e.fase].filter(Boolean).map(esc).join(' · ');
  const title = e.ronda && e.rondaDeduzida ? ' title="Round atribuída pela data (janela oficial da round)"' : '';
  return `<span class="type-pill"${bare ? '' : title}>${esc(typeLabel(e))}${extra ? ' · ' + extra : ''}</span>`;
}

// «Novo»: acrescentado ao calendário desde a última visita, e no máximo há 3 dias (só torneios que ainda vão acontecer).
// A data da visita anterior fica guardada no próprio browser; dentro da mesma sessão não muda (recarregar não apaga as etiquetas).
const NEW_DAYS = 3;
let novoDesde = (() => {
  try {
    let prev = sessionStorage.getItem('torneios-portugal-novo-desde');
    if (prev === null) {
      prev = localStorage.getItem('torneios-portugal-ultima-visita') || '';
      sessionStorage.setItem('torneios-portugal-novo-desde', prev);
      localStorage.setItem('torneios-portugal-ultima-visita', new Date().toISOString());
    }
    return prev ? Date.parse(prev) || null : null;
  } catch (e) { return null; }
})();
const createdAt = e => (e.criadoEm ? Date.parse(e.criadoEm) : asDate(e.criado).getTime());
// Primeira visita (sem registo anterior): sem etiquetas, senão quase tudo aparece como «Novo».
const isNew = e => novoDesde != null && !!e.criado && !isInfo(e) && !isPastEvent(e) && e.criado <= today && (asDate(today) - asDate(e.criado)) / 864e5 <= NEW_DAYS
  && createdAt(e) > novoDesde;
// Com muitos novos de uma vez, as etiquetas deixam de dizer alguma coisa: aviso único no topo, com «Ver» para filtrar.
const NEW_BANNER_MIN = 9;
let soNovos = false;
function renderNewBanner() {
  const box = document.getElementById('new-banner');
  if (!box) return;
  const n = events.filter(isNew).length;
  if (!n || (n < NEW_BANNER_MIN && !soNovos)) { soNovos = soNovos && n > 0; box.hidden = true; return; }
  box.hidden = false;
  box.querySelector('.nb-text').textContent = `${n} torneios novos desde a tua última visita`;
  box.querySelector('.nb-btn').textContent = soNovos ? 'Ver todos' : 'Ver';
}
const newPill = e => (isNew(e) && !(soNovos || events.filter(isNew).length >= NEW_BANNER_MIN) ? ' <span class="new-pill" title="Acrescentado desde a tua última visita">Novo</span>' : '');

// RCQ sem destino ainda anunciado (ex.: Round 3): diz-se que o RC está por anunciar, em vez de não dizer nada.
// O RC de cada round tem um só nome em todo o site: o das listas oficiais («RC Praga 2027»); o do calendário só serve se a lista não o disser.
const qualifiesFor = e => (e.typeKey === 'rcq' && e.ronda && rcOf(e.epoca, e.ronda)) || e.qualifica || (e.typeKey === 'rcq' && !isPastEvent(e) ? 'Regional Championship a anunciar' : '');

// Hora e preço na lista (decisão de 24/11): as horas variam entre lojas. Hora = início no calendário (check-in).
function whenPrice(e) {
  // Com check-in no Calendar, a hora de início é a do check-in: diz-se, para não parecer a 1.ª ronda.
  const time = e.dateStart === e.dateEnd && !e.allDay && e.timeStart ? (e.checkin ? 'Check-in ' : '') + e.timeStart : '';
  const price = e.scope === 'portugal' ? (e.preco != null ? (e.preco === 0 ? 'Grátis' : euro(e.preco)) : (e.precoTexto ? '' : 'preço a confirmar')) : '';
  return [time, price].filter(Boolean).join(' · ');
}
function rowHtml(e, { inStore = false, day = 0 } = {}) {
  // Vista só de RCQ de uma round: a faixa do topo já diz a round e o RC, os cartões não o repetem.
  const bare = rcqBare && !inStore && e.typeKey === 'rcq' && !isPastEvent(e);
  // Três colunas: tipo, onde (loja/evento + local) e formato, com a hora e o preço por baixo do formato.
  // Na página da loja, o título é o formato (o tipo já está na etiqueta) e não se repete o nome nem a localidade da loja.
  const place = inStore ? '' : placeLine(e);
  let fmt = formatText(e);
  const wp = whenPrice(e);
  const multi = e.dateStart !== e.dateEnd;
  const n = spanDays(e);
  const dayed = isDayed(e);
  const dayNo = dayed ? (day || 1) : 0;
  if (dayed) fmt = dayFormat(e, dayNo) || fmt;
  const range = dayed ? `<span class="range-pill">Dia ${dayNo} de ${n}</span>` : multi ? `<span class="range-pill">${esc(rangeLabel(e, true))} · ${n} dias</span>` : '';
  const dist = !inStore && distanceKm(e);
  const placeHtml = (e.evento && !inStore ? `<span class="evento-of">${esc(e.evento)}</span>${place ? ' · ' : ''}` : '') + (place ? esc(place) + flagHtml(e) : '')
    + (dist != null && dist !== false ? `<span class="near-km"> · ${esc(kmText(dist))}</span>` : '');
  const meta = [inStore ? '' : `<b>${esc(fmt || 'Formato a confirmar')}</b>`, wp && esc(wp), placeHtml].filter(Boolean).join('  ·  ');
  // Computador (pedido do Mário, 25/11): formato e hora/preço numa linha por baixo da etiqueta, sem 3.ª coluna.
  // Formato sozinho numa linha e, por baixo, hora · preço (escolha do Mário, 25/11).
  const typeMeta = inStore ? '' : `<span class="type-meta"><b class="${fmt ? '' : 'pending'}">${esc(fmt || 'Formato a confirmar')}</b>${wp ? `<span class="tm-wp">${esc(wp)}</span>` : ''}</span>`;
  return `<button type="button" class="event-row ${typeClass(e)}${dayNo > 1 ? ' day-cont' : ''}${inStore ? ' in-store' : ''}${e.scope === 'internacional' ? ' intl' : ''}${isPastEvent(e) ? ' is-past' : ''}" data-id="${esc(e.id)}"${dayNo ? ` data-day="${dayNo}"` : ''} aria-label="Detalhes de ${esc(displayName(e))}, ${esc(dayNo ? formatDate(addDaysTo(e.dateStart, dayNo - 1)) + ' (dia ' + dayNo + ' de ' + n + ')' : formatDate(e.dateStart))}">`
    + `<span class="event-type">${typePillHtml(e, bare)}${range}${isPastEvent(e) ? '<span class="past-pill">Terminado</span>' : ''}${typeMeta}</span>`
    + `<span class="event-main"><span class="store">${esc(inStore ? fmt || 'Formato a confirmar' : displayName(e))}${newPill(e)}</span>${placeHtml ? `<span class="subline">${placeHtml}</span>` : ''}<span class="meta-m">${meta}</span>${qualifiesFor(e) && !bare ? `<span class="qualifies">Qualifica para ${esc(qualifiesFor(e))}</span>` : ''}</span>`
    + `<span class="format-col${fmt || inStore ? '' : ' pending'}">${inStore ? '' : esc(fmt || 'Formato a confirmar')}${wp ? `<small class="when-price">${esc(wp)}</small>` : ''}</span></button>`;
}

// Vista só de RCQ: uma faixa por round (nome, datas, quantos faltam, RC de destino).
// Com uma só round, os cartões deixam de repetir a round e o «Qualifica para»; com várias, mantêm-nos para se distinguirem.
let rcqBare = false;
function rcqStripsHtml(upcoming) {
  rcqBare = false;
  if ((mapMode && !sideMap()) || !upcoming.length || !upcoming.every(e => e.typeKey === 'rcq' && e.ronda)) return '';
  const rounds = new Map();
  for (const e of upcoming) {
    const k = (e.epoca || '') + '|' + e.ronda;
    if (!rounds.has(k)) rounds.set(k, { e, shown: 0 });
    rounds.get(k).shown++;
  }
  const strips = [...rounds.values()].map(({ e, shown }) => {
    const m = milestones.find(x => x.circuit === 'RCQ' && x.ronda === e.ronda && (x.season || '') === (e.epoca || '') && x.start && x.end);
    if (!m) return '';
    const total = events.filter(x => x.typeKey === 'rcq' && x.ronda === e.ronda && (x.epoca || '') === (e.epoca || '') && !isPastEvent(x)).length;
    const left = shown < total ? `${shown} de ${total} por jogar` : `${total} por jogar`;
    const q = qualifiesFor(e);
    return `<div class="rcq-strip" role="note"><b class="rs-name">${esc(m.label.replace(/\s*\d{4}\/\d{2}/, ''))}</b><span class="rs-dates">${esc(rangeLabel({ dateStart: m.start, dateEnd: m.end }, true))} · ${left}</span>${q ? `<span class="rs-qual">Qualifica para <b>${esc(q)}</b></span>` : ''}</div>`;
  });
  rcqBare = rounds.size === 1 && !!strips[0];
  if (!strips.some(Boolean)) return '';
  // Atalho para subscrever só os RCQ (o botão geral fica no fim da lista).
  return strips.join('') + '<div class="rcq-sub"><span>Todos os RCQ no teu calendário, atualizados sozinhos.</span><button type="button" id="rcq-subscribe">Subscrever RCQ</button></div>';
}

// Com só uma liga à vista: faixa com o nome por extenso e a ligação à página da liga.
function leagueStripHtml(upcoming) {
  if ((mapMode && !sideMap()) || !upcoming.length || upcoming.some(isInfo)) return '';
  const slug = leagueSlug(upcoming[0]);
  if (!slug || !upcoming.every(e => leagueSlug(e) === slug)) return '';
  const lg = LEAGUES[slug], n = upcoming.length;
  return `<div class="rcq-strip" role="note"><b class="rs-name">${esc(lg.name)}</b><span class="rs-dates">${n} por jogar · próximo: ${esc(rangeLabel(upcoming[0], true))}</span><a class="rs-link" href="#liga-${slug}">Ver a liga ›</a></div>`;
}

// O botão diz o que vai acontecer: redes sociais levam ao anúncio; plataformas de inscrição levam à inscrição; o resto fica genérico.
const SIGNUP_HOSTS = /(^|\.)(topdeck\.gg|unityleague\.gg|fanfinity\.gg|wizards\.com)$/;
const SOCIAL_HOSTS = /(^|\.)(instagram\.com|facebook\.com|fb\.com|fb\.me)$/;
function linkLabel(url, e) {
  // RC, Pro Tour e Worlds: só joga quem se qualificou, por isso o botão não promete inscrição.
  if (e && e.scope === 'internacional' && ['regional championship', 'pro tour', 'world championship'].includes(e.typeKey)) return 'Ver evento oficial';
  let host = '';
  try { host = new URL(url).hostname.toLowerCase(); } catch (e) { /* ligação inválida: rótulo genérico */ }
  return SIGNUP_HOSTS.test(host) ? 'Inscrever' : SOCIAL_HOSTS.test(host) ? 'Ver anúncio' : 'Inscrição / anúncio';
}

function infoHtml(e) {
  // Datas de vários dias (pré-releases, sexta a domingo): intervalo na mesma pílula dos Pro Tours e Spotlights (pedido do Mário, 25/11).
  const multi = e.dateStart !== e.dateEnd;
  const when = multi ? '' : (!e.allDay && e.timeStart ? `${e.timeStart} (hora de Lisboa)` : '');
  const range = multi ? `<span class="range-pill">${esc(rangeLabel(e, true))} · ${spanDays(e)} dias</span>` : '';
  return `<button type="button" class="info-row ${typeClass(e)}" data-id="${esc(e.id)}" aria-label="${esc(e.tipo)}: ${esc(e.title)}, ${esc(multi ? rangeLabel(e) : formatDate(e.dateStart))}"><span class="info-kind">${esc(typeLabel(e))}</span>${range}<span class="info-name">${esc(e.title)}</span>${when ? `<span class="info-when">${esc(when)}</span>` : ''}</button>`;
}

/** Eventos grandes de vários dias (Spotlight, RC, Pro Tour, Worlds): um cartão por dia, tudo o mesmo evento. */
const DAYED_TYPES = new Set(['spotlight', 'regional championship', 'pro tour', 'world championship']);
const isDayed = e => e.dateStart !== e.dateEnd && DAYED_TYPES.has(e.typeKey);
const addDaysTo = (date, n) => { const d = asDate(date); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/** Formato de um dia de evento grande, pelo programa: o formato do Main Event desse dia («09h00 Main Event: Draft»), ou «Side events» se o dia for só side events. Sem isso, null (fica o formato do evento). */
function dayFormat(e, dayNo) {
  const d = diasMap(e)[dayNo];
  if (!d) return null;
  for (const t of d.items) {
    const m = /^\d{1,2}(?:h\d{2}|:\d{2}|h)\s+Main Event\s*[:\-–]\s*(Sealed|Booster Draft|Draft|Standard|Modern|Pioneer|Legacy|Limited)\b/i.exec(t);
    if (m) return m[1];
  }
  return /s[oó]\s+side events/i.test(d.head) ? 'Side events' : null;
}
/** DIAS: «Dia 2: texto» e, por baixo, linhas «- 10h Torneio - 50 €» → { 2: { head: 'texto', items: [...] } }. */
function diasMap(e) {
  const m = {};
  let cur = null;
  for (const l of e.dias || []) {
    const x = /^\s*dia\s*(\d+)\s*[:\-–]\s*(.*)$/i.exec(l);
    if (x) { cur = m[+x[1]] = { head: x[2].trim(), items: [] }; continue; }
    const b = /^-\s+(.+)$/.exec(l.trim());
    if (cur && b) cur.items.push(b[1].trim());
  }
  return m;
}
// «10h30 Pauper - 20 €» → hora | nome | preço (o que não tiver hora nem preço aparece só como texto).
function diaItemHtml(t) {
  const m = /^(\d{1,2}(?:h\d{2}|:\d{2}|h))\s+(.+?)(?:\s+[-–]\s+(\d[\d.,]*\s?€))?$/.exec(t);
  return m ? `<li class="di"><span class="di-t">${esc(m[1].replace(/^(\d{1,2})h$/, (_, h) => h + 'h00'))}</span><span class="di-n">${esc(m[2].replace(/\s+[-–]\s+/g, ' · '))}</span>${m[3] ? `<span class="di-p">${esc(m[3])}</span>` : ''}</li>` : `<li class="di"><span class="di-n di-wide">${esc(t.replace(/\s+[-–]\s+/g, ' · '))}</span></li>`;
}
const diaHtml = (d, local) => `${d.head ? `<p>${esc(d.head)}</p>` : ''}${d.items.length ? `<ul class="di-list">${d.items.map(diaItemHtml).join('')}</ul>${local && d.items.some(t => /^\d{1,2}(?:h|:)/.test(t)) ? `<p class="di-tz">Horas locais do recinto</p>` : ''}` : ''}`;
/** Dia seguinte de um evento com vários dias: linha discreta que abre o mesmo evento (não é outro torneio). */
function contHtml(e, date) {
  const label = `Dia ${daysBetween(e.dateStart, date) + 1} de ${spanDays(e)}`;
  const name = displayName(e);
  // «A decorrer» só no próprio dia; nos dias futuros fica só o ponto de cor + nome + «Dia N de M».
  const hoje = date === today;
  return `<button type="button" class="cont-row ${typeClass(e)}" data-id="${esc(e.id)}" aria-label="${hoje ? 'A decorrer: ' : ''}${esc(name)}, ${esc(label.toLowerCase())} (${esc(rangeLabel(e))})"><span class="cont-kind">${hoje ? 'A decorrer' : ''}</span><span class="cont-name">${esc(name)}</span><span class="cont-when">${esc(label)}  ·  ${esc(rangeLabel(e, true))}</span></button>`;
}

function milestoneHtml(m, kind) {
  const date = kind === 'end' ? m.end : m.start;
  const label = kind === 'end' ? 'Fim' : 'Início';
  return `<div class="round-milestone ${kind}" role="note" aria-label="${label} da ${esc(m.label)} em ${esc(formatDate(date))}"><span class="milestone-name">${label} ${esc(m.circuit)} ${esc(m.label)}</span></div>`;
}

function milestoneVisible(m) {
  if (near || sel.format.size || sel.place.size || $('#search').value.trim()) return false;
  if (!sel.circuit.size) return true;
  return m.circuit === 'RCQ' ? (m.ronda ? sel.circuit.has('RCQ:' + m.ronda + (m.season ? ' ' + m.season : '')) : [...sel.circuit].some(v => v.startsWith('RCQ:'))) : sel.circuit.has('type:' + m.circuit);
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const COL_HEAD = '<div class="col-head agenda-head" aria-hidden="true"><span>Tipo e formato</span><span>Evento</span></div>';
const COL_HEAD_STORE = '<div class="col-head" aria-hidden="true"><span>Tipo</span><span>Formato</span><span>Hora e preço</span></div>';


/** Separa o total em Portugal e internacionais quando há dos dois. */
function countText(list) {
  const tournaments = list.filter(e => !isInfo(e));
  const info = list.length - tournaments.length;
  if (!tournaments.length && info) return plural(info, 'data informativa', 'datas informativas');
  const pt = tournaments.filter(e => e.scope === 'portugal').length, intl = tournaments.length - pt;
  if (pt && intl) return `${pt} em Portugal · ${intl} ${intl === 1 ? 'internacional' : 'internacionais'}`;
  return plural(tournaments.length, 'torneio', 'torneios');
}

/** Cartões por dia, agrupados por mês. withMilestones: marcos das rounds (só na agenda principal).
 *  past: seção de eventos passados (do mais recente para o mais antigo, sem marcos nem «A decorrer»). */
function monthsHtml(filtered, withMilestones, { past = false, idPrefix = withMilestones ? 'm' : '', inStore = false } = {}) {
  // Mês → dias (cada evento aparece uma só vez, no dia em que começa) com torneios, datas informativas e marcos.
  const months = new Map();
  const dayFor = date => {
    const key = date.slice(0, 7);
    if (!months.has(key)) months.set(key, { date: asDate(key + '-01'), days: new Map(), total: 0 });
    const m = months.get(key);
    if (!m.days.has(date)) m.days.set(date, { events: [], info: [], before: [], after: [] });
    return m.days.get(date);
  };
  for (const e of filtered) {
    const day = dayFor(e.dateStart);
    if (isInfo(e)) day.info.push(e);
    else { day.events.push(e); months.get(e.dateStart.slice(0, 7)).total++; }
  }
  // Eventos grandes de vários dias: cada dia tem o seu cartão (mesmo sem outros torneios nesse dia).
  for (const e of filtered) if (isDayed(e)) for (let i = 1; i < spanDays(e); i++) { const d = addDaysTo(e.dateStart, i); if (past || d >= today) dayFor(d); }
  // Eventos de vários dias já começados: há sempre um cartão de hoje com «A decorrer».
  if (!past) for (const e of filtered) if (e.dateStart < today && e.dateEnd >= today) dayFor(today);
  if (withMilestones) for (const m of milestones) {
    if (!milestoneVisible(m)) continue;
    for (const kind of ['start', 'end']) {
      const date = kind === 'start' ? m.start : m.end;
      if (!months.has(date.slice(0, 7)) || date < today) continue;
      dayFor(date)[kind === 'start' ? 'before' : 'after'].push(milestoneHtml(m, kind));
    }
  }
  const multiDay = filtered.filter(e => e.dateStart !== e.dateEnd);
  const order = past ? (a, b) => b.localeCompare(a) : (a, b) => a.localeCompare(b);
  const sortedKeys = [...months.keys()].sort(order);
  const html = sortedKeys.map((key, mi) => {
    const g = months.get(key);
    const cards = [...g.days.keys()].sort(order).map(date => {
      const day = g.days.get(date), dt = asDate(date);
      const cont = multiDay.filter(e => e.dateStart < date && e.dateEnd >= date);
      const count = day.events.length ? plural(day.events.length, 'torneio', 'torneios')
        : day.info.length ? plural(day.info.length, 'data informativa', 'datas informativas') : '';
      const rel = relativeDay(date);
      const label = `${rel ? rel + ', ' : ''}${longWeek[dt.getDay()]}, ${dt.getDate()} de ${months_[dt.getMonth()]} de ${dt.getFullYear()}`;
      return `<article class="day-card" data-date="${date}" aria-label="${esc(label)}"><div class="day-head"><span class="day-num" aria-hidden="true">${dt.getDate()}</span><span class="day-names"><span class="day-wd">${longWeek[dt.getDay()]}${rel ? ` <span class="day-rel">${rel}</span>` : ''}</span><span class="day-mon"><span class="mon-name">${months_[dt.getMonth()]} ${dt.getFullYear()}${!rel && countdown(date) ? ' · ' : ''}</span>${!rel && countdown(date) ? `<span class="day-countdown">${countdown(date)}</span>` : ''}</span></span>${count ? `<span class="day-count${(day.events.length || day.info.length) === 1 ? ' one' : ''}">${count}</span>` : ''}</div>`
        + day.before.join('') + day.events.map(e => rowHtml(e, { inStore })).join('') + day.info.map(infoHtml).join('')
        + cont.map(e => isDayed(e) ? rowHtml(e, { inStore, day: daysBetween(e.dateStart, date) + 1 }) : contHtml(e, date)).join('') + day.after.join('') + `</article>`;
    }).join('');
    const total = g.total ? plural(g.total, 'torneio', 'torneios') : '';
    return `<section class="month-block"${idPrefix ? ` id="${idPrefix}-${key}"` : ''} aria-label="${months_[g.date.getMonth()]} ${g.date.getFullYear()}"><div class="month-title"><h2>${months_[g.date.getMonth()]}</h2><span class="year">${g.date.getFullYear()}</span><span class="total">${total}</span></div>${mi === 0 && !past ? (inStore ? COL_HEAD_STORE : COL_HEAD) : ''}${cards}</section>`;
  }).join('');
  return { months, sortedKeys, html };
}

let generatedAt = null, generatedStamp = '';
// «há 5 min», «há 3 h», «ontem», «há 4 dias» (a partir da data da última sincronização).
function agoText(date, now = new Date()) {
  const min = Math.max(0, Math.round((now - date) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}
/** Filtros ativos (um grupo completo conta como um só) + pesquisa, para o estado vazio. */
let emptyChips = [];
function activeChips() {
  const chips = [];
  for (const key of Object.keys(sel)) for (const n of trees[key] || []) {
    const st = nodeState(key, n);
    if (st === 'on') chips.push({ label: n.label, key, values: n.values });
    else if (st === 'some') n.children.forEach(c => { if (nodeState(key, c) === 'on') chips.push({ label: c.label, key, values: c.values }); });
  }
  const q = $('#search').value.trim();
  if (q) chips.push({ label: `«${q}»`, search: true });
  if (near) chips.push({ label: `Até ${near.km} km de ${near.label || 'ti'}`, near: true });
  return chips;
}
function renderEvents() {
  const q = normalize($('#search').value.trim());
  const filtered = events.filter(e => matches(e, q) && (!soNovos || isNew(e)));
  // Só internacionais (ou sem lojas em Portugal): o mapa seria um mapa de Portugal vazio, por isso o botão esconde-se.
  const noPt = filtered.length > 0 && !filtered.some(e => !isInfo(e) && e.scope !== 'internacional');
  if (noPt && mapMode) { mapMode = false; mapSel = null; }
  renderNewBanner();
  // «atualizado há X» ao lado do contador: é o que diz que a agenda está em dia.
  $('#count').textContent = countText(filtered);
  const nTorneios = filtered.filter(e => !isInfo(e)).length;
  $('#sheet-ok').textContent = nTorneios ? `Ver ${plural(nTorneios, 'torneio', 'torneios')}` : 'Fechar';
  const ago = document.getElementById('updated-ago');
  if (generatedAt) { ago.textContent = `· atualizado ${agoText(generatedAt)}`; ago.title = `Última atualização: ${generatedStamp}`; }
  renderQuick();
  // «Limpar filtros» só aparece quando há algum filtro ou pesquisa ativa.
  $('#reset').hidden = !hasFilters() && !$('#search').value.trim() && !near && !soNovos;
  renderNear();
  for (const key of Object.keys(sel)) renderPanel(key);
  syncFiltersToUrl();
  const split = sideMap();
  lastSplit = split;
  const mt = document.getElementById('map-toggle');
  if (mt) { mt.hidden = noPt; mt.title = 'Mapa de lojas em Portugal'; mt.setAttribute('aria-pressed', String(mapMode)); mt.querySelector('.mt-label').textContent = mapMode && !split ? 'Lista' : 'Mapa'; }
  // Mapa ao lado da lista: tocar num ponto filtra a lista para essa(s) loja(s).
  const storeName = e => storeInfo(e)?.nome || e.loja || e.title;
  let listed = filtered, selBar = '';
  if (split && mapSel) {
    const ids = new Set(mapSel.split('§'));
    const only = filtered.filter(e => !isInfo(e) && ids.has(storeName(e) + '|' + (e.localidade || '')));
    if (only.length) {
      listed = only;
      const names = [...new Set(only.map(storeName))], n = only.filter(e => !isPastEvent(e)).length;
      selBar = `<div class="map-filter"><span>Só <b>${esc(names.join(', '))}</b> · ${plural(n, 'torneio', 'torneios')}</span><button type="button" class="map-filter-clear">Ver todas</button></div>`;
    } else mapSel = null;
  }
  const withMap = (listHtml, mapList) => `<div class="map-split"><div class="map-list">${listHtml}</div><aside class="map-aside" aria-label="Mapa das lojas">${mapHtml(mapList, true)}</aside></div>`;
  if (!filtered.length && mapMode && !split) { eventsEl.innerHTML = mapHtml([]); return; }
  if (!filtered.length) {
    $('#month-jump').innerHTML = '<option value="">Ir para mês…</option>';
    // Estado vazio: mostra os filtros ativos como botões que se tiram um a um, e esconde «Partilhar filtros».
    const chips = activeChips();
    eventsEl.innerHTML = `<div class="empty"><p>Nenhum torneio encontrado com estes filtros.</p>`
      + (chips.length ? `<p class="empty-hint">Tira um filtro:</p><div class="empty-chips">${chips.map((c, i) => `<button type="button" class="chip" data-chip="${i}" aria-label="Tirar o filtro ${esc(c.label)}">${esc(c.label)} <span aria-hidden="true">×</span></button>`).join('')}</div>` : '')
      + `<button type="button" class="empty-reset">Limpar todos os filtros</button></div>`;
    emptyChips = chips;
    document.getElementById('share-filters').hidden = true;
    if (split) { eventsEl.innerHTML = withMap(eventsEl.innerHTML, []); placeMapLabels(); }
    return;
  }
  // Passados (com «Ver eventos passados»): numa seção própria por baixo, do mais recente para o mais antigo,
  // para a agenda continuar a abrir em hoje.
  const mapUpcoming = filtered.filter(e => !isPastEvent(e));
  const upcoming = listed.filter(e => !isPastEvent(e)), done = showPast ? listed.filter(isPastEvent) : [];
  const strips = rcqStripsHtml(upcoming) || leagueStripHtml(upcoming);
  const { months, sortedKeys, html } = upcoming.length ? monthsHtml(upcoming, true) : { months: new Map(), sortedKeys: [], html: '' };
  const pastPart = done.length ? monthsHtml(done, false, { past: true, idPrefix: 'mp' }) : null;
  const opt = (m, key) => { const g = m.get(key); return `<option value="${key}">${months_[g.date.getMonth()]} ${g.date.getFullYear()}</option>`; };
  $('#month-jump').innerHTML = '<option value="">Ir para mês…</option>' + sortedKeys.map(k => opt(months, k)).join('')
    + (pastPart ? `<optgroup label="Passados">${pastPart.sortedKeys.map(k => opt(pastPart.months, k).replace('value="', 'value="p')).join('')}</optgroup>` : '');
  renderMonthChips(mapMode && !split ? [] : sortedKeys.map(k => ({ key: k, date: months.get(k).date })));
  const listHtml = selBar + strips + html + (pastPart ? `<section class="past-section" aria-label="Eventos passados"><h2 class="past-heading">Eventos passados <span>do mais recente para o mais antigo</span></h2>${pastPart.html}</section>` : '');
  if (!mapMode) eventsEl.innerHTML = listHtml;
  else { eventsEl.innerHTML = split ? withMap(listHtml, mapUpcoming) : mapHtml(mapUpcoming); placeMapLabels(); }
}

eventsEl.addEventListener('click', ev => {
  const el = ev.target.closest('[data-id]');
  if (el) openDetails(el.dataset.id, +el.dataset.day || 0);
});
for (const id of ['store', 'league']) document.getElementById(id).addEventListener('click', ev => {
  const el = ev.target.closest('[data-id]');
  if (el) openDetails(el.dataset.id, +el.dataset.day || 0);
});

/* ---------- Lojas ---------- */
// A mesma loja aparece escrita de formas diferentes («End Turn»/«EndTurn», «Magus»/«Magus Gamestore»,
// «Mulligan Games»/«Mulligan Quarteira»). A chave junta o nome sem palavras genéricas nem a cidade + a localidade.
const STORE_STOPWORDS = /\b(games?|gamestore|gamecenter|gaming|store|loja|de|jogos)\b/g;
const CITY_ALIAS = { benfica: 'lisboa' };
const slug = v => normalize(v).replace(/[^a-z0-9]+/g, '');
function storeKeyFor(name, city) {
  if (!name || !city) return null;
  const c = CITY_ALIAS[slug(city)] || slug(city);
  let n = normalize(name).replace(/['’]/g, '').replace(STORE_STOPWORDS, ' ');
  n = n.replace(new RegExp('\\b' + normalize(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g'), ' ');
  const core = n.replace(/[^a-z0-9]+/g, '');
  return core ? `${core}-${c}` : null;
}
const storeKey = e => (e.scope === 'portugal' ? storeKeyFor(e.loja, e.localidade) : null);
// Ficha das lojas (data/stores.json): morada e redes sociais por defeito; o calendário prevalece.
const STORE_INFO = new Map();
const PLACE_COORDS = new Map();
function loadStoreInfo(list, places) {
  for (const s of list || []) for (const n of [s.nome, ...(s.aliases || [])]) { const k = storeKeyFor(n, s.localidade); if (k) STORE_INFO.set(k, s); }
  for (const [name, c] of Object.entries(places || {})) PLACE_COORDS.set(normalize(name), c);
}
const storeInfo = e => STORE_INFO.get(storeKey(e)) || null;
const looksLikeAddress = v => /\d/.test(v || '') && /,/.test(v || '');
/** Morada completa: a do calendário se for uma morada; senão a da ficha da loja. */
// Sem o nome da loja no início («Arena Porto, R. de Santa Catarina…» → «R. de Santa Catarina…») nem «, Portugal» no fim.
const cleanAddress = v => v.replace(/,\s*Portugal\s*$/i, '').replace(/^(?!\s*(?:rua|r\.|av\.?|avenida|largo|pra[cç]a|estrada|travessa|tv\.|urb\.?|urbaniza[cç][aã]o|alameda|cal[cç]ada|lugar|bairro)\b)[^,\d]+,\s*(?=.*\d)/i, '');
const addressOf = e => (e.scope !== 'portugal' ? null : looksLikeAddress(e.local) ? cleanAddress(e.local) : storeInfo(e)?.morada || null);
const socialUrl = (v, base) => (!v ? null : /^https?:\/\//i.test(v) ? safeUrl(v) : base + encodeURIComponent(v.replace(/^@/, '').replace(/^\/+|\/+$/g, '')));
/* Ícones das ações do detalhe (SVG inline, sem pedidos externos). */
const svg = d => `<svg class="act-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  map: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  store: svg('<path d="M4 10v10h16V10"/><path d="M3 10l2-6h14l2 6"/><path d="M9 20v-6h6v6"/>'),
  share: svg('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>'),
  cal: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>'),
  instagram: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>'),
  facebook: svg('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'),
  web: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5S9.5 6.1 12 3.5z"/>'),
};

function storeLinkList(info) {
  if (!info) return [];
  return [[socialUrl(info.instagram, 'https://www.instagram.com/'), 'Instagram'], [socialUrl(info.facebook, 'https://www.facebook.com/'), 'Facebook'], [safeUrl(info.site), 'Site']].filter(([u]) => u);
}
function storeLinksHtml(info) {
  return storeLinkList(info).map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>`).join('');
}
let winners = [];
const USUAL_LAST = 8, USUAL_MIN = 3;
function usualPlayers(e) {
  if (e.typeKey !== 'rcq' || e.scope !== 'portugal') return null;
  const k = storeKey(e);
  if (!k) return null;
  const last = winners.filter(w => w.players > 0 && storeKeyFor(w.store, w.city) === k).sort((a, b) => b.date.localeCompare(a.date)).slice(0, USUAL_LAST);
  if (last.length < USUAL_MIN) return null;
  return { avg: Math.round(last.reduce((t, w) => t + w.players, 0) / last.length), n: last.length };
}

// Vencedores da loja agrupados por época e round (mais recente primeiro), sem link para a própria loja.
function storeWinsHtml(wins, opts = { self: true }) {
  const groups = new Map();
  for (const r of [...wins].sort((a, b) => b.date.localeCompare(a.date))) {
    const k = `${r.season || ''}|${r.round || ''}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  return [...groups].map(([k, list]) => {
    const [season, round] = k.split('|');
    const info = winRounds.find(x => x.round === round && (x.season || '') === season) || {};
    const title = [season, info.label || (round ? 'Round ' + roundNum(round) : ''), info.format].filter(Boolean).join(' · ') + (round ? ` → ${rcText(season, round)}` : '');
    return `${title ? `<h4 class="store-round">${esc(title)}</h4>` : ''}${list.map(r => resultHtml(r, opts)).join('')}`;
  }).join('');
}
/* ---------- Página de jogador (#jogador-<nome>) ---------- */
function renderPlayer(slug) {
  const el = document.getElementById('player');
  const wins = winners.filter(w => playerSlug(w.name) === slug);
  if (!wins.length) {
    document.title = 'Jogador não encontrado — Torneios MTG Portugal';
    el.innerHTML = `<div class="store-page"><a href="#winners" class="back-link">← Vencedores</a><div class="empty"><p>Não encontrámos vencedores com este nome.</p></div></div>`;
    return;
  }
  const name = wins[0].name;
  const uniq = f => new Set(wins.map(f).filter(Boolean)).size;
  const decks = new Map();
  wins.forEach(w => { const d = deckText(w); if (d) decks.set(d, (decks.get(d) || 0) + 1); });
  document.title = `${name} — Torneios MTG Portugal`;
  el.innerHTML = `<div class="store-page">
    <a href="#winners" class="back-link">← Vencedores</a>
    <div class="store-head"><div><h1>${esc(name)}</h1><p class="store-stats">${esc(plural(wins.length, 'RCQ ganho', 'RCQs ganhos'))} desde ${esc(wins.map(w => w.date).sort()[0].slice(0, 4))}</p></div>
    <div class="store-actions"><button type="button" class="share-btn" id="share-player">Partilhar</button></div></div>
    <div class="stat-tiles player-tiles">
      <div class="stat-tile"><b>${wins.length}</b><span>${wins.length === 1 ? 'RCQ ganho' : 'RCQs ganhos'}</span></div>
      <div class="stat-tile"><b>${uniq(w => w.season)}</b><span>${uniq(w => w.season) === 1 ? 'época' : 'épocas'}</span></div>
      <div class="stat-tile"><b>${uniq(w => w.store)}</b><span>${uniq(w => w.store) === 1 ? 'loja' : 'lojas diferentes'}</span></div>
      <div class="stat-tile"><b>${decks.size}</b><span>${decks.size === 1 ? 'deck' : 'decks diferentes'}</span></div>
    </div>
    <h3 class="store-section">Vitórias</h3><div class="store-results">${storeWinsHtml(wins, { selfPlayer: true })}</div>
  </div>`;
  el.querySelector('#share-player').addEventListener('click', async ev => {
    const btn = ev.currentTarget, msg = await shareLink(location.origin + location.pathname + '#jogador-' + slug, name);
    if (msg) { btn.textContent = msg; setTimeout(() => { btn.textContent = 'Partilhar'; }, 2000); }
  });
}

/* ---------- Como qualificar (#qualificar) ---------- */
function renderQualify() {
  const el = document.getElementById('qualificar');
  // Rounds da época atual e da seguinte (marcos em config/site.json), com o formato tirado do rótulo («… · Standard»).
  const rounds = milestones.filter(m => m.circuit === 'RCQ' && m.ronda).sort((a, b) => a.start.localeCompare(b.start));
  const current = rounds.find(m => m.start <= today && m.end >= today) || rounds.find(m => m.start > today);
  const seasons = [...new Set(rounds.filter(m => m.end >= today).map(m => m.season))].slice(0, 2);
  const short = d0 => { const d = asDate(d0); return `${d.getDate()} ${mon3(d)} ${d.getFullYear()}`; };
  const status = m => (m.end < today ? 'Terminada' : m.start > today ? `Começa a ${short(m.start)}` : `A decorrer · termina a ${short(m.end)}`);
    const fmtOf = m => (m.label || '').split('·').slice(1).join('·').trim();
  const rows = rounds.filter(m => seasons.includes(m.season)).map(m => `<tr${m === current ? ' class="current"' : ''}><th scope="row">Round ${esc(roundNum(m.ronda))} · ${esc(m.season)}</th><td>${esc(short(m.start))} – ${esc(short(m.end))}</td><td>${esc(fmtOf(m) || '—')} <small>ou Sealed</small></td><td>${esc(rcOf(m.season, m.ronda) || m.qualifica || 'RC a anunciar')}</td><td>${esc(status(m))}</td></tr>`).join('');
  document.title = 'Como qualificar — Torneios MTG Portugal';
  el.innerHTML = `<div class="store-page qualify">
    <a href="#agenda" class="back-link">← Agenda</a>
    <h1>Como qualificar</h1>
    <p class="qualify-lead">O caminho competitivo do Magic na Europa tem três degraus: <b>RCQ</b> numa loja → <b>Regional Championship</b> → <b>Pro Tour</b> e World Championship.</p>
    <ol class="qualify-steps">
      <li><b>RCQ (Regional Championship Qualifier).</b> Torneios nas lojas, ao longo de cada round. Quem ganha recebe um convite para o Regional Championship dessa round. O convite só vale para esse RC.</li>
      <li><b>Regional Championship (RC).</b> O campeonato da Europa, Médio Oriente e África, três vezes por época (Ultimate Guard European Magic Series). Na véspera há Last Chance Qualifiers para quem ainda não tem convite.</li>
      <li><b>Pro Tour e World Championship.</b> Os melhores classificados do RC ganham convite para o Pro Tour; o campeão e o finalista vão também ao World Championship.</li>
    </ol>
    <h2 class="store-section">Rounds da época</h2>
    ${rows ? `<div class="qualify-table-wrap"><table class="qualify-table"><thead><tr><th scope="col">Round</th><th scope="col">Período</th><th scope="col">Formato nas lojas</th><th scope="col">Qualifica para</th><th scope="col">Estado</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="store-none">Sem rounds anunciadas.</p>'}
    <p class="qualify-more"><a href="?circuito=RCQ#agenda">Ver os RCQs marcados na agenda →</a> · <a href="#winners">Vencedores dos RCQs →</a></p>
    <p class="qualify-note">Datas das rounds segundo os anúncios oficiais (magic.gg e Fanfinity). Confirma sempre os detalhes com a loja.</p>
  </div>`;
}

/* ---------- Ligas (página própria de cada liga; por agora só a LPP) ---------- */
// Cada liga: que torneios lhe pertencem e as suas fases (a fase vem do título; a última fase que encaixar ganha, a primeira é a por defeito).
const premodernNacional = e => e.scope === 'portugal' && /premodern/i.test(e.formato || '') && /nacional/i.test(e.title || '') && e.typeKey !== 'road to nationals';
const LEAGUES = {
  lpp: { short: 'LPP', name: 'Liga Portuguesa de Pauper', match: e => e.typeKey === 'lpp', phases: [
    { label: 'Etapas', one: 'Etapa', is: () => true, apura: 'Apura 1 jogador por etapa' },
    { label: 'Nacional', one: 'Nacional', is: e => /nacional/i.test(e.title) || /nacional/i.test(e.fase || ''), apura: 'Apura 2 jogadores' },
    { label: 'Qualificadores', one: 'Qualificador', is: e => /qualif/i.test(e.title), apura: 'Apura 2 jogadores por qualificador' },
    { label: 'Final', one: 'Final', is: e => /\bfinal\b/i.test(e.title), last: true }], note: 'Apuram-se ainda os 4 jogadores com mais pontos na liga (contam os 8 melhores torneios de cada um).' },
  lll: { short: 'LLL', name: 'Lisbon Legacy League', match: e => e.typeKey === 'lll', phases: [
    { label: 'Qualifiers', one: 'Qualifier', is: () => true },
    { label: 'Final', one: 'Final', is: e => /\bfinal\b/i.test(e.title) || /^final$/i.test(e.fase || ''), last: true }] },
  rtn: { short: 'RTN', name: 'Road to Nationals Premodern', match: e => e.typeKey === 'road to nationals' || premodernNacional(e), phases: [
    { label: 'Etapas', one: 'Etapa', is: () => true },
    { label: 'Campeonato Nacional', one: 'Nacional', is: premodernNacional, last: true }], note: 'O vencedor de cada etapa ganha a inscrição no Nacional e, com 16 ou mais jogadores, 1 bye.' },
  // A Final Nacional joga-se já no início do ano seguinte (a de 2026 é em janeiro de 2027): conta para a época anterior.
  cedh: { short: 'cEDH', name: 'cEDH PT Nationals', match: e => e.typeKey === 'cedh' && /invitational|naciona(l|is)|nationals/i.test(e.title || ''),
    season: e => { const y = +e.dateStart.slice(0, 4); return String(/\bfinal\b/i.test(e.title) && +e.dateStart.slice(5, 7) <= 2 ? y - 1 : y); }, phases: [
    { label: 'Invitationals', one: 'Invitational', is: () => true, apura: 'O vencedor ganha bilhete para o Europeu' },
    { label: 'Final Nacional', one: 'Final', is: e => /\bfinal\b/i.test(e.title), last: true }], note: 'À Final Nacional vai-se pelo ranking, onde contam os 3 melhores resultados de cada jogador.' },
};
const leagueSlug = e => Object.keys(LEAGUES).find(k => LEAGUES[k].match(e)) || null;
const leaguePhase = (lg, e) => [...lg.phases].reverse().find(p => p.is(e)) || lg.phases[0];
// Lista própria das ligas: uma linha por torneio com a data, a loja (e a localidade), a fase e a hora/preço.
function leagueRowHtml(e, lg) {
  const d = asDate(e.dateStart), phase = leaguePhase(lg, e), wp = whenPrice(e);
  const name = e.loja ? displayName(e) : '', pending = !name;
  return `<button type="button" class="lg-row ${typeClass(e)}${phase.last ? ' is-final' : ''}${isPastEvent(e) ? ' is-past' : ''}" data-id="${esc(e.id)}" aria-label="Detalhes de ${esc(name || e.title)}, ${esc(formatDate(e.dateStart))}">`
    + `<span class="lg-date"><b>${d.getDate()}</b><small>${shortWeek[d.getDay()]}</small></span>`
    + `<span class="lg-main"><b${pending ? ' class="pending"' : ''}>${esc(name || 'Local a confirmar')}${newPill(e)}</b>${e.localidade ? `<small>${esc(e.localidade)}</small>` : ''}</span>`
    + `<span class="lg-side"><span class="lg-phase">${esc(phase.one)}</span>${wp ? `<span>${esc(wp)}</span>` : ''}</span></button>`;
}
function leagueListHtml(list, past, lg) {
  const byMonth = new Map();
  for (const e of list) { const k = e.dateStart.slice(0, 7); if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(e); }
  const dir = past ? -1 : 1;
  return [...byMonth.keys()].sort((a, b) => dir * a.localeCompare(b)).map(k => {
    const d = asDate(k + '-01'), rows = byMonth.get(k).sort((a, b) => dir * a.dateStart.localeCompare(b.dateStart));
    return `<section class="lg-month" aria-label="${months_[d.getMonth()]} ${d.getFullYear()}"><h4 class="lg-month-title">${months_[d.getMonth()]}<span>${d.getFullYear()}</span></h4><div class="lg-list">${rows.map(e => leagueRowHtml(e, lg)).join('')}</div></section>`;
  }).join('');
}
function renderLeague(slug) {
  const el = document.getElementById('league'), lg = LEAGUES[slug];
  const list = lg ? events.filter(e => lg.match(e) && !isInfo(e)) : [];
  if (!list.length) {
    document.title = 'Liga não encontrada — Torneios MTG Portugal';
    el.innerHTML = `<div class="store-page"><a href="#agenda" class="back-link">← Agenda</a><div class="empty"><p>Não encontrámos esta liga.</p></div></div>`;
    return;
  }
  const upcoming = list.filter(e => !isPastEvent(e)), past = list.filter(isPastEvent).reverse();
  // As fases são as da edição em curso (a época do próximo torneio, ou do último se já acabou).
  // Com a final da época anterior ainda por jogar, a página divide-se por épocas (ex.: 2026 e 2027).
  const seasonOf = lg.season || (e => e.dateStart.slice(0, 4));
  const year = seasonOf(upcoming.find(e => !leaguePhase(lg, e).last) || upcoming[0] || list[list.length - 1]);
  const seasons = lg.season && upcoming.some(e => seasonOf(e) < year) ? [...new Set(upcoming.map(seasonOf))].sort() : [year];
  const nextId = upcoming[0]?.id;
  const phasesHtml = edition => `<div class="lg-phases">${lg.phases.map(ph => ({ ph, n: ph.label, l: edition.filter(e => leaguePhase(lg, e) === ph) })).filter(g => g.l.length).map(g => {
    const ph = g.ph;
    const dates = g.l.map(e => e.dateStart).sort(), left = g.l.filter(e => !isPastEvent(e));
    const range = rangeLabel({ dateStart: dates[0], dateEnd: dates[dates.length - 1] }, true);
    const place = g.l.length === 1 ? [g.l[0].loja, g.l[0].localidade].filter((v, i, a) => v && a.indexOf(v) === i).join(', ') : '';
    const where = place ? ` · ${place}` : '';
    // Com um só torneio a data já está na linha de cima: «Próximo» só serve quando há vários.
    const status = !left.length ? 'Concluída' : g.l.length > 1 ? `Próximo: ${rangeLabel(left[0], true)}` : '';
    return `<div class="lg-ph${g.l.some(e => e.id === nextId) ? ' next' : ''}"><b>${g.n}</b><span>${g.l.length > 1 ? `${plural(g.l.length, 'torneio', 'torneios')} · ` : ''}${esc(range)}${esc(where)}</span>${status ? `<em${left.length ? '' : ' class="done"'}>${esc(status)}</em>` : ''}${ph.apura && (left.length || seasons.length === 1) ? `<i>${esc(ph.apura)}</i>` : ''}</div>`;
  }).join('')}</div>`;
  const pastHtml = l => (l.length ? `<details class="store-past"><summary>Torneios anteriores (${l.length})</summary><div>${leagueListHtml(l, true, lg)}</div></details>` : '');
  const noteHtml = lg.note ? `<p class="lg-note">${esc(lg.note)}</p>` : '';
  const edition = list.filter(e => seasonOf(e) === year);
  const stats = [`${plural(edition.length, 'torneio', 'torneios')} em ${year}`, edition.length - edition.filter(e => !isPastEvent(e)).length ? `${edition.filter(isPastEvent).length} já realizados` : null, plural(new Set(edition.map(e => e.loja).filter(Boolean)).size, 'loja', 'lojas')].filter(Boolean).join(' · ');
  const body = seasons.length > 1
    ? seasons.map(y => { const l = list.filter(e => seasonOf(e) === y);
      return `<section class="lg-season" aria-label="Época ${y}"><h2>Época ${y}</h2>${phasesHtml(l)}${y === year ? noteHtml : ''}${leagueListHtml(l.filter(e => !isPastEvent(e)), false, lg)}${pastHtml(l.filter(isPastEvent).reverse())}</section>`; }).join('')
      + pastHtml(past.filter(e => !seasons.includes(seasonOf(e))))
    : `${phasesHtml(edition)}${noteHtml}
    <h3 class="store-section">Próximos torneios</h3>
    ${upcoming.length ? `<div>${leagueListHtml(upcoming, false, lg)}</div>` : '<p class="store-none">Sem torneios marcados de momento.</p>'}
    ${pastHtml(past)}`;
  document.title = `${lg.name} (${lg.short}) — Torneios MTG Portugal`;
  el.innerHTML = `<div class="store-page">
    <a href="#agenda" class="back-link">← Agenda</a>
    <div class="store-head"><div><h1>${esc(lg.name)}</h1><p class="store-stats">${esc(stats)}</p></div>
    <div class="store-actions"><button type="button" class="share-btn" id="league-subscribe">Subscrever ${esc(lg.short)}</button><button type="button" class="share-btn" id="share-league">Partilhar</button></div></div>
    ${body}
  </div>`;
  el.querySelector('#league-subscribe').addEventListener('click', () => openSubscribe(`calendar-${slug}.ics`));
  el.querySelector('#share-league').addEventListener('click', async ev => {
    const btn = ev.currentTarget, msg = await shareLink(location.origin + location.pathname + '#liga-' + slug, lg.name);
    if (msg) { btn.textContent = msg; setTimeout(() => { btn.textContent = 'Partilhar'; }, 2000); }
  });
}
function renderStore(key) {
  const el = document.getElementById('store');
  const list = events.filter(e => storeKey(e) === key);
  const wins = winners.filter(w => storeKeyFor(w.store, w.city) === key);
  if (!list.length && !wins.length) {
    document.title = 'Loja não encontrada — Torneios MTG Portugal';
    el.innerHTML = `<div class="store-page"><a href="#agenda" class="back-link">← Agenda</a><div class="empty"><p>Não encontrámos esta loja.</p></div></div>`;
    return;
  }
  // Nome mais usado (de preferência nos próximos torneios), localidade e morada.
  const upcoming = list.filter(e => !isPastEvent(e)), past = list.filter(isPastEvent).reverse();
  const counts = new Map();
  for (const e of (upcoming.length ? upcoming : list)) counts.set(e.loja, (counts.get(e.loja) || 0) + 1);
  const name = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || wins[0].store;
  const ref = list[list.length - 1] || {};
  const place = [ref.localidade || wins[0]?.city, ref.distrito && ref.distrito !== ref.localidade ? ref.distrito : null].filter(Boolean).join(' · ');
  const info = STORE_INFO.get(key);
  const address = info?.morada || list.map(addressOf).filter(Boolean).pop() || list.map(e => e.local).filter(v => v && normalize(v) !== normalize(name) && normalize(v) !== normalize(ref.loja)).pop();
  const map = safeUrl(info?.mapa) || (address || ref.localidade ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address ? [name, address].join(', ') : [name, ref.localidade].join(', '))}` : null);
  const stats = [plural(upcoming.length, 'torneio marcado', 'torneios marcados'), past.length ? plural(past.length, 'torneio anterior', 'torneios anteriores') : null, wins.length ? plural(wins.length, 'vencedor registado', 'vencedores registados') : null].filter(Boolean).join(' · ');
  document.title = `${name} — Torneios MTG Portugal`;
  el.innerHTML = `<div class="store-page">
    <a href="#agenda" class="back-link">← Agenda</a>
    <div class="store-head"><div><h1>${esc(name)}</h1><p class="store-place">${esc(place)}${address ? `<span class="store-address">${esc(address)}</span>` : ''}</p><p class="store-stats">${esc(stats)}</p></div>
    <div class="store-actions">${map ? `<a href="${esc(map)}" target="_blank" rel="noopener">Ver no mapa ↗</a>` : ''}${storeLinksHtml(info)}<button type="button" class="share-btn" id="share-store">Partilhar</button></div></div>
    <h3 class="store-section">Próximos torneios</h3>
    ${upcoming.length ? `<div class="store-events">${monthsHtml(upcoming, false, { inStore: true }).html}</div>` : '<p class="store-none">Sem torneios marcados de momento.</p>'}
    ${wins.length ? `<h3 class="store-section">Vencedores</h3><div class="store-results">${storeWinsHtml(wins)}</div>` : ''}
    ${past.length ? `<details class="store-past"><summary>Torneios anteriores (${past.length})</summary><div class="store-events">${monthsHtml(past, false, { past: true, inStore: true }).html}</div></details>` : ''}
  </div>`;
  el.querySelector('#share-store').addEventListener('click', async ev => {
    const btn = ev.currentTarget, msg = await shareLink(location.origin + location.pathname + '#loja-' + key, name);
    if (msg) { btn.textContent = msg; setTimeout(() => { btn.textContent = 'Partilhar'; }, 2000); }
  });
}

// Deck do vencedor: construído → nome do deck; Sealed/Draft → «Sealed · set» (não é dado em falta).
const isLimitedFmt = f => /sealed|draft|limited/i.test(f || '');
function deckText(r) {
  if (r.deck) return r.deck;
  if (isLimitedFmt(r.format)) return r.format.replace(/^(sealed|draft)\s+/i, (m, k) => `${k[0].toUpperCase()}${k.slice(1).toLowerCase()} · `).replace(/\s+·\s*$/, '');
  return '';
}
const playerSlug = name => normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function resultHtml(r, { self = false, selfPlayer = false, noRc = false } = {}) {
  const d = asDate(r.date);
  const key = storeKeyFor(r.store, r.city);
  // A localidade não se repete quando já faz parte do nome da loja («Mulligan Quarteira»).
  const city = r.city && !normalize(r.store).includes(normalize(r.city)) ? r.city : '';
  // Na página da própria loja o nome não é link (não leva a lado nenhum).
  const storeName = key && !self ? `<a href="#loja-${esc(key)}" class="store-name-link">${esc(r.store)}</a>` : esc(r.store);
  const deck = deckText(r);
  // Formato construído ao lado do deck (Modern, Standard…), útil quando a época mistura formatos.
  const fmt = r.deck && r.format && !isLimitedFmt(r.format) ? r.format : '';
  const meta = [storeName, city && esc(city), esc(deck || 'Deck não indicado') + (fmt ? ` <small class="deck-fmt">${esc(fmt)}</small>` : '')].filter(Boolean).join(' · ');
  return `<div class="result"><span class="date">${d.getDate()} ${mon3(d).toUpperCase()}<br>${d.getFullYear()}</span><span class="win">${selfPlayer ? esc(r.name) : `<a href="#jogador-${esc(playerSlug(r.name))}" class="player-link">${esc(r.name)}</a>`}${r.round && !noRc ? `<small class="rc-dest" title="Apurado para">→ ${esc(rcText(r.season, r.round))}</small>` : ''}</span><span class="store-cell">${storeName}${city ? `<span class="location">${esc(city)}</span>` : ''}</span><span class="deck">${esc(deck || 'Não indicado')}${fmt ? `<small class="deck-fmt">${esc(fmt)}</small>` : ''}</span><span class="num">${r.players == null ? '' : `${r.players}<small>jogadores</small>`}</span><span class="result-meta">${meta}</span></div>`;
}

/* ---------- Endereços partilháveis ---------- */
// Filtros no endereço (?formato=Standard&onde=portugal&distrito=Lisboa&circuito=RCQ&round=R3&q=...&passados=1)
// e torneio aberto (?t=<id>). A vista (Agenda, Vencedores, loja) continua no #.
let urlReady = false;
const listParam = v => (v ? v.split(',').map(x => x.trim()).filter(Boolean) : []);
const findNode = (key, pred) => { for (const n of trees[key]) { if (pred(n)) return n; for (const c of n.children || []) if (pred(c)) return c; } return null; };

/** Endereço: grupos completos pelo nome (onde=portugal, circuito=RCQ); escolhas parciais em distrito/pais/round. */
function currentParams() {
  const p = new URLSearchParams();
  const q = document.getElementById('search').value.trim();
  if (q) p.set('q', q);
  if (sel.format.size) p.set('formato', trees.format.filter(n => nodeState('format', n) === 'on').map(n => n.label).join(','));
  const onde = [], distrito = [], pais = [];
  for (const n of trees.place) {
    const st = nodeState('place', n);
    if (st === 'on') onde.push(n.id === 'pt' ? 'portugal' : 'internacional');
    else if (st === 'some') for (const c of n.children) if (nodeState('place', c) === 'on') (n.id === 'pt' ? distrito : pais).push(c.values[0].replace(/^\w+:/, ''));
  }
  if (onde.length) p.set('onde', onde.join(','));
  if (distrito.length) p.set('distrito', distrito.join(','));
  if (pais.length) p.set('pais', pais.join(','));
  const circuito = [], round = [];
  for (const n of trees.circuit) {
    const st = nodeState('circuit', n);
    const name = n.values[0].startsWith('RCQ:') ? 'RCQ' : n.values[0].slice(5);
    if (st === 'on') circuito.push(name);
    else if (st === 'some') for (const c of n.children) if (nodeState('circuit', c) === 'on') round.push(c.values[0].slice(4));
  }
  if (circuito.length) p.set('circuito', circuito.join(','));
  if (round.length) p.set('round', round.join(','));
  if (showPast) p.set('passados', '1');
  return p;
}

function writeUrl(params) {
  const q = params.toString();
  history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
}

function syncFiltersToUrl() {
  if (!urlReady) return;
  const p = currentParams();
  const t = new URLSearchParams(location.search).get('t');
  if (t && dialog.open) p.set('t', t);
  writeUrl(p);
  document.getElementById('share-filters').hidden = ![...p.keys()].some(k => k !== 't' && k !== 'passados');
}

function applyFiltersFromUrl() {
  const p = new URLSearchParams(location.search);
  if (p.get('passados') === '1' && !showPast) document.getElementById('past').click();
  if (p.get('q')) document.getElementById('search').value = p.get('q');
  const add = (key, node) => { if (node) node.values.forEach(v => sel[key].add(v)); };
  for (const f of listParam(p.get('formato'))) add('format', findNode('format', n => normalize(n.label) === normalize(f)));
  for (const o of listParam(p.get('onde'))) add('place', trees.place.find(n => n.id === ({ portugal: 'pt', internacional: 'intl' })[normalize(o)]));
  for (const d of listParam(p.get('distrito'))) add('place', findNode('place', n => !n.children && normalize(n.values[0]) === normalize('pt:' + d)));
  for (const c of listParam(p.get('pais'))) add('place', findNode('place', n => !n.children && normalize(n.values[0]) === normalize('intl:' + c)));
  const rounds = listParam(p.get('round'));
  for (const c of listParam(p.get('circuito'))) {
    if (normalize(c) === 'rcq' && rounds.length) continue; // RCQ só com alguns rounds: tratado a seguir
    add('circuit', normalize(c) === 'rcq' ? findNode('circuit', n => n.values[0].startsWith('RCQ:') && (n.children || n.label === 'RCQ')) : findNode('circuit', n => normalize(n.values[0]) === normalize('type:' + c)));
  }
  // «round=R3» (links antigos) apanha a R3 de qualquer época; «round=R3 2026/27» só essa.
  for (const r of rounds) for (const n of trees.circuit.flatMap(x => x.children || [x])) if (n.values[0] === 'RCQ:' + r || n.values[0].startsWith('RCQ:' + r + ' ')) add('circuit', n);
  urlReady = true;
  renderEvents();
  const t = p.get('t');
  if (t && events.some(e => e.id === t)) openDetails(t);
}

// Link de partilha: página estática com a pré-visualização do torneio (gerada em cada publicação).
const shareUrl = id => location.origin + location.pathname.replace(/[^/]*$/, '') + 't/' + encodeURIComponent(id) + '/';
const eventUrl = id => { const p = currentParams(); p.set('t', id); return location.origin + location.pathname + '?' + p.toString(); };

/** Partilha (menu do telemóvel) ou copia o link; devolve o texto a mostrar no botão. */
async function shareLink(url, title) {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title, url }); return null; }
  } catch (err) { if (err && err.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(url); return 'Link copiado ✓'; } catch { /* sem acesso à área de transferência */ }
  window.prompt('Copia este link:', url);
  return null;
}

/* ---------- Detalhes ---------- */
const dialog = document.getElementById('detail-dialog');
let originFocus = null;

function openDetails(id, day = 0) {
  const e = events.find(x => x.id === id);
  if (!e) return;
  const nDays = isDayed(e) ? spanDays(e) : 0;
  const dayNo = nDays ? Math.min(Math.max(day || 1, 1), nDays) : 0;
  if (!dialog.open) originFocus = document.activeElement;
  const name = displayName(e);
  const dateMeta = dayNo ? formatDate(addDaysTo(e.dateStart, dayNo - 1)) : e.dateStart === e.dateEnd ? formatDate(e.dateStart) : `${rangeLabel(e)} ${asDate(e.dateEnd).getFullYear()}`;

  // Cabeçalho: data e horário numa linha; etiquetas só com o tipo (+ round) e o formato.
  // Só a hora de início (a hora de fim é apenas um slot no calendário); com check-in, a hora já está nos factos.
  const time = e.dateStart === e.dateEnd && !e.allDay && e.timeStart && !e.checkin ? e.timeStart : '';
  const when = [dateMeta, time].filter(Boolean).join(' · ');
  const dayFmt = dayNo ? dayFormat(e, dayNo) : null;
  const tabs = [
    `<span class="dialog-tab dialog-type ${typeClass(e)}">${esc([typeName(e.tipo), e.fase, roundText(e)].filter(Boolean).join(' · '))}</span>`,
    ...(dayNo ? [`<span class="dialog-tab">Dia ${dayNo} de ${nDays}</span>`] : []),
    ...(isInfo(e) ? [] : [`<span class="dialog-tab${e.formato || dayFmt ? '' : ' muted'}">${esc(dayFmt || (e.formato ? `${e.formato}${e.set ? ' · ' + e.set : ''}` : 'Formato a confirmar'))}</span>`]),
  ];

  // Factos curtos em grelha compacta (sem repetir o que já está no cabeçalho).
  const facts = [];
  const fact = (label, value, muted) => facts.push(`<div class="fact"><dt>${esc(label)}</dt><dd${muted ? ' class="muted"' : ''}>${esc(value)}</dd></div>`);
  // Quem pode jogar, pelo tipo de evento (regras gerais da Wizards; o que for específico de um evento fica no programa por dia).
  const ACCESS = { spotlight: 'Aberto a todos', 'regional championship': 'Só por qualificação', 'pro tour': 'Só por qualificação', 'world championship': 'Só por qualificação' };
  // Nos RC há sempre Last Chance Qualifiers à sexta (abertos a todos, no formato do RC): diz-se ao lado de «Só por qualificação».
  const lcq = e.typeKey === 'regional championship';
  if (e.scope === 'internacional' && ACCESS[e.typeKey]) fact('Quem joga', ACCESS[e.typeKey] + (lcq ? ' · LCQ na sexta' : ''));
  if (e.scope === 'portugal' && !isInfo(e)) fact('Inscrição', e.preco != null ? (e.preco === 0 ? 'Grátis' : euro(e.preco)) : (e.precoTexto || 'A confirmar'), e.preco == null && !e.precoTexto);
  if (e.checkin) fact('Check-in', e.checkin);
  if (e.scope === 'portugal' && !isInfo(e)) fact('Juiz', e.juiz || 'A confirmar', !e.juiz);

  // Média de jogadores nos últimos RCQs da loja (os resultados só cobrem RCQ; outros tipos e formatos não se comparam).
  const usual = usualPlayers(e);
  if (dayNo) fact('Evento todo', `${rangeLabel(e)} ${asDate(e.dateEnd).getFullYear()}`);
  const list = (title, items) => (items && items.length ? `<div class="detail-section"><h3>${esc(title)}</h3><ul>${items.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '');
  const sub = [];
  const addr = addressOf(e);
  const where = e.scope === 'portugal' ? (addr ? null : [placeLine(e), e.local && normalize(e.local) !== normalize(e.loja) ? e.local : null].filter(Boolean).join(' — ')) || null : placeLine(e);
  if (addr) sub.push(addr);
  if (where) sub.push(e.scope === 'internacional' && flagFor(countryOf(e)) ? `${where} ${flagFor(countryOf(e))}` : where);
  if (isInfo(e) && name !== e.title) sub.unshift(e.title);
  if (e.evento && !isInfo(e)) sub.unshift(e.evento);

  const icsName = (e.title || 'evento').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60) + '.ics';
  document.getElementById('dialog-body').innerHTML =
    `<div class="dialog-top has-btns"><div><div class="dialog-meta">${esc(when)}</div><h2 id="modal-title">${esc(name)}</h2>${sub.map(s => `<div class="dialog-location">${esc(s)}</div>`).join('')}</div><div class="dialog-top-btns"><div class="cal-pop"><button type="button" class="dialog-share" id="cal-toggle" aria-expanded="false" aria-controls="cal-menu" aria-label="Adicionar ao calendário" title="Adicionar ao calendário">${ICONS.cal}<span class="dialog-share-text">Calendário</span></button><div class="cal-menu" id="cal-menu" hidden><span class="cal-menu-title">Adicionar ao calendário</span><a href="${esc(googleCalendarUrl(e))}" target="_blank" rel="noopener">Google Calendar</a><a href="#" class="ics-link" data-name="${esc(icsName)}">Apple / Outlook</a></div></div><button type="button" class="dialog-share" id="share-event" aria-label="Partilhar torneio" title="Partilhar torneio">${ICONS.share}<span class="share-msg" aria-live="polite"></span></button><button type="button" class="dialog-close" id="close-dialog" aria-label="Fechar detalhes"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div></div>`
    + `<div class="dialog-tabs">${tabs.join('')}</div>`
    + (dayNo ? `<div class="day-tabs" role="group" aria-label="Dias do evento">${Array.from({ length: nDays }, (_, i) => { const d = addDaysTo(e.dateStart, i); return `<button type="button" class="day-tab${i + 1 === dayNo ? ' on' : ''}" data-daytab="${i + 1}" aria-pressed="${i + 1 === dayNo}">${shortWeek[asDate(d).getDay()]} ${asDate(d).getDate()}</button>`; }).join('')}</div>` + (diasMap(e)[dayNo] && (diasMap(e)[dayNo].head || diasMap(e)[dayNo].items.length) ? `<div class="day-today"><b>Neste dia</b>${diaHtml(diasMap(e)[dayNo], e.scope === 'internacional')}</div>` : '') : '')
    + (leagueSlug(e) && !isInfo(e) ? `<div class="dialog-qualifica"><a href="#liga-${esc(leagueSlug(e))}" class="qualify-link">Ver a liga ›</a></div>` : '')
    + (qualifiesFor(e) ? `<div class="dialog-qualifica">Qualifica para <b>${esc(qualifiesFor(e))}</b> <a href="#qualificar" class="qualify-link">Como funciona?</a></div>` : '')
    + (facts.length ? `<dl class="facts">${facts.join('')}</dl>` : '')
    + (usual ? `<p class="usual">Média de <b>${usual.avg} jogadores</b> nos últimos ${usual.n} RCQs desta loja</p>` : '')
    + list('Prémios', e.premios)
    + list('Notas', e.notas)
    + (e.emRevisao ? '<div class="dialog-note">Alguns dados deste evento estão a ser confirmados. Consulta o anúncio original antes de te inscreveres.</div>' : '');

  const link = safeUrl(e.ligacao);
  const map = safeUrl(storeInfo(e)?.mapa) || (e.scope === 'portugal' && (addr || e.local || e.localidade)
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr ? [e.loja, addr].filter(Boolean).join(', ') : [e.local || e.loja, e.localidade].filter(Boolean).join(', '))}` : null);
  const store = storeKey(e);
  // Ações compactas: inscrição em destaque; o resto em botões curtos; calendário num menu.
  // Sem link de inscrição num torneio em Portugal: a inscrição faz-se na loja, e a página da loja passa a ação principal.
  const socials = storeLinkList(storeInfo(e));
  const viaStore = !link && !isInfo(e) && e.scope === 'portugal';
  const primary = link
    ? `<a class="primary" href="${esc(link)}" target="_blank" rel="noopener">${isInfo(e) ? 'Mais informação' : linkLabel(link, e)} ↗</a>`
    : viaStore ? (socials.length
      ? `<a class="primary" href="${esc(socials[0][0])}" target="_blank" rel="noopener">Inscrição na loja · ${socials[0][1]} ↗</a>`
      : '<span class="unavailable">Inscrição na loja</span>') : '';
  // Ações secundárias em botões grandes com ícone e nome claro (pedido do Mário, 25/11).
  const tile = (icon, label, attrs, tag = 'a') => `<${tag} class="act" ${attrs}>${ICONS[icon]}<span class="act-label">${label}</span>${tag === 'a' && /target=/.test(attrs) ? '<span class="act-ext" aria-hidden="true">↗</span>' : ''}</${tag}>`;
  // Sem LIGACAO, o botão principal já leva à primeira rede da loja: não a repetimos em baixo.
  const extraSocials = (viaStore ? socials.slice(1) : socials);
  document.getElementById('dialog-actions').innerHTML =
    primary
    + '<div class="act-grid">'
    + (map ? tile('map', 'Ver no mapa', `href="${esc(map)}" target="_blank" rel="noopener"`) : '')
    + extraSocials.map(([u, t]) => tile(t === 'Instagram' ? 'instagram' : t === 'Facebook' ? 'facebook' : 'web', t === 'Site' ? 'Site da loja' : t, `href="${esc(u)}" target="_blank" rel="noopener"`)).join('')
    + (store ? tile('store', 'Página da loja', `href="#loja-${esc(store)}" class="store-link"`).replace('class="act" href', 'class="act store-link" href').replace(' class="store-link"', '') : '')
    + '</div>';
  (() => {
    const t = document.getElementById('cal-toggle'), m = document.getElementById('cal-menu');
    const set = open => { m.hidden = !open; t.setAttribute('aria-expanded', String(open)); };
    t.addEventListener('click', ev => { ev.stopPropagation(); set(m.hidden); });
    m.addEventListener('click', ev => { if (ev.target.closest('a')) setTimeout(() => set(false), 0); });
    document.getElementById('dialog-body').addEventListener('click', ev => { if (!ev.target.closest('.cal-pop')) set(false); });
    m.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); set(false); t.focus(); } });
  })();
  document.querySelector('#dialog-body .ics-link').addEventListener('click', ev => {
    ev.preventDefault();
    const url = URL.createObjectURL(new Blob([icsFile(e)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = ev.currentTarget.dataset.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });
  document.getElementById('share-event').addEventListener('click', async ev => {
    const btn = ev.currentTarget, msg = await shareLink(shareUrl(e.id), e.title);
    if (msg) { const label = btn.querySelector('.share-msg'); label.textContent = msg; btn.classList.add('done'); setTimeout(() => { label.textContent = ''; btn.classList.remove('done'); }, 2000); }
  });
  if (urlReady) { const p = currentParams(); p.set('t', e.id); writeUrl(p); }
  document.querySelectorAll('[data-daytab]').forEach(b => b.addEventListener('click', () => openDetails(e.id, +b.dataset.daytab)));
  if (!dialog.open) dialog.showModal();
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  document.getElementById('close-dialog').focus();
}
dialog.addEventListener('close', () => { if (urlReady) writeUrl(currentParams()); originFocus?.focus(); });
// Telemóveis mais antigos ignoram o «overflow: hidden»: arrastar na zona escura por trás do diálogo não mexe na página.
dialog.addEventListener('touchmove', ev => { if (ev.target === dialog) ev.preventDefault(); }, { passive: false });
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
// Esc fecha uma camada de cada vez: com o menu do calendário aberto, fecha só o menu (o Esc seguinte fecha o detalhe).
dialog.addEventListener('cancel', ev => {
  const menu = document.getElementById('cal-menu');
  if (!menu || menu.hidden) return;
  ev.preventDefault();
  menu.hidden = true;
  const t = document.getElementById('cal-toggle'); t?.setAttribute('aria-expanded', 'false'); t?.focus();
});

/* ---------- Vistas ---------- */
/* ---------- Vistas (Agenda / Vencedores), ligadas ao endereço ---------- */
// #winners → Vencedores; qualquer outro endereço (#agenda, #m-2026-11, vazio) → Agenda.
// Mudar de vista cria uma entrada no histórico, por isso o botão Voltar funciona.
const viewFromHash = () => ((location.hash === '#winners' || location.hash === '#vencedores') ? 'winners' : location.hash.startsWith('#loja-') ? 'store' : location.hash.startsWith('#liga-') ? 'league'
  : location.hash.startsWith('#jogador-') ? 'player' : location.hash === '#qualificar' ? 'qualificar' : 'agenda');
let dataReady = false;
let currentView = null;

function applyView(view) {
  if (view === 'store' && dataReady) renderStore(location.hash.slice(6));
  if (view === 'league' && dataReady) renderLeague(location.hash.slice(6));
  if (view === 'player' && dataReady) renderPlayer(decodeURIComponent(location.hash.slice(9)));
  if (view === 'qualificar' && dataReady) renderQualify();
  if (!['store', 'league', 'player', 'qualificar'].includes(view)) document.title = 'Torneios MTG Portugal — Agenda de torneios competitivos de Magic';
  const changed = view !== currentView || view === 'store' || view === 'league' || view === 'player';
  swapSearch(currentView, view);
  currentView = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.view').forEach(e => e.classList.toggle('active', e.id === view));
  const navView = view === 'player' ? 'winners' : view === 'league' ? 'agenda' : view; // jogador → Vencedores; liga → Agenda
  document.querySelectorAll('[data-view]').forEach(b => { const is = b.dataset.view === navView; b.classList.toggle('active', is); b.setAttribute('aria-current', is ? 'page' : 'false'); });
  if (!changed) return;
  const target = location.hash.startsWith('#m-') ? document.getElementById(location.hash.slice(1)) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo({ top: 0, behavior: 'instant' });
}

function setView(view) {
  if (viewFromHash() === view && location.hash) { applyView(view); window.scrollTo({ top: 0, behavior: 'instant' }); return; }
  location.hash = view; // dispara hashchange → applyView
}

window.addEventListener('hashchange', () => { if (dialog.open && viewFromHash() !== 'agenda') dialog.close(); applyView(viewFromHash()); });
// Voltar/Avançar entre entradas com query diferente (ex.: loja → torneio aberto) não dispara «hashchange».
window.addEventListener('popstate', () => {
  const view = viewFromHash();
  if (view !== currentView) { if (dialog.open) dialog.close(); applyView(view); }
  const t = new URLSearchParams(location.search).get('t');
  if (view === 'agenda' && t && !dialog.open && events.some(e => e.id === t)) openDetails(t);
});
document.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
document.getElementById('home').addEventListener('click', e => { e.preventDefault(); setView('agenda'); });
applyView(viewFromHash());

eventsEl.addEventListener('click', ev => {
  if (ev.target.closest('.empty-reset')) document.getElementById('reset').click();
  const chip = ev.target.closest('[data-chip]');
  if (!chip) return;
  const c = emptyChips[+chip.dataset.chip];
  if (c.search) $('#search').value = '';
  else if (c.near) near = null;
  else c.values.forEach(v => sel[c.key].delete(v));
  renderEvents();
});
// A mesma caixa de pesquisa serve a Agenda e os Vencedores, cada uma com o seu texto.
document.getElementById('search').addEventListener('input', ev => {
  if (currentView === 'winners') { winQuery = ev.target.value; winLimit = WIN_PAGE; renderWinners(); } else renderEvents();
});
function swapSearch(from, to) {
  const input = document.getElementById('search');
  if (from === to) return;
  if (from === 'winners') winQuery = input.value; else if (from) agendaQuery = input.value;
  if (to === 'winners') { input.value = winQuery; input.placeholder = SEARCH_PH.winners; }
  else if (from === 'winners') { input.value = agendaQuery; input.placeholder = SEARCH_PH.agenda; }
}
document.getElementById('reset').addEventListener('click', () => { document.getElementById('search').value = ''; Object.values(sel).forEach(x => x.clear()); near = null; soNovos = false; renderEvents(); });

/* ---------- Mapa (fase 2 do «Perto de mim», 15/12): Portugal desenhado pelo site, um ponto por loja ----------
   Sem serviços externos: contorno simplificado de Portugal continental + Açores e Madeira num quadro à parte.
   Mostra os torneios que passam nos filtros ativos; tocar num ponto mostra os torneios dessa loja. */
let mapMode = false, mapSel = null, lastSplit = false;
// Em ecrãs largos o mapa abre ao lado da lista; nos estreitos substitui a lista.
const sideMap = () => mapMode && matchMedia('(min-width:900px)').matches;
const PT_OUTLINE = [[-8.87,41.87],[-8.64,42.03],[-8.48,42.08],[-8.26,42.15],[-8.08,42.03],[-8.2,41.9],[-7.9,41.88],[-7.6,41.88],[-7.45,41.93],[-7.2,41.98],[-6.95,41.95],[-6.75,41.98],[-6.55,41.95],[-6.27,41.65],[-6.19,41.58],[-6.5,41.25],[-6.93,41.03],[-6.8,40.85],[-6.83,40.6],[-6.86,40.45],[-6.95,40.25],[-6.87,40.02],[-7.02,39.67],[-7.5,39.65],[-7.38,39.4],[-7.25,39.28],[-7.03,38.98],[-7.1,38.88],[-7.2,38.75],[-7.3,38.45],[-7.3,38.2],[-7.05,38.2],[-6.95,38.13],[-7.25,37.98],[-7.5,37.55],[-7.41,37.17],[-7.93,36.98],[-8.25,37.08],[-8.54,37.12],[-8.67,37.09],[-8.99,37.0],[-8.8,37.4],[-8.88,37.95],[-8.89,38.48],[-9.21,38.41],[-9.24,38.64],[-9.16,38.68],[-9.0,38.66],[-8.93,38.78],[-8.99,38.9],[-9.08,38.8],[-9.09,38.73],[-9.2,38.69],[-9.42,38.69],[-9.5,38.78],[-9.4,39.37],[-9.08,39.6],[-8.9,40.15],[-8.75,40.64],[-8.65,41.0],[-8.68,41.15],[-8.77,41.38],[-8.85,41.7]];
const MAP = { w: 360, h: 520, lon0: -10.3, lat0: 42.25, sx: 360 / 4.25, sy: 520 / 5.35 };
const mapXY = ([lat, lon]) => [(lon - MAP.lon0) * MAP.sx, (MAP.lat0 - lat) * MAP.sy];
// Ilhas: quadro no canto inferior esquerdo, posição fixa por arquipélago.
const islandXY = c => (c[1] < -20 ? [34, 448] : c[1] < -15 ? [34, 494] : null);
// Nome do torneio no mapa: o título sem « - Loja» (ex.: «Final Nacional cEDH PT», «LPP Etapa», «RCQ Standard»).
function mapEventLabel(e, store) {
  const t = String(e.title || '').replace(/\s+-\s+[^-]*$/, '').trim();
  if (t && normalize(t) !== normalize(store)) return t;
  return [e.tipo, e.formato].filter((v, i, a) => v && a.indexOf(v) === i).join(' · ');
}
function mapHtml(list, aside) {
  const tournaments = list.filter(e => !isInfo(e));
  const byStore = new Map();
  let without = 0;
  for (const e of tournaments) {
    const c = coordsOf(e);
    if (!c) { without++; continue; }
    const k = storeInfo(e)?.nome || `${e.loja || e.title}|${e.localidade || ''}`;
    if (!byStore.has(k)) byStore.set(k, { name: storeInfo(e)?.nome || e.loja || e.title, place: e.localidade || '', c, events: [] });
    byStore.get(k).events.push(e);
  }
  const pts = [...byStore.values()].map(p => ({ ...p, xy: islandXY(p.c) || mapXY(p.c) })).sort((a, b) => b.events.length - a.events.length);
  const path = 'M' + PT_OUTLINE.map(([lon, lat]) => mapXY([lat, lon]).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
  const me = near && near.lon > -10.3 ? mapXY([near.lat, near.lon]) : null; // nas ilhas: mapa inteiro
  const radius = near ? near.km / 111 * MAP.sy : 0;
  // «Perto de mim»: aproxima o mapa à zona do raio (os pontos e o texto mantêm o tamanho no ecrã).
  let vb = [0, 0, MAP.w, MAP.h];
  if (me) {
    const half = Math.max(radius * 1.25, 18), hh = half * MAP.h / MAP.w;
    if (half * 2 < MAP.w) vb = [me[0] - half, me[1] - hh, half * 2, hh * 2];
  }
  const k = MAP.w / vb[2];
  const r = n => (5 + Math.min(9, Math.sqrt(n) * 2.4)) / k;
  // Lojas muito próximas no ecrã (ex.: Lisboa) juntam-se num só ponto com o total; tocar mostra todas.
  const groups = [];
  for (const p of pts) {
    const g = groups.find(g => Math.hypot(g.xy[0] - p.xy[0], g.xy[1] - p.xy[1]) * k < (k > 1 ? 9 : 16));
    if (g) { g.stores.push(p); const n = g.stores.length; g.xy = [(g.xy[0] * (n - 1) + p.xy[0]) / n, (g.xy[1] * (n - 1) + p.xy[1]) / n]; }
    else groups.push({ xy: [...p.xy], stores: [p] });
  }
  for (const g of groups) {
    g.n = g.stores.reduce((a, p) => a + p.events.length, 0); g.id = g.stores.map(p => p.name + '|' + p.place).sort().join('§');
    // Nome no mapa: a localidade com mais torneios do ponto.
    const byPlace = new Map();
    for (const p of g.stores) if (p.place) byPlace.set(p.place, (byPlace.get(p.place) || 0) + p.events.length);
    g.place = [...byPlace.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  }
  const sel = groups.find(g => g.id === mapSel || g.stores.some(p => p.name + '|' + p.place === mapSel));
  const label = g => g.stores.length > 1 ? `${plural(g.stores.length, 'loja', 'lojas')}, ${plural(g.n, 'torneio', 'torneios')}` : `${g.stores[0].name}, ${plural(g.n, 'torneio', 'torneios')}`;
  const svg = `<svg class="pt-map" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" role="img" aria-label="Mapa de Portugal com ${plural(pts.length, 'loja', 'lojas')}">
    <path class="pt-land" d="${path}"/>
    ${k > 1 ? '' : `<g class="pt-islands"><rect x="4" y="404" width="60" height="112" rx="6"/><text class="pt-isl" x="34" y="430">Açores</text><text class="pt-isl" x="34" y="476">Madeira</text></g>`}
    ${me ? `<circle class="pt-radius" cx="${me[0].toFixed(1)}" cy="${me[1].toFixed(1)}" r="${radius.toFixed(1)}"/>` : ''}
    ${groups.map(g => `<g class="pt-dot${g.stores.length > 1 ? ' many' : ''}${sel === g ? ' on' : ''}" data-store="${esc(g.id)}"${g.place ? ` data-place="${esc(g.place)}"` : ''} data-n="${g.n}" tabindex="0" role="button" aria-label="${esc(label(g))}"><circle cx="${g.xy[0].toFixed(1)}" cy="${g.xy[1].toFixed(1)}" r="${r(g.n).toFixed(1)}"/>${g.n > 1 ? `<text x="${g.xy[0].toFixed(1)}" y="${(g.xy[1] + 3.5 / k).toFixed(2)}" font-size="${(9 / k).toFixed(2)}">${g.n}</text>` : ''}</g>`).join('')}
    ${me ? `<circle class="pt-me" cx="${me[0].toFixed(1)}" cy="${me[1].toFixed(1)}" r="${(5 / k).toFixed(2)}"/>` : ''}
  </svg>`;
  const storeBlock = p => `<div class="pt-store"><h3>${esc(p.name)}${p.place && !normalize(p.name).includes(normalize(p.place)) ? ` <span>${esc(p.place)}</span>` : ''}</h3>${p.events.sort((a, b) => a.dateStart.localeCompare(b.dateStart)).map(e => `<button type="button" class="pt-ev" data-id="${esc(e.id)}"><b>${esc(formatDate(e.dateStart))}</b><span>${esc(mapEventLabel(e, p.name))}</span></button>`).join('')}</div>`;
  const side = sel
    ? sel.stores.map(storeBlock).join('')
    : `<p class="pt-hint">${pts.length ? `${plural(pts.length, 'loja', 'lojas')} com torneios. Toca num ponto para ver os torneios.` : 'Nenhum torneio em Portugal com estes filtros.'}</p>`;
  if (aside) return `<p class="pt-hint">${pts.length ? `${plural(pts.length, 'loja', 'lojas')} com torneios · toca num ponto para ver só essa loja` : 'Nenhum torneio em Portugal com estes filtros.'}</p>${svg}${without ? `<p class="pt-note">${plural(without, 'torneio', 'torneios')} fora do mapa (internacionais ou sem local).</p>` : ''}`;
  return `<div class="pt-wrap">${svg}<div class="pt-side">${side}${without ? `<p class="pt-note">${plural(without, 'torneio', 'torneios')} fora do mapa (internacionais ou sem local).</p>` : ''}</div></div>`;
}
/* Pontos maiores (mínimo 8 px no ecrã) e nome da localidade ao lado: à direita, senão à esquerda, por baixo ou por cima;
   se não couber sem tapar outro ponto ou nome, esse nome fica de fora (o ponto continua a poder tocar-se). Mede-se no ecrã, por isso refaz-se ao rodar o telemóvel. */
function placeMapLabels() {
  const svg = eventsEl.querySelector('.pt-map');
  if (!svg || !svg.getScreenCTM) return;
  const sc = svg.getScreenCTM()?.a, vb = svg.viewBox.baseVal;
  if (!sc) return;
  svg.querySelectorAll('.pt-label').forEach(t => t.remove());
  const fs = 11 / sc, gap = 4 / sc, NS = 'http://www.w3.org/2000/svg';
  const dots = [...svg.querySelectorAll('.pt-dot')].map(g => {
    const c = g.querySelector('circle'), cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy');
    if (!c.dataset.r0) c.dataset.r0 = c.getAttribute('r');
    const r = Math.max(+c.dataset.r0 * 1.35, 8 / sc);
    c.setAttribute('r', r.toFixed(2));
    const num = g.querySelector('text');
    if (num) { num.setAttribute('font-size', (12 / sc).toFixed(2)); num.setAttribute('y', (cy + 4 / sc).toFixed(2)); }
    return { g, cx, cy, r, n: +g.dataset.n || 1, place: g.dataset.place || '' };
  }).sort((a, b) => b.n - a.n);
  const boxes = dots.map(d => [d.cx - d.r, d.cy - d.r, d.cx + d.r, d.cy + d.r]);
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  for (const d of dots) {
    if (!d.place) continue;
    const lab = document.createElementNS(NS, 'text');
    lab.setAttribute('class', 'pt-label'); lab.setAttribute('font-size', fs.toFixed(2)); lab.setAttribute('style', `stroke-width:${(3 / sc).toFixed(2)}px`);
    lab.textContent = d.place; d.g.appendChild(lab);
    const w = lab.getComputedTextLength(), h = fs, x0 = d.cx + d.r + gap, x1 = d.cx - d.r - gap, yb = d.cy + d.r + gap, yt = d.cy - d.r - gap;
    const opts = [
      ['start', x0, d.cy + h * .35, [x0, d.cy - h * .6, x0 + w, d.cy + h * .5]],
      ['end', x1, d.cy + h * .35, [x1 - w, d.cy - h * .6, x1, d.cy + h * .5]],
      ['middle', d.cx, yb + h, [d.cx - w / 2, yb, d.cx + w / 2, yb + h * 1.1]],
      ['middle', d.cx, yt, [d.cx - w / 2, yt - h, d.cx + w / 2, yt]],
    ];
    const ok = opts.find(o => !boxes.some(x => hit(x, o[3])) && o[3][0] > vb.x && o[3][2] < vb.x + vb.width);
    if (!ok) { lab.remove(); continue; }
    lab.style.textAnchor = ok[0]; lab.setAttribute('x', ok[1].toFixed(2)); lab.setAttribute('y', ok[2].toFixed(2));
    boxes.push(ok[3]);
  }
}
let mapResizeTimer;
addEventListener('resize', () => { if (!mapMode) return; clearTimeout(mapResizeTimer); mapResizeTimer = setTimeout(() => { if (sideMap() !== lastSplit) { mapSel = null; renderEvents(); } else placeMapLabels(); }, 150); });

eventsEl.addEventListener('click', ev => {
  if (ev.target.closest('.map-filter-clear')) { mapSel = null; renderEvents(); return; }
  const dot = ev.target.closest('.pt-dot');
  if (dot) { mapSel = mapSel === dot.dataset.store ? null : dot.dataset.store; renderEvents(); if (mapSel) showMapSide(); }
});
// No telemóvel a lista da loja fica por baixo do mapa, fora do ecrã: depois de tocar num ponto, desce até ela.
function showMapSide() {
  const side = eventsEl.querySelector('.pt-side');
  if (!side || side.getBoundingClientRect().top < innerHeight * 0.55) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  side.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}
eventsEl.addEventListener('keydown', ev => {
  const dot = ev.target.closest('.pt-dot');
  if (dot && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); dot.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
document.getElementById('map-toggle')?.addEventListener('click', ev => {
  mapMode = !mapMode; mapSel = null;
  renderEvents();
});

/* Botão «Perto de mim» (por cima da lista): pede a localização uma vez; depois escolhe-se a distância. */
const nearBox = document.getElementById('near');
function renderNear() {
  if (!nearBox) return;
  nearBox.classList.toggle('active', !!near);
  nearBox.querySelector('.near-on').hidden = !!near;
  nearBox.querySelector('.near-set').hidden = !near;
  if (near) nearBox.querySelector('select').value = String(near.km);
}
nearBox?.querySelector('.near-on').addEventListener('click', ev => {
  const btn = ev.currentTarget, msg = nearBox.querySelector('.near-msg'), pick = nearBox.querySelector('.near-district');
  pick.hidden = true;
  const fail = () => { // sem localização (recusou, falhou ou demorou): alternativa sem GPS
    btn.disabled = false; msg.textContent = 'Não deu para saber onde estás. Escolhe o teu distrito:';
    if (pick.options.length < 2) for (const d of NEAR_DISTRICTS) pick.add(new Option(d, d));
    pick.value = ''; pick.hidden = false;
  };
  if (!navigator.geolocation) { fail(); return; }
  btn.disabled = true; msg.textContent = 'A obter a localização…';
  let done = false;
  const finish = fn => { if (done) return; done = true; clearTimeout(timer); fn(); };
  const timer = setTimeout(() => finish(fail), NEAR_TIMEOUT);
  navigator.geolocation.getCurrentPosition(pos => finish(() => {
    btn.disabled = false; msg.textContent = '';
    near = { lat: pos.coords.latitude, lon: pos.coords.longitude, km: 50 };
    renderEvents();
  }), () => finish(fail), { enableHighAccuracy: false, timeout: NEAR_TIMEOUT, maximumAge: 600000 });
});
nearBox?.querySelector('.near-district').addEventListener('change', ev => {
  const c = PLACE_COORDS.get(normalize(ev.target.value));
  if (!c) return;
  nearBox.querySelector('.near-msg').textContent = ''; ev.target.hidden = true;
  near = { lat: c[0], lon: c[1], km: 50, label: ev.target.value };
  renderEvents();
});
nearBox?.querySelector('select').addEventListener('change', ev => { if (near) { near.km = +ev.target.value; renderEvents(); } });
document.querySelector('#new-banner .nb-btn')?.addEventListener('click', () => { soNovos = !soNovos; renderEvents(); });
nearBox?.querySelector('.near-off').addEventListener('click', () => { near = null; nearBox.querySelector('.near-msg').textContent = ''; renderEvents(); nearBox.querySelector('.near-on').focus(); });
document.getElementById('share-filters').addEventListener('click', async ev => {
  const btn = ev.currentTarget, msg = await shareLink(location.origin + location.pathname + '?' + currentParams().toString(), 'Torneios MTG Portugal');
  if (msg) { btn.textContent = msg; setTimeout(() => { btn.textContent = 'Partilhar filtros'; }, 2000); }
});
document.getElementById('past').addEventListener('click', ev => {
  showPast = !showPast;
  ev.currentTarget.setAttribute('aria-pressed', String(showPast));
  ev.currentTarget.innerHTML = `${showPast ? 'Ocultar' : 'Ver'} <span class="past-word">eventos </span>passados`;
  buildFilters();
  renderEvents();
});

/* ---------- Atalhos por tipo (botões rápidos) ---------- */
const QUICK = [
  { label: 'Todos', circuit: null, place: null },
  { label: 'RCQ', circuit: n => n.values[0].startsWith('RCQ:'), place: null, cls: 'rcq' },
  { label: 'LPP', title: 'Liga Portuguesa de Pauper', circuit: n => n.values[0] === 'type:LPP', place: null, cls: 'lpp' },
  { label: 'RTN', title: 'Road to Nationals Premodern', circuit: n => n.values[0] === 'type:Road to Nationals', place: null, cls: 'road to nationals' },
  { label: 'Internacionais', circuit: null, place: n => n.id === 'intl' },
];
const quickValues = (key, pred) => (pred ? trees[key].filter(pred).flatMap(n => n.values) : []);
const sameSet = (set, arr) => set.size === arr.length && arr.every(v => set.has(v));
function renderQuick() {
  const el = document.getElementById('quick-types');
  el.innerHTML = QUICK.map((q, i) => {
    const c = quickValues('circuit', q.circuit), pl = quickValues('place', q.place);
    if ((q.circuit && !c.length) || (q.place && !pl.length)) return '';
    // Cada atalho só mexe no seu filtro: RCQ/LPP no circuito, Internacionais no «Onde»; «Todos» limpa os dois.
    const on = q.circuit ? sameSet(sel.circuit, c) : q.place ? sameSet(sel.place, pl) : !sel.circuit.size && !sel.place.size;
    return `<button type="button" class="quick ${q.cls ? typeClass({ typeKey: q.cls }) : ''}" data-quick="${i}" aria-pressed="${on}"${q.title ? ` title="${esc(q.title)}"` : ''}>${q.label}</button>`;
  }).join('');
}
document.getElementById('quick-types').addEventListener('click', ev => {
  const b = ev.target.closest('button.quick');
  if (!b) return;
  const q = QUICK[b.dataset.quick];
  const intl = quickValues('place', n => n.id === 'intl');
  if (q.circuit) {
    sel.circuit = new Set(quickValues('circuit', q.circuit));
    // RCQ e LPP são em Portugal: se o «Onde» estava só em Internacional, deixa de fazer sentido.
    if (sel.place.size && [...sel.place].every(v => intl.includes(v))) sel.place = new Set();
  } else if (q.place) {
    sel.place = new Set(quickValues('place', q.place));
    sel.circuit = new Set(); // os circuitos RCQ/LPP não existem fora de Portugal
  } else {
    sel.circuit = new Set();
    sel.place = new Set();
  }
  renderEvents();
});

/* ---------- Subscrever o calendário (webcal) ---------- */
const FEEDS = [
  { file: 'calendar.ics', title: 'Todos os torneios', desc: 'Torneios em Portugal, internacionais e datas importantes.', filter: () => true },
  { file: 'calendar-rcq.ics', title: 'Só RCQs', desc: 'Regional Championship Qualifiers em Portugal.', filter: e => e.typeKey === 'rcq' },
  { file: 'calendar-internacional.ics', title: 'Só internacionais', desc: 'Spotlights, Regional Championships, Pro Tours e Worlds.', filter: e => e.scope === 'internacional' },
  { file: 'calendar-lpp.ics', title: 'Só LPP', desc: 'Liga Portuguesa de Pauper: etapas, qualificadores e final.', filter: e => e.typeKey === 'lpp' },
  { file: 'calendar-lll.ics', title: 'Só LLL', desc: 'Lisbon Legacy League: qualifiers e final.', filter: e => LEAGUES.lll.match(e) },
  { file: 'calendar-rtn.ics', title: 'Só RTN', desc: 'Road to Nationals Premodern e Campeonato Nacional Premodern.', filter: e => LEAGUES.rtn.match(e) },
  { file: 'calendar-cedh.ics', title: 'Só cEDH', desc: 'cEDH PT Nationals: Invitationals e Final Nacional.', filter: e => LEAGUES.cedh.match(e) },
];
function openSubscribe(only) {
  if (!dialog.open) originFocus = document.activeElement;
  const base = new URL('.', location.href);
  const upcoming = events.filter(e => !isPastEvent(e));
  const items = FEEDS.filter(f => !only || f.file === only).map(f => {
    const https = new URL(f.file, base).href, webcal = https.replace(/^https?:/, 'webcal:');
    const google = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal);
    // Conta como o contador da agenda: torneios à parte das datas informativas (anúncios, prereleases, marcos).
    const inFeed = upcoming.filter(f.filter), nT = inFeed.filter(e => !isInfo(e)).length, nI = inFeed.length - nT;
    const countLabel = [plural(nT, 'torneio', 'torneios'), nI ? plural(nI, 'data informativa', 'datas informativas') : ''].filter(Boolean).join(' · ');
    return `<div class="feed"><div class="feed-head"><h3>${f.title}</h3><span class="feed-count">${countLabel}</span></div><p>${f.desc}</p>
      <div class="feed-actions"><a href="${esc(webcal)}">Apple / Outlook</a><a href="${esc(google)}" target="_blank" rel="noopener">Google Calendar</a><button type="button" class="share-btn feed-copy" data-url="${esc(https)}">Copiar link</button></div></div>`;
  }).join('');
  document.getElementById('dialog-body').innerHTML = `<div class="dialog-top"><div><div class="dialog-meta">Calendário</div><h2 id="modal-title">Subscrever no teu calendário</h2><div class="dialog-location">Os torneios aparecem no calendário do telemóvel ou do computador e atualizam-se sozinhos quando a agenda muda (a frequência depende da app de calendário).</div></div><button type="button" class="dialog-close" id="close-dialog" aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><div class="feeds">${items}</div>${only ? '<button type="button" class="feeds-more" id="feeds-more">Ver outros calendários</button>' : ''}`;
  document.getElementById('dialog-actions').innerHTML = '';
  if (!dialog.open) dialog.showModal();
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  document.querySelectorAll('.feed-copy').forEach(b => b.addEventListener('click', async ev => {
    const btn = ev.currentTarget;
    try { await navigator.clipboard.writeText(btn.dataset.url); btn.textContent = 'Link copiado ✓'; } catch { window.prompt('Copia este link:', btn.dataset.url); }
    setTimeout(() => { btn.textContent = 'Copiar link'; }, 2000);
  }));
  const more = document.getElementById('feeds-more');
  if (more) more.addEventListener('click', () => openSubscribe());
  document.getElementById('close-dialog').focus();
}
document.getElementById('subscribe').addEventListener('click', () => openSubscribe());
eventsEl.addEventListener('click', ev => { if (ev.target.closest('#rcq-subscribe')) openSubscribe('calendar-rcq.ics'); });
/* Meses no telemóvel: uma linha leve de chips por baixo dos botões; o mês visível fica a preto (o «Ir para mês…» do computador continua igual). */
const monthChips = document.getElementById('month-chips');
function renderMonthChips(list) {
  monthChips.hidden = list.length < 2;
  monthChips.innerHTML = list.map((m, i) => `<button type="button" class="month-chip" data-month="${m.key}">${mon3(m.date)}${i === 0 || m.date.getMonth() === 0 ? ' ' + String(m.date.getFullYear()).slice(2) : ''}</button>`).join('');
  markMonthChip();
}
function markMonthChip() {
  if (monthChips.hidden) return;
  let cur = null;
  for (const b of document.querySelectorAll('#events .month-block')) { if (b.getBoundingClientRect().top <= 240) cur = b.id.slice(2); else break; }
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 80) cur = monthChips.lastElementChild?.dataset.month; // no fim da página o último mês pode não chegar ao topo
  cur = cur || monthChips.firstElementChild?.dataset.month;
  for (const c of monthChips.children) {
    const on = c.dataset.month === cur;
    c.classList.toggle('on', on);
    if (on) { c.setAttribute('aria-current', 'true'); monthChips.scrollTo({ left: c.offsetLeft - 24, behavior: 'auto' }); } else c.removeAttribute('aria-current');
  }
}
let monthTick = false;
window.addEventListener('scroll', () => { if (monthTick || monthChips.hidden) return; monthTick = true; requestAnimationFrame(() => { monthTick = false; markMonthChip(); }); }, { passive: true });
monthChips.addEventListener('click', ev => {
  const b = ev.target.closest('.month-chip');
  if (b) document.getElementById('m-' + b.dataset.month)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
document.getElementById('month-jump').addEventListener('change', ev => {
  const key = ev.target.value;
  if (!key) return;
  document.getElementById(key.startsWith('p') ? 'mp-' + key.slice(1) : 'm-' + key)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  ev.target.value = '';
});

/* ---------- Instalar no telemóvel (app web) ---------- */
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installPrompt = null;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker:', err.message)));
}
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installPrompt = ev; updateInstallLink(); });
window.addEventListener('appinstalled', () => { installPrompt = null; updateInstallLink(); });
function updateInstallLink() {
  // Aparece quando o navegador permite instalar, ou em telemóveis (com instruções), e nunca dentro da app já instalada.
  document.getElementById('install-wrap').hidden = isStandalone() || !(installPrompt || matchMedia('(pointer: coarse)').matches);
}
function openInstallHelp() {
  originFocus = document.activeElement;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const steps = ios
    ? ['Abre este site no <b>Safari</b>.', 'Toca no botão <b>Partilhar</b> (o quadrado com a seta para cima).', 'Escolhe <b>Adicionar ao ecrã principal</b> e confirma.']
    : ['Abre o menu do navegador (<b>⋮</b> no Chrome).', 'Escolhe <b>Instalar app</b> ou <b>Adicionar ao ecrã principal</b>.', 'Confirma. O ícone fica no ecrã do telemóvel.'];
  document.getElementById('dialog-body').innerHTML = `<div class="dialog-top"><div><div class="dialog-meta">App web</div><h2 id="modal-title">Instalar no telemóvel</h2><div class="dialog-location">Fica com um ícone no ecrã e abre em ecrã inteiro. Sem rede, mostra a última agenda guardada.</div></div><button type="button" class="dialog-close" id="close-dialog" aria-label="Fechar"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><ol class="install-steps">${steps.map(t => `<li>${t}</li>`).join('')}</ol>`;
  document.getElementById('dialog-actions').innerHTML = '';
  dialog.showModal();
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  document.getElementById('close-dialog').focus();
}
document.getElementById('install-app').addEventListener('click', async () => {
  if (installPrompt) {
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null; updateInstallLink();
      return;
    } catch { /* o navegador recusou: mostra as instruções */ }
  }
  openInstallHelp();
});
updateInstallLink();

/* Aviso a flutuar «Põe a agenda no ecrã»: só em telemóveis, a partir da 2.ª visita (em dias diferentes), no máximo 2 vezes, uma por dia.
   O × fecha-o para sempre. Só se guardam, neste aparelho, os dias das visitas e se já foi mostrado ou fechado. */
const INSTALL_VISITS_KEY = 'torneios-portugal-visitas', INSTALL_STATE_KEY = 'torneios-portugal-instalar';
const INSTALL_TOAST_MAX = 2, INSTALL_TOAST_MS = 12000;
/** Regista a visita de hoje e diz se o aviso deve aparecer (e, se sim, conta-o como mostrado). `st`: onde guardar (por omissão, o localStorage). */
function installToastDecision({ day, coarse, standalone, plain, st = localStorage }) {
  let visits = [], state = {};
  try { visits = JSON.parse(st.getItem(INSTALL_VISITS_KEY) || '[]'); state = JSON.parse(st.getItem(INSTALL_STATE_KEY) || '{}'); } catch (e) { /* sem armazenamento: não há aviso */ return false; }
  if (!Array.isArray(visits)) visits = [];
  if (!visits.includes(day)) visits = [...visits, day].slice(-5);
  try { st.setItem(INSTALL_VISITS_KEY, JSON.stringify(visits)); } catch (e) { return false; }
  if (!coarse || standalone || !plain || state.closed || visits.length < 2) return false;
  if ((state.shown || 0) >= INSTALL_TOAST_MAX || state.lastDay === day) return false;
  try { st.setItem(INSTALL_STATE_KEY, JSON.stringify({ ...state, shown: (state.shown || 0) + 1, lastDay: day })); } catch (e) { return false; }
  return true;
}
function showInstallToast() {
  if (document.querySelector('.install-toast')) return;
  const box = document.createElement('div');
  box.className = 'install-toast'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Instalar a agenda');
  box.innerHTML = '<button type="button" class="it-close" aria-label="Fechar e não mostrar mais">×</button><div class="it-title">Põe a agenda no ecrã</div><div class="it-text">Abre mais depressa, como uma app.</div><button type="button" class="it-go">Instalar</button>';
  const remove = forever => {
    clearTimeout(timer); box.remove();
    if (forever) try { const st = JSON.parse(localStorage.getItem(INSTALL_STATE_KEY) || '{}'); localStorage.setItem(INSTALL_STATE_KEY, JSON.stringify({ ...st, closed: true })); } catch (e) { /* sem armazenamento */ }
  };
  const timer = setTimeout(() => remove(false), INSTALL_TOAST_MS);
  box.querySelector('.it-close').addEventListener('click', () => remove(true));
  box.querySelector('.it-go').addEventListener('click', () => { remove(true); document.getElementById('install-app').click(); });
  window.addEventListener('appinstalled', () => remove(true), { once: true });
  document.body.appendChild(box);
}
function startInstallToast() {
  const plain = !location.search && (!location.hash || location.hash === '#agenda');
  if (installToastDecision({ day: today, coarse: matchMedia('(pointer: coarse)').matches, standalone: isStandalone(), plain })) setTimeout(showInstallToast, 1500);
}
// Aviso quando não há rede (a agenda vem da cópia guardada).
const updateOnline = () => { document.getElementById('offline-note').hidden = navigator.onLine !== false; };
window.addEventListener('online', updateOnline); window.addEventListener('offline', updateOnline); updateOnline();

/* ---------- Arranque ---------- */
async function loadJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/* ---------- Reportar erro / torneio em falta ---------- */
// Crédito à comunidade #paredesinforma, Discord (erros e torneios em falta) e Ko-fi: no rodapé do index.html.

async function init() {
  // A ficha das lojas carrega em paralelo e fica pronta antes da agenda aparecer.
  const storesReady = loadJson('data/stores.json').then(s => { loadStoreInfo(s.lojas, s.localidades); if (near) renderEvents(); }).catch(err => console.warn('Ficha das lojas indisponível', err));
  try {
    const data = await loadJson('data/events.json');
    events = data.events || [];
    milestones = data.milestones || [];
    today = todayLisbon();
    const updated = new Date(data.generatedAt);
    const stamp = new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(updated);
    $('#footnote').innerHTML = `<strong>Fonte:</strong> Google Calendar «Torneios MTG». Última atualização: ${esc(stamp)}. Horas em hora de Portugal continental.`;
    $('#updated').textContent = `atualizado ${stamp}`;
    if (!Number.isNaN(updated.getTime())) { generatedAt = updated; generatedStamp = stamp; }
    await storesReady;
    buildFilters();
    renderEvents();
  } catch (err) {
    console.error(err);
    eventsEl.innerHTML = '<div class="empty">Não foi possível carregar a agenda. Tenta novamente daqui a pouco.</div>';
  }
  try {
    const w = await loadJson('data/winners.json');
    winners = w.results || [];
    // Rounds das listas: { season, round } (ficheiros antigos: só «R2»).
    winRounds = (w.rounds || []).map(r => typeof r === 'string' ? { season: null, round: r } : r);
    winTitle = w.title || 'RCQ';
    renderWinners();
  } catch (err) { console.error(err); }
  dataReady = true;
  if (events.length) applyFiltersFromUrl();
  applyView(viewFromHash());
  startInstallToast();
}
/* ---------- Vencedores: escolher a época e a round (a R1 de 2026/27 não se mistura com a R1 de 2027/28) ---------- */
let winSeason = null, winRound = '', winRounds = [], winTitle = 'RCQ';
const seasonOf = r => r.season || '';
const roundNum = r => r.replace(/\D/g, '');
// Nome da round para mostrar: o da lista («WPNQ R5», «Season 1») ou «Round N».
const roundInfo = r => winRounds.find(x => x.round === r && seasonOf(x) === winSeason) || {};
const roundLabel = r => roundInfo(r).label || 'Round ' + roundNum(r);
// Formato construído da round (config → rcqLists.sources[].format): «Standard», «Modern»…
const roundFormat = r => roundInfo(r).format || '';
// RC para onde apura cada round (config → rcqLists.sources[].rc, ex.: «RC Bilbao 2027»); rounds sem destino: «RC a anunciar».
const rcOf = (season, round) => winRounds.find(x => x.round === round && seasonOf(x) === (season || ''))?.rc || '';
const rcText = (season, round) => rcOf(season, round) || 'RC a anunciar';
// Round a decorrer: «· 3 jogados · 25 por jogar · termina a 7 Mar» (RCQs com vencedor na lista + RCQs ainda no calendário).
const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function roundProgress(round) {
  if (!round) return '';
  const m = milestones.find(x => x.circuit === 'RCQ' && x.ronda === round && (x.season || '') === winSeason && x.start && x.end);
  if (!m || m.end < today || m.start > today) return '';
  const played = winners.filter(r => seasonOf(r) === winSeason && r.round === round).length;
  const left = events.filter(e => e.typeKey === 'rcq' && e.ronda === round && e.dateStart >= today && e.dateStart >= m.start && e.dateStart <= m.end).length;
  const [, mo, d] = m.end.split('-').map(Number);
  return `<span class="round-progress"> · ${plural(played, 'jogado', 'jogados')} · ${left} por jogar · termina a ${d} ${MES[mo - 1]}</span>`;
}
function renderWinners() {
  const seasons = [...new Set([...winRounds.map(seasonOf), ...winners.map(seasonOf)])].sort();
  // Por defeito: a época mais recente que já tem vencedores (senão, a mais recente das listas).
  // Ao abrir: a round a decorrer hoje; entre rounds, a última que terminou (datas das rounds em config/site.json).
  if (winSeason === null) {
    const rcq = milestones.filter(m => m.circuit === 'RCQ' && m.ronda && m.start && m.end
      && winRounds.some(x => x.round === m.ronda && seasonOf(x) === (m.season || '')));
    const cur = rcq.find(m => m.start <= today && today <= m.end)
      || rcq.filter(m => m.end < today).sort((a, b) => a.end.localeCompare(b.end)).at(-1);
    if (cur) { winSeason = cur.season || ''; winRound = cur.ronda; }
  }
  if (winSeason === null || (winSeason !== '*' && !seasons.includes(winSeason))) {
    const withResults = seasons.filter(se => winners.some(r => seasonOf(r) === se));
    winSeason = (withResults.length ? withResults : seasons).at(-1) ?? '';
  }
  // «Desde 2023»: todas as épocas juntas (ranking de sempre); sem escolha de round.
  const ALL = '*';
  const inSeason = winSeason === ALL ? winners : winners.filter(r => seasonOf(r) === winSeason);
  const rounds = winSeason === ALL ? [] : [...new Set([...winRounds.filter(r => seasonOf(r) === winSeason).map(r => r.round), ...inSeason.map(r => r.round)].filter(Boolean))].sort();
  if (winRound && !rounds.includes(winRound)) winRound = '';
  const since = (winners.map(r => r.date).sort()[0] || '').slice(0, 4);
  $('#winners-title').textContent = winSeason === ALL ? `${winTitle} · desde ${since}` : winSeason ? `${winTitle} · Época ${winSeason}` : winTitle;
  $('#win-seasons').innerHTML = seasons.length > 1 ? `<button type="button" class="quick" data-season="${ALL}" aria-pressed="${winSeason === ALL}" aria-label="Todas as épocas, desde ${esc(since)}">Desde ${esc(since)}</button>`
    + seasons.map(se => `<button type="button" class="quick" data-season="${esc(se)}" aria-pressed="${se === winSeason}" aria-label="Época ${esc(se)}">${se ? esc(se) : 'Sem época'}</button>`).join('') : '';
  $('#win-rounds').innerHTML = rounds.length > 1 ? ['', ...rounds].map(r => `<button type="button" class="quick" data-round="${esc(r)}" aria-pressed="${r === winRound}">${r ? esc(roundLabel(r)) + (roundFormat(r) ? ` <small class="round-fmt">${esc(roundFormat(r))}</small>` : '') : 'Todas'}</button>`).join('') : '';
  // Pesquisa (jogador, loja, localidade, deck): procura em todas as épocas e esconde a escolha de época/round.
  const q = normalize(winQuery.trim());
  // Para onde apura: a round escolhida, ou todas as rounds da época em «Todas».
  const dest = q || winSeason === ALL ? '' : winRound ? `Qualifica para <b>${esc(rcText(winSeason, winRound))}</b>`
    : rounds.map(r => `${esc(roundLabel(r))} → <b>${esc(rcText(winSeason, r))}</b>`).join(' · ');
  $('#win-dest').innerHTML = dest + roundProgress(q || winSeason === ALL ? '' : winRound);
  const list = q ? winners.filter(r => [r.name, r.store, r.city, r.deck, r.format].some(v => normalize(v).includes(q)))
    : winRound ? inSeason.filter(r => r.round === winRound) : inSeason;
  if (q) {
    $('#win-seasons').innerHTML = ''; $('#win-rounds').innerHTML = '';
    $('#winners-title').textContent = `${winTitle} · todas as épocas`;
  }
  $('#win-stats').innerHTML = q && !list.length ? `<p class="stat-empty win-empty">Nenhum vencedor encontrado para «${esc(winQuery.trim())}».</p>` : statsHtml(list, { search: !!q });
  $('#results-heading').textContent = q ? `${plural(list.length, 'resultado', 'resultados')} para «${winQuery.trim()}»` : 'Todos os resultados';
  // Mais recente primeiro (como na página da loja). Numa round, o RC de destino já está no topo: não se repete em cada linha.
  // Lista longa: os primeiros 20 e «Ver mais» (a pesquisa mostra tudo).
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  const shown = q ? sorted : sorted.slice(0, winLimit);
  const rest = sorted.length - shown.length;
  $('#results').innerHTML = shown.map(r => resultHtml(r, { noRc: !!winRound && !q })).join('')
    + (rest > 0 ? `<div class="results-more"><button type="button" class="list-end-btn" data-more="20">Ver mais ${Math.min(20, rest)}</button>${rest > 20 ? `<button type="button" class="list-end-btn" data-more="all">Ver todos (${sorted.length})</button>` : ''}</div>` : '');
}
const WIN_PAGE = 20;
let winLimit = WIN_PAGE;
document.getElementById('results').addEventListener('click', ev => {
  const b = ev.target.closest('[data-more]');
  if (!b) return;
  winLimit = b.dataset.more === 'all' ? Infinity : winLimit + WIN_PAGE;
  const y = scrollY; renderWinners(); scrollTo(0, y);
});
document.getElementById('winners').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-round], button[data-season]');
  if (!b) return;
  if (b.dataset.season !== undefined) { winSeason = b.dataset.season; winRound = ''; }
  else winRound = b.dataset.round;
  winLimit = WIN_PAGE;
  renderWinners();
});

/* ---------- Estatísticas dos RCQs (a partir das listas oficiais de vencedores) ---------- */
const fmtNum = (n, d = 1) => n.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
const avgOf = rs => { const ps = rs.filter(r => r.players).map(r => r.players); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null; };
const shortSeason = s => (s && /^\d{4}\/\d{2}$/.test(s) ? s.slice(2) : s || '');
const dayMon = d => { const x = asDate(d); return `${x.getDate()} ${mon3(x).toLowerCase()}`; };
// Cores dos decks no gráfico do meta (definidas em styles.css como --m1…--m8; «Outros» usa --m0).
const META_MAX = 8;

/** Round anterior (por ordem cronológica das listas), para comparar. */
function prevRoundOf(season, round) {
  const i = winRounds.findIndex(x => x.round === round && seasonOf(x) === (season || ''));
  for (let j = i - 1; j >= 0; j--) {
    const p = winRounds[j];
    const rs = winners.filter(r => r.round === p.round && seasonOf(r) === seasonOf(p));
    if (rs.length) return { info: p, list: rs };
  }
  return null;
}

/** Meta de um formato: decks com 2+ vitórias à parte (até 8), o resto em «Outros». */
function metaOf(rs) {
  const withDeck = rs.filter(r => r.deck);
  const m = new Map();
  for (const r of [...withDeck].sort((a, b) => a.date.localeCompare(b.date))) m.set(r.deck, (m.get(r.deck) || 0) + 1);
  const all = [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt'));
  const repeated = all.filter(([, n]) => n > 1);
  let top = repeated.length ? repeated.slice(0, META_MAX) : all.slice(0, META_MAX);
  if (!repeated.length && all.length > META_MAX) top = [];
  const topKeys = new Set(top.map(([k]) => k));
  // «Outros» por ordem de vitória (como no resumo do WhatsApp).
  const others = [...m].filter(([k]) => !topKeys.has(k));
  return { total: withDeck.length, top, others, othersN: others.reduce((s, [, n]) => s + n, 0), noDeck: rs.length - withDeck.length };
}

/** Gráfico circular (donut) do meta: conic-gradient com uma pequena separação entre fatias. */
function donutBg(segs, total) {
  const gap = segs.length > 1 ? 0.6 : 0;
  let at = 0;
  const stops = segs.flatMap(([, n, c]) => {
    const a = at, b = at + n / total * 100; at = b;
    return [`${c} ${a.toFixed(2)}% ${(b - gap).toFixed(2)}%`, `var(--surface) ${(b - gap).toFixed(2)}% ${b.toFixed(2)}%`];
  });
  return `conic-gradient(${stops.join(',')})`;
}

/** Gráfico de barras simples (HTML/CSS): cada barra tem uma dica ao passar/tocar. */
function barChart(items, { avg = null, avgLabel = '', label = '', unit = '' } = {}) {
  const max = Math.max(...items.map(x => x.value), avg || 0, 1);
  const tip0 = 'Toca numa barra para ver o detalhe.';
  return `<figure class="bar-chart" aria-label="${esc(label)}">
    <div class="bc-plot${items.length <= 12 ? ' few' : ''}" style="--n:${items.length}">
      ${avg != null ? `<i class="bc-avg" style="bottom:${(avg / max * 100).toFixed(1)}%"><span>${esc(avgLabel)}</span></i>` : ''}
      ${items.map(x => `<button type="button" class="bc-bar${x.cls ? ' ' + x.cls : ''}" style="height:${Math.max(2, x.value / max * 100).toFixed(1)}%" data-tip="${esc(x.tip)}" aria-label="${esc(x.tip)}">${x.top ? `<span class="bc-top">${esc(x.top)}</span>` : ''}</button>`).join('')}
    </div>
    <div class="bc-axis${items.length <= 12 ? ' few' : ''}" style="--n:${items.length}">${items.map(x => `<span>${x.axis ? esc(x.axis) : ''}</span>`).join('')}</div>
    <figcaption class="bc-tip" data-default="${esc(tip0)}">${esc(tip0)}</figcaption>
  </figure>`;
}
// Dica das barras: rato por cima, foco do teclado ou toque.
['pointerover', 'focusin', 'click'].forEach(type => document.getElementById('win-stats').addEventListener(type, ev => {
  const bar = ev.target.closest('.bc-bar');
  const fig = ev.target.closest('.bar-chart');
  if (!bar || !fig) return;
  fig.querySelectorAll('.bc-bar.on').forEach(b => b.classList.remove('on'));
  bar.classList.add('on');
  fig.querySelector('.bc-tip').textContent = bar.dataset.tip;
}));
function statsHtml(list, { search = false } = {}) {
  if (!list.length) return `<p class="stat-empty win-empty">Ainda não há vencedores ${winRound ? 'da ' + esc(roundLabel(winRound)) : winSeason ? 'da época ' + esc(winSeason) : ''} nas listas oficiais.</p>`;
  const count = (arr, key) => { const m = new Map(); for (const x of arr) { const k = key(x); if (k) m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt')); };
  const withPlayers = list.filter(r => r.players);
  const totalPlayers = withPlayers.reduce((s, r) => s + r.players, 0);
  const sealed = list.filter(r => isLimitedFmt(r.format)).length;
  const std = list.length - sealed;
  // Formato construído de cada round (R1 Modern, R2/R3 Standard); em «Todas» mostra os vários.
  // Por ordem cronológica (Season 1 Pioneer, Season 2 Modern, Season 3 Standard…).
  const constructed = [...new Set(list.filter(r => !isLimitedFmt(r.format)).sort((a, b) => a.date.localeCompare(b.date)).map(r => r.format).filter(Boolean))];
  const cLabel = constructed.length === 1 ? esc(constructed[0]) : 'Construído';
  // Decks diferentes que ganharam (o mesmo nome em formatos diferentes conta como decks diferentes).
  const deckCount = new Set(list.filter(r => r.deck && !isLimitedFmt(r.format)).map(r => `${r.format}|${normalize(r.deck)}`)).size;

  // Uma só round (escolhida, ou a única da época): compara com a round anterior.
  const keys = [...new Set(list.map(r => `${seasonOf(r)}|${r.round}`))];
  const one = !search && keys.length === 1 ? { season: seasonOf(list[0]), round: list[0].round } : null;
  let prev = one ? prevRoundOf(one.season, one.round) : null;
  // Round ainda a decorrer: compara com a round anterior só até ao mesmo número de dias desde o início
  // (sem as datas das duas rounds não há comparação justa, por isso não se mostra).
  const msOf = (season, round) => milestones.find(x => x.circuit === 'RCQ' && x.ronda === round && (x.season || '') === (season || '') && x.start && x.end);
  const curMs = one ? msOf(one.season, one.round) : null;
  const running = !!curMs && curMs.start <= today && today <= curMs.end;
  if (prev && running) {
    const pm = msOf(seasonOf(prev.info), prev.info.round);
    if (pm) { const cut = addDaysTo(pm.start, daysBetween(curMs.start, today)); prev = { ...prev, list: prev.list.filter(r => r.date <= cut) }; }
    else prev = null;
  }
  const prevName = prev ? `${prev.info.label || 'Round ' + roundNum(prev.info.round)}${prev.info.label && /\d{4}/.test(prev.info.label) ? '' : ' ' + shortSeason(seasonOf(prev.info))}${running ? ' até à mesma altura' : ''}` : '';
  const avg = avgOf(list);
  // Diferença face à round anterior: percentagem em destaque e o valor absoluto entre parênteses.
  const delta = (cur, before, dec) => {
    if (!prev || cur == null || before == null) return '';
    const d = cur - before;
    const cls = Math.abs(d) < (dec ? 0.05 : 1) ? 'same' : d > 0 ? 'up' : 'down';
    const pct = before ? Math.abs(d / before * 100) : null;
    const abs = dec ? fmtNum(Math.abs(d)) : Math.abs(d);
    const txt = cls === 'same' ? '= ' : `${d > 0 ? '▲' : '▼'} ${pct != null ? fmtNum(pct) + '%' : abs} <span class="delta-abs">(${d > 0 ? '+' : '−'}${abs})</span> `;
    return `<em class="delta ${cls}" title="Comparado com ${esc(prevName)}">${txt}<small>vs ${esc(prevName)}</small></em>`;
  };
  const pAvg = prev ? avgOf(prev.list) : null;
  const big = withPlayers.length ? withPlayers.reduce((a, b) => (b.players > a.players ? b : a)) : null;
  const small = withPlayers.length ? withPlayers.reduce((a, b) => (b.players < a.players ? b : a)) : null;
  const tiles = `<div class="stat-tiles">
      <div class="stat-tile"><b>${list.length}<small> RCQs</small></b><span>${sealed ? `<span class="nw">${std} ${cLabel}</span> | <span class="nw">${sealed} Sealed</span>` : constructed.length === 1 ? `todos de ${cLabel}` : 'com vencedor'}</span>${delta(list.length, prev ? prev.list.length : null)}</div>
      <div class="stat-tile"><b>${avg != null ? fmtNum(avg) : '—'}</b><span>jogadores em média</span>${delta(avg, pAvg, true)}</div>
      ${big ? `<div class="stat-tile"><b>${big.players}<small> jogadores</small></b><span>maior torneio</span><span class="tile-sub">${esc(big.store)} · ${dayMon(big.date)}${one ? '' : ' ' + big.date.slice(0, 4)}</span></div>
      <div class="stat-tile"><b>${small.players}<small> jogadores</small></b><span>menor torneio</span><span class="tile-sub">${esc(small.store)} · ${dayMon(small.date)}${one ? '' : ' ' + small.date.slice(0, 4)}</span></div>` : ''}
    </div>
    <p class="stat-line">${totalPlayers} presenças somadas · ${deckCount} ${deckCount === 1 ? 'deck vencedor' : 'decks vencedores diferentes'}</p>`;

  // Meta: um bloco por formato construído (não se misturam Modern e Standard).
  const metaBoxes = (constructed.length ? constructed : ['']).map(f => {
    const meta = metaOf(list.filter(r => !isLimitedFmt(r.format) && (!f || r.format === f)));
    if (!meta.total) return `<section class="stat-box meta-box"><h3>Decks vencedores${f ? ` <small>${esc(f)}</small>` : ''}</h3><p class="stat-empty">Sem decks indicados.</p></section>`;
    const pct = n => `${fmtNum(n / meta.total * 100)}%`;
    const segs = [...meta.top.map(([k, n], i) => [k, n, `var(--m${i + 1})`]), ...(meta.othersN ? [['Outros', meta.othersN, 'var(--m0)']] : [])];
    return `<section class="stat-box meta-box"><h3>Decks vencedores${f ? ` <small>${esc(f)} · ${meta.total} RCQs</small>` : ''}</h3>
      <div class="meta-wrap"><div class="meta-donut" role="img" aria-label="${esc(segs.map(([k, n]) => `${k} ${pct(n)}`).join(', '))}" style="background:${donutBg(segs, meta.total)}"><span><b>${meta.total}</b>RCQs</span></div>
      <ol class="meta-list">${segs.map(([k, n, c]) => `<li><span class="meta-dot" style="background:${c}"></span><span class="stat-name">${esc(k)}${k === 'Outros' ? ` <small>${plural(meta.others.length, 'deck', 'decks')}</small>` : ''}</span><span class="stat-num">${n}</span><span class="meta-pct">${pct(n)}</span></li>`).join('')}</ol></div>
      ${meta.others.length ? `<details class="meta-others"><summary>${meta.others.length === 1 ? 'Ver o deck em «Outros»' : `Ver os ${meta.others.length} decks em «Outros»`}</summary><ul>${meta.others.map(([k, n]) => `<li>${esc(k)}${n > 1 ? ` <small>×${n}</small>` : ''}</li>`).join('')}</ul></details>` : ''}
      ${meta.noDeck ? `<p class="stat-foot">${meta.noDeck} ${meta.noDeck === 1 ? 'RCQ' : 'RCQs'} sem deck indicado na lista.</p>` : ''}</section>`;
  }).join('');

  // Gráfico: numa round, jogadores em cada RCQ (por data); em várias rounds, a evolução round a round.
  let chartBox = '';
  if (!search && one && withPlayers.length > 1) {
    const sorted = [...withPlayers].sort((a, b) => a.date.localeCompare(b.date));
    let lastMon = '';
    const items = sorted.map(r => {
      const m = mon3(asDate(r.date)).toLowerCase();
      const axis = m !== lastMon ? m : ''; lastMon = m;
      return { value: r.players, axis, cls: r === big ? 'max' : r === small ? 'min' : isLimitedFmt(r.format) ? 'lim' : '',
        tip: `${dayMon(r.date)} · ${r.store}${r.city && !normalize(r.store).includes(normalize(r.city)) ? ` (${r.city})` : ''} · ${r.players} jogadores${isLimitedFmt(r.format) ? ' · ' + r.format : ''} · venceu ${r.name}` };
    });
    chartBox = `<section class="stat-box chart-box"><h3>Jogadores por RCQ <small>por data · linha = média</small></h3>${barChart(items, { avg, avgLabel: `média ${fmtNum(avg)}`, label: 'Jogadores em cada RCQ da round' })}
      <p class="stat-foot bc-legend"><span class="lg max"></span>maior <span class="lg min"></span>menor${sealed ? ' <span class="lg lim"></span>Sealed' : ''}</p></section>`;
  } else if (!search && keys.length > 1) {
    const order = winRounds.map(x => `${seasonOf(x)}|${x.round}`);
    const ks = keys.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const per = ks.map(k => { const [se, ro] = k.split('|'); const rs = list.filter(r => seasonOf(r) === se && r.round === ro); const info = winRounds.find(x => seasonOf(x) === se && x.round === ro) || {}; return { se, ro, rs, a: avgOf(rs), name: info.label || 'Round ' + roundNum(ro), fmt: info.format || '' }; });
    const multiSeason = new Set(per.map(p => p.se)).size > 1;
    const axis = p => (multiSeason ? `${p.ro}\n${shortSeason(p.se)}` : p.ro.startsWith('S') ? p.ro : 'R' + roundNum(p.ro));
    const nameOf = p => `${p.name}${multiSeason && !/\d{4}/.test(p.name) ? ' ' + p.se : ''}${p.fmt ? ' · ' + p.fmt : ''}`;
    chartBox = `<section class="stat-box chart-box"><h3>RCQs por round</h3>${barChart(per.map(p => ({ value: p.rs.length, top: String(p.rs.length), axis: axis(p), tip: `${nameOf(p)} · ${p.rs.length} RCQs` })), { label: 'Número de RCQs em cada round' })}</section>
      <section class="stat-box chart-box"><h3>Média de jogadores por round</h3>${barChart(per.filter(p => p.a != null).map(p => ({ value: p.a, top: fmtNum(p.a, 0), axis: axis(p), tip: `${nameOf(p)} · ${fmtNum(p.a)} jogadores em média` })), { label: 'Média de jogadores em cada round' })}</section>`;
  }

  // Quem ganha um RCQ fica apurado para o RC dessa round, por isso numa round não há repetidos.
  // Só em «Todas» faz sentido: jogadores que ganharam em mais de uma round.
  const manySeasons = new Set(list.map(r => r.season)).size > 1;
  const rkey = r => (manySeasons ? `${r.season} ${r.round}` : r.round);
  const multiRound = new Set(list.map(rkey)).size > 1;
  const byName = new Map();
  list.forEach(r => { const k = (r.name || '').trim(); if (k) byName.set(k, [...(byName.get(k) || []), rkey(r)]); });
  const repeat = [...byName].filter(([, rs]) => rs.length > 1)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'pt'));
  // Na pesquisa (ex.: um jogador) esta caixa só repetiria o que já está na lista.
  const repeatBox = !search && multiRound && repeat.length ? `<section class="stat-box"><h3>Mais vitórias</h3><ol class="stat-list rank-list">${repeat.slice(0, 10).map(([k, rs], i) => `<li><span class="stat-name"><span class="rank-pos">${i + 1}.</span> <a href="#jogador-${esc(playerSlug(k))}" class="player-link">${esc(k)}</a></span><span class="stat-rounds">${rs.length} vitórias</span></li>`).join('')}</ol>${repeat.length > 10 ? `<p class="stat-foot">e mais ${repeat.length - 10} com 2 ou mais.</p>` : ''}</section>` : '';

  return `<div class="win-stats">
    ${tiles}
    <div class="stat-cols">
      ${metaBoxes}
      ${chartBox}
      ${repeatBox}
    </div>
  </div>`;
}
init();

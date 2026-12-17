// Converte eventos "crus" (ICS ou API do Google) no modelo usado pelo site,
// e recolhe avisos de revisão. Regra de ouro: nunca inventar valores.
import { districtFor, isPortugal, normalizeKey } from './places.mjs';

const TZ = 'Europe/Lisbon';

// Campos reconhecidos na descrição. Nomes em maiúsculas, como no template;
// aceitam-se as variantes com acentos. "Check-in:" (minúsculas) nos detalhes
// originais NÃO é um campo — por isso a comparação é sensível a maiúsculas.
const FIELD_ALIASES = {
  TIPO: 'tipo', FORMATO: 'formato', RONDA: 'ronda', FASE: 'fase', LOJA: 'loja',
  LOCALIDADE: 'localidade', DISTRITO: 'distrito', PAIS: 'pais', 'PAÍS': 'pais',
  SET: 'set', PRECO: 'preco', 'PREÇO': 'preco', CHECKIN: 'checkin', 'CHECK-IN': 'checkin',
  JUIZ: 'juiz', 'JUÍZ': 'juiz', VAGAS: 'vagas', LIGACAO: 'ligacao', 'LIGAÇÃO': 'ligacao',
  PREMIOS: 'premios', 'PRÉMIOS': 'premios', NOTAS: 'notas', EVENTO: 'evento', DIAS: 'dias',
  QUALIFICA: 'qualifica', 'QUALIFICA PARA': 'qualifica',
  'DETALHES ORIGINAIS': 'detalhes', REVER: 'rever', SITE: 'site',
};
const FIELD_RE = new RegExp(
  `^\\s*(${Object.keys(FIELD_ALIASES).sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[-]/g, '\\-')).join('|')})\\s*:\\s*(.*)$`,
);

// Catálogo de tipos. "short" é o texto da etiqueta; "family" decide a cor.
// Tipos novos no calendário funcionam na mesma (etiqueta = TIPO, família "outro").
export const TYPE_CATALOG = {
  'rcq': { label: 'RCQ', short: 'RCQ', family: 'rcq' },
  'lpp': { label: 'LPP', short: 'LPP', family: 'lpp' },
  'lll': { label: 'LLL', short: 'LLL', family: 'lll' },
  'road to nationals': { label: 'Road to Nationals', short: 'RTN', family: 'rtn' },
  'cedh': { label: 'cEDH', short: 'cEDH', family: 'cedh' },
  'prerelease': { label: 'Prerelease', short: 'Prerelease', family: 'prerelease' },
  'qualificador': { label: 'Qualificador', short: 'Qualificador', family: 'qualificador' },
  'spotlight': { label: 'Spotlight', short: 'Spotlight', family: 'premier', premier: true },
  'regional championship': { label: 'Regional Championship', short: 'RC', family: 'premier', premier: true },
  'pro tour': { label: 'Pro Tour', short: 'Pro Tour', family: 'premier', premier: true },
  'world championship': { label: 'World Championship', short: 'Worlds', family: 'premier', premier: true },
  'campeonato / evento especial': { label: 'Campeonato / Evento especial', short: 'Especial', family: 'especial' },
  'paupergeddon': { label: 'Paupergeddon', short: 'Paupergeddon', family: 'especial', premier: true },
  'anuncio': { label: 'Anúncio', short: 'Anúncio', family: 'info' },
  'outro': { label: 'Outro', short: 'Outro', family: 'outro' },
};

// Circuitos locais: sem outra indicação, assume-se torneio em Portugal (e avisa-se se faltar a localidade).
const LOCAL_CIRCUITS = new Set(['rcq', 'lpp', 'lll', 'cedh', 'qualificador', 'road to nationals']);

const PENDING = new Set(['a confirmar', 'tba', 'tbd', 'a anunciar', 'por confirmar', '?', '-', '—']);
const isPending = v => PENDING.has(normalizeKey(v));
const clean = v => {
  if (v == null) return null;
  const s = String(v).trim();
  return s && !isPending(s) ? s : null;
};

// ---------- descrição ----------

const SOFT = '\u0000'; // marcador interno de quebra de linha "suave"
const LIST_FIELDS = new Set(['premios', 'notas', 'dias']);
const PRIZE_RE = /(promo|pr[ée]mio|\btop\b|vencedor|booster|store credit|\bsc\b|\d+\s?[ºª°]|lugar|playmat|ta[çc]a|pins?\b)/i;
const NOT_PRIZE_RE = /^(torneio|check-?in|judge|juiz|in[íi]cio|inscri[çc][ãa]o|rel\b|decklist)|^(standard|sealed|modern|pioneer|pauper|legacy|draft|limited|commander)\b.*\d+\s?€/i;
/** Linhas de prémios dos detalhes originais (para eventos antigos sem o campo PREMIOS). */
export function prizeLines(lines) {
  return (lines || [])
    .map(l => l.replace(/^[\s•\-*🏆🎁🥇🥈🥉]+/u, '').trim())
    .filter(l => l && PRIZE_RE.test(l) && !NOT_PRIZE_RE.test(l))
    .filter(l => !/^pr[ée]mios?\b[^:]*:\s*$/i.test(l)); // cabeçalhos «Prémios:» / «Prémios (min 16 jogadores):»
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
/**
 * Carácter para um código Unicode vindo de uma entidade numérica (&#233; / &#xE9;), ou null se o código não servir:
 * fora de U+0000–U+10FFFF (String.fromCodePoint lançaria RangeError), substitutos (U+D800–U+DFFF),
 * não-carateres e controlos (incluindo NUL, que é o nosso marcador SOFT, e quebras de linha, que forjariam campos).
 * Só o tab (U+0009) passa entre os controlos.
 */
export function safeFromCodePoint(code) {
  if (!Number.isInteger(code) || code < 0 || code > 0x10FFFF) return null;
  if (code < 0x20 && code !== 0x09) return null;
  if (code >= 0x7F && code <= 0x9F) return null;
  if (code >= 0xD800 && code <= 0xDFFF) return null;
  if ((code >= 0xFDD0 && code <= 0xFDEF) || (code & 0xFFFE) === 0xFFFE) return null;
  return String.fromCodePoint(code);
}

function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return safeFromCodePoint(code) ?? m; // entidade inválida: fica como está, sem rebentar
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/** Descrição do Google (HTML do editor ou texto simples) → texto com quebras de linha. */
export function descriptionToText(desc) {
  if (!desc) return '';
  let s = String(desc);
  if (/<\/?(p|br|div|span|a|b|i|u|ul|ol|li|strong|em|h\d)\b[^>]*>/i.test(s)) {
    // Quebras de linha reais dentro do HTML ficam marcadas como "suaves" (SOFT): nos campos
    // de lista (PREMIOS, NOTAS) separam itens; nos restantes valem um espaço.
    s = s.replace(/\r?\n/g, SOFT)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<li[^>]*>/gi, '- ')
      .replace(/<[^>]+>/g, '');
  }
  s = decodeEntities(s).replace(/ /g, ' ');
  return s.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();
}

/** Texto → { campo: [linhas] } mais as linhas soltas antes do primeiro campo. */
export function parseFields(text) {
  const fields = {};
  const loose = [];
  let current = null;
  for (const fullLine of text.split('\n')) {
    const [line, ...soft] = fullLine.split(SOFT);
    parseLine(line);
    for (const seg of soft) {
      if (!seg.trim()) continue;
      const target = current ? fields[current] : loose;
      if ((current && LIST_FIELDS.has(current)) || !target.length) target.push(seg.trim());
      else target[target.length - 1] += ' ' + seg.trim();
    }
  }
  return { fields, loose };

  function parseLine(line) {
    const m = line.match(FIELD_RE);
    if (m) {
      current = FIELD_ALIASES[m[1]];
      fields[current] ||= [];
      if (m[2].trim()) fields[current].push(m[2].trim());
      return;
    }
    if (!line.trim()) return;
    if (current) fields[current].push(line.trim());
    else loose.push(line.trim());
  }
}

// ---------- valores ----------

export function parsePrice(raw) {
  const s = clean(raw);
  if (!s) return { value: null, text: null };
  if (/gr[aá]tis|gratuit|free/i.test(s)) return { value: 0, text: null };
  // Preço ainda não definido («X€», «TBA», «a confirmar», «por anunciar»): o site mostra «A confirmar».
  if (/^(x+\s*(€|eur|euros?)?|\?+\s*€?|tba|tbd|a confirmar|por (anunciar|confirmar|definir)|a definir)$/i.test(s)) return { value: null, text: null };
  const m = s.match(/^(\d+(?:[.,]\d{1,2})?)\s*(€|eur|euros?)?$/i);
  if (m) return { value: Number(m[1].replace(',', '.')), text: null };
  return { value: null, text: s }; // ex.: "20 € / 25 € no dia" — mostra-se tal como está
}

const hhmm = t => {
  const m = String(t).trim().match(/^(\d{1,2})\s*[h:.]\s*(\d{2})?$/i);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
};

export function parseCheckin(raw) {
  const s = clean(raw);
  if (!s) return { from: null, to: null, text: null };
  const parts = s.split(/\s*[-–—a]\s*|\s+às\s+/i).filter(Boolean);
  if (parts.length === 2 && hhmm(parts[0]) && hhmm(parts[1])) {
    return { from: hhmm(parts[0]), to: hhmm(parts[1]), text: `${hhmm(parts[0])}–${hhmm(parts[1])}` };
  }
  if (parts.length === 1 && hhmm(parts[0])) return { from: hhmm(parts[0]), to: null, text: hhmm(parts[0]) };
  return { from: null, to: null, text: s };
}

const slug = s => normalizeKey(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Formato → família de cor. */
export function formatFamily(format) {
  const k = normalizeKey(format);
  if (!k) return 'outro';
  if (/sealed|draft|limited/.test(k)) return 'limited';
  for (const f of ['standard', 'modern', 'pioneer', 'pauper', 'legacy', 'vintage', 'premodern', 'cedh', 'commander']) {
    if (k.includes(f)) return f;
  }
  return 'outro';
}

// ---------- datas ----------

const lisbonParts = iso => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
};
const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function normalizeDates(start, end) {
  if (!start) return null;
  if (start.date) {
    const last = end?.date ? addDays(end.date, -1) : start.date; // fim exclusivo no Calendar
    return { allDay: true, dateStart: start.date, dateEnd: last < start.date ? start.date : last, timeStart: null, timeEnd: null };
  }
  const s = lisbonParts(start.dateTime);
  const e = end?.dateTime ? lisbonParts(end.dateTime) : s;
  // Um evento que termina exatamente às 00:00 do dia seguinte (ex.: 20:00–00:00) não é de vários dias.
  const endsAtMidnight = e.time === '00:00' && e.date === addDays(s.date, 1) && s.time !== '00:00';
  return { allDay: false, dateStart: s.date, dateEnd: endsAtMidnight ? s.date : e.date, timeStart: s.time, timeEnd: e.time, instantStart: new Date(start.dateTime).toISOString() };
}

// ---------- ligações ----------

const URL_RE = /https?:\/\/[^\s<>"]+/;

/** Junta URLs partidos em várias linhas dentro de < > (vindos da migração). */
function wrappedUrls(text) {
  const out = [];
  for (const m of String(text).matchAll(/<(https?:\/\/[^>]+)>/g)) out.push(m[1].replace(/\s+/g, ''));
  return out;
}

// ---------- evento ----------

export function normalizeEvent(raw) {
  const issues = [];
  // As mensagens nunca repetem valores do calendário: só dizem o que está errado e em que campo («field»).
  const issue = (code, message, level = 'aviso', field = null) => issues.push({ code, level, message, field });

  const text = descriptionToText(raw.description);
  const { fields, loose } = parseFields(text);
  const single = k => (fields[k] ? fields[k].join(' ').trim() : null);
  const list = k => (fields[k] || []).map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);

  const tipoRaw = clean(single('tipo'));
  const typeKey = normalizeKey(tipoRaw);
  const known = TYPE_CATALOG[typeKey];
  const type = known
    ? { key: typeKey, ...known }
    : { key: tipoRaw ? slug(tipoRaw) : 'outro', label: tipoRaw || 'Outro', short: tipoRaw || 'Outro', family: 'outro' };
  if (!tipoRaw) issue('tipo-em-falta', 'Sem campo TIPO; tratado como «Outro».', 'aviso', 'TIPO');
  else if (!known) issue('tipo-novo', 'TIPO fora do catálogo; aparece com estilo genérico.', 'info', 'TIPO');

  const dates = normalizeDates(raw.start, raw.end);
  if (!dates) issue('data-invalida', 'Data de início ilegível.', 'erro', 'DTSTART');

  const formatoRaw = single('formato');
  // Pré-releases são sempre Sealed: sem FORMATO no calendário, assume-se Sealed.
  const formato = clean(formatoRaw) || (type.key === 'prerelease' ? 'Sealed' : null);
  const loja = clean(single('loja'));
  const localidade = clean(single('localidade'));
  const paisRaw = clean(single('pais'));
  const distritoCampo = clean(single('distrito'));
  const distritoTabela = districtFor(localidade);
  const distrito = distritoCampo || distritoTabela;

  // Âmbito: torneio em Portugal, evento internacional, ou data informativa.
  let scope;
  if (type.key === 'anuncio') scope = 'informativo';
  else if (type.key === 'prerelease' && !loja && !localidade) scope = 'informativo';
  else if (paisRaw) scope = isPortugal(paisRaw) ? 'portugal' : 'internacional';
  else if (distrito) scope = 'portugal';
  else if (type.premier) scope = 'internacional';
  else if (loja || localidade || LOCAL_CIRCUITS.has(type.key)) scope = 'portugal';
  else if (raw.location) {
    scope = 'internacional';
    issue('ambito-deduzido', 'Sem LOJA, LOCALIDADE nem PAIS; considerado internacional pela localização do Calendar.', 'info', 'LOCALIDADE');
  } else scope = 'informativo';

  if (scope === 'portugal') {
    if (!localidade) issue('localidade-em-falta', 'Torneio em Portugal sem LOCALIDADE (não aparece no filtro de distrito).', 'aviso', 'LOCALIDADE');
    else if (!distrito) issue('distrito-desconhecido', 'LOCALIDADE fora da tabela de distritos (scripts/lib/places.mjs).', 'aviso', 'LOCALIDADE');
    if (distritoCampo && distritoTabela && distritoCampo !== distritoTabela) {
      issue('distrito-divergente', 'DISTRITO difere da tabela; usado o do calendário.', 'aviso', 'DISTRITO');
    }
  }

  // Ligação: valor na mesma linha ou na seguinte; reparar se vier partida.
  const ligRaw = single('ligacao');
  let ligacao = ((fields.ligacao || []).join('').match(URL_RE) || [null])[0];
  const fromDetails = wrappedUrls((fields.detalhes || []).join('\n')).concat(wrappedUrls(text));
  if (ligacao) {
    const longer = fromDetails.find(u => u.startsWith(ligacao) && u.length > ligacao.length);
    if (longer) {
      issue('ligacao-reparada', 'LIGACAO estava cortada; completada a partir de DETALHES ORIGINAIS.', 'info', 'LIGACAO');
      ligacao = longer;
    }
  } else if (ligRaw) {
    issue('ligacao-invalida', 'LIGACAO sem URL válido.', 'aviso', 'LIGACAO');
  }

  const preco = parsePrice(single('preco'));
  const checkin = parseCheckin(single('checkin'));
  if (single('checkin') && checkin.text && !checkin.from) issue('checkin-formato', 'CHECKIN em formato não reconhecido.', 'info', 'CHECKIN');
  if (checkin.from && dates?.timeStart && checkin.from > dates.timeStart) {
    issue('checkin-depois-inicio', 'Check-in começa depois da hora de início do Calendar.', 'aviso', 'CHECKIN');
  }

  const vagasRaw = clean(single('vagas'));
  const vagas = vagasRaw && /^\d+$/.test(vagasRaw) ? Number(vagasRaw) : null;
  if (vagasRaw && vagas == null) issue('vagas-formato', 'VAGAS não é um número.', 'info', 'VAGAS');

  const ronda = clean(single('ronda'));
  const rondaNorm = ronda && /^r?\s*(\d+)$/i.test(ronda) ? `R${ronda.match(/\d+/)[0]}` : ronda;
  if (type.key === 'rcq' && !rondaNorm) issue('ronda-em-falta', 'RCQ sem RONDA definida.', 'info', 'RONDA');

  if (!formato && scope === 'portugal') issue('formato-em-falta', 'Torneio sem FORMATO confirmado.', 'info', 'FORMATO');

  const rever = fields.rever?.length ? fields.rever.join(' ') : null;
  if (rever) issue('rever', 'Campo REVER preenchido (o texto não é publicado).', 'aviso', 'REVER');

  // SITE: valores que pedem para não publicar. Por omissão, publica.
  const siteRaw = single('site');
  const hidden = !!siteRaw && /^(n[aã]o|no|ocultar|oculto|privado|rascunho|false|0)$/i.test(siteRaw.trim());

  if (raw.recurrence?.length) issue('recorrente', 'Evento recorrente: só a primeira ocorrência é mostrada.', 'aviso', 'RRULE');

  // Linhas soltas (antes do primeiro campo) NÃO são publicadas: só entra em «notas» o que está no campo NOTAS.
  // Avisa-se (só a contagem, nunca o texto) para quem escreveu poder passá-las para NOTAS.
  if (loose.length) issue('texto-fora-de-campo', `${loose.length} linha(s) de texto fora de qualquer campo; não publicadas (para publicar, passar para o campo NOTAS).`, 'info', 'NOTAS');

  // Detalhes originais: manter só linhas que acrescentam informação.
  const detalhes = (fields.detalhes || [])
    .join('\n')
    .replace(/<(https?:\/\/[^>]+)>/g, (_, u) => u.replace(/\s+/g, ''))
    .split('\n').map(l => l.trim()).filter(Boolean)
    .filter(l => !/^https?:\/\/\S+$/.test(l) && normalizeKey(l) !== normalizeKey(formatoRaw) && !isPending(l));

  // Eventos antigos sem PREMIOS: os prémios estavam só nos detalhes originais do anúncio.
  // Aproveitam-se as linhas de prémios (sem cabeçalhos, formato/preço, check-in ou juiz).
  const premiosCampo = list('premios');
  const premios = premiosCampo.length ? premiosCampo : prizeLines(detalhes);
  if (!premiosCampo.length && premios.length) issue('premios-dos-detalhes', `Sem campo PREMIOS: ${premios.length} linha(s) de prémios tiradas dos detalhes originais (para fixar, copiar para PREMIOS no calendário).`, 'info', 'PREMIOS');

  // Data em que o evento foi criado no calendário (só o dia), para a etiqueta «Novo» no site.
  const cr = String(raw.created || '').match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  const criado = cr ? `${cr[1]}-${cr[2]}-${cr[3]}` : null;
  // Momento exato (UTC), para o «Novo desde a última visita».
  const crt = String(raw.created || '').match(/^(\d{4})-?(\d{2})-?(\d{2})T(\d{2}):?(\d{2}):?(\d{2})/);
  const criadoEm = crt ? `${crt[1]}-${crt[2]}-${crt[3]}T${crt[4]}:${crt[5]}:${crt[6]}Z` : null;

  return {
    id: raw.id,
    title: (raw.summary || '').trim(),
    criado,
    criadoEm,
    // Evento maior a que este torneio pertence (ex.: «Eternal Weekend Europe 2026»).
    evento: clean(single('evento')) || null,
    status: raw.status || 'confirmed',
    ...dates,
    tipo: type.label,
    typeKey: type.key,
    typeShort: type.short,
    typeFamily: type.family,
    scope,
    formato,
    formatoPendente: !formato && !!formatoRaw,
    formatFamily: formatFamily(formato),
    ronda: rondaNorm || null,
    fase: clean(single('fase')),
    loja,
    localidade,
    distrito: scope === 'portugal' ? distrito : null,
    pais: paisRaw || (scope === 'portugal' ? 'Portugal' : null),
    local: (raw.location || '').trim() || null,
    set: clean(single('set')),
    qualifica: clean(single('qualifica')),
    preco: preco.value,
    precoTexto: preco.text,
    checkin: checkin.text,
    checkinInicio: checkin.from,
    juiz: clean(single('juiz')),
    vagas,
    ligacao,
    premios,
    // DIAS: «Dia N: texto» e, por baixo, linhas de lista («- 10h Torneio - 50 €»); a lista é mantida como «- ».
    dias: (fields.dias || []).map(l => l.trim()).filter(Boolean).map(l => (/^[-•*]\s*\S/.test(l) ? '- ' + l.replace(/^[-•*]\s*/, '') : l)),
    premiosDosDetalhes: !premiosCampo.length && premios.length > 0,
    notas: list('notas'), // só o que está explicitamente no campo NOTAS
    detalhesOriginais: detalhes,
    rever,
    hidden,
    issues,
  };
}

/** Marca duplicados prováveis (mesmo dia, mesmo tipo, mesma loja/título). */
export function flagDuplicates(events) {
  const groups = new Map();
  for (const e of events) {
    const key = [e.dateStart, e.typeKey, normalizeKey(e.loja || e.title)].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    for (const e of list) {
      e.issues.push({ code: 'duplicado', level: 'aviso', message: `Possível duplicado (${list.length} eventos no mesmo dia com o mesmo tipo e loja).` });
    }
  }
  return events;
}

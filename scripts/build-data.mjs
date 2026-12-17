#!/usr/bin/env node
// Gera site/data/events.json a partir do Google Calendar «Torneios MTG».
//
// Uso:
//   CALENDAR_ICS_URL=<endereço secreto iCal> node scripts/build-data.mjs
//   node scripts/build-data.mjs --input exportacao.ics        (ficheiro local, ICS ou JSON da API)
//
// Só lê o calendário. Nunca escreve no Google Calendar.
//
// SEGURANÇA
// - O endereço secreto vem apenas da variável de ambiente CALENDAR_ICS_URL.
//   Nunca é escrito em ficheiros nem em mensagens: todos os erros passam por redact().
// - O events.json é construído a partir de uma LISTA EXPLÍCITA de campos públicos
//   (PUBLIC_FIELDS). Um campo novo no importador só fica público se for acrescentado aí.
// - Eventos marcados como Privado/Confidencial no Calendar, ou com SITE: Não, não são publicados.
import { readFile, writeFile, mkdir, appendFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseIcs } from './lib/ics.mjs';
import { sharePage } from './lib/share-pages.mjs';
import { storeNamer } from './lib/store-names.mjs';
import { normalizeEvent, flagDuplicates } from './lib/normalize.mjs';
import { fetchWinners, fetchListTexts } from './lib/winners.mjs';
import { parseAnnouncements, compareWithCalendar, rcqCheckMarkdown } from './lib/rcq-check.mjs';
import { FEEDS, buildFeed } from './lib/feeds.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'site/data/events.json');
const REVIEW_DIR = resolve(ROOT, 'build');

/** Únicos campos que podem sair para o site público. */
export const PUBLIC_FIELDS = [
  'id', 'title', 'allDay', 'dateStart', 'dateEnd', 'timeStart', 'timeEnd',
  'tipo', 'typeKey', 'typeShort', 'typeFamily', 'scope',
  'formato', 'formatFamily', 'ronda', 'rondaDeduzida', 'epoca', 'fase',
  'loja', 'localidade', 'distrito', 'pais', 'local', 'set',
  'preco', 'precoTexto', 'checkin', 'juiz', 'ligacao', // vagas: deixaram de ser publicadas (25/11)
  'premios', 'notas', 'emRevisao', 'qualifica', 'criado', 'criadoEm', 'evento', 'dias', // detalhesOriginais deixou de ser publicado (repetia os campos)
];

const SECRET = process.env.CALENDAR_ICS_URL || '';

/** Remove o endereço secreto (e qualquer endereço iCal privado) de um texto. */
export function redact(text, secret = SECRET) {
  let out = String(text ?? '');
  if (secret) {
    out = out.split(secret).join('[endereço iCal omitido]');
    out = out.split(encodeURIComponent(secret)).join('[endereço iCal omitido]');
  }
  return out
    .replace(/https?:\/\/calendar\.google\.com\/calendar\/ical\/\S+/gi, '[endereço iCal omitido]')
    .replace(/private-[0-9a-f]{16,}/gi, '[token omitido]');
}

/** ID público estável que não revela o ID interno do Google Calendar. */
export const publicId = rawId => createHash('sha256').update(`torneios-mtg:${rawId}`).digest('hex').slice(0, 12);

/** Evento normalizado → objeto público (só os campos permitidos). */
export function toPublic(e) {
  const out = {};
  const src = { ...e, id: publicId(e.id), emRevisao: !!e.rever };
  for (const k of PUBLIC_FIELDS) {
    const v = src[k];
    if (v === undefined || v === null || v === false || (Array.isArray(v) && !v.length)) continue;
    out[k] = v;
  }
  return out;
}

/** RCQ sem RONDA: atribui a round cuja janela oficial (config/site.json) contém a data.
 *  Todos os RCQs ficam também com a época da janela (ex.: R2 de 2026/27 ≠ R2 de 2027/28). */
export function applyRoundWindows(events, milestones) {
  const windows = milestones.filter(w => w.circuit === 'RCQ' && w.ronda);
  for (const e of events) {
    if (e.typeKey !== 'rcq') continue;
    if (!e.ronda) {
      const m = windows.find(w => w.start <= e.dateStart && e.dateStart <= w.end);
      if (m) {
        e.ronda = m.ronda;
        e.rondaDeduzida = true;
        e.issues = e.issues.filter(i => i.code !== 'ronda-em-falta');
        e.issues.push({ code: 'ronda-deduzida', level: 'info', field: 'RONDA', message: 'RONDA em falta; deduzida pela janela oficial (config/site.json).' });
      }
    }
    if (!e.ronda) continue;
    // Época: a janela da mesma round que contém a data; senão, a última janela dessa round que já começou.
    const same = windows.filter(w => w.ronda === e.ronda && w.season);
    const m = same.find(w => w.start <= e.dateStart && e.dateStart <= w.end)
      || same.filter(w => w.start <= e.dateStart).sort((a, b) => b.start.localeCompare(a.start))[0];
    if (m) e.epoca = m.season;
    // RCQs de uma round apuram para o RC indicado na janela (o campo QUALIFICA do calendário prevalece).
    if (m && m.qualifica && !e.qualifica) e.qualifica = m.qualifica;
  }
  return events;
}

/** Referência neutra de um evento cru: o mesmo ID público do site (nunca o ID interno do Google nem texto do evento). */
const refOf = r => (typeof r?.id === 'string' && r.id ? publicId(r.id) : null);

/**
 * Eventos crus → eventos normalizados publicáveis, mais a contagem dos excluídos.
 * Um evento que não se consiga interpretar é deixado de fora e registado em «skipped»
 * ({ ref, code, cause }: só ID público, código e tipo de erro — nunca o texto do evento nem a mensagem do erro);
 * os restantes continuam a ser processados.
 */
export function buildEvents(raw, milestones = []) {
  const seen = new Set();
  const excluded = { privados: 0, ocultos: 0, cancelados: 0 };
  const skipped = [];
  const kept = [];
  for (const r of raw) {
    if (!r || seen.has(r.id)) continue;
    seen.add(r.id);
    if (r.status === 'cancelled') { excluded.cancelados++; continue; }
    // Privados e confidenciais saem antes de qualquer leitura do conteúdo.
    if (['private', 'confidential'].includes(String(r.visibility || '').toLowerCase())) { excluded.privados++; continue; }
    let e;
    try {
      e = normalizeEvent(r);
    } catch (err) {
      skipped.push({ ref: refOf(r), code: 'evento-nao-interpretavel', cause: String(err?.name || 'Error') });
      continue;
    }
    if (e.hidden) { excluded.ocultos++; continue; }
    if (!e.dateStart) { skipped.push({ ref: refOf(r), code: 'data-invalida', cause: null }); continue; }
    kept.push(e);
  }
  const events = applyRoundWindows(flagDuplicates(kept), milestones).sort((a, b) =>
    a.dateStart.localeCompare(b.dateStart)
    || (a.timeStart || '').localeCompare(b.timeStart || '')
    || a.title.localeCompare(b.title, 'pt'));
  return { events, excluded, skipped };
}

const args = process.argv.slice(2);
const inputs = args.flatMap((a, i) => (a === '--input' ? [args[i + 1]] : []));
const force = args.includes('--force') || process.env.FORCE_SYNC === 'true';

/** Eventos crus + nº de VEVENTs que o leitor iCal não conseguiu ler. */
async function loadRaw() {
  if (inputs.length) {
    const all = [];
    let invalid = 0;
    for (const file of inputs) {
      const text = await readFile(file, 'utf8');
      if (text.trimStart().startsWith('{')) {
        const json = JSON.parse(text);
        all.push(...(json.events || json.items || []).map(e => ({ ...e, summary: e.summary || '' })));
      } else {
        const parsed = parseIcs(text);
        all.push(...parsed.events);
        invalid += parsed.invalid;
      }
    }
    return { events: all, invalid };
  }
  if (!SECRET) throw new Error('Define CALENDAR_ICS_URL (endereço secreto iCal) ou usa --input <ficheiro>.');
  if (!/^https:\/\//i.test(SECRET)) throw new Error('CALENDAR_ICS_URL tem de começar por https://.');
  let res;
  try {
    res = await fetch(SECRET, { headers: { 'user-agent': 'torneios-mtg-portugal-sync' } });
  } catch {
    // A causa original pode conter o endereço; nunca é mostrada.
    throw new Error('Não foi possível contactar o Google Calendar (erro de rede).');
  }
  if (!res.ok) throw new Error(`O Google Calendar respondeu HTTP ${res.status}. Confirma o segredo CALENDAR_ICS_URL.`);
  const text = await res.text();
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('A resposta não é um ficheiro iCal válido. Confirma o segredo CALENDAR_ICS_URL.');
  const parsed = parseIcs(text);
  return { events: parsed.events, invalid: parsed.invalid };
}

/** Nº de eventos da última publicação (lido do site publicado), para a proteção anti-esvaziamento. */
async function previousCount() {
  const url = process.env.PREVIOUS_EVENTS_URL;
  if (!url) return null;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()).count ?? null;
  } catch { return null; }
}

/** Torneios em Portugal nos próximos `days` dias a que ainda falta preço, horário ou link (para o Mário completar). */
export function missingSoon(events, today, days = 14) {
  const end = new Date(today + 'T12:00:00Z'); end.setUTCDate(end.getUTCDate() + days);
  const last = end.toISOString().slice(0, 10);
  return events
    .filter(e => e.scope === 'portugal' && e.dateStart >= today && e.dateStart <= last)
    .map(e => ({ e, missing: [
      e.preco == null && !e.precoTexto ? 'preço' : null,
      e.allDay || !e.timeStart ? 'horário' : null,
      !e.ligacao ? 'link' : null,
    ].filter(Boolean) }))
    .filter(x => x.missing.length)
    .sort((a, b) => a.e.dateStart.localeCompare(b.e.dateStart) || a.e.title.localeCompare(b.e.title));
}

// O resumo do Actions é público num repositório público. Por isso o relatório de revisão só contém
// CÓDIGOS de aviso, NOMES de campos, CONTAGENS e, para localizar o evento, a data e o ID público do site
// (o mesmo de site/t/<id>/). Nunca repete valores escritos no calendário (títulos, lojas, localidades,
// ligações, preços, horas, notas…) nem mensagens de erro de terceiros.
const refLine = e => `${e.dateStart} · ${publicId(e.id)}`;

function missingMarkdown(events, today) {
  const list = missingSoon(events, today);
  const lines = [`## Próximos 14 dias — dados em falta (${list.length})`, ''];
  if (!list.length) lines.push('Todos os torneios das próximas duas semanas têm preço, horário e link. ✓');
  for (const { e, missing } of list) lines.push(`- ${refLine(e)} — falta ${missing.join(', ')}`);
  return lines.join('\n') + '\n\n';
}

function skippedMarkdown(skipped, invalidIcs) {
  const total = skipped.length + invalidIcs;
  const lines = [`## Eventos não interpretados (${total}) — ficaram de fora; os restantes foram processados`, ''];
  if (!total) { lines.push('Nenhum. ✓', ''); return lines.join('\n'); }
  const byCode = {};
  for (const x of skipped) (byCode[x.code] ||= []).push(x);
  if (invalidIcs) lines.push(`- ics-ilegivel (${invalidIcs}) — bloco VEVENT ilegível (sem referência possível)`);
  for (const code of Object.keys(byCode).sort()) {
    const items = byCode[code];
    const refs = items.slice(0, 20).map(x => [x.ref || 'sem-id', x.cause].filter(Boolean).join(' ')).join(', ');
    lines.push(`- ${code} (${items.length}) — ${refs}${items.length > 20 ? `, … mais ${items.length - 20}` : ''}`);
  }
  lines.push('');
  return lines.join('\n');
}

export function reviewMarkdown(events, excluded, generatedAt, { skipped = [], invalidIcs = 0 } = {}) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date(generatedAt));
  const withIssues = events.filter(e => e.issues.length);
  const byCode = {};
  for (const e of withIssues) for (const i of e.issues) (byCode[i.code] ||= []).push({ e, i });
  const lines = [
    `# Revisão do calendário — ${generatedAt}`, '',
    `${events.length} eventos publicados · ${withIssues.length} com observações · não publicados: ${excluded.privados} privados/confidenciais, ${excluded.ocultos} com SITE: Não, ${excluded.cancelados} cancelados, ${skipped.length + invalidIcs} não interpretados.`, '',
    'Cada linha mostra a data e o ID público do evento (o do endereço /t/<id>/ no site); o texto do calendário não é repetido aqui.', '',
    skippedMarkdown(skipped, invalidIcs),
    missingMarkdown(events, today),
  ];
  const order = ['erro', 'aviso', 'info'];
  const codes = Object.keys(byCode).sort((a, b) =>
    order.indexOf(byCode[a][0].i.level) - order.indexOf(byCode[b][0].i.level) || a.localeCompare(b));
  for (const code of codes) {
    const items = byCode[code];
    const fields = [...new Set(items.map(x => x.i.field).filter(Boolean))].sort();
    lines.push(`## ${code} (${items.length}) — ${items[0].i.level}${fields.length ? ` — campo: ${fields.join(', ')}` : ''}`, '');
    for (const { e } of items.slice(0, 60)) lines.push(`- ${refLine(e)}`);
    if (items.length > 60) lines.push(`- … mais ${items.length - 60}`);
    lines.push('');
  }
  return lines.join('\n');
}

const WINNERS_OUT = resolve(ROOT, 'site/data/winners.json');

/** Atualiza site/data/winners.json a partir das listas; mantém o ficheiro anterior se algo correr mal. */
export async function updateWinners(cfg, generatedAt, { fetchImpl = fetch, out = WINNERS_OUT, lists = null } = {}) {
  let previous = [];
  try { previous = JSON.parse(await readFile(out, 'utf8')).results || []; } catch { /* sem ficheiro anterior */ }
  const fetched = await fetchWinners(cfg.sources, { fetchImpl, lists, aliases: cfg.aliases || {}, deckAliases: cfg.deckAliases || {} });
  const { error } = fetched;
  // Um nome por loja (o da ficha), seja qual for a forma usada na lista.
  const nameOf = storeNamer(await loadStores());
  const results = (fetched.results || []).map(r => (r.store ? { ...r, store: nameOf(r.store, r.city) } : r));
  if (error) return `Vencedores: mantidos os ${previous.length} anteriores (${error}).`;
  if (previous.length >= 6 && results.length < previous.length * 0.5) return `Vencedores: a lista devolveu ${results.length} (antes ${previous.length}); mantidos os anteriores.`;
  // «rounds»: época + round de cada lista oficial, para o site mostrar a escolha (mesmo antes de haver vencedores).
  const rounds = (cfg.sources || []).filter(x => x.round).map(x => ({ season: x.season || null, round: x.round, ...(x.label ? { label: x.label } : {}), ...(x.format ? { format: x.format } : {}), ...(x.rc ? { rc: x.rc } : {}) }));
  await writeFile(out, JSON.stringify({ title: cfg.title || '', generatedAt, rounds, results }, null, 1) + '\n');
  return `Vencedores: ${results.length} (listas ${cfg.sources.map(s => [s.label || s.round, s.season].filter(Boolean).join(' ')).join(', ')}).`;
}

/** Ficha das lojas (site/data/stores.json); sem ficha, os nomes ficam como estão. */
export async function loadStores(file = resolve(ROOT, 'site/data/stores.json')) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return { lojas: [] }; }
}

/** Gera site/t/<id>/index.html para cada torneio (apaga as do build anterior). */
export async function writeSharePages(publicEvents, siteUrl, dir = resolve(ROOT, 'site/t')) {
  const base = siteUrl.endsWith('/') ? siteUrl : siteUrl + '/';
  const imageUrl = `${base}assets/og-image.png`;
  await rm(dir, { recursive: true, force: true });
  for (const e of publicEvents) {
    if (!/^[A-Za-z0-9_-]+$/.test(e.id || '')) continue;
    const html = sharePage(e, { siteUrl: base, imageUrl });
    if (redact(html) !== html) throw new Error('Verificação de segurança falhou: uma página de partilha conteria um endereço iCal privado.');
    await mkdir(resolve(dir, e.id), { recursive: true });
    await writeFile(resolve(dir, e.id, 'index.html'), html);
  }
  return publicEvents.length;
}

async function main() {
  const config = JSON.parse(await readFile(resolve(ROOT, 'config/site.json'), 'utf8'));
  const { events: raw, invalid: invalidIcs } = await loadRaw();
  const built = buildEvents(raw, config.milestones || []);
  const { excluded, skipped } = built;
  // Um nome por loja: o da ficha das lojas substitui as variantes escritas no calendário.
  const nameOf = storeNamer(await loadStores());
  const events = built.events.map(e => (e.loja && e.scope === 'portugal' ? { ...e, loja: nameOf(e.loja, e.localidade) } : e));
  if (!events.length) throw new Error(`O calendário não devolveu eventos públicos (${skipped.length + invalidIcs} não interpretados); publicação cancelada.`);

  // Se mais eventos falharam do que foram aceites, algo está errado com o calendário ou com o importador.
  if (skipped.length + invalidIcs > events.length && !force) {
    throw new Error(`Só ${events.length} eventos aceites contra ${skipped.length + invalidIcs} não interpretados; publicação cancelada. Corre o workflow com «force» se for intencional.`);
  }

  // Proteção contra um segredo errado ou um calendário esvaziado por engano.
  const prev = await previousCount();
  if (prev != null && prev >= 20 && events.length < prev * 0.5 && !force) {
    throw new Error(`Eventos caíram de ${prev} para ${events.length}. Corre o workflow com «force» se for intencional.`);
  }

  const generatedAt = new Date().toISOString();
  const payload = { generatedAt, timeZone: 'Europe/Lisbon', count: events.length, milestones: config.milestones || [], events: events.map(toPublic) };
  const json = JSON.stringify(payload, null, 1) + '\n';
  if (redact(json) !== json) throw new Error('Verificação de segurança falhou: o events.json conteria um endereço iCal privado.');

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, json);

  // Calendários para subscrever (todos, só RCQs, só internacionais), com os mesmos campos públicos.
  const siteUrl = config.siteUrl || 'https://paredesinforma.github.io/';
  for (const f of FEEDS) {
    const ics = buildFeed(payload.events.filter(f.filter), { name: f.name, siteUrl, generatedAt });
    if (redact(ics) !== ics) throw new Error(`Verificação de segurança falhou: ${f.file} conteria um endereço iCal privado.`);
    await writeFile(resolve(ROOT, 'site', f.file), ics);
  }

  // Páginas de partilha (site/t/<id>/): pré-visualização do torneio no WhatsApp; só campos públicos.
  await writeSharePages(payload.events, siteUrl);

  // Listas oficiais dos RCQs (só na sincronização real): vencedores + verificação contra o calendário.
  // Um erro aqui nunca impede a publicação.
  let rcqSection = '';
  const listsCfg = config.rcqLists;
  if (!inputs.length && listsCfg?.sources?.length) {
    const lists = await fetchListTexts(listsCfg.sources);
    console.log(await updateWinners(listsCfg, generatedAt, { lists }));
    let check = null;
    if (!lists.error) {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(new Date());
      check = compareWithCalendar(lists.texts.flatMap(t => parseAnnouncements(t.text, { round: t.round, season: t.season })), events, today);
      console.log(`Listas RCQ: ${check.checked} anunciados · ${check.ok} iguais · ${check.problems.length} diferenças.`);
    }
    rcqSection = '\n' + rcqCheckMarkdown(check);
  }

  const review = redact(reviewMarkdown(events, excluded, generatedAt, { skipped, invalidIcs }) + rcqSection);
  await mkdir(REVIEW_DIR, { recursive: true });
  await writeFile(resolve(REVIEW_DIR, 'review.md'), review);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, review);

  const scopes = events.reduce((acc, e) => ((acc[e.scope] = (acc[e.scope] || 0) + 1), acc), {});
  console.log(`OK: ${events.length} eventos (${Object.entries(scopes).map(([k, v]) => `${k} ${v}`).join(', ')})${skipped.length + invalidIcs ? `; ${skipped.length + invalidIcs} não interpretados (ver o resumo)` : ''}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(`ERRO: ${redact(err && err.message)}`); process.exit(1); });
}

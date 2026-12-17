// Privacidade e robustez do importador. Só dados fictícios; nada toca no Google Calendar nem na rede.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { parseIcs } from '../scripts/lib/ics.mjs';
import { normalizeEvent, safeFromCodePoint, descriptionToText } from '../scripts/lib/normalize.mjs';
import { buildEvents, reviewMarkdown, toPublic } from '../scripts/build-data.mjs';

const run = promisify(execFile);
const ROOT = new URL('..', import.meta.url).pathname;

// ---------- notas: só o campo NOTAS ----------

test('notas: só o campo NOTAS é publicado; linhas soltas ficam de fora e geram só um aviso com contagem', () => {
  const e = normalizeEvent({
    id: 'n1', summary: 'RCQ Teste', start: { date: '2027-02-06' }, end: { date: '2027-02-07' },
    description: 'Linha solta A 912345678\nLinha solta B\nTIPO: RCQ\nFORMATO: Standard\nLOCALIDADE: Porto\nNOTAS:\n- Nota pública 1\n- Nota pública 2',
  });
  assert.deepEqual(e.notas, ['Nota pública 1', 'Nota pública 2']);
  assert.ok(!JSON.stringify(toPublic(e)).includes('solta'));
  assert.ok(!JSON.stringify(toPublic(e)).includes('912345678'));
  const w = e.issues.find(i => i.code === 'texto-fora-de-campo');
  assert.ok(w, 'devia avisar que há texto fora de campo');
  assert.equal(w.field, 'NOTAS');
  assert.match(w.message, /^2 linha\(s\)/);
  assert.ok(!w.message.includes('solta') && !w.message.includes('912345678'));
});

test('notas: sem linhas soltas não há aviso; HTML do Google continua a funcionar', () => {
  const e = normalizeEvent({
    id: 'n2', summary: 'RCQ Teste', start: { date: '2027-02-06' }, end: { date: '2027-02-07' },
    description: '<p>TIPO: RCQ</p><p>FORMATO: Standard</p><p>LOCALIDADE: Porto</p><p>NOTAS: Trazer playmat</p>',
  });
  assert.deepEqual(e.notas, ['Trazer playmat']);
  assert.ok(!e.issues.some(i => i.code === 'texto-fora-de-campo'));
});

// ---------- códigos Unicode ----------

test('safeFromCodePoint: aceita códigos válidos e recusa o resto sem lançar', () => {
  assert.equal(safeFromCodePoint(233), 'é');
  assert.equal(safeFromCodePoint(0x1F3B2), '🎲');
  assert.equal(safeFromCodePoint(0x10FFFF), null, 'U+10FFFF é não-carácter');
  assert.equal(safeFromCodePoint(0x10FFFD), String.fromCodePoint(0x10FFFD));
  for (const bad of [0x110000, 0xD800, 0xDFFF, 0, 10, 13, 0x7F, 0x85, 0xFFFE, 0xFDD0, 1e21, Infinity, NaN, -1, 1.5]) {
    assert.equal(safeFromCodePoint(bad), null, String(bad));
  }
});

test('entidades numéricas inválidas ficam como estão e não impedem a leitura da descrição', () => {
  const bad = ['&#1114112;', '&#x110000;', '&#55357;', '&#xD800;', '&#0;', '&#10;', '&#99999999999999999999999;', '&#x7FFFFFFFFFFFFFFFFF;'];
  for (const b of bad) assert.equal(descriptionToText(`<p>A ${b} B</p>`), `A ${b} B`, b);
  assert.equal(descriptionToText('<p>caf&#233; &#x1F3B2; &amp; &nbsp;fim</p>'), 'café 🎲 &  fim');
  // &#10; não pode forjar uma linha de campo (nem &#0;, que é o marcador interno de quebra suave)
  const e = normalizeEvent({ id: 'u1', summary: 'X', start: { date: '2027-02-06' }, description: '<p>TIPO: RCQ&#10;LOJA: Falsa</p>' });
  assert.equal(e.loja, null);
});

// ---------- um evento ilegível não impede os outros ----------

const ok = (id, extra = {}) => ({
  id, summary: `Evento ${id}`, start: { date: '2027-03-06' }, end: { date: '2027-03-07' },
  description: 'TIPO: RCQ\nFORMATO: Standard\nLOCALIDADE: Porto', status: 'confirmed', ...extra,
});

test('buildEvents: evento impossível de interpretar é sinalizado de forma neutra e os restantes seguem', () => {
  const raw = [
    ok('a'),
    ok('b', { summary: 12345 }),                                  // .trim() lança TypeError
    ok('c', { start: { dateTime: 'isto-nao-e-uma-data' } }),      // data ilegível
    ok('d', { start: null }),                                      // sem data
    ok('e'),
  ];
  const { events, skipped, excluded } = buildEvents(raw);
  assert.deepEqual(events.map(e => e.title).sort(), ['Evento a', 'Evento e']);
  // b e c lançam ao normalizar (evento-nao-interpretavel); d não tem data (data-invalida).
  assert.deepEqual(skipped.map(s => s.code).sort(), ['data-invalida', 'evento-nao-interpretavel', 'evento-nao-interpretavel']);
  assert.deepEqual(excluded, { privados: 0, ocultos: 0, cancelados: 0 });
  const dump = JSON.stringify(skipped);
  for (const leak of ['12345', 'isto-nao-e-uma-data', 'Evento b', 'Evento c', '"id":"b"']) assert.ok(!dump.includes(leak), leak);
  for (const s of skipped) assert.match(s.ref, /^[0-9a-f]{12}$/, 'só o ID público');
});

test('buildEvents: privados, confidenciais, ocultos e cancelados continuam excluídos — mesmo com conteúdo corrompido', () => {
  const corrupt = { description: 'SITE: Não\nTIPO: RCQ\nNOTAS: &#99999999999;', summary: 999 };
  const raw = [
    ok('pub'),
    ok('priv', { visibility: 'private', ...corrupt }),
    ok('conf', { visibility: 'confidential' }),
    ok('oculto', { description: 'TIPO: RCQ\nSITE: Não' }),
    ok('canc', { status: 'cancelled' }),
  ];
  const { events, skipped, excluded } = buildEvents(raw);
  assert.deepEqual(events.map(e => e.title), ['Evento pub']);
  assert.deepEqual(excluded, { privados: 2, ocultos: 1, cancelados: 1 });
  assert.equal(skipped.length, 0, 'eventos privados nem chegam a ser interpretados');
});

test('parseIcs: fuso inválido não derruba o leitor; o evento fica sem data', () => {
  const ics = [
    'BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:t1', 'DTSTART;TZID=Nao/Existe:20270110T100000', 'SUMMARY:Mau', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:t2', 'DTSTART;TZID=Europe/Lisbon:20270111T100000', 'SUMMARY:Bom', 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const p = parseIcs(ics);
  assert.equal(p.events.length, 2);
  assert.equal(p.events[0].start, null);
  assert.ok(p.events[1].start.dateTime);
  assert.equal(p.invalid, 0);
});

// ---------- resumo público sem valores originais ----------

test('reviewMarkdown: só códigos, campos, contagens, datas e IDs públicos — nunca valores do calendário', () => {
  const raw = [ok('r1', {
    summary: 'Título Secreto Ficticio',
    description: 'TIPO: Tipo Exótico Fictício\nFORMATO: Standard\nLOJA: Loja Fictícia Unica\nLOCALIDADE: Localidade Inexistente\nCHECKIN: quando calhar\nVAGAS: muitas\nLIGACAO: telefone 912345678\nREVER: Texto interno de revisão\nSolta?',
  })];
  const { events, excluded, skipped } = buildEvents(raw);
  const md = reviewMarkdown(events, excluded, '2027-03-01T10:00:00.000Z', { skipped: [...skipped, { ref: 'abc123abc123', code: 'evento-nao-interpretavel', cause: 'TypeError' }], invalidIcs: 1 });
  for (const code of ['tipo-novo', 'distrito-desconhecido', 'checkin-formato', 'vagas-formato', 'ligacao-invalida', 'rever']) assert.ok(md.includes(`## ${code}`), code);
  for (const field of ['TIPO', 'LOCALIDADE', 'CHECKIN', 'VAGAS', 'LIGACAO', 'REVER']) assert.ok(md.includes(field), field);
  assert.match(md, /2027-03-06 · [0-9a-f]{12}/);
  assert.match(md, /ics-ilegivel \(1\)/);
  assert.match(md, /evento-nao-interpretavel \(1\) — abc123abc123 TypeError/);
  for (const leak of ['Título Secreto', 'Exótico', 'Loja Fictícia', 'Localidade Inexistente', 'quando calhar', 'muitas', '912345678', 'Texto interno', 'Evento r1', 'Standard']) {
    assert.ok(!md.includes(leak), `o resumo repete «${leak}»`);
  }
});

// ---------- pipeline completo (cópia temporária; não escreve no repositório) ----------

const FAKE_URL = 'https://calendar.google.com/calendar/ical/ficticio%40group.calendar.google.com/private-0123456789abcdef0123456789abcdef/basic.ics';

const vevent = (uid, lines, { cls } = {}) => ['BEGIN:VEVENT', `UID:${uid}@google.com`, ...lines, ...(cls ? [`CLASS:${cls}`] : []), 'END:VEVENT'];
const good = (uid, summary, desc, opts) => vevent(uid, ['DTSTART;TZID=Europe/Lisbon:20270306T100000', 'DTEND;TZID=Europe/Lisbon:20270306T180000', `SUMMARY:${summary}`, `DESCRIPTION:${desc}`], opts);
const badDate = uid => vevent(uid, ['DTSTART;TZID=Nao/Existe:20270307T100000', `SUMMARY:Titulo Ilegivel ${uid}`, 'DESCRIPTION:TIPO: RCQ']);
const calendar = (...events) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events.flat(), 'END:VCALENDAR'].join('\r\n');

async function pipeline(icsText, env = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'mtg-priv-'));
  try {
    await cp(join(ROOT, 'scripts'), join(dir, 'scripts'), { recursive: true });
    await cp(join(ROOT, 'config'), join(dir, 'config'), { recursive: true });
    await cp(join(ROOT, 'package.json'), join(dir, 'package.json'));
    await mkdir(join(dir, 'site', 'data'), { recursive: true });
    await writeFile(join(dir, 'in.ics'), icsText);
    const summary = join(dir, 'summary.md');
    await writeFile(summary, '');
    const r = await run(process.execPath, ['scripts/build-data.mjs', '--input', 'in.ics'], {
      cwd: dir, env: { ...process.env, GITHUB_STEP_SUMMARY: summary, CALENDAR_ICS_URL: FAKE_URL, FORCE_SYNC: '', PREVIOUS_EVENTS_URL: '', ...env }, timeout: 60000,
    }).then(x => ({ code: 0, ...x }), e => ({ code: e.code, stdout: e.stdout || '', stderr: e.stderr || '' }));
    let events = null;
    try { events = JSON.parse(await readFile(join(dir, 'site/data/events.json'), 'utf8')); } catch { /* não gerado */ }
    return { ...r, summary: await readFile(summary, 'utf8'), events };
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test('pipeline: notas públicas aparecem, privados ficam fora e entradas inválidas não param os restantes', { timeout: 120000 }, async () => {
  const ics = calendar(
    good('p1', 'RCQ Publico Um', 'Linha solta privada 912345678\\nTIPO: RCQ\\nFORMATO: Standard\\nLOJA: Loja Teste\\nLOCALIDADE: Porto\\nPRECO: 20\\nCHECKIN: quando calhar\\nVAGAS: muitas\\nLIGACAO: telefone 912345678\\nNOTAS: Nota publica de teste'),
    good('p2', 'RCQ Publico Dois', 'TIPO: RCQ\\nFORMATO: Standard\\nLOCALIDADE: Porto\\nNOTAS: A &#1114112; B &#233;'),
    good('x1', 'Evento Privado Ficticio', 'TIPO: RCQ\\nNOTAS: segredo privado &#99999999999;', { cls: 'PRIVATE' }),
    good('x2', 'Evento Confidencial Ficticio', 'TIPO: RCQ\\nNOTAS: segredo confidencial', { cls: 'CONFIDENTIAL' }),
    good('x3', 'Evento Oculto Ficticio', 'TIPO: RCQ\\nSITE: Não\\nNOTAS: segredo oculto'),
    badDate('b1'),
  );
  const r = await pipeline(ics);
  assert.equal(r.code, 0, r.stderr + r.stdout);
  const byTitle = Object.fromEntries(r.events.events.map(e => [e.title, e]));
  assert.deepEqual(Object.keys(byTitle).sort(), ['RCQ Publico Dois', 'RCQ Publico Um']);
  assert.deepEqual(byTitle['RCQ Publico Um'].notas, ['Nota publica de teste']);
  assert.deepEqual(byTitle['RCQ Publico Dois'].notas, ['A &#1114112; B é']);
  const all = JSON.stringify(r.events);
  for (const leak of ['segredo', 'Privado Ficticio', 'Confidencial', 'Oculto', 'Linha solta', '912345678']) assert.ok(!all.includes(leak), `events.json repete «${leak}»`);
  // Resumo do Actions: códigos, campos e contagens; nenhum valor original.
  assert.match(r.summary, /1 não interpretados/);
  assert.match(r.summary, /data-invalida \(1\)/);
  for (const code of ['texto-fora-de-campo', 'ligacao-invalida', 'checkin-formato', 'vagas-formato']) assert.ok(r.summary.includes(`## ${code}`), code);
  for (const leak of ['Publico Um', 'Publico Dois', 'Loja Teste', 'quando calhar', 'muitas', '912345678', 'Linha solta', 'Ilegivel', 'segredo', 'Ficticio', '0123456789abcdef']) {
    assert.ok(!r.summary.includes(leak), `o resumo repete «${leak}»`);
    assert.ok(!(r.stdout + r.stderr).includes(leak), `os logs repetem «${leak}»`);
  }
});

test('pipeline: proteções contra agenda vazia ou incompleta mantêm-se', { timeout: 120000 }, async () => {
  // Tudo ilegível → nada publicado.
  let r = await pipeline(calendar(badDate('b1'), badDate('b2')));
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /não devolveu eventos públicos \(2 não interpretados\)/);
  assert.equal(r.events, null, 'não deve gerar events.json');

  // Mais ilegíveis do que aceites → recusa, a não ser com «force».
  const mixed = calendar(good('p1', 'RCQ Unico', 'TIPO: RCQ\\nFORMATO: Standard\\nLOCALIDADE: Porto'), badDate('b1'), badDate('b2'));
  r = await pipeline(mixed);
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /Só 1 eventos aceites contra 2 não interpretados/);
  assert.equal(r.events, null);
  r = await pipeline(mixed, { FORCE_SYNC: 'true' });
  assert.equal(r.code, 0, r.stderr);
  assert.equal(r.events.count, 1);
});

// ---------- check-public ----------

async function checkPublic(files, env = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'mtg-chk-'));
  try {
    for (const [name, content] of Object.entries(files)) {
      await mkdir(join(dir, name, '..'), { recursive: true });
      await writeFile(join(dir, name), content);
    }
    return await run(process.execPath, [join(ROOT, 'scripts/check-public.mjs'), dir], { cwd: ROOT, env: { ...process.env, CALENDAR_ICS_URL: FAKE_URL, ...env } })
      .then(x => ({ code: 0, ...x }), e => ({ code: e.code, stdout: e.stdout || '', stderr: e.stderr || '' }));
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test('check-public: passa em dados públicos; falha sem repetir o conteúdo encontrado', { timeout: 60000 }, async () => {
  const good = JSON.stringify({ generatedAt: 'x', timeZone: 'Europe/Lisbon', count: 1, milestones: [], events: [{ id: 'abc', title: 'T', notas: ['n'] }] });
  assert.equal((await checkPublic({ 'data/events.json': good, 'index.html': '<p>ok</p>' })).code, 0);

  let r = await checkPublic({ 'data/events.json': good, 'x.txt': `fuga ${FAKE_URL}` });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /x\.txt: contém um endereço iCal privado/);
  assert.ok(!(r.stdout + r.stderr).includes('0123456789abcdef'));

  r = await checkPublic({ 'data/events.json': JSON.stringify({ events: [{ id: 'a', descricaoCrua: 'Linha solta 912345678', vagas: 3 }], extra: 1 }) });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /campo não público nos eventos «descricaoCrua»/);
  assert.match(r.stderr, /campo de topo não previsto «extra»/);
  assert.ok(!(r.stdout + r.stderr).includes('912345678'));

  r = await checkPublic({ 'data/events.json': '{"events":[ "Linha solta 912345678" ' });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /JSON inválido/);
  assert.ok(!(r.stdout + r.stderr).includes('912345678'), 'o erro do parser não pode repetir excertos');

  r = await checkPublic({ 'data/events.json': good, 'review.md': '# revisão' });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /review\.md: ficheiro que não deve ser publicado/);
});

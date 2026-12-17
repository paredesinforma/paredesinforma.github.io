// Testes de regressão do workflow de publicação (sem dependências: leitura de texto do YAML).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const wf = await readFile(new URL('../.github/workflows/publicar.yml', import.meta.url), 'utf8');

// Versões verificadas a 23/11/2026: todas declaram «runs.using: node24».
const NODE24 = {
  'actions/checkout': 5, 'actions/setup-node': 5, 'actions/configure-pages': 6,
  'actions/upload-pages-artifact': 5, 'actions/deploy-pages': 5,
};

test('ações fixadas a SHAs completos, com a versão legível em comentário (Node 24)', () => {
  const uses = [...wf.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)\s*(?:#\s*(\S+))?\s*$/gm)];
  assert.ok(uses.length >= 5);
  for (const [, ref, comment] of uses) {
    const [action, sha] = ref.split('@');
    assert.match(sha || '', /^[0-9a-f]{40}$/, `${action} tem de estar fixada a um SHA completo`);
    assert.ok(action in NODE24, `action não verificada: ${action}`);
    const v = (comment || '').match(/^v(\d+)\.\d+\.\d+$/);
    assert.ok(v, `${action}: falta o comentário com a versão exata (ex.: # v5.0.0)`);
    assert.ok(Number(v[1]) >= NODE24[action], `${comment} ainda usa Node 20 (mínimo v${NODE24[action]})`);
  }
});

test('só o job de deploy tem permissões de escrita (pages, id-token)', () => {
  const [head, deploy] = wf.split(/^  deploy:/m);
  assert.ok(deploy, 'job deploy em falta');
  assert.ok(!/(pages|id-token|contents|actions):\s*write/.test(head), 'o job build e o topo não podem ter escrita');
  assert.match(deploy, /permissions:\s*\n\s*pages: write\s*\n\s*id-token: write/);
  assert.ok(!/contents:\s*write/.test(wf));
});

test('publicação manual e em cada push para o main; sem agendamento (decisão de 24/11/2026)', () => {
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /push:\s*\n\s*branches: \[main\]/);
  assert.ok(!/^\s*schedule:/m.test(wf), 'o workflow não deve ter agendamento');
});

test('segredo só nos passos de leitura e verificação; permissões mínimas', () => {
  const secretLines = wf.split('\n').filter(l => l.includes('secrets.CALENDAR_ICS_URL'));
  assert.equal(secretLines.length, 3); // verificação de configuração + leitura + verificação anti-fuga
  assert.match(wf, /^permissions:\s*\n\s*contents: read/m);
  assert.ok(!/contents: write/.test(wf));
  assert.match(wf, /persist-credentials: false/);
  assert.match(wf, /node scripts\/check-public\.mjs site/);
});

# Torneios MTG Portugal — guia de manutenção

Site: https://paredesinforma.github.io/
Tudo o que aparece no site vem de três sítios: o **Google Calendar «Torneios MTG»**, as **listas oficiais dos RCQs** (Google Docs) e a **ficha das lojas** (`site/data/stores.json`). Não é preciso mexer no código para o dia-a-dia.

## 1. Acrescentar ou mudar um torneio

1. No Google Calendar «Torneios MTG», cria ou edita o evento seguindo o **template do calendário** (título, data/hora, localização e os campos da descrição: `TIPO`, `FORMATO`, `LOJA`, `LOCALIDADE`, `PRECO`, `CHECKIN`, `JUIZ`, `LIGACAO`, `PREMIOS`…).
2. Regras rápidas:
   - **Hora de início = início do check-in** (ex.: check-in 09h30–10h00 → evento às 09:30). A hora de fim é só um espaço no calendário.
   - **Portugal:** localização com a morada completa (sugestão do Google Maps). **Internacionais:** «Recinto, Cidade, País» em português (ex.: «Lille Grand Palais, Lille, França»); sem recinto anunciado, «Cidade, País». Pro Tours e Worlds: o recinto da MagicCon. Spotlights incluem a sexta-feira.
   - **Preço ainda não definido:** `PRECO: X€` (ou «A confirmar»); no site aparece «A confirmar». Na lista dos RCQs, «Loja (Localidade) - Standard X€» também conta como anúncio.
   - **Evento com vários torneios** (ex.: Eternal Weekend): um evento por torneio, com título «Evento - Torneio» e `EVENTO: <nome do evento>`; no site aparece só o nome do torneio, com o nome do evento na linha de baixo.
   - Usa sempre o **mesmo nome para a mesma loja**.
   - Não sabes um valor? Escreve «A confirmar» ou apaga a linha. Nunca inventes.
   - Pré-releases são sempre Sealed (não é preciso `FORMATO`). Os RCQs ganham a round e o «Qualifica para» sozinhos pela data.
   - **Premodern:** os Road to Nationals usam `TIPO: Road to Nationals` (o vencedor ganha 1 bye e a inscrição no Nacional, escrito em `NOTAS`); o Nacional, o LA Open e a final da Supercup são `Campeonato / Evento especial`. Sem horário anunciado, evento de dia inteiro. Fontes: linktr.ee/premodernportugal e o calendário da Premodern Portugal.
   - **Eventos de vários dias** (Spotlight, Regional Championship, Pro Tour, Worlds): se souberes o programa de cada dia, acrescenta à descrição um campo `DIAS:` com **uma linha por dia**, no formato `Dia N: texto` (ex.: `Dia 1: Abertura do recinto às 09:00.` / `Dia 2: Começa o Main Event (Limited), de 2 dias. Inscrição: 120 €.`). No site o evento aparece um cartão por dia («Dia 2 de 3») e, ao abrir, cada dia mostra o seu programa em «Neste dia». Dia sem linha = fica sem programa; escreve só o que a organização anunciou. **Formato por dia:** o cartão de cada dia mostra o formato do Main Event desse dia, lido da linha `- 09h00 Main Event: Sealed - 120 €` (formatos reconhecidos: Sealed, Draft, Booster Draft, Standard, Modern, Pioneer, Legacy, Limited); um dia cuja linha diga «só side events» mostra «Side events». Sem uma destas pistas, o dia usa o `FORMATO` do evento.
3. **Publicar** (passo 3 abaixo). Os torneios acrescentados desde a última visita de cada pessoa (no máximo há 3 dias) aparecem com a etiqueta «Novo».

**Esconder sem apagar:** escreve `SITE: Não` na descrição, ou marca o evento como Privado. **Apagar:** apaga no Calendar (fica 30 dias no lixo).

## 2. Vencedores dos RCQs

Escreve os vencedores nas listas oficiais «RCQs 26/27 R2/R3 STANDARD» (Google Docs), na seção «Vencedores», como já fazes. O site lê-as em cada publicação e mostra-os na página Vencedores e na página da loja. O relatório da publicação diz se as listas e o calendário batem certo.

**Época nova:** acrescentar o documento da lista em `config/site.json` → `rcqLists`, e a janela da round (datas, formato, RC para que apura) em `milestones`.

## 3. Publicar o site (manual)

1. GitHub → repositório `paredesinforma/paredesinforma.github.io` → **Actions**.
2. **«Sincronizar calendário e publicar»** → **Run workflow** → **Run workflow**.
3. Em ~2 minutos fica a verde e o site está atualizado (o rodapé mostra «Última atualização»).

O site também publica sozinho sempre que há alterações ao código. Não há publicação automática por horário (decisão de 24/11/2026).

**Ver o relatório:** abre a execução → resumo. Mostra quantos eventos foram lidos, avisos por código e por campo, prémios tirados do texto original e a comparação com as listas dos RCQs. O resumo é público, por isso **não repete o que está escrito no calendário**: cada linha traz só a data e o ID público do torneio (o mesmo do endereço `/t/<id>/` no site) e, nas listas dos RCQs, a data, o tipo de diferença e os nomes dos campos.

## 4. Acrescentar ou corrigir uma loja

Edita `site/data/stores.json` no GitHub (ícone do lápis → «Commit changes»). Publica sozinho.

```json
{
  "nome": "Nome da loja",
  "aliases": ["Outro nome usado no calendário"],
  "localidade": "Igual à LOCALIDADE do calendário",
  "morada": "Rua…, código postal Localidade",
  "instagram": "conta_da_loja",
  "facebook": "",
  "site": "https://…"
}
```

A morada e o Instagram aparecem no detalhe do torneio, no «Mapa», no ficheiro de calendário e na página da loja. Se o calendário tiver a morada, vale a do calendário.

## 5. Se alguma coisa falhar

- **Execução a vermelho:** o site anterior **fica no ar**, nada se perde. Abre a execução para ver o passo que falhou:
  - «Ler o Google Calendar (só leitura)» → o endereço secreto mudou ou o Google falhou (tentar outra vez mais tarde); ou o calendário veio com muito menos eventos do que o costume (proteção contra esvaziamento — ex.: calendário errado). Se a descida for de propósito: **Run workflow** com a opção «Publicar mesmo que o nº de eventos caia mais de 50%».
  - «Testes (importador e segurança)» → uma alteração ao código partiu alguma coisa; pedir ao Claude para ver.
  - «Verificar que só vão dados públicos» → apareceu algo privado nos ficheiros do site; não publica até ser corrigido.
- **Um torneio não aparece:** confirma que não está Privado nem com `SITE: Não`, que tem `TIPO`, e que publicaste depois de o criar. O relatório da execução lista avisos por evento. Se o evento não puder ser interpretado (data ilegível, fuso inválido…), fica de fora e aparece em «Eventos não interpretados»; os restantes são publicados. Se forem mais os ilegíveis do que os aceites, a publicação é recusada (corre o workflow com «force» só se for de propósito).
- **Uma nota não aparece no site:** só o que está no campo `NOTAS` é publicado. Texto solto no início da descrição, antes do primeiro campo, nunca é publicado; o relatório avisa (`texto-fora-de-campo`, só com a contagem de linhas) para o passares para `NOTAS:`.
- **O telemóvel mostra a versão antiga:** recarregar a página (ou fechar e abrir a app).

## 6. Segurança

- O calendário lê-se por um **endereço secreto iCal**, guardado só no segredo `CALENDAR_ICS_URL` do GitHub (Settings → Secrets and variables → Actions). **Nunca o escrevas no código, em documentos ou em mensagens.**
- Se achares que o endereço foi exposto: Google Calendar → definições do calendário «Torneios MTG» → **Integrar calendário** → **Repor** o endereço secreto → copiar o novo para o segredo `CALENDAR_ICS_URL` no GitHub → **Run workflow**.
- Só os campos públicos chegam ao site (o resto da descrição, notas de revisão e IDs do Google ficam de fora). Em `notas` entra apenas o que está explicitamente no campo `NOTAS`. Cada publicação verifica que o endereço secreto não aparece em nenhum ficheiro.
- Eventos Privados, Confidenciais, cancelados ou com `SITE: Não` nunca chegam a ser publicados (os privados e confidenciais nem chegam a ser lidos).
- O resumo e os logs do Actions são públicos: só têm códigos de aviso, nomes de campos, contagens, datas e IDs públicos; nunca valores escritos no calendário nem mensagens de erro de terceiros.

### Atualizar as ações do workflow

As ações de `.github/workflows/publicar.yml` estão fixadas a um commit completo (SHA) dos repositórios oficiais `actions/*`, com a versão em comentário (ex.: `# v5.1.0`). Para atualizar uma delas:

1. Ver o commit da versão pretendida no repositório oficial: `git ls-remote --tags https://github.com/actions/checkout 'v5*'` (numa tag anotada, usar a linha que termina em `^{}`; é o commit).
2. Trocar o SHA e a versão no comentário, na mesma linha `uses:`.
3. Correr `npm test`: `test/workflow.test.mjs` exige SHA de 40 caracteres, versão exata no comentário e versões que usam Node 24.

Nunca voltar a `@v5` (a etiqueta pode ser movida). As permissões continuam mínimas: `contents: read` no topo e escrita no Pages (`pages`, `id-token`) só no job `deploy`.

### Cabeçalhos HTTP: impedir que o site seja incorporado (`frame-ancestors`)

O site não tem nenhum caso de uso para ser incorporado (`<iframe>`) noutros domínios, por isso o ideal é proibi-lo. A CSP atual (a `<meta>` de `site/index.html`) **mantém-se como está**, porque:

- `frame-ancestors` **é ignorado** numa `<meta http-equiv="Content-Security-Policy">`; só tem efeito como **cabeçalho HTTP**. Por isso não foi acrescentado à `<meta>`.
- O GitHub Pages **não permite cabeçalhos personalizados**. Hoje não há como aplicá-lo; depende do alojamento.

Quando o alojamento o permitir (Cloudflare Pages ou Netlify com um ficheiro `_headers` em `site/`; Vercel com `headers` no `vercel.json`; ou um proxy/CDN à frente do site), acrescentar:

```
/*
  Content-Security-Policy: frame-ancestors 'none'
  X-Frame-Options: DENY
```

- O cabeçalho pode ser separado da `<meta>`: o browser aplica as duas políticas em conjunto. Não é preciso copiar a política atual.
- `X-Frame-Options: DENY` é o equivalente antigo, para browsers que não conhecem `frame-ancestors`.
- Se um dia houver um parceiro que deva poder incorporar o site, trocar `'none'` por `https://dominio-do-parceiro`.
- Se o script inline do tema mudar, o hash `sha256-…` da `<meta>` continua a ter de ser atualizado (`test/ui.test.mjs` verifica-o).
- Depois de mudar de alojamento, confirmar com `curl -sI <endereço do site>` que o cabeçalho aparece.

## 7. Onde está cada coisa (para quem mexer no código)

| O quê | Onde |
|---|---|
| Página, estilos, lógica | `site/index.html`, `site/assets/styles.css`, `site/assets/app.js` |
| Leitura do calendário e geração dos dados | `scripts/build-data.mjs`, `scripts/lib/` |
| Janelas das rounds, listas dos RCQs | `config/site.json` |
| Ficha das lojas | `site/data/stores.json` |
| Testes (`npm test`) | `test/` |
| Publicação | `.github/workflows/publicar.yml` |

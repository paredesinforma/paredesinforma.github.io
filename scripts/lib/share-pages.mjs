// Páginas de partilha: uma pagininha estática por torneio (site/t/<id>/index.html), só com
// etiquetas Open Graph, para o WhatsApp (e outras apps) mostrarem o nome e a data do torneio
// quando alguém partilha o link. Quem abre o link é logo levado ao detalhe no site (?t=<id>).
// Usa só campos públicos do events.json — nada que não esteja já publicado.

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const parts = s => { const [y, m, d] = s.split('-').map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const euro = v => (Number.isInteger(v) ? `${v} €` : `${v.toFixed(2).replace('.', ',')} €`);

/** «Sábado, 19 Dez 2026» ou «29–31 Jan 2027» / «30 Jan – 1 Fev 2027». */
export function shareDate(e) {
  const a = parts(e.dateStart);
  if (!e.dateEnd || e.dateEnd === e.dateStart) return `${DIAS[a.wd]}, ${a.d} ${MESES[a.m - 1]} ${a.y}`;
  const b = parts(e.dateEnd);
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MESES[a.m - 1]} ${a.y}`;
  if (a.y === b.y) return `${a.d} ${MESES[a.m - 1]} – ${b.d} ${MESES[b.m - 1]} ${a.y}`;
  return `${a.d} ${MESES[a.m - 1]} ${a.y} – ${b.d} ${MESES[b.m - 1]} ${b.y}`;
}

/** Linha de baixo da pré-visualização: data · local · preço · check-in/hora (só o que existe). */
export function shareDescription(e) {
  const out = [shareDate(e)];
  const place = e.scope === 'portugal' ? e.localidade : (e.local || [e.localidade, e.pais].filter(Boolean).join(', '));
  if (place) out.push(place);
  if (e.formato && !String(e.title || '').toLowerCase().includes(e.formato.toLowerCase())) out.push(e.formato);
  if (e.scope === 'portugal') {
    if (e.preco != null) out.push(e.preco === 0 ? 'Grátis' : euro(e.preco));
    else if (e.precoTexto) out.push(e.precoTexto);
  }
  if (e.checkin) out.push(`Check-in ${e.checkin}`);
  else if (!e.allDay && e.timeStart) out.push(e.timeStart);
  return out.join(' · ');
}

/** HTML da página de partilha de um torneio. */
export function sharePage(e, { siteUrl, imageUrl }) {
  const base = siteUrl.endsWith('/') ? siteUrl : siteUrl + '/';
  const id = encodeURIComponent(e.id);
  const pageUrl = `${base}t/${id}/`;
  const target = `${base}?t=${id}`;
  const title = e.title || 'Torneio';
  const desc = shareDescription(e);
  return `<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<title>${esc(title)} · Torneios MTG Portugal</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Torneios MTG Portugal">
<meta property="og:locale" content="pt_PT">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${esc(imageUrl)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(target)}">
<meta http-equiv="refresh" content="0; url=${esc(target)}">
</head>
<body>
<p><a href="${esc(target)}">${esc(title)} — ${esc(desc)}</a></p>
</body>
</html>
`;
}

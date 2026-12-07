/* PIX "Copia e Cola" (BR Code do Banco Central) com valor, e QR Code.
   Usado pelo app (index.html), pela página do cliente (pedido/) e pela página de pagamento (pix/). */
const PIX_CFG = {
  chave: '+5512981349562',          // chave PIX (celular 12 98134-9562)
  nome: 'RENATA MARTINS',           // até 25 letras, sem acento
  cidade: 'CACAPAVA',               // até 15 letras, sem acento
  site: 'https://renata-martins-confeitaria-pedidos.vercel.app'
};
function pixCampo(id, v){ v = String(v); return id + String(v.length).padStart(2, '0') + v; }
function pixCrc16(s){
  let crc = 0xFFFF;
  for (let i = 0; i < s.length; i++){
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
const pixLimpa = (s, n) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, n);
/* valor em reais (0 ou vazio = o cliente digita o valor no banco); txid = código do pedido */
function pixCopiaECola(valor, txid){
  const v = Math.round((Number(valor) || 0) * 100) / 100;
  const id = String(txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const p = pixCampo('00', '01')
    + pixCampo('26', pixCampo('00', 'br.gov.bcb.pix') + pixCampo('01', PIX_CFG.chave))
    + pixCampo('52', '0000') + pixCampo('53', '986')
    + (v > 0 ? pixCampo('54', v.toFixed(2)) : '')
    + pixCampo('58', 'BR') + pixCampo('59', pixLimpa(PIX_CFG.nome, 25)) + pixCampo('60', pixLimpa(PIX_CFG.cidade, 15))
    + pixCampo('62', pixCampo('05', id)) + '6304';
  return p + pixCrc16(p);
}
/* link da página de pagamento (só valores e código do pedido no endereço).
   valor = o que já vem escolhido; outro = { valor, ehTotal } opcional: a página mostra as duas opções */
const pixFmtV = v => (Math.round(Number(v) * 100) / 100).toFixed(2);
function pixLink(valor, txid, outro){
  const q = new URLSearchParams();
  if (Number(valor) > 0) q.set('v', pixFmtV(valor));
  if (outro && Number(outro.valor) > 0) q.set(outro.ehTotal ? 't' : 's', pixFmtV(outro.valor));
  if (txid) q.set('p', String(txid).replace(/[^A-Za-z0-9]/g, '').slice(0, 25));
  return `${PIX_CFG.site}/pix${q.toString() ? '?' + q : ''}`;
}
/* biblioteca do QR Code (carrega só quando precisa) */
function carregarQr(){
  if (window.qrcode) return Promise.resolve();
  if (!carregarQr._p) carregarQr._p = new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
    s.onload = () => ok(); s.onerror = () => { carregarQr._p = null; erro(new Error('sem internet')); };
    document.head.appendChild(s);
  });
  return carregarQr._p;
}
function pixQr(texto){ const qr = window.qrcode(0, 'M'); qr.addData(texto); qr.make(); return qr; }
/* desenha o QR no PDF (vetorial: nítido em qualquer impressão) */
function pixQrNoPdf(doc, texto, x, y, tam){
  const qr = pixQr(texto), n = qr.getModuleCount(), m = tam / n;
  doc.setFillColor(255, 255, 255); doc.rect(x - 1.5, y - 1.5, tam + 3, tam + 3, 'F');
  doc.setFillColor(40, 24, 15);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) doc.rect(x + c * m, y + r * m, m + 0.02, m + 0.02, 'F');
}
/* desenha o quadro "Pagamento" do PDF: linhas de valores à esquerda, QR à direita e botões grandes clicáveis.
   opcoes: [{ rotulo, valor }] (até 2: ex. sinal de 50% e valor total); vazio = sem PIX (tudo pago). Devolve a altura usada. */
function pixQuadroPdf(doc, { M, R, y, linhas, opcoes = [], txid, aviso, cores }){
  const { CHOC, INK, MUTED, PINK, ROSE } = cores;
  const comPix = opcoes.length > 0, temQr = comPix && !!window.qrcode, Q = 34, BH = 11, BG = 3;
  const xv = temQr ? R - 6 - Q - 8 : R - 6, larg = xv - (M + 6);
  const fim = 15.5 + linhas.length * 6 + 3.5 + (comPix ? 3 + opcoes.length * (BH + BG) : 0) + (aviso ? 5 : 0);
  const h = Math.max(temQr ? Q + 16 : 0, fim + 4);
  doc.setFillColor(253, 244, 238); doc.setDrawColor(...PINK); doc.setLineWidth(0.5);
  doc.roundedRect(M, y, R - M, h, 3, 3, 'FD');
  const fonte = (t, p = 'normal') => { doc.setFont('helvetica', p); doc.setFontSize(t); };
  const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let yp = y + 8;
  fonte(12, 'bold'); doc.setTextColor(...CHOC); doc.text('Pagamento', M + 6, yp); yp += 7.5;
  linhas.forEach(([t, v]) => { fonte(10); doc.setTextColor(...INK); doc.text(t, M + 6, yp); fonte(10, 'bold'); doc.text(v, xv, yp, { align: 'right' }); yp += 6; });
  doc.setDrawColor(...ROSE); doc.setLineWidth(0.3); doc.line(M + 6, yp - 2.5, xv, yp - 2.5);
  yp += 3.5;
  fonte(11.5, 'bold'); doc.setTextColor(...CHOC); doc.text(`CHAVE PIX: ${PIX_CFG.chave.replace('+55', '').replace(/^(\d{2})(\d{5})(\d{4})$/, '$1 $2-$3')}`, M + 6, yp);
  if (comPix){
    let yb = yp + 3;
    opcoes.forEach((o, i) => {
      const outro = opcoes[1 - i] ? { valor: opcoes[1 - i].valor, ehTotal: i === 0 } : null;
      const url = pixLink(o.valor, txid, outro);
      if (i === 0){ doc.setFillColor(...CHOC); } else { doc.setFillColor(201, 80, 109); }
      doc.roundedRect(M + 6, yb, larg, BH, 5.5, 5.5, 'F');
      fonte(11, 'bold'); doc.setTextColor(255, 255, 255);
      doc.text(`${o.rotulo}${Number(o.valor) > 0 ? ': ' + brl(o.valor) : ''}  ›`, M + 6 + larg / 2, yb + BH / 2 + 1.4, { align: 'center' });
      doc.link(M + 6, yb, larg, BH, { url });
      yb += BH + BG;
    });
    yp = yb - BG - 1;
  }
  if (aviso){ yp += 5; fonte(8.5); doc.setTextColor(...MUTED); doc.text(aviso, M + 6, yp); }
  if (temQr){
    pixQrNoPdf(doc, pixCopiaECola(opcoes[0].valor, txid), R - 6 - Q, y + 7, Q);
    fonte(7.5); doc.setTextColor(...MUTED);
    doc.text(opcoes.length > 1 ? `QR: ${opcoes[0].rotulo.replace(/^Pagar\s+/i, '').toLowerCase()}` : 'Leia no app do banco', R - 6 - Q / 2, y + 7 + Q + 5, { align: 'center' });
  }
  return h;
}

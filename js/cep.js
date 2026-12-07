/* Preenche o endereço a partir do CEP (ViaCEP: gratuito, sem chave; só o CEP é enviado).
   Usado pelo app (index.html: pedido e ficha do cliente) e pela página do cliente (pedido/). */
function ligarCep(campoCep, campoEnd, msg){
  if (!campoCep || !campoEnd) return;
  const aviso = (t, tipo) => { if (msg){ msg.textContent = t || ''; msg.className = msg.className.replace(/\s*cep-(ok|erro)/g, '') + (tipo ? ' cep-' + tipo : ''); } };
  let ultimo = '';
  campoCep.addEventListener('input', async () => {
    const d = campoCep.value.replace(/\D/g, '').slice(0, 8);
    const fmt = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
    if (campoCep.value !== fmt) campoCep.value = fmt;
    if (d.length < 8){ ultimo = ''; aviso(''); return; }
    if (d === ultimo) return;
    ultimo = d; aviso('Procurando o CEP…');
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = await r.json();
      if (campoCep.value.replace(/\D/g, '') !== d) return;          // CEP mudou enquanto buscava
      if (!r.ok || j.erro){ aviso('CEP não encontrado. Confira os números ou escreva o endereço.', 'erro'); return; }
      const cidade = [j.localidade, j.uf].filter(Boolean).join('/');
      const fim = [j.bairro, cidade].filter(Boolean).join(', ') + ` - CEP ${fmt}`;
      if (j.logradouro){
        const ini = `${j.logradouro}, `;
        campoEnd.value = `${ini} - ${fim}`;
        campoEnd.dispatchEvent(new Event('input', { bubbles: true }));
        campoEnd.focus(); campoEnd.setSelectionRange(ini.length, ini.length);
        aviso('Endereço preenchido. Digite o número e o complemento.', 'ok');
      } else {                                                      // CEP geral da cidade: sem rua
        campoEnd.value = ` - ${fim}`;
        campoEnd.dispatchEvent(new Event('input', { bubbles: true }));
        campoEnd.focus(); campoEnd.setSelectionRange(0, 0);
        aviso('Este CEP é da cidade toda. Digite a rua e o número.', 'ok');
      }
    } catch (e){
      ultimo = '';
      aviso('Sem conexão para buscar o CEP. Escreva o endereço.', 'erro');
    }
  });
}

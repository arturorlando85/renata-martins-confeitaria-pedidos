/* Endereço separado (CEP, rua, número, complemento, bairro, cidade) e busca pelo CEP (ViaCEP: gratuito, sem chave; só o CEP é enviado).
   Usado pelo app (index.html: pedido e ficha do cliente) e pela página do cliente (pedido/). */
const END_PARTES = ['cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade'];

/* mesmo formato da função montar_endereco do banco: "Rua X, 123, apto 4 - Bairro - Cidade - CEP 12345-678" */
function montarEndereco(o){
  const t = k => String((o && o[k]) || '').trim();
  const linha = [t('rua'), t('numero'), t('complemento')].filter(Boolean).join(', ');
  return [linha, t('bairro'), t('cidade'), t('cep') ? 'CEP ' + t('cep') : ''].filter(Boolean).join(' - ');
}
function temEndereco(o){ return END_PARTES.some(k => String((o && o[k]) || '').trim()); }

/* campos = { cep, rua, numero, complemento, bairro, cidade } (elementos input); msg = elemento do aviso */
function ligarCep(campos, msg){
  const campoCep = campos && campos.cep; if (!campoCep) return;
  const aviso = (t, tipo) => { if (msg){ msg.textContent = t || ''; msg.className = msg.className.replace(/\s*cep-(ok|erro)/g, '') + (tipo ? ' cep-' + tipo : ''); } };
  const por = (el, v) => { if (el){ el.value = v || ''; el.dispatchEvent(new Event('input', { bubbles: true })); } };
  let ultimo = '';
  campoCep.addEventListener('input', async () => {
    const d = campoCep.value.replace(/\D/g, '').slice(0, 8);
    const fmt = d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
    if (campoCep.value !== fmt){ campoCep.value = fmt; campoCep.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (d.length < 8){ ultimo = ''; aviso(''); return; }
    if (d === ultimo) return;
    ultimo = d; aviso('Procurando o CEP…');
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const j = await r.json();
      if (campoCep.value.replace(/\D/g, '') !== d) return;          // CEP mudou enquanto buscava
      if (!r.ok || j.erro){ aviso('CEP não encontrado. Confira os números ou preencha à mão.', 'erro'); return; }
      por(campos.rua, j.logradouro); por(campos.bairro, j.bairro);
      por(campos.cidade, [j.localidade, j.uf].filter(Boolean).join('/'));
      const prox = !j.logradouro ? campos.rua : campos.numero;
      if (prox) prox.focus();
      aviso(j.logradouro ? 'Rua, bairro e cidade preenchidos. Falta o número.' : 'Este CEP é da cidade toda: escreva a rua e o bairro.', 'ok');
    } catch (e){
      ultimo = '';
      aviso('Sem conexão para buscar o CEP. Preencha à mão.', 'erro');
    }
  });
}

// Interface do aplicativo.
'use strict';

const $ = (id) => document.getElementById(id);

// Cria elementos usando sempre texto puro (o que o usuário digita nunca vira HTML).
function el(tag, props = {}, ...filhos) {
  const no = Object.assign(document.createElement(tag), props);
  no.append(...filhos);
  return no;
}

let carga = carregarDados();
let dados = carga.dados;
let diaAtual = hoje();
let edicao = null;   // { dia, id } enquanto o cadastro está aberto
let retrato = '';    // conteúdo do formulário ao abrir, para detectar alterações
let timerSalvo = 0;

function hoje() {
  return DIAS[(new Date().getDay() + 6) % 7].id;
}

/* ---------- Salvamento ---------- */

function mostrarAlerta(mensagem) {
  $('alerta').textContent = mensagem;
  $('alerta').hidden = !mensagem;
}

function avisar(mensagem) {
  clearTimeout(timerSalvo);
  $('salvo').textContent = mensagem;
  $('salvo').classList.add('visivel');
  // Dentro de um diálogo aberto, o aviso precisa estar nele para aparecer por cima.
  const abertos = document.querySelectorAll('dialog[open]');
  (abertos[abertos.length - 1] || document.body).append($('salvo'));
  timerSalvo = setTimeout(() => {
    $('salvo').classList.remove('visivel');
    $('salvo').textContent = '';
    document.body.append($('salvo'));
  }, 2500);
}

// Aplica uma mudança sobre a versão mais recente dos dados e só a adota se a gravação der certo.
function alterar(mudanca, mensagem = 'Salvo neste aparelho') {
  const atual = carregarDados();
  if (atual.erro === 'corrompido') {
    return 'Os dados salvos não puderam ser lidos. Restaure uma cópia em Ajustes antes de fazer alterações.';
  }
  const rascunho = structuredClone(atual.erro ? dados : atual.dados);
  mudanca(rascunho);
  try {
    gravarDados(rascunho);
  } catch (e) {
    return 'Não foi possível salvar. Verifique o espaço do aparelho e se o navegador não está em modo anônimo.';
  }
  dados = rascunho;
  mostrarAlerta('');
  desenhar();
  avisar(mensagem);
  // Pede ao navegador para não apagar os dados quando faltar espaço.
  navigator.storage?.persist?.().catch(() => {});
  return '';
}

/* ---------- Tela principal ---------- */

function criarAbas() {
  for (const dia of DIAS) {
    const aba = el('button', { type: 'button', className: 'aba', id: 'aba-' + dia.id },
      el('span', { className: 'curto', ariaHidden: 'true' }, dia.curto),
      el('span', { className: 'longo', ariaHidden: 'true' }, dia.nome.replace('-feira', '')),
      el('span', { className: 'contagem', ariaHidden: 'true' }));
    aba.setAttribute('role', 'tab');
    aba.setAttribute('aria-controls', 'painel');
    aba.dataset.dia = dia.id;
    aba.addEventListener('click', () => selecionarDia(dia.id));
    $('abas').append(aba);
  }
  $('abas').addEventListener('keydown', (ev) => {
    const i = DIAS.findIndex((d) => d.id === diaAtual);
    const destino = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: DIAS.length - 1 }[ev.key];
    if (destino === undefined) return;
    ev.preventDefault();
    selecionarDia(DIAS[(destino + DIAS.length) % DIAS.length].id);
    $('aba-' + diaAtual).focus();
  });
}

function selecionarDia(id) {
  diaAtual = id;
  desenhar();
}

function desenhar() {
  const dia = DIAS.find((d) => d.id === diaAtual);
  for (const aba of $('abas').children) {
    const d = DIAS.find((x) => x.id === aba.dataset.dia);
    const total = dados.dias[d.id].length;
    const ativa = d.id === diaAtual;
    const ehHoje = d.id === hoje();
    aba.setAttribute('aria-selected', String(ativa));
    aba.tabIndex = ativa ? 0 : -1;
    aba.classList.toggle('hoje', ehHoje);
    aba.querySelector('.contagem').textContent = total || '·';
    aba.setAttribute('aria-label', `${d.nome}${ehHoje ? ', hoje' : ''}, ${plural(total)}`);
  }

  const pessoas = dados.dias[diaAtual];
  $('painel').setAttribute('aria-labelledby', 'aba-' + diaAtual);
  $('dia-titulo').textContent = dia.nome;
  $('dia-resumo').textContent = (diaAtual === hoje() ? 'Hoje · ' : '') + plural(pessoas.length);
  $('lista').replaceChildren(...pessoas.map(cartao));
  $('vazio').hidden = pessoas.length > 0;
}

function plural(n) {
  return n === 0 ? 'nenhuma pessoa' : n === 1 ? '1 pessoa' : `${n} pessoas`;
}

function nomeDoGrupo(id) {
  const g = dados.grupos.find((x) => x.id === id);
  if (!g) return '';
  return g.removido ? `${g.nome} (removido da lista)` : g.nome;
}

function cartao(p) {
  const categoria = categoriaPorId(p.categoria);
  const detalhes = el('dl');
  const campo = (rotulo, valor) => {
    if (valor) detalhes.append(el('div', {}, el('dt', {}, rotulo), el('dd', {}, valor)));
  };
  if (categoria.igreja) {
    campo('Igreja', p.igreja);
    campo('Grupo de assistência', nomeDoGrupo(p.grupoId));
  }
  campo('Motivos de oração', p.motivos);
  campo('Observação', p.observacao);

  const editar = el('button', { type: 'button', className: 'botao suave', textContent: 'Editar' });
  editar.setAttribute('aria-label', 'Editar ' + p.nome);
  editar.dataset.editar = p.id;
  editar.addEventListener('click', () => abrirCadastro(p));

  const remover = el('button', { type: 'button', className: 'botao link', textContent: 'Remover' });
  remover.setAttribute('aria-label', 'Remover ' + p.nome);
  remover.addEventListener('click', () => removerPessoa(p));

  return el('li', { className: 'cartao' },
    el('h3', {}, p.nome),
    el('p', { className: 'categoria' }, categoria.nome),
    detalhes,
    el('div', { className: 'acoes' }, remover, editar));
}

async function removerPessoa(p) {
  const dia = diaAtual;
  const nomeDia = DIAS.find((d) => d.id === dia).nome;
  if (!await confirmar(`Remover ${p.nome} da lista de ${nomeDia}?`, 'Remover')) return;
  const erro = alterar((d) => { d.dias[dia] = d.dias[dia].filter((x) => x.id !== p.id); }, 'Removido e salvo');
  if (erro) mostrarAlerta(erro);
  else $('btn-adicionar').focus();
}

function confirmar(pergunta, acao) {
  const dlg = $('dlg-confirmar');
  $('confirmar-texto').textContent = pergunta;
  $('btn-sim').textContent = acao;
  dlg.returnValue = '';
  dlg.showModal();
  $('btn-nao').focus();
  return new Promise((resolver) => {
    dlg.addEventListener('close', () => resolver(dlg.returnValue === 'sim'), { once: true });
  });
}

/* ---------- Cadastro de pessoa ---------- */

const form = $('form-pessoa');
const retratoAtual = () => JSON.stringify(
  ['nome', 'categoria', 'igreja', 'grupo', 'motivos', 'observacao'].map((id) => $(id).value));
const temAlteracao = () => $('dlg-pessoa').open && retratoAtual() !== retrato;

function preencherGrupos(selecionado) {
  const opcoes = dados.grupos
    .filter((g) => !g.removido || g.id === selecionado)
    .map((g) => new Option(nomeDoGrupo(g.id), g.id));
  $('grupo').replaceChildren(new Option('Sem grupo', ''), ...opcoes);
  $('grupo').value = selecionado;
  if ($('grupo').selectedIndex < 0) $('grupo').value = '';
}

function ajustarCampos() {
  const categoria = categoriaPorId($('categoria').value);
  const igreja = Boolean(categoria?.igreja);
  $('campos-igreja').hidden = !igreja;
  $('campos-igreja').disabled = !igreja;
  $('campos-texto').hidden = !categoria;
}

function abrirCadastro(p) {
  edicao = { dia: diaAtual, id: p?.id ?? null };
  const nomeDia = DIAS.find((d) => d.id === diaAtual).nome;
  $('pessoa-titulo').textContent = `${p ? 'Editar pessoa' : 'Adicionar pessoa'} · ${nomeDia}`;
  form.reset();
  $('pessoa-erro').hidden = true;
  for (const campo of ['nome', 'categoria', 'igreja', 'motivos', 'observacao']) {
    $(campo).value = p?.[campo] ?? '';
    $(campo).removeAttribute('aria-invalid');
  }
  preencherGrupos(p?.grupoId ?? '');
  ajustarCampos();
  retrato = retratoAtual();
  $('dlg-pessoa').showModal();
  $('dlg-pessoa').scrollTop = 0;
  (p ? $('pessoa-titulo') : $('nome')).focus();
}

function erroCadastro(mensagem, campo) {
  $('pessoa-erro').textContent = mensagem;
  $('pessoa-erro').hidden = false;
  if (campo) {
    campo.setAttribute('aria-invalid', 'true');
    campo.focus();
  } else {
    $('pessoa-erro').scrollIntoView({ block: 'nearest' });
  }
}

form.addEventListener('submit', (ev) => {
  ev.preventDefault();
  $('nome').removeAttribute('aria-invalid');
  $('categoria').removeAttribute('aria-invalid');
  const nome = $('nome').value.trim();
  if (!nome) return erroCadastro('Escreva o nome da pessoa.', $('nome'));
  if (!$('categoria').value) return erroCadastro('Escolha uma categoria.', $('categoria'));

  const { dia, id } = edicao;
  // Os dados de igreja são guardados mesmo se a categoria mudar, para não se perderem num engano.
  const pessoa = {
    id: id ?? novoId(),
    nome,
    categoria: $('categoria').value,
    igreja: $('igreja').value.trim(),
    grupoId: $('grupo').value,
    motivos: $('motivos').value.trim(),
    observacao: $('observacao').value.trim()
  };
  const erro = alterar((d) => {
    const i = d.dias[dia].findIndex((x) => x.id === pessoa.id);
    if (i >= 0) d.dias[dia][i] = pessoa;
    else d.dias[dia].push(pessoa);
  });
  if (erro) return erroCadastro(erro);
  $('dlg-pessoa').close();
  (document.querySelector(`[data-editar="${CSS.escape(pessoa.id)}"]`) || $('btn-adicionar')).focus();
});

async function cancelarCadastro() {
  if (temAlteracao() && !await confirmar('Descartar o que foi digitado?', 'Descartar')) return;
  $('dlg-pessoa').close();
}

/* ---------- Grupos de assistência ---------- */

const mesmoNome = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'accent' }) === 0;

function erroGrupos(mensagem) {
  $('grupos-erro').textContent = mensagem;
  $('grupos-erro').hidden = !mensagem;
  if (mensagem) $('grupos-erro').scrollIntoView({ block: 'nearest' });
}

function desenharGrupos() {
  const ativos = dados.grupos.filter((g) => !g.removido);
  $('sem-grupos').hidden = ativos.length > 0;
  $('lista-grupos').replaceChildren(...ativos.map((g) => {
    const campo = el('input', { type: 'text', value: g.nome, maxLength: 80 });
    campo.setAttribute('aria-label', 'Nome do grupo ' + g.nome);
    const renomear = el('button', { type: 'submit', className: 'botao suave', textContent: 'Renomear' });
    const remover = el('button', { type: 'button', className: 'botao link', textContent: 'Remover' });
    remover.setAttribute('aria-label', 'Remover grupo ' + g.nome);

    const linha = el('form', { className: 'linha-grupo', noValidate: true }, campo, renomear, remover);
    linha.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const nome = campo.value.trim();
      if (!nome) return erroGrupos('O nome do grupo não pode ficar vazio.');
      if (ativos.some((o) => o.id !== g.id && mesmoNome(o.nome, nome))) {
        return erroGrupos('Já existe um grupo com esse nome.');
      }
      erroGrupos(alterar((d) => { d.grupos.find((x) => x.id === g.id).nome = nome; }));
      desenharGrupos();
    });
    remover.addEventListener('click', async () => {
      const emUso = Object.values(dados.dias).flat()
        .filter((p) => p.grupoId === g.id && categoriaPorId(p.categoria).igreja).length;
      const aviso = emUso
        ? ` ${emUso === 1 ? '1 cadastro usa' : emUso + ' cadastros usam'} este grupo. Nenhum dado será apagado, e o nome continuará aparecendo como “removido da lista”.`
        : '';
      if (!await confirmar(`Remover o grupo “${g.nome}” da lista?${aviso}`, 'Remover')) return;
      // O grupo é apenas marcado como removido: quem já o usa continua com a referência.
      erroGrupos(alterar((d) => { d.grupos.find((x) => x.id === g.id).removido = true; }, 'Grupo removido'));
      desenharGrupos();
      $('novo-grupo').focus();
    });
    return el('li', {}, linha);
  }));
}

$('form-grupo').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const nome = $('novo-grupo').value.trim();
  if (!nome) return erroGrupos('Escreva o nome do grupo.');
  if (dados.grupos.some((g) => !g.removido && mesmoNome(g.nome, nome))) {
    return erroGrupos('Já existe um grupo com esse nome.');
  }
  let idNovo;
  const erro = alterar((d) => {
    // Recriar um grupo removido reativa o antigo e os vínculos que ele tinha.
    const antigo = d.grupos.find((g) => g.removido && mesmoNome(g.nome, nome));
    if (antigo) Object.assign(antigo, { nome, removido: false });
    else d.grupos.push({ id: novoId(), nome, removido: false });
    idNovo = antigo ? antigo.id : d.grupos.at(-1).id;
  });
  erroGrupos(erro);
  if (erro) return;
  $('novo-grupo').value = '';
  desenharGrupos();
  // Se o cadastro está aberto por baixo, o grupo recém-criado já fica selecionado.
  if ($('dlg-pessoa').open) preencherGrupos(idNovo);
});

function abrirAjustes() {
  erroGrupos('');
  $('novo-grupo').value = '';
  desenharGrupos();
  $('dlg-ajustes').showModal();
  $('dlg-ajustes').scrollTop = 0;
  $('ajustes-titulo').focus();
}

$('dlg-ajustes').addEventListener('close', () => {
  if ($('dlg-pessoa').open) preencherGrupos($('grupo').value);
});

/* ---------- Cópia de segurança (arquivo local, nada é enviado) ---------- */

function exportar() {
  const atual = carregarDados();
  // Se os dados estiverem ilegíveis, baixa o conteúdo original para permitir recuperação.
  const conteudo = atual.erro === 'corrompido' ? atual.bruto : JSON.stringify(dados, null, 2);
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
  const agora = new Date();
  const data = new Date(agora - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  el('a', { href: url, download: `oracao-copia-${data}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function importar(arquivo) {
  let novos;
  try {
    novos = validarDados(JSON.parse(await arquivo.text()));
  } catch (e) {
    return erroGrupos('Esse arquivo não é uma cópia válida. Nada foi alterado.');
  }
  const total = Object.values(novos.dias).flat().length;
  if (!await confirmar(`Substituir todos os dados atuais pela cópia (${plural(total)})?`, 'Substituir')) return;
  try {
    gravarDados(novos);
  } catch (e) {
    return erroGrupos('Não foi possível salvar a cópia neste aparelho.');
  }
  dados = novos;
  erroGrupos('');
  mostrarAlerta('');
  desenhar();
  desenharGrupos();
  avisar('Cópia restaurada e salva');
}

/* ---------- Início ---------- */

function estadoDaRede() {
  $('aviso-offline').hidden = navigator.onLine;
}

$('categoria').append(new Option('Selecione…', ''), ...CATEGORIAS.map((c) => new Option(c.nome, c.id)));
$('categoria').addEventListener('change', ajustarCampos);
$('btn-adicionar').addEventListener('click', () => abrirCadastro(null));
$('btn-cancelar').addEventListener('click', cancelarCadastro);
$('dlg-pessoa').addEventListener('cancel', (ev) => {   // tecla Esc ou "voltar" do Android
  if (!temAlteracao()) return;
  ev.preventDefault();
  cancelarCadastro();
});
$('btn-ajustes').addEventListener('click', abrirAjustes);
$('btn-gerir-grupos').addEventListener('click', abrirAjustes);
$('btn-fechar-ajustes').addEventListener('click', () => $('dlg-ajustes').close());
$('btn-sim').addEventListener('click', () => $('dlg-confirmar').close('sim'));
$('btn-nao').addEventListener('click', () => $('dlg-confirmar').close());
$('btn-exportar').addEventListener('click', exportar);
$('btn-importar').addEventListener('click', () => $('arquivo').click());
$('arquivo').addEventListener('change', async () => {
  const arquivo = $('arquivo').files[0];
  $('arquivo').value = '';
  if (arquivo) await importar(arquivo);
});

window.addEventListener('online', estadoDaRede);
window.addEventListener('offline', estadoDaRede);
window.addEventListener('beforeunload', (ev) => { if (temAlteracao()) ev.preventDefault(); });
// Mantém duas janelas abertas em sincronia.
window.addEventListener('storage', (ev) => {
  if (ev.key !== CHAVE && ev.key !== null) return;
  const atual = carregarDados();
  if (atual.erro) return;
  dados = atual.dados;
  desenhar();
  if ($('dlg-ajustes').open) desenharGrupos();
});
// Atualiza o destaque de "hoje" ao voltar para o aplicativo em outro dia.
let ultimoHoje = hoje();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || ultimoHoje === hoje()) return;
  ultimoHoje = hoje();
  if (!document.querySelector('dialog[open]')) diaAtual = ultimoHoje;
  desenhar();
});

criarAbas();
desenhar();
estadoDaRede();
if (carga.erro === 'corrompido') {
  mostrarAlerta('Os dados salvos não puderam ser lidos e foram preservados sem alterações. Em Ajustes, baixe uma cópia deles ou restaure uma cópia anterior.');
} else if (carga.erro) {
  mostrarAlerta('Este navegador não está permitindo salvar dados. Saia do modo anônimo ou libere o armazenamento.');
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {
    mostrarAlerta('Não foi possível preparar o uso sem internet. Recarregue a página quando estiver conectado.');
  });
}

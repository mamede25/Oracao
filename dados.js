// Modelo de dados e salvamento. Não mexe na tela.
'use strict';

const CHAVE = 'semana-de-oracao';
const VERSAO_DADOS = 1;

const DIAS = [
  { id: 'seg', nome: 'Segunda-feira', curto: 'Seg' },
  { id: 'ter', nome: 'Terça-feira', curto: 'Ter' },
  { id: 'qua', nome: 'Quarta-feira', curto: 'Qua' },
  { id: 'qui', nome: 'Quinta-feira', curto: 'Qui' },
  { id: 'sex', nome: 'Sexta-feira', curto: 'Sex' },
  { id: 'sab', nome: 'Sábado', curto: 'Sáb' },
  { id: 'dom', nome: 'Domingo', curto: 'Dom' }
];

// Para criar uma categoria, acrescente uma linha. "igreja: true" mostra os campos de igreja.
const CATEGORIAS = [
  { id: 'membro', nome: 'Membro da igreja', igreja: true },
  { id: 'visitante', nome: 'Visitante da igreja', igreja: true },
  { id: 'trabalho', nome: 'Colega de trabalho' },
  { id: 'familia', nome: 'Família' },
  { id: 'amigo', nome: 'Amigo' },
  { id: 'conhecido', nome: 'Conhecido' },
  { id: 'outros', nome: 'Outros' }
];

const categoriaPorId = (id) => CATEGORIAS.find((c) => c.id === id);

function novoId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function dadosVazios() {
  return {
    versao: VERSAO_DADOS,
    grupos: [],
    dias: Object.fromEntries(DIAS.map((d) => [d.id, []]))
  };
}

// Confere a estrutura e devolve uma cópia limpa. Lança erro em vez de descartar registros.
function validarDados(bruto) {
  const exigir = (ok) => { if (!ok) throw new Error('Formato de dados não reconhecido.'); };
  const objeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const texto = (v) => (typeof v === 'string' ? v : '');

  exigir(objeto(bruto) && bruto.versao === VERSAO_DADOS);
  exigir(Array.isArray(bruto.grupos) && objeto(bruto.dias));

  const limpo = dadosVazios();
  limpo.grupos = bruto.grupos.map((g) => {
    exigir(objeto(g) && texto(g.id) && texto(g.nome));
    return { id: g.id, nome: g.nome, removido: g.removido === true };
  });

  for (const dia of DIAS) {
    const lista = bruto.dias[dia.id];
    exigir(Array.isArray(lista));
    limpo.dias[dia.id] = lista.map((p) => {
      exigir(objeto(p) && texto(p.id) && texto(p.nome) && categoriaPorId(p.categoria));
      return {
        id: p.id,
        nome: p.nome,
        categoria: p.categoria,
        igreja: texto(p.igreja),
        grupoId: texto(p.grupoId),
        motivos: texto(p.motivos),
        observacao: texto(p.observacao)
      };
    });
  }
  return limpo;
}

// Lê o que está salvo. Se estiver ilegível, o conteúdo original é mantido intacto.
function carregarDados() {
  let salvo = null;
  try {
    salvo = localStorage.getItem(CHAVE);
    if (salvo === null) return { dados: dadosVazios(), erro: null };
    return { dados: validarDados(JSON.parse(salvo)), erro: null };
  } catch (e) {
    return { dados: dadosVazios(), erro: salvo === null ? 'indisponivel' : 'corrompido', bruto: salvo };
  }
}

function gravarDados(dados) {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
}

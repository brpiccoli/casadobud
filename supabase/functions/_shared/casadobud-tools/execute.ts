/**
 * Execução de tools servidor no edge: seed/stub até a Onda 5.
 * Toda saída leva envelope `tool_call_id`. Erros sempre {codigo, mensagem_usuario, sugestao}.
 */

import { comEnvelope, erroEstruturado } from './catalog.ts';
import type { AnexoReferencia, ContextoTela, MembroAtual, Papel } from './types.ts';

export interface AnexoSerieCache {
  serie_id: string;
  rotulo: string;
  unidade: string | null;
  participante_id: string | null;
  participante_nome: string | null;
  pontos: { data: string | null; valor: number }[];
}

export interface AnexoExtracaoCache {
  anexo_id: string;
  tipo: 'imagem' | 'pdf';
  resumo: string;
  periodo_coberto: { de: string | null; ate: string | null } | null;
  series: AnexoSerieCache[];
  nomes_nao_ligados: string[];
  usos_sugeridos: string[];
  avisos: string[];
  objetivo_registrado: string | null;
}

export interface TurnToolContext {
  membro: MembroAtual;
  contexto: ContextoTela;
  anexos: AnexoReferencia[];
  /** Cache por conversa (anexo_id → extração). */
  anexoExtracoes: Map<string, AnexoExtracaoCache>;
  dadosModo: ContextoTela['dados_modo'];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function ok(toolCallId: string, dados: Record<string, unknown>): Record<string, unknown> {
  return comEnvelope(toolCallId, { ok: true, ...dados });
}

function fail(
  toolCallId: string,
  codigo: string,
  mensagem_usuario: string,
  sugestao: string | null = null,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return comEnvelope(toolCallId, {
    ...erroEstruturado(codigo, mensagem_usuario, sugestao),
    ...extra,
  });
}

function findRosterPerson(contexto: ContextoTela, nome: string) {
  const needle = nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return contexto.roster.find(
    (pessoa) =>
      pessoa.nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() === needle ||
      pessoa.nome.toLowerCase().startsWith(needle.split(' ')[0] ?? ''),
  );
}

function seedSerieId(anexoId: string, index: number): string {
  const base = anexoId.replace(/[^0-9a-f]/gi, '').padEnd(32, '0').slice(0, 32);
  const suffix = (index + 1).toString(16).padStart(4, '0');
  return `${base.slice(0, 8)}-${base.slice(8, 12)}-4${base.slice(13, 16)}-8${base.slice(17, 20)}-${base.slice(20, 28)}${suffix}`;
}

function stubLerAnexo(
  toolCallId: string,
  args: Record<string, unknown>,
  ctx: TurnToolContext,
): Record<string, unknown> {
  const anexoId = asString(args.anexo_id);
  if (!anexoId) {
    return fail(
      toolCallId,
      'PARAMETRO_INVALIDO',
      'Faltou o id do anexo.',
      'Use um anexo listado em ANEXOS DESTA CONVERSA.',
    );
  }
  const anexo = ctx.anexos.find((item) => item.id === anexoId);
  if (!anexo) {
    return fail(
      toolCallId,
      'ANEXO_NAO_ENCONTRADO',
      'Não encontrei esse anexo nesta conversa.',
      'Anexe de novo ou escolha outro arquivo.',
    );
  }

  const cached = ctx.anexoExtracoes.get(anexoId);
  if (cached) {
    const objetivo = asString(args.objetivo) ?? cached.objetivo_registrado;
    const atualizado = { ...cached, objetivo_registrado: objetivo };
    ctx.anexoExtracoes.set(anexoId, atualizado);
    return ok(toolCallId, { ...atualizado });
  }

  // Stub seed: liga nomes do roster quando papel é psicólogo; gestão não liga.
  const ligarNomes = ctx.membro.papel === 'psicologo';
  const nomesCandidatos = ctx.contexto.roster.slice(0, 2).map((pessoa) => pessoa.nome);
  const series: AnexoSerieCache[] = [];
  const nomesNaoLigados: string[] = [];

  if (ligarNomes && nomesCandidatos.length > 0) {
    nomesCandidatos.forEach((nome, index) => {
      const pessoa = findRosterPerson(ctx.contexto, nome);
      if (!pessoa) {
        nomesNaoLigados.push(nome);
        return;
      }
      series.push({
        serie_id: seedSerieId(anexoId, index),
        rotulo: index === 0 ? 'Carga de treino' : `Série ${index + 1}`,
        unidade: 'UA',
        participante_id: pessoa.id,
        participante_nome: pessoa.nome,
        pontos: Array.from({ length: 12 }, (_, day) => ({
          data: `2026-11-${String(day + 1).padStart(2, '0')}`,
          valor: 40 + index * 5 + day,
        })),
      });
    });
  } else {
    series.push({
      serie_id: seedSerieId(anexoId, 0),
      rotulo: 'Série do anexo',
      unidade: null,
      participante_id: null,
      participante_nome: null,
      pontos: Array.from({ length: 10 }, (_, day) => ({
        data: `2026-11-${String(day + 1).padStart(2, '0')}`,
        valor: 30 + day,
      })),
    });
  }

  const extracao: AnexoExtracaoCache = {
    anexo_id: anexoId,
    tipo: anexo.mime === 'application/pdf' ? 'pdf' : 'imagem',
    resumo: `Li o anexo ${anexo.nome} e encontrei ${series.length} série(s).`,
    periodo_coberto: { de: '2026-11-01', ate: '2026-11-12' },
    series,
    nomes_nao_ligados: nomesNaoLigados,
    usos_sugeridos: [
      'montar um gráfico por dia com a série do anexo',
      'cruzar com o bem-estar de um atleta',
    ],
    avisos: [],
    objetivo_registrado: asString(args.objetivo),
  };
  ctx.anexoExtracoes.set(anexoId, extracao);
  return ok(toolCallId, { ...extracao });
}

function stubResumirParticipante(
  toolCallId: string,
  args: Record<string, unknown>,
  ctx: TurnToolContext,
): Record<string, unknown> {
  if (ctx.membro.papel !== 'psicologo') {
    return fail(
      toolCallId,
      'RBAC_NEGADO',
      'Resumo individual fica só com o psicólogo.',
      'Peça um panorama do grupo, se quiser.',
    );
  }
  const participanteId = asString(args.participante_id);
  const pessoa = ctx.contexto.roster.find((item) => item.id === participanteId);
  if (!participanteId || !pessoa) {
    return fail(
      toolCallId,
      'RBAC_NEGADO',
      'Não tenho acesso a essa pessoa.',
      'Confira o elenco permitido nesta conversa.',
    );
  }

  const dados = {
    participante: { id: pessoa.id, nome: pessoa.nome, categoria: pessoa.categoria },
    pesquisa_atual: {
      janela: 'Meio de temporada',
      instrumentos: {
        phq9: { escore: 14, banda: 'moderada', corte: 10, alerta_seguranca: false },
        gad7: { escore: 8, banda: 'leve', corte: 10, alerta_seguranca: false },
      },
    },
    pesquisa_anterior: {
      janela: 'Início de temporada',
      instrumentos: {
        phq9: { escore: 9, banda: 'leve', corte: 10, alerta_seguranca: false },
      },
    },
    baseline: { composto_media: 28, z_atual: -1.2, n: 18 },
    alertas_abertos: 1,
    adesao_checkin_pct: 86,
    engajamento_pct: 72,
  };

  const resumoSpec = {
    titulo: `Resumo · ${pessoa.nome}`,
    secoes: [
      {
        titulo: 'Como está agora',
        blocos: [
          {
            tipo_bloco: 'kpi',
            rotulo: 'PHQ-9',
            valor: 14,
            unidade: 'pontos',
            fonte_ref: { tool_call_id: toolCallId, caminho: 'dados.pesquisa_atual.instrumentos.phq9.escore' },
          },
        ],
      },
      { titulo: 'O que mudou', blocos: [] },
      { titulo: 'Pontos de atenção', blocos: [] },
      { titulo: 'Ideias para a conversa', blocos: [] },
    ],
  };

  return ok(toolCallId, {
    resumo_id: crypto.randomUUID(),
    versao: 1,
    gerado_em: new Date().toISOString(),
    resumo_spec: resumoSpec,
    dados,
  });
}

function stubListarParticipantes(toolCallId: string, ctx: TurnToolContext): Record<string, unknown> {
  const itens = ctx.contexto.roster.slice(0, 50).map((pessoa) => ({
    id: pessoa.id,
    nome: pessoa.nome,
    grupo: pessoa.categoria,
  }));
  return ok(toolCallId, { itens, total: itens.length, ilustrativo: ctx.dadosModo !== 'real' });
}

function stubObterAlertas(
  toolCallId: string,
  args: Record<string, unknown>,
  ctx: TurnToolContext,
): Record<string, unknown> {
  const participanteId = asString(args.participante_id);
  const pessoa = participanteId
    ? ctx.contexto.roster.find((item) => item.id === participanteId)
    : null;
  if (participanteId && !pessoa) {
    return fail(
      toolCallId,
      'RBAC_NEGADO',
      'Não tenho acesso a essa pessoa.',
      null,
    );
  }
  const alertas = pessoa
    ? [
        {
          id: crypto.randomUUID(),
          participante_id: pessoa.id,
          participante_nome: pessoa.nome,
          nivel: 'ambar',
          estado: 'aberto',
          motivo: {
            tipo: 'instrumento',
            instrumento: 'phq9',
            escore: 14,
            corte: 10,
            banda: 'moderada',
          },
          reabertura_n: 0,
          reaberto_de: null,
          alerta_seguranca: false,
        },
      ]
    : [];
  return ok(toolCallId, {
    alertas,
    total: alertas.length,
    ilustrativo: ctx.dadosModo !== 'real',
  });
}

function stubCorrelacionar(
  toolCallId: string,
  args: Record<string, unknown>,
  ctx: TurnToolContext,
): Record<string, unknown> {
  const x = asString(args.x);
  const anexoSerieId = asString(args.anexo_serie_id);
  if (x === 'anexo' && !anexoSerieId) {
    return fail(
      toolCallId,
      'PARAMETRO_INVALIDO',
      'Para cruzar com o anexo, preciso do id da série.',
      'Chame ler_anexo antes e use o serie_id devolvido.',
    );
  }
  if (x === 'anexo' && anexoSerieId) {
    const found = [...ctx.anexoExtracoes.values()].some((extracao) =>
      extracao.series.some((serie) => serie.serie_id === anexoSerieId),
    );
    if (!found) {
      return fail(
        toolCallId,
        'ANEXO_NAO_ENCONTRADO',
        'Não encontrei essa série do anexo nesta conversa.',
        'Leia o anexo de novo nesta conversa.',
      );
    }
  }
  return ok(toolCallId, {
    r: 0.62,
    n: 12,
    lag_dias: typeof args.lag_dias === 'number' ? args.lag_dias : 0,
    forca: 'moderada',
    x: { rotulo: x === 'anexo' ? 'Carga (anexo)' : x, unidade: null },
    y: { rotulo: asString(args.y) ?? 'humor', unidade: '1 a 7' },
    ilustrativo: ctx.dadosModo !== 'real',
    aviso: 'Correlação não é causa; use como hipótese para a conversa.',
  });
}

function stubResumoGrupo(toolCallId: string, ctx: TurnToolContext): Record<string, unknown> {
  const k = ctx.contexto.roster.length;
  if (k > 0 && k < 5) {
    return fail(
      toolCallId,
      'K_INSUFICIENTE',
      'Esse recorte tem menos de 5 pessoas; não dá para mostrar sem expor alguém.',
      'Amplie para o elenco todo ou outra categoria maior.',
      { k },
    );
  }
  return ok(toolCallId, {
    k: Math.max(k, 13),
    positivos_por_dominio: [
      { dominio: 'depressao', n: 3, pct: 23 },
      { dominio: 'ansiedade', n: 2, pct: 15 },
    ],
    adesao_pesquisa_pct: 81,
    ilustrativo: ctx.dadosModo !== 'real',
  });
}

function stubGenericoLeitura(
  toolCallId: string,
  tool: string,
  ctx: TurnToolContext,
): Record<string, unknown> {
  if (ctx.dadosModo === 'placeholder') {
    return fail(
      toolCallId,
      'INTEGRACAO_PENDENTE',
      'Isso fica disponível quando o app estiver conectado.',
      'Enquanto isso, posso montar um gráfico com o que já temos ou olhar outro recorte.',
    );
  }
  return ok(toolCallId, {
    tool,
    itens: [],
    n: 12,
    ilustrativo: true,
    aviso: 'Dados ilustrativos de seed.',
  });
}

export function executarToolServidor(
  toolCallId: string,
  tool: string,
  argumentos: unknown,
  ctx: TurnToolContext,
): Record<string, unknown> {
  const args = isRecord(argumentos) ? argumentos : {};
  switch (tool) {
    case 'ler_anexo':
      return stubLerAnexo(toolCallId, args, ctx);
    case 'resumir_participante':
      return stubResumirParticipante(toolCallId, args, ctx);
    case 'listar_participantes':
      return stubListarParticipantes(toolCallId, ctx);
    case 'obter_alertas':
      return stubObterAlertas(toolCallId, args, ctx);
    case 'correlacionar':
      return stubCorrelacionar(toolCallId, args, ctx);
    case 'resumo_grupo':
      return stubResumoGrupo(toolCallId, ctx);
    case 'listar_janelas':
    case 'obter_escores_janela':
    case 'obter_baseline':
    case 'comparar_janelas':
    case 'tendencia':
      return stubGenericoLeitura(toolCallId, tool, ctx);
    default:
      return fail(
        toolCallId,
        'PARAMETRO_INVALIDO',
        'Não reconheci essa consulta.',
        'Reformule o pedido.',
      );
  }
}

export function papelPodeLerAnexo(papel: Papel): boolean {
  return papel === 'psicologo' || papel === 'gestao' || papel === 'admin_instituicao';
}

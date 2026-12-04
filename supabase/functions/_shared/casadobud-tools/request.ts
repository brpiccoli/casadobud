import type { AnexoReferencia, ChatRequestBody, ContextoTela, HistoricoItem } from './types.ts';

export const MAX_ANEXOS = 4;

export const MAX_ANEXO_BYTES = 10 * 1024 * 1024;

export const MIMES_ANEXO_PERMITIDOS: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
];

export const MAX_RODADAS_TURNO = 4;

export const MAX_TOOL_CALLS_TURNO = 10;

export const MAX_PARALELAS_LEITURA = 5;

export const MAX_ACOES_CLINICAS_TURNO = 1;

export const TEMPO_TURNO_S = 30;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CAMPOS_TEXTO_LIVRE = new Set(['pedido', 'nota', 'pedido_texto', 'contexto_outro', 'titulo']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isUuid(value: unknown): value is string {
  return isString(value) && UUID_PATTERN.test(value);
}

function parseHistorico(raw: unknown): HistoricoItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: HistoricoItem[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) return null;
    if ((entry.tipo === 'user' || entry.tipo === 'bud') && isString(entry.texto)) {
      items.push({ tipo: entry.tipo, texto: entry.texto });
      continue;
    }
    if (entry.tipo === 'tool_call' && isString(entry.id) && isString(entry.nome)) {
      items.push({
        tipo: 'tool_call',
        id: entry.id,
        nome: entry.nome,
        argumentos: entry.argumentos,
      });
      continue;
    }
    if (entry.tipo === 'tool_result' && isString(entry.id)) {
      items.push({ tipo: 'tool_result', id: entry.id, resultado: entry.resultado });
      continue;
    }
    return null;
  }
  return items;
}

function parseAnexos(raw: unknown): AnexoReferencia[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_ANEXOS) return null;
  const anexos: AnexoReferencia[] = [];
  for (const entry of raw) {
    if (
      !isRecord(entry) ||
      !isString(entry.id) ||
      !isString(entry.nome) ||
      !isString(entry.mime) ||
      !isString(entry.storage_path) ||
      !MIMES_ANEXO_PERMITIDOS.includes(entry.mime)
    ) {
      return null;
    }
    anexos.push({
      id: entry.id,
      nome: entry.nome,
      mime: entry.mime,
      storage_path: entry.storage_path,
    });
  }
  return anexos;
}

function parseContexto(raw: unknown): ContextoTela | null {
  if (!isRecord(raw) || !isString(raw.tela)) return null;
  const roster = Array.isArray(raw.roster)
    ? raw.roster.flatMap((item) =>
        isRecord(item) && isString(item.id) && isString(item.nome) && isString(item.categoria)
          ? [{ id: item.id, nome: item.nome, categoria: item.categoria }]
          : [],
      )
    : [];
  const checkins = Array.isArray(raw.checkins)
    ? raw.checkins.flatMap((item) =>
        isRecord(item) && isString(item.modelo_id) && isString(item.nome)
          ? [
              {
                modelo_id: item.modelo_id,
                nome: item.nome,
                itens: Array.isArray(item.itens)
                  ? item.itens.flatMap((entry) =>
                      isRecord(entry) && isString(entry.id) && isString(entry.rotulo)
                        ? [{ id: entry.id, rotulo: entry.rotulo }]
                        : [],
                    )
                  : [],
              },
            ]
          : [],
      )
    : [];
  const foco = isRecord(raw.rascunho_em_foco) ? raw.rascunho_em_foco : null;
  const periodo = isRecord(raw.periodo_global) ? raw.periodo_global : null;
  const dadosModo =
    raw.dados_modo === 'seed' || raw.dados_modo === 'real' ? raw.dados_modo : 'placeholder';

  return {
    tela: raw.tela as ContextoTela['tela'],
    participante_em_foco: isString(raw.participante_em_foco) ? raw.participante_em_foco : null,
    grupo_ids_selecionados: Array.isArray(raw.grupo_ids_selecionados)
      ? raw.grupo_ids_selecionados.filter(isString)
      : [],
    rascunho_em_foco:
      foco && isString(foco.rascunho_id) && typeof foco.versao === 'number'
        ? {
            rascunho_id: foco.rascunho_id,
            versao: foco.versao,
            titulo: isString(foco.titulo) ? foco.titulo : '',
          }
        : null,
    periodo_global: periodo && isString(periodo.preset) ? { preset: periodo.preset } : null,
    dados_modo: dadosModo,
    categorias_permitidas: Array.isArray(raw.categorias_permitidas)
      ? raw.categorias_permitidas.filter(isString)
      : [],
    roster,
    checkins,
  };
}

export function parseChatRequest(raw: unknown): ChatRequestBody | null {
  if (!isRecord(raw)) return null;
  const historico = parseHistorico(raw.historico);
  const anexos = parseAnexos(raw.anexos ?? []);
  const contexto = parseContexto(raw.contexto_tela);
  if (!historico || !anexos || !contexto) return null;
  if (!isString(raw.cliente_turno_id) || raw.cliente_turno_id.length === 0) return null;
  if (!isString(raw.mensagem)) return null;

  const acao = raw.acao === 'auditar' ? 'auditar' : 'turno';
  const rodada = typeof raw.rodada === 'number' && raw.rodada >= 1 ? Math.floor(raw.rodada) : 1;
  const origem = raw.origem === 'builder' || contexto.tela === 'builder' ? 'builder' : 'chat';

  return {
    acao,
    conversa_id: isUuid(raw.conversa_id) ? raw.conversa_id : null,
    cliente_turno_id: raw.cliente_turno_id,
    rodada,
    mensagem: raw.mensagem,
    modo: raw.modo === 'ditado' ? 'ditado' : 'texto',
    origem,
    contexto_tela: contexto,
    historico,
    anexos,
  };
}

export function itensDoTurno(historico: HistoricoItem[]): HistoricoItem[] {
  const lastUserIndex = historico.findLastIndex((item) => item.tipo === 'user');
  return lastUserIndex === -1 ? [] : historico.slice(lastUserIndex + 1);
}

export function contarToolCallsDoTurno(historico: HistoricoItem[]): number {
  return itensDoTurno(historico).filter((item) => item.tipo === 'tool_call').length;
}

export function limiteDoTurnoAtingido(rodada: number, historico: HistoricoItem[]): boolean {
  return rodada > MAX_RODADAS_TURNO || contarToolCallsDoTurno(historico) >= MAX_TOOL_CALLS_TURNO;
}

export function nomesToolCallsDoTurno(historico: HistoricoItem[]): string[] {
  return itensDoTurno(historico)
    .filter((item): item is Extract<HistoricoItem, { tipo: 'tool_call' }> => item.tipo === 'tool_call')
    .map((item) => item.nome);
}

export function contarAcoesClinicasDoTurno(
  historico: HistoricoItem[],
  acoesClinicas: ReadonlySet<string>,
): number {
  return nomesToolCallsDoTurno(historico).filter((nome) => acoesClinicas.has(nome)).length;
}

export function redigirArgumentos(argumentos: unknown): unknown {
  if (Array.isArray(argumentos)) return argumentos.map(redigirArgumentos);
  if (!isRecord(argumentos)) return argumentos;
  return Object.fromEntries(
    Object.entries(argumentos).map(([chave, valor]) => [
      chave,
      CAMPOS_TEXTO_LIVRE.has(chave) && isString(valor)
        ? `[redigido:${valor.length}]`
        : redigirArgumentos(valor),
    ]),
  );
}

export interface ToolCallAuditavel {
  callId: string;
  tool: string;
  argumentos: unknown;
  resultado: unknown;
  codigo: string;
}

export function codigoDoResultado(resultado: unknown): string {
  if (!isRecord(resultado) || resultado.ok !== false) return 'OK';
  const erro = resultado.erro;
  return isRecord(erro) && isString(erro.codigo) ? erro.codigo : 'ERRO';
}

export function coletarToolCallsAuditaveis(historico: HistoricoItem[]): ToolCallAuditavel[] {
  const turno = itensDoTurno(historico);
  return turno.flatMap((item) => {
    if (item.tipo !== 'tool_call') return [];
    const resultado = turno.find(
      (candidate) => candidate.tipo === 'tool_result' && candidate.id === item.id,
    );
    if (!resultado || resultado.tipo !== 'tool_result') return [];
    return [
      {
        callId: item.id,
        tool: item.nome,
        argumentos: redigirArgumentos(item.argumentos),
        resultado: resultado.resultado,
        codigo: codigoDoResultado(resultado.resultado),
      },
    ];
  });
}

export const GPT_41_PRECO_USD_POR_MILHAO = { entrada: 2, saida: 8 } as const;

export function calcularCustoUsd(tokensIn: number, tokensOut: number): number {
  const custo =
    (tokensIn * GPT_41_PRECO_USD_POR_MILHAO.entrada +
      tokensOut * GPT_41_PRECO_USD_POR_MILHAO.saida) /
    1_000_000;
  return Math.round(custo * 1_000_000) / 1_000_000;
}

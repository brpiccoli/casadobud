/**
 * Persistência de ler_anexo em casadobud.anexo_extracao (sobrevive a cold start).
 */

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import type { AnexoExtracaoCache } from './execute.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function parseExtracao(row: Record<string, unknown>): AnexoExtracaoCache | null {
  const anexoId = asString(row.anexo_id);
  const tipo = row.tipo === 'pdf' || row.tipo === 'imagem' ? row.tipo : null;
  const resumo = asString(row.resumo);
  if (!anexoId || !tipo || !resumo) return null;

  const periodo = isRecord(row.periodo_coberto) ? row.periodo_coberto : null;
  return {
    anexo_id: anexoId,
    tipo,
    resumo,
    periodo_coberto: periodo
      ? { de: asString(periodo.de), ate: asString(periodo.ate) }
      : null,
    series: Array.isArray(row.series) ? (row.series as AnexoExtracaoCache['series']) : [],
    nomes_nao_ligados: Array.isArray(row.nomes_nao_ligados)
      ? row.nomes_nao_ligados.filter((item): item is string => typeof item === 'string')
      : [],
    usos_sugeridos: Array.isArray(row.usos_sugeridos)
      ? row.usos_sugeridos.filter((item): item is string => typeof item === 'string')
      : [],
    avisos: Array.isArray(row.avisos)
      ? row.avisos.filter((item): item is string => typeof item === 'string')
      : [],
    objetivo_registrado: asString(row.objetivo_registrado),
  };
}

/** Carrega o cache da conversa do banco para o Map em memória. */
export async function carregarAnexoExtracoes(
  supabase: SupabaseClient,
  conversaId: string,
  destino: Map<string, AnexoExtracaoCache>,
): Promise<void> {
  const { data, error } = await supabase
    .schema('casadobud')
    .from('anexo_extracao')
    .select(
      'anexo_id, tipo, resumo, periodo_coberto, series, nomes_nao_ligados, usos_sugeridos, avisos, objetivo_registrado',
    )
    .eq('conversa_id', conversaId);

  if (error) {
    console.error('casadobud-chat: falha ao ler anexo_extracao', error.message);
    return;
  }

  for (const row of data ?? []) {
    if (!isRecord(row)) continue;
    const parsed = parseExtracao(row);
    if (parsed) destino.set(parsed.anexo_id, parsed);
  }
}

/** Grava/atualiza uma extração (upsert por conversa_id + anexo_id). */
export async function persistirAnexoExtracao(
  supabase: SupabaseClient,
  conversaId: string,
  membroId: string,
  extracao: AnexoExtracaoCache,
): Promise<void> {
  const { error } = await supabase.schema('casadobud').from('anexo_extracao').upsert(
    {
      conversa_id: conversaId,
      anexo_id: extracao.anexo_id,
      membro_id: membroId,
      tipo: extracao.tipo,
      resumo: extracao.resumo,
      periodo_coberto: extracao.periodo_coberto,
      series: extracao.series,
      nomes_nao_ligados: extracao.nomes_nao_ligados,
      usos_sugeridos: extracao.usos_sugeridos,
      avisos: extracao.avisos,
      objetivo_registrado: extracao.objetivo_registrado,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: 'conversa_id,anexo_id' },
  );

  if (error) {
    console.error('casadobud-chat: falha ao gravar anexo_extracao', error.message);
  }
}

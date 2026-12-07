/** Rótulos leigos do catálogo 2.1 (espelho de catalogo_2_1_meta). */
const TOOL_ROTULOS: Record<string, string> = {
  listar_participantes: 'Buscando as pessoas do grupo',
  listar_janelas: 'Buscando as coletas',
  obter_serie: 'Buscando no companion',
  obter_escores_janela: 'Buscando o resultado da coleta',
  obter_alertas: 'Buscando os alertas',
  obter_baseline: 'Calculando a linha de base',
  comparar_janelas: 'Comparando as coletas',
  tendencia: 'Olhando a tendência',
  correlacionar: 'Cruzando as métricas',
  resumo_grupo: 'Resumindo o grupo',
  montar_grafico: 'Montando o gráfico',
  ajustar_grafico: 'Ajustando o gráfico',
  salvar_no_dashboard: 'Salvando no dashboard',
  descartar: 'Descartando o rascunho',
  prescrever_checkin: 'Preparando o check-in',
  registrar_intervencao: 'Preparando o registro da intervenção',
  explicar_recusa: 'Conferindo as regras',
  ler_anexo: 'Lendo o anexo',
  // aliases legado / motor local
  consultar_metricas: 'Buscando no companion',
  criar_grafico: 'Montando o gráfico',
  salvar_grafico: 'Salvando no dashboard',
  descartar_grafico: 'Descartando o rascunho',
};

export function toolRotuloLeigo(toolName: string): string {
  return TOOL_ROTULOS[toolName] ?? 'Conferindo as regras';
}

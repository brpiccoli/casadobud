import { CLUBE_DEMO_ALERTAS, sortAlertas } from '@/features/alerts/alerts.mocks';

import { DEFAULT_CHART_LAYOUTS } from './charts.constants';
import type { DashboardChart, DashboardSeedContext } from './charts.types';

const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const DAY_LABELS_SHORT = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

function withMeta(chart: DashboardChart, periodLabel = 'Últimos 30 dias'): DashboardChart {
  return {
    ...chart,
    origin: chart.origin === 'custom' ? 'custom' : 'padrao',
    usaPeriodoGlobal: chart.usaPeriodoGlobal ?? true,
    status: chart.status ?? 'ok',
    footerMeta: chart.footerMeta ?? {
      n: chart.kind === 'kpi' ? undefined : 48,
      period: periodLabel,
    },
  };
}

/** Dashboard padrão Clube · Figma 99:5 + seed Clube Demo (23 atletas). */
function clubePsicologo(): DashboardChart[] {
  const alertItems = sortAlertas(CLUBE_DEMO_ALERTAS).map((alerta) => ({
    id: alerta.id,
    participanteId: alerta.participanteId || undefined,
    titulo: alerta.nome,
    detalhe: alerta.origemLabel,
    nivel: alerta.nivel,
    slaLabel: alerta.slaLabel,
    actionLabel: (alerta.participanteId ? 'abrir' : 'ver') as 'abrir' | 'ver',
  }));

  return [
    withMeta({
      id: 'fila_alertas',
      presetId: 'fila_alertas',
      kind: 'alert_queue',
      origin: 'padrao',
      title: 'Fila de alertas',
      footer: `Ordenado por severidade e recência · ${alertItems.length} abertos`,
      layout: DEFAULT_CHART_LAYOUTS.fila_alertas,
      items: alertItems,
      footerMeta: undefined,
    }),
    withMeta({
      id: 'compliance_janela',
      presetId: 'compliance_janela',
      kind: 'compliance',
      origin: 'padrao',
      title: 'Compliance da janela',
      footer: 'Janela de meio · 16 de 23 atletas concluíram',
      layout: DEFAULT_CHART_LAYOUTS.compliance_janela,
      percentage: 70,
      pendentesLabel: 'Pendentes · 4',
      pendentes: [
        {
          id: 'p1',
          nome: 'Lucas P.',
          atrasoLabel: '6 dias de atraso',
          participanteId: 'atl-s17-04',
        },
        { id: 'p2', nome: 'Thiago R.', atrasoLabel: '4 dias', participanteId: 'atl-s17-05' },
        { id: 'p3', nome: 'Caio F.', atrasoLabel: '2 dias', participanteId: 'atl-s17-06' },
        { id: 'p4', nome: 'Vitor A.', atrasoLabel: '1 dia', participanteId: 'atl-s17-07' },
      ],
      janelaAviso: 'Janela fecha em 5 dias',
      footerMeta: undefined,
    }),
    withMeta({
      id: 'engajamento_clube',
      presetId: 'engajamento_clube',
      kind: 'engagement',
      origin: 'padrao',
      title: 'Engajamento',
      footer: 'Atualizado há 2 horas · dados do companion',
      layout: DEFAULT_CHART_LAYOUTS.engajamento_clube,
      checkinPct: 82,
      checkinCaption: 'adesão aos check-ins · 7 dias',
      checkinTrend: 'up',
      pesquisaPct: 70,
      pesquisaCaption: 'pesquisas da janela concluídas',
      sparkline: [42, 48, 44, 52, 58, 55, 62, 68],
      sparklineCaption: 'Uso das 4 atividades · 8 semanas',
      footerMeta: undefined,
    }),
    withMeta({
      id: 'retrato_grupo',
      presetId: 'retrato_grupo',
      kind: 'retrato',
      origin: 'padrao',
      title: 'Retrato clínico do elenco',
      footer: 'Positivos por domínio · última janela · vs. anterior',
      layout: DEFAULT_CHART_LAYOUTS.retrato_grupo,
      domains: [
        { id: 'ansiedade', label: 'Ansiedade', count: 4, pct: 13, trend: 'up' },
        { id: 'depressao', label: 'Depressão', count: 3, pct: 10, trend: 'flat' },
        { id: 'alcool', label: 'Álcool', count: 5, pct: 17, trend: 'up' },
        { id: 'sono', label: 'Sono', count: 6, pct: 20, trend: 'down' },
        {
          id: 'alimentacao',
          label: 'Alimentação',
          count: 2,
          pct: 7,
          trend: 'flat',
          suppressed: true,
        },
        { id: 'tept', label: 'TEPT (P2)', count: 2, pct: 7, trend: 'up', suppressed: true },
      ],
      footerMeta: undefined,
    }),
    withMeta({
      id: 'semaforo_bemestar',
      presetId: 'semaforo_bemestar',
      kind: 'semaforo',
      origin: 'padrao',
      title: 'Semáforo de bem-estar',
      footer: 'Cada linha é o atleta vs. a própria linha de base · 3 com prescrição',
      layout: DEFAULT_CHART_LAYOUTS.semaforo_bemestar,
      dayLabels: DAY_LABELS_SHORT,
      rows: [
        {
          id: 'row-rafael',
          nome: 'Rafael M.',
          participanteId: 'atl-s17-03',
          cells: ['amber', 'amber', 'red', 'red', 'red', 'red', 'red'],
          tag: 'em queda',
        },
        {
          id: 'row-lucas',
          nome: 'Lucas P.',
          participanteId: 'atl-s17-04',
          cells: ['none', 'none', 'none', 'gray', 'none', 'none', 'none'],
        },
        {
          id: 'row-thiago',
          nome: 'Thiago R.',
          participanteId: 'atl-s17-05',
          cells: ['none', 'none', 'none', 'none', 'none', 'none', 'none'],
        },
      ],
      prescribeLabel: 'Prescrever check-in',
      footerMeta: undefined,
    }),
  ];
}

/** Dashboard padrão Instituição · Figma 147:3 (Pesquisa de saúde). */
function instituicaoPsicologo(): DashboardChart[] {
  return [
    withMeta({
      id: 'fila_alertas',
      presetId: 'fila_alertas',
      kind: 'alert_queue',
      origin: 'padrao',
      title: 'Fila de alertas',
      footer: 'Ordenado por severidade e recência · 2 abertos',
      layout: { x: 0, y: 0, w: 5, h: 2 },
      items: [
        {
          id: 'inst-alerta-1',
          participanteId: 'part-01',
          titulo: 'Ana C.',
          detalhe: 'item de segurança',
          nivel: 'vermelho',
          slaLabel: 'há 40 min',
          actionLabel: 'abrir',
        },
        {
          id: 'inst-alerta-2',
          participanteId: 'part-02',
          titulo: 'Bruno M.',
          detalhe: 'WHODAS elevado',
          nivel: 'ambar',
          slaLabel: 'ontem',
          actionLabel: 'abrir',
        },
      ],
      footerMeta: undefined,
    }),
    withMeta({
      id: 'saude_grupo_30d',
      presetId: 'saude_grupo_30d',
      kind: 'engagement',
      origin: 'padrao',
      title: 'Saúde do grupo',
      footer: 'Últimos 30 dias · dados agregados do grupo',
      layout: { x: 5, y: 0, w: 4, h: 2 },
      checkinPct: 74,
      checkinCaption: 'bem-estar agregado · 30 dias',
      checkinTrend: 'up',
      pesquisaPct: 61,
      pesquisaCaption: 'adesão à pesquisa do mês',
      sparkline: [50, 54, 52, 58, 61, 60, 64],
      footerMeta: undefined,
    }),
    withMeta({
      id: 'adesao_pesquisa_saude',
      presetId: 'adesao_pesquisa_saude',
      kind: 'compliance',
      origin: 'padrao',
      title: 'Adesão à pesquisa',
      footer: 'Ciclo atual · 38 de 62 participantes',
      layout: { x: 9, y: 0, w: 3, h: 2 },
      percentage: 61,
      pendentesLabel: 'Pendentes · 3',
      pendentes: [
        { id: 'ip1', nome: 'Carla S.', atrasoLabel: '5 dias', participanteId: 'part-03' },
        { id: 'ip2', nome: 'Diego R.', atrasoLabel: '3 dias', participanteId: 'part-04' },
        { id: 'ip3', nome: 'Elena T.', atrasoLabel: '1 dia', participanteId: 'part-05' },
      ],
      janelaAviso: 'Pesquisa fecha em 4 dias',
      footerMeta: undefined,
    }),
    withMeta({
      id: 'qv_dimensoes',
      presetId: 'qv_dimensoes',
      kind: 'retrato',
      origin: 'padrao',
      title: 'QV · dimensões',
      footer: 'Positivos por domínio · ciclo atual vs. anterior',
      layout: { x: 0, y: 2, w: 4, h: 2 },
      domains: [
        { id: 'fis', label: 'Físico', count: 8, pct: 21, trend: 'up' },
        { id: 'psi', label: 'Psicológico', count: 6, pct: 16, trend: 'flat' },
        { id: 'soc', label: 'Social', count: 5, pct: 13, trend: 'down' },
        { id: 'amb', label: 'Ambiente', count: 4, pct: 10, trend: 'flat' },
        { id: 'trab', label: 'Trabalho', count: 3, pct: 8, trend: 'up', suppressed: true },
      ],
      footerMeta: undefined,
    }),
    withMeta({
      id: 'uso_bud',
      presetId: 'uso_bud',
      kind: 'area',
      origin: 'padrao',
      title: 'Uso do Bud',
      footer: '',
      layout: { x: 4, y: 2, w: 4, h: 2 },
      points: [22, 28, 35, 31, 40, 44, 38].map((value, index) => ({
        label: WEEKDAYS[index],
        value,
        k: 20,
      })),
    }),
    withMeta({
      id: 'impacto_trabalho_estudo',
      presetId: 'impacto_trabalho_estudo',
      kind: 'line',
      origin: 'padrao',
      title: 'Impacto no trabalho/estudo',
      footer: '',
      layout: { x: 8, y: 2, w: 4, h: 2 },
      points: [40, 42, 38, 45, 48, 46, 50].map((value, index) => ({
        label: `S${index + 1}`,
        value,
        comparison: value - 6,
        k: 15,
      })),
      status: 'K_ANONIMATO',
      footerMeta: {
        n: 9,
        period: 'Últimos 30 dias',
        notices: '3 pontos ocultos para proteger o anonimato',
        kHidden: 3,
      },
    }),
  ];
}

function gestaoDashboard(trilha: DashboardSeedContext['trilha']): DashboardChart[] {
  const base: DashboardChart[] = [
    withMeta({
      id: 'companion_ativo',
      presetId: 'companion_ativo',
      kind: 'kpi',
      origin: 'padrao',
      title: 'Companion ativo',
      footer: '',
      layout: DEFAULT_CHART_LAYOUTS.companion_ativo,
      value: '214',
      caption: '+12 vs semana anterior',
      trend: 'up',
      footerMeta: { n: 214, period: 'Últimos 30 dias', notices: 'somente agregados' },
    }),
    withMeta({
      id: 'uso_atividades',
      presetId: 'uso_atividades',
      kind: 'bar',
      origin: 'padrao',
      title: 'Uso de atividades',
      footer: '',
      layout: DEFAULT_CHART_LAYOUTS.uso_atividades,
      points: [48, 62, 36, 74, 57, 66, 50].map((value, index) => ({
        label: WEEKDAYS[index],
        value,
        k: value < 40 ? 4 : 22,
      })),
      highlightIndex: 3,
      footerMeta: {
        n: 180,
        period: 'Últimos 30 dias',
        notices: '1 ponto oculto para proteger o anonimato',
        kHidden: 1,
      },
    }),
    withMeta({
      id: 'uso_bud',
      presetId: 'uso_bud',
      kind: 'area',
      origin: 'padrao',
      title: 'Uso do Bud',
      footer: '',
      layout: DEFAULT_CHART_LAYOUTS.uso_bud,
      points: [30, 42, 50, 44, 34, 40, 58].map((value, index) => ({
        label: WEEKDAYS[index],
        value,
        k: 28,
      })),
    }),
  ];

  if (trilha !== 'clube') return base;

  return [
    ...base,
    withMeta({
      id: 'compliance_janela',
      presetId: 'compliance_janela',
      kind: 'donut',
      origin: 'padrao',
      title: 'Compliance da janela',
      footer: '',
      layout: { x: 0, y: 2, w: 4, h: 2 },
      percentage: 79,
      footerMeta: { n: 96, period: 'Últimos 30 dias', notices: 'sem lista de nomes' },
    }),
  ];
}

/** Dashboard padrão no primeiro acesso (Spec §6.4 / critério 7). */
export function buildDefaultDashboard(context: DashboardSeedContext): DashboardChart[] {
  if (context.papel === 'gestao' || context.papel === 'admin_instituicao') {
    return gestaoDashboard(context.trilha);
  }
  if (context.trilha === 'instituicao') return instituicaoPsicologo();
  return clubePsicologo();
}

/** @deprecated Prefer `buildDefaultDashboard` — mantido para testes de layout legados. */
export function buildDashboardChartsMock(): DashboardChart[] {
  return buildDefaultDashboard({ trilha: 'clube', papel: 'psicologo' });
}

/** Detalhe alfabético do Expandir (psicólogo). Gestão não recebe nomes. */
export function buildPointDetailMock(
  pointKey: string,
): import('./charts.types').ChartPointPerson[] {
  const people = [
    { id: 'atl-01', nome: 'Ana Beatriz Costa', valor: 72 },
    { id: 'atl-02', nome: 'Bruno Almeida', valor: 64 },
    { id: 'atl-03', nome: 'Camila Ferreira', valor: 58 },
    { id: 'atl-04', nome: 'Diego Santos', valor: 81 },
    { id: 'atl-05', nome: 'Elena Martins', valor: 69 },
  ];
  void pointKey;
  return [...people].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

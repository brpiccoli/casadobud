import { formatDeteccoesLabel, formatReabertoChip } from '@/features/scores';

import type { AlertaSeed, ParticipanteSeed } from './alerts.types';

/** Clube Demo · 23 atletas (aceite dashboard / seed Spec §8). */
export const CLUBE_DEMO_PARTICIPANTES: ParticipanteSeed[] = [
  { id: 'atl-s17-01', nome: 'João Silva', nomeCurto: 'João S.', categoria: 'Sub-17', posicao: 'Meia', checkinsCount: 28, prescricaoAtiva: true },
  { id: 'atl-s17-02', nome: 'Pedro Lima', nomeCurto: 'Pedro L.', categoria: 'Sub-17', posicao: 'Atacante', checkinsCount: 22, prescricaoAtiva: true },
  { id: 'atl-s17-03', nome: 'Rafael Mendes', nomeCurto: 'Rafael M.', categoria: 'Sub-17', posicao: 'Zagueiro', checkinsCount: 28, prescricaoAtiva: true },
  { id: 'atl-s17-04', nome: 'Lucas Pereira', nomeCurto: 'Lucas P.', categoria: 'Sub-17', posicao: 'Lateral', checkinsCount: 18, prescricaoAtiva: true },
  { id: 'atl-s17-05', nome: 'Thiago Rocha', nomeCurto: 'Thiago R.', categoria: 'Sub-17', posicao: 'Volante', checkinsCount: 20, prescricaoAtiva: true },
  { id: 'atl-s17-06', nome: 'Caio Fernandes', nomeCurto: 'Caio F.', categoria: 'Sub-17', posicao: 'Goleiro', checkinsCount: 15, prescricaoAtiva: false },
  { id: 'atl-s17-07', nome: 'Vitor Alves', nomeCurto: 'Vitor A.', categoria: 'Sub-17', posicao: 'Ponta', checkinsCount: 12, prescricaoAtiva: false },
  { id: 'atl-s17-08', nome: 'Bruno Costa', nomeCurto: 'Bruno C.', categoria: 'Sub-17', checkinsCount: 24, prescricaoAtiva: false },
  { id: 'atl-s17-09', nome: 'Diego Santos', nomeCurto: 'Diego S.', categoria: 'Sub-17', checkinsCount: 6, prescricaoAtiva: true },
  { id: 'atl-s17-10', nome: 'Felipe Nunes', nomeCurto: 'Felipe N.', categoria: 'Sub-17', checkinsCount: 21, prescricaoAtiva: false },
  { id: 'atl-s17-11', nome: 'Gustavo Dias', nomeCurto: 'Gustavo D.', categoria: 'Sub-17', checkinsCount: 19, prescricaoAtiva: false },
  { id: 'atl-s17-12', nome: 'Henrique Melo', nomeCurto: 'Henrique M.', categoria: 'Sub-17', checkinsCount: 17, prescricaoAtiva: false },
  { id: 'atl-s20-01', nome: 'Igor Barbosa', nomeCurto: 'Igor B.', categoria: 'Sub-20', checkinsCount: 14, prescricaoAtiva: false },
  { id: 'atl-s20-02', nome: 'Jonas Carvalho', nomeCurto: 'Jonas C.', categoria: 'Sub-20', checkinsCount: 16, prescricaoAtiva: false },
  { id: 'atl-s20-03', nome: 'Kaique Souza', nomeCurto: 'Kaique S.', categoria: 'Sub-20', checkinsCount: 11, prescricaoAtiva: false },
  { id: 'atl-s20-04', nome: 'Leandro Pinto', nomeCurto: 'Leandro P.', categoria: 'Sub-20', checkinsCount: 13, prescricaoAtiva: false },
  { id: 'atl-s20-05', nome: 'Mateus Ribeiro', nomeCurto: 'Mateus R.', categoria: 'Sub-20', checkinsCount: 10, prescricaoAtiva: false },
  { id: 'atl-s20-06', nome: 'Nicolas Freitas', nomeCurto: 'Nicolas F.', categoria: 'Sub-20', checkinsCount: 9, prescricaoAtiva: false },
  { id: 'atl-s20-07', nome: 'Otávio Gomes', nomeCurto: 'Otávio G.', categoria: 'Sub-20', checkinsCount: 8, prescricaoAtiva: false },
  { id: 'atl-s20-08', nome: 'Paulo Henrique', nomeCurto: 'Paulo H.', categoria: 'Sub-20', checkinsCount: 7, prescricaoAtiva: false },
  { id: 'atl-s20-09', nome: 'Renato Vieira', nomeCurto: 'Renato V.', categoria: 'Sub-20', checkinsCount: 5, prescricaoAtiva: false },
  { id: 'atl-s20-10', nome: 'Samuel Teixeira', nomeCurto: 'Samuel T.', categoria: 'Sub-20', checkinsCount: 4, prescricaoAtiva: false },
  { id: 'atl-s20-11', nome: 'Tiago Moreira', nomeCurto: 'Tiago M.', categoria: 'Sub-20', checkinsCount: 3, prescricaoAtiva: false },
];

/**
 * Fila seed alinhada ao Figma 230:2 (Scores e alertas · 04/12).
 * Ordenação: vermelho → âmbar → azul → cinza; SLA mais próximo primeiro.
 */
export const CLUBE_DEMO_ALERTAS: AlertaSeed[] = [
  {
    id: 'alerta-vermelho-rafael',
    participanteId: 'atl-s17-03',
    nome: 'Rafael M.',
    categoria: 'Sub-17',
    nivel: 'vermelho',
    origemLabel: 'Sinal de segurança na pesquisa Meio',
    slaLabel: 'há 12 min · reconhecer em 48 min',
    aberto: true,
    reaberturaN: 2,
    deteccoes: 1,
    motivoTexto: 'Sinal de segurança na pesquisa Meio · 04/12 · 09:12',
    encerramentoAnterior: {
      dataLabel: '20/11',
      forma: 'Intervenção presencial · encerrado',
    },
  },
  {
    id: 'alerta-vermelho-01',
    participanteId: 'atl-s17-01',
    nome: 'João S.',
    categoria: 'Sub-17',
    nivel: 'vermelho',
    origemLabel: 'Sinal de segurança na pesquisa',
    slaLabel: 'há 22 min',
    aberto: true,
    reaberturaN: 0,
    deteccoes: 1,
    motivoTexto: 'Sinal de segurança na pesquisa',
    encerramentoAnterior: null,
  },
  {
    id: 'alerta-ambar-pedro',
    participanteId: 'atl-s17-02',
    nome: 'Pedro L.',
    categoria: 'Sub-17',
    nivel: 'ambar',
    origemLabel: 'PHQ-9 14 · moderada · corte 10',
    slaLabel: 'avaliação até 06/12',
    aberto: true,
    reaberturaN: 0,
    deteccoes: 2,
    motivoTexto: 'PHQ-9 14 · moderada · corte 10 · janela Meio',
    encerramentoAnterior: null,
  },
  {
    id: 'alerta-azul-bruno',
    participanteId: 'atl-s17-08',
    nome: 'Bruno S.',
    categoria: 'Sub-17',
    nivel: 'azul',
    origemLabel: 'z −1,7 em 5 respostas seguidas',
    slaLabel: 'prazo 7 dias',
    aberto: true,
    reaberturaN: 0,
    deteccoes: 1,
    motivoTexto: 'Bem-estar abaixo da base: z −1,7 em 5 respostas seguidas · média da base 24,3',
    encerramentoAnterior: null,
  },
  {
    id: 'alerta-cinza-pesquisas',
    participanteId: '',
    nome: '3 atletas',
    categoria: 'Elenco',
    nivel: 'cinza',
    origemLabel: 'Pesquisa Meio vencida há 3 dias',
    slaLabel: 'informativo',
    aberto: true,
    reaberturaN: 0,
    deteccoes: 1,
    motivoTexto: 'Pesquisa Meio vencida há 3 dias',
    encerramentoAnterior: null,
  },
];

export const NIVEL_ORDER: Record<AlertaSeed['nivel'], number> = {
  vermelho_urgente: 0,
  vermelho: 1,
  ambar: 2,
  azul: 3,
  cinza: 4,
};

export function sortAlertas(alertas: AlertaSeed[]): AlertaSeed[] {
  return [...alertas].sort((a, b) => NIVEL_ORDER[a.nivel] - NIVEL_ORDER[b.nivel]);
}

export function toAlertQueueFields(alerta: AlertaSeed) {
  return {
    reabertoChip: formatReabertoChip(alerta.reaberturaN ?? 0),
    deteccoesLabel: formatDeteccoesLabel(alerta.deteccoes ?? 1),
    why: alerta.motivoTexto
      ? {
          motivoTexto: alerta.motivoTexto,
          encerramentoAnterior: alerta.encerramentoAnterior ?? null,
        }
      : null,
  };
}

import { fetchParticipanteById } from '@/features/alerts/alerts.service';
import type { ParticipanteSeed } from '@/features/alerts/alerts.types';

import type { AthleteClinicalSnapshot } from './athletes.types';

/** Mock até RPCs `obter_participante` / `obter_escores_janela` / `obter_baseline`. */
export async function fetchAthleteClinical(
  participanteId: string,
): Promise<AthleteClinicalSnapshot | null> {
  const participante = await fetchParticipanteById(participanteId);
  if (!participante) return null;
  return buildSnapshot(participante);
}

function buildSnapshot(participante: ParticipanteSeed): AthleteClinicalSnapshot {
  const baselineReady = participante.checkinsCount >= 10;
  return {
    participante,
    alertasAbertos: participante.id === 'atl-s17-01' ? 1 : participante.id === 'atl-s17-03' ? 1 : 0,
    prescricao: participante.prescricaoAtiva
      ? {
          cadencia: 'diario',
          diasRestantes: 18,
          adesaoPct: Math.min(100, Math.round((participante.checkinsCount / 28) * 100)),
        }
      : null,
    linhaTempo: [
      { id: 'j1', label: 'Pré-temporada', phq9: 8, gad7: 6, marco: null },
      { id: 'j2', label: 'Meio', phq9: 11, gad7: 9, marco: 'Lesão' },
    ],
    radar: [
      { dominio: 'Ansiedade', atual: 62, anterior: 48 },
      { dominio: 'Depressão', atual: 55, anterior: 40 },
      { dominio: 'Álcool', atual: 40, anterior: 35 },
      { dominio: 'Sono', atual: 70, anterior: 52 },
      { dominio: 'Alimentação', atual: 30, anterior: 28 },
      { dominio: 'TEPT', atual: 22, anterior: 18 },
      { dominio: 'Bem-estar', atual: 45, anterior: 58 },
    ],
    baseline: baselineReady
      ? {
          ready: true,
          checkinsCount: participante.checkinsCount,
          diasAbaixo: participante.id === 'atl-s17-03' ? 5 : 0,
          z: participante.id === 'atl-s17-03' ? -1.8 : -0.2,
          serie: [22, 24, 21, 20, 18, 17, 16, 18, 19, 17, 15, 14, 16, 15],
        }
      : {
          ready: false,
          checkinsCount: participante.checkinsCount,
          diasAbaixo: 0,
          z: 0,
          serie: [],
        },
    historico: [
      { id: 'h1', tipo: 'janela', titulo: 'Janela pré-temporada', detalhe: 'Concluída', quando: 'há 21 dias' },
      { id: 'h2', tipo: 'alerta', titulo: 'Alerta aberto', detalhe: 'Sem conteúdo clínico bruto', quando: 'recente' },
      { id: 'h3', tipo: 'rastreio', titulo: 'Rastreio ASRS-6', detalhe: 'Pendente', quando: 'há 3 dias' },
    ],
    passo3: null,
  };
}

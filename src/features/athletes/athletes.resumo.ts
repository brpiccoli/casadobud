import type { AlertaSeed } from '@/features/alerts/alerts.types';
import type { ResumoSemaforoNivel, ResumoSpec } from '@/features/resumo/resumo.types';

import type { AthleteBaseline, AthleteCheckinSeries, AthleteClinicalSnapshot } from './athletes.types';
import {
  checkinComposite,
  computeBaselineBand,
  formatClock,
  formatZ,
} from './athletes.utils';

const AUTHOR_FALLBACK = 'Bruno Perna';

/** Tradução fixa do z (card #36) — sem número técnico na frase. */
export function translateZPhrase(z: number): string {
  if (z >= -0.5) return 'dentro do normal dele';
  if (z >= -1) return 'um pouco abaixo';
  if (z >= -1.5) return 'abaixo';
  return 'bem abaixo do normal dele';
}

function zToSemaforo(z: number): ResumoSemaforoNivel {
  if (z >= -0.5) return 'verde';
  if (z >= -1) return 'amarelo';
  if (z >= -1.5) return 'laranja';
  return 'vermelho';
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatDateShort(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

function latestSurveyLabel(snapshot: AthleteClinicalSnapshot): string | null {
  const last = snapshot.linhaTempo[snapshot.linhaTempo.length - 1];
  if (!last) return null;
  // Rótulo humano da janela (ex.: "Fim · out") sem códigos técnicos.
  return last.label.replace(' · ', ' de ');
}

function checkinAdherencePhrase(
  prescricao: AthleteClinicalSnapshot['prescricao'],
  checkins: AthleteCheckinSeries[],
): { nivel: ResumoSemaforoNivel; frase: string } {
  const active = checkins.find((series) => series.status === 'ativo');
  if (active && active.total > 0) {
    const pct = active.respondidos / active.total;
    return {
      nivel: pct >= 0.7 ? 'verde' : pct >= 0.4 ? 'amarelo' : 'laranja',
      frase: `respondeu ${active.respondidos} de ${active.total}`,
    };
  }
  if (prescricao) {
    const nivel: ResumoSemaforoNivel =
      prescricao.adesaoPct >= 70 ? 'verde' : prescricao.adesaoPct >= 40 ? 'amarelo' : 'laranja';
    return { nivel, frase: `adesão ${prescricao.adesaoPct}%` };
  }
  return { nivel: 'cinza', frase: 'sem prescrição ativa' };
}

function sleepPhrase(radar: AthleteClinicalSnapshot['radar']): {
  nivel: ResumoSemaforoNivel;
  frase: string;
} {
  const sono = radar.find((point) => point.dominio.toLowerCase() === 'sono');
  if (!sono) return { nivel: 'cinza', frase: 'sem dado recente' };
  const delta = sono.atual - sono.anterior;
  if (sono.atual >= 65 || delta >= 10) {
    return { nivel: 'laranja', frase: 'abaixo do normal' };
  }
  if (sono.atual >= 45) return { nivel: 'amarelo', frase: 'um pouco abaixo' };
  return { nivel: 'verde', frase: 'dentro do normal' };
}

function attentionTopics(alertas: AlertaSeed[], radar: AthleteClinicalSnapshot['radar']) {
  const topics: { texto: string; nivel: ResumoSemaforoNivel | 'acento' }[] = [];

  for (const alerta of alertas) {
    if ((alerta.reaberturaN ?? 0) > 0) {
      const when =
        alerta.motivoTexto?.match(/(\d{2}\/\d{2})/)?.[1] ?? formatDateShort(new Date());
      topics.push({
        texto: `Alerta vermelho reaberto em ${when}, por sinal de segurança na pesquisa.`,
        nivel: 'vermelho',
      });
      continue;
    }
    if (alerta.nivel === 'vermelho' || alerta.nivel === 'vermelho_urgente') {
      topics.push({
        texto: 'Há um sinal de segurança em alerta aberto.',
        nivel: 'vermelho',
      });
    }
  }

  const drops = [...radar]
    .map((point) => ({ ...point, delta: point.atual - point.anterior }))
    .filter((point) => point.delta >= 8)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 2);
  if (drops.length >= 2) {
    topics.push({
      texto: `${drops[0]?.dominio} e ${drops[1]?.dominio.toLowerCase()} são os itens que mais subiram no radar.`,
      nivel: 'cinza',
    });
  } else if (drops[0]) {
    topics.push({
      texto: `${drops[0].dominio} é o domínio que mais subiu no radar.`,
      nivel: 'cinza',
    });
  }

  if (topics.length === 0) {
    topics.push({ texto: 'Nenhum alerta aberto no momento.', nivel: 'acento' });
  }

  return topics.slice(0, 3);
}

/**
 * Lesão só por check-in "Pós-lesão…" ou flag explícita — nunca pelo mês "ago" na janela.
 */
export function hasInjuryCue(snapshot: AthleteClinicalSnapshot): boolean {
  if (snapshot.baseline.injuryFlag === true) return true;
  return snapshot.checkins.some((series) => /p[oó]s[-\s]?les[aã]o/i.test(series.nome));
}

function conversationIdeas(snapshot: AthleteClinicalSnapshot): string[] {
  const ideas = [
    hasInjuryCue(snapshot)
      ? 'Como tem sido voltar a treinar depois da lesão?'
      : 'O que tem pesado mais no dia a dia nesta semana?',
    'O que tem atrapalhado o sono nesta semana?',
  ];
  return ideas;
}

function seriesPoints(baseline: AthleteBaseline, checkins: AthleteCheckinSeries[]): number[] {
  if (baseline.ready && baseline.serie.length > 0) return baseline.serie;
  const first = checkins[0];
  if (!first) return [];
  return checkinComposite(first);
}

export interface BuildAthleteResumoInput {
  snapshot: AthleteClinicalSnapshot;
  authorName?: string;
  now?: Date;
  version?: number;
}

/** Monta ResumoSpec a partir do seed clínico (mock de `resumir_participante`). */
export function buildAthleteResumo({
  snapshot,
  authorName = AUTHOR_FALLBACK,
  now = new Date(),
  version = 1,
}: BuildAthleteResumoInput): ResumoSpec {
  const { participante, baseline, alertasAbertos, radar, checkins, prescricao } = snapshot;
  const band = baseline.ready ? computeBaselineBand(baseline.serie, baseline.diasAbaixo) : null;
  const z = band?.z ?? 0;
  const bemEstarFrase = baseline.ready ? translateZPhrase(z) : 'ainda sem linha de base';
  const bemEstarNivel: ResumoSemaforoNivel = baseline.ready ? zToSemaforo(z) : 'cinza';
  const sleep = sleepPhrase(radar);
  const adherence = checkinAdherencePhrase(prescricao, checkins);
  const pontos = seriesPoints(baseline, checkins);
  const survey = latestSurveyLabel(snapshot);
  const fontes: string[] = [];
  if (survey) fontes.push(`a pesquisa de ${survey}`);
  if (baseline.checkinsCount > 0) fontes.push(`${baseline.checkinsCount} check-ins`);
  const fontesLabel = fontes.length > 0 ? fontes.join(' e ') : 'os dados disponíveis';

  const below = baseline.diasAbaixo;
  const injury = hasInjuryCue(snapshot);
  const fraseMudanca =
    below > 0 && injury
      ? `Desde a lesão de 12/ago, o bem-estar dele está abaixo do habitual há ${below} respostas seguidas.`
      : below > 0
        ? `O bem-estar dele está abaixo do habitual há ${below} respostas seguidas.`
        : 'O bem-estar segue dentro da faixa habitual dele.';

  return {
    titulo: `${participante.nomeCurto} em linguagem simples`,
    tag: 'Resumo do Bud',
    layout: 'atleta',
    blocos: [
      {
        tipo: 'semaforo',
        titulo: 'Como está agora',
        itens: [
          { nivel: bemEstarNivel, nome: 'Bem-estar', frase: bemEstarFrase },
          { nivel: sleep.nivel, nome: 'Sono', frase: sleep.frase },
          { nivel: adherence.nivel, nome: 'Check-ins', frase: adherence.frase },
        ],
      },
      {
        tipo: 'serie_mini',
        serie: {
          titulo: 'O que mudou',
          pontos: pontos.length > 0 ? pontos : [0],
          banda: band ? { min: band.inferior, max: band.superior } : undefined,
          frase: fraseMudanca,
          explicacao: band
            ? `Comparamos com o normal dele. Nesta leitura, z ${formatZ(z)} significa “${translateZPhrase(z)}”.`
            : 'A linha de base precisa de pelo menos 10 check-ins.',
        },
      },
      {
        tipo: 'topicos',
        titulo: 'Pontos de atenção',
        itens: attentionTopics(alertasAbertos, radar),
      },
      {
        tipo: 'topicos',
        titulo: 'Ideias para a conversa',
        itens: conversationIdeas(snapshot).map((texto) => ({ texto })),
      },
    ],
    rodape: `Gerado por ${authorName} em ${formatDateShort(now)} às ${formatClock(now)} · versão ${version} · usa ${fontesLabel}`,
  };
}

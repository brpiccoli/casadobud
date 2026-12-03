import { describe, expect, it } from 'vitest';

import { buildAthleteSeed } from './athletes.mocks';
import type { AthleteIntervention } from './athletes.types';
import {
  checkinComposite,
  computeBaselineBand,
  formatAlertCount,
  formatBaselineHighlight,
  formatInterventionTitle,
  interventionDetail,
  interventionDotTone,
  validateIntervention,
  type InterventionDraft,
} from './athletes.utils';

const NOW = new Date(2026, 11, 3, 12, 0);

const RAFAEL = {
  id: 'atl-s17-03',
  nome: 'Rafael Mendes',
  nomeCurto: 'Rafael M.',
  categoria: 'Sub-17' as const,
  posicao: 'Zagueiro',
  checkinsCount: 28,
  prescricaoAtiva: true,
};

function intervention(overrides: Partial<AthleteIntervention> = {}): AthleteIntervention {
  return {
    id: 'i1',
    tipo: 'telefone',
    quando: new Date(2026, 7, 12, 15, 0).toISOString(),
    nota: '',
    desfecho: 'sem_risco_atual',
    alertaFechado: null,
    passo3: null,
    ...overrides,
  };
}

function draft(overrides: Partial<InterventionDraft> = {}): InterventionDraft {
  return {
    tipo: 'presencial',
    quando: new Date(2026, 11, 3, 10, 40),
    nota: '',
    desfecho: 'seguro_com_plano',
    passo3: { eixos: {}, desfecho: null },
    ...overrides,
  };
}

describe('intervenções', () => {
  it('formata título com Hoje e data curta', () => {
    const today = intervention({
      tipo: 'presencial',
      quando: new Date(2026, 11, 3, 10, 40).toISOString(),
    });
    expect(formatInterventionTitle(today, NOW)).toBe('Hoje 10:40 · Presencial');
    expect(formatInterventionTitle(intervention(), NOW)).toBe('12 ago · Telefone');
  });

  it('descreve alerta fechado e avaliação do Passo 3', () => {
    expect(
      interventionDetail(intervention({ alertaFechado: { id: 'a1', nivel: 'vermelho' } })),
    ).toBe('fechou alerta vermelho');
    expect(
      interventionDetail(
        intervention({
          passo3: {
            eixos: {
              severidade: 'moderada',
              complexidade: 'baixa',
              incerteza: 'media',
              naoResposta: 'sem_tratamento_previo',
            },
            desfecho: 'tratar_aqui',
          },
        }),
      ),
    ).toBe('avaliação clínica: severidade moderada, desfecho Tratar aqui');
  });

  it('colore o marcador pelo alerta fechado ou pelo Passo 3', () => {
    expect(
      interventionDotTone(intervention({ alertaFechado: { id: 'a', nivel: 'vermelho' } })),
    ).toBe('red');
    expect(interventionDotTone(intervention())).toBe('gray');
  });

  it('pluraliza alertas abertos', () => {
    expect(formatAlertCount(1)).toBe('1 alerta aberto');
    expect(formatAlertCount(2)).toBe('2 alertas abertos');
  });
});

describe('validateIntervention', () => {
  it('exige desfecho', () => {
    expect(validateIntervention(draft({ desfecho: null }), NOW)).toContain('desfecho_obrigatorio');
    expect(validateIntervention(draft(), NOW)).toEqual([]);
  });

  it('limita a nota a 500 caracteres', () => {
    expect(validateIntervention(draft({ nota: 'a'.repeat(501) }), NOW)).toContain('nota_longa');
    expect(validateIntervention(draft({ nota: 'a'.repeat(500) }), NOW)).toEqual([]);
  });

  it('bloqueia data futura', () => {
    expect(validateIntervention(draft({ quando: new Date(2026, 11, 4, 9, 0) }), NOW)).toContain(
      'quando_futuro',
    );
  });

  it('Passo 3 preenchido pela metade exige os 4 eixos e o desfecho', () => {
    expect(
      validateIntervention(
        draft({ passo3: { eixos: { severidade: 'leve' }, desfecho: null } }),
        NOW,
      ),
    ).toContain('passo3_incompleto');
    expect(
      validateIntervention(
        draft({
          passo3: {
            eixos: {
              severidade: 'leve',
              complexidade: 'baixa',
              incerteza: 'baixa',
              naoResposta: 'sem_tratamento_previo',
            },
            desfecho: null,
          },
        }),
        NOW,
      ),
    ).toContain('passo3_incompleto');
    expect(
      validateIntervention(
        draft({
          passo3: {
            eixos: {
              severidade: 'leve',
              complexidade: 'baixa',
              incerteza: 'baixa',
              naoResposta: 'sem_tratamento_previo',
            },
            desfecho: 'tratar_aqui',
          },
        }),
        NOW,
      ),
    ).toEqual([]);
  });
});

describe('linha de base e check-ins', () => {
  it('seed do Rafael fica 6 dias abaixo da base com z ≈ −1,8', () => {
    const seed = buildAthleteSeed(RAFAEL, [], NOW);
    expect(seed.baseline.diasAbaixo).toBe(6);
    const band = computeBaselineBand(seed.baseline.serie, seed.baseline.diasAbaixo);
    expect(band?.z).toBe(-1.8);
    expect(formatBaselineHighlight(6, band?.z ?? 0)).toBe('6 dias abaixo da base · z −1,8');
  });

  it('atleta com poucos check-ins não tem linha de base', () => {
    const seed = buildAthleteSeed({ ...RAFAEL, id: 'atl-s17-09', checkinsCount: 6 }, [], NOW);
    expect(seed.baseline.ready).toBe(false);
    expect(seed.baseline.serie).toEqual([]);
  });

  it('seed não traz rastreio nem evento-gatilho', () => {
    const seed = buildAthleteSeed(RAFAEL, [], NOW);
    expect(JSON.stringify(seed)).not.toMatch(/rastreio|gatilho/i);
  });

  it('composto é a média dos itens por dia', () => {
    const seed = buildAthleteSeed(RAFAEL, [], NOW);
    const series = seed.checkins[0];
    expect(series).toBeDefined();
    if (!series) return;
    const composite = checkinComposite(series);
    expect(composite).toHaveLength(18);
    expect(composite[0]).toBe(4);
  });
});

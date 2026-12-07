import { getAuditoriaAcessoLog, resetVinculoRevogadoStore } from '@/features/integration';

import { buildAthleteSeed } from './athletes.mocks';
import { buildAthleteResumo, hasInjuryCue, translateZPhrase } from './athletes.resumo';
import { generateAthleteResumo, resetAthletesStore } from './athletes.service';
import type { AthleteClinicalSnapshot } from './athletes.types';

function rafaelSnapshot(): AthleteClinicalSnapshot {
  const participante = {
    id: 'atl-s17-03',
    nome: 'Rafael Mendes',
    nomeCurto: 'Rafael M.',
    categoria: 'Sub-17' as const,
    posicao: 'Zagueiro',
    checkinsCount: 28,
    prescricaoAtiva: true,
  };
  const alertas = [
    {
      id: 'alerta-vermelho-rafael',
      participanteId: 'atl-s17-03',
      nome: 'Rafael M.',
      categoria: 'Sub-17',
      nivel: 'vermelho' as const,
      origemLabel: 'Sinal de segurança na pesquisa Meio',
      slaLabel: 'há 12 min',
      aberto: true,
      reaberturaN: 2,
      motivoTexto: 'Sinal de segurança na pesquisa Meio · 04/12 · 09:12',
    },
  ];
  const seed = buildAthleteSeed(participante, alertas, new Date('2026-12-07T10:40:00'));
  return { ...seed, vinculoRevogadoEm: null, vinculoRevogado: null };
}

describe('athletes.resumo', () => {
  beforeEach(() => {
    resetAthletesStore();
    resetVinculoRevogadoStore();
  });

  it('traduz z para frases leigas fixas', () => {
    expect(translateZPhrase(-0.4)).toBe('dentro do normal dele');
    expect(translateZPhrase(-0.7)).toBe('um pouco abaixo');
    expect(translateZPhrase(-1.2)).toBe('abaixo');
    expect(translateZPhrase(-1.8)).toBe('bem abaixo do normal dele');
  });

  it('monta resumo sem item 9 e com as 4 partes', () => {
    const snapshot = rafaelSnapshot();
    const spec = buildAthleteResumo({ snapshot, now: new Date('2026-12-07T10:40:00') });
    const serialized = JSON.stringify(spec);

    expect(spec.layout).toBe('atleta');
    expect(spec.blocos.map((bloco) => bloco.tipo)).toEqual([
      'semaforo',
      'serie_mini',
      'topicos',
      'topicos',
    ]);
    expect(serialized).not.toMatch(/item\s*9|item9|phq9_item/i);
    expect(spec.rodape).toMatch(/Bruno Perna/);
    expect(spec.rodape).toMatch(/check-ins/);
  });

  it('não trata mês "ago" na janela como lesão; exige Pós-lesão ou flag', () => {
    const snapshot = rafaelSnapshot();
    expect(snapshot.linhaTempo.some((point) => /ago/i.test(point.label))).toBe(true);
    expect(hasInjuryCue(snapshot)).toBe(true);

    const withoutPosLesao: AthleteClinicalSnapshot = {
      ...snapshot,
      checkins: snapshot.checkins.map((series) => ({
        ...series,
        nome: 'Viagem · sub-17',
      })),
      baseline: { ...snapshot.baseline, injuryFlag: false },
    };
    expect(hasInjuryCue(withoutPosLesao)).toBe(false);

    const serie = buildAthleteResumo({ snapshot: withoutPosLesao }).blocos.find(
      (bloco) => bloco.tipo === 'serie_mini',
    );
    expect(serie && serie.tipo === 'serie_mini' ? serie.serie.frase : '').not.toMatch(
      /Desde a lesão/i,
    );

    expect(hasInjuryCue({ ...withoutPosLesao, baseline: { ...withoutPosLesao.baseline, injuryFlag: true } })).toBe(
      true,
    );
  });

  it('generateAthleteResumo grava acesso_individual', async () => {
    await generateAthleteResumo('atl-s17-03');
    const log = getAuditoriaAcessoLog();
    expect(log[0]?.acao).toBe('acesso_individual');
    expect(log[0]?.alvoTipo).toBe('participante');
    expect(log[0]?.alvoId).toBe('atl-s17-03');
    expect(log[0]?.payload).toMatchObject({ origem: 'resumo_participante', versao: 1 });
  });
});

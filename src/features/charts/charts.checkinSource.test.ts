import { describe, expect, it } from 'vitest';

import type { ParticipanteSeed } from '@/features/alerts/alerts.types';
import { buildTestSpec } from '@/features/bud/bud.testUtils';
import type { GraphSpec } from '@/features/bud/bud.types';
import type { CheckinChartSource } from '@/features/checkins/checkins.types';

import {
  checkinAlternative,
  checkinChartFooter,
  checkinMeasurePatch,
  checkinModelPatch,
  checkinPresetPatch,
  checkinSourceMeta,
  checkinSourcePatch,
  toggleCheckinAthlete,
} from './charts.checkinSource';

const STANDARD: CheckinChartSource = {
  modeloId: 'hooper',
  nome: 'Check-in de bem-estar',
  tipo: 'padrao',
  itens: [
    { id: 'sono', label: 'Sono' },
    { id: 'dor', label: 'Dor' },
  ],
  respostas: 10,
  temZAzul: true,
};

const CUSTOM: CheckinChartSource = {
  modeloId: 'pos-lesao',
  nome: 'Pós-lesão · joelho',
  tipo: 'personalizado',
  itens: [{ id: 'dor-joelho', label: 'Dor no joelho hoje' }],
  respostas: 4,
  temZAzul: false,
};

const ROSTER: ParticipanteSeed[] = [
  {
    id: 'a1',
    nome: 'Rafael Moreira',
    nomeCurto: 'Rafael M.',
    categoria: 'Sub-20',
    checkinsCount: 3,
    prescricaoAtiva: true,
  },
  {
    id: 'a2',
    nome: 'Caio Lima',
    nomeCurto: 'Caio L.',
    categoria: 'Sub-17',
    checkinsCount: 3,
    prescricaoAtiva: true,
  },
];

function checkinSpec(): GraphSpec {
  const base = buildTestSpec({ tipo: 'linha', fonte: 'metrica' });
  const patch = checkinSourcePatch(base, [STANDARD, CUSTOM], ROSTER);
  if (!patch) throw new Error('sem patch');
  return { ...base, ...patch } as GraphSpec;
}

describe('fonte check-in prescrito no construtor', () => {
  it('descreve cada check-in sem jargão', () => {
    expect(checkinSourceMeta(STANDARD)).toBe('padrão · 2 itens');
    expect(checkinSourceMeta(CUSTOM)).toBe('1 item · criado por você');
    expect(checkinAlternative([STANDARD, CUSTOM], 'pos-lesao')?.modeloId).toBe('hooper');
  });

  it('ao escolher a fonte começa pelo check-in criado pelo psicólogo e pelo primeiro atleta', () => {
    const spec = checkinSpec();

    expect(spec.fonte).toBe('checkin_prescrito');
    expect(spec.checkin).toMatchObject({
      modeloId: 'pos-lesao',
      medida: 'composto',
      alvo: { tipo: 'atletas', ids: ['a1'] },
      janela: 'prescricao',
    });
  });

  it('donut vira linha ao trocar para o check-in', () => {
    const patch = checkinSourcePatch(buildTestSpec({ tipo: 'donut' }), [STANDARD], ROSTER);

    expect(patch?.tipo).toBe('linha');
  });

  it('trocar de check-in volta para o composto e mantém quem e o período', () => {
    const spec = checkinSpec();
    const patch = checkinModelPatch(spec, STANDARD);

    expect(patch?.checkin).toMatchObject({
      modeloId: 'hooper',
      medida: 'composto',
      alvo: { tipo: 'atletas', ids: ['a1'] },
    });
  });

  it('escolher um item guarda o nome dele para título e eixo', () => {
    const patch = checkinMeasurePatch(checkinSpec(), CUSTOM, 'dor-joelho');

    expect(patch?.checkin?.medidaRotulo).toBe('Dor no joelho hoje');
  });

  it('nunca deixa a lista de atletas vazia', () => {
    const spec = checkinSpec();

    expect(toggleCheckinAthlete(spec, 'a1')).toBeNull();
    expect(toggleCheckinAthlete(spec, 'a2')).toEqual(['a1', 'a2']);
  });

  it('o preset alterna entre por atleta e por grupo', () => {
    const spec = checkinSpec();
    const group = checkinPresetPatch(spec, ROSTER, 'grupo');

    expect(group?.checkin?.alvo).toEqual({ tipo: 'categoria', categoria: 'Sub-20' });

    const back = checkinPresetPatch(
      { ...spec, checkin: group?.checkin } as GraphSpec,
      ROSTER,
      'atleta',
    );
    expect(back?.checkin?.alvo).toEqual({ tipo: 'atletas', ids: ['a1'] });
  });

  it('o rodapé conta as respostas do gráfico', () => {
    const spec = {
      ...checkinSpec(),
      series: [
        {
          id: 's',
          rotulo: 'Rafael M.',
          categoria: 'elenco_todo' as const,
          pontos: [{ rotulo: 'dia 1', valor: 3 }],
          resumo: { valor: 3, variacao: 0 },
        },
      ],
    };

    expect(checkinChartFooter(spec)).toBe('1 resposta · Composto');
  });
});

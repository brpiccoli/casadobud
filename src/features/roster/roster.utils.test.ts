import { buildRosterSeed } from './roster.mocks';
import type { RosterAthlete } from './roster.types';
import {
  buildFilterChips,
  buildRemoveAthleteCopy,
  categoryFilterId,
  filterRoster,
  findCategory,
  formatCheckin,
  formatLastUse,
  formatSelectedCount,
  formatSendSmhatCta,
  formatSmhatWindow,
  hasPendingSurvey,
  mergeCategories,
  normalizeCategoryName,
  resolveSmhatRecipients,
  rosterTitle,
} from './roster.utils';

const NOW = new Date('2026-12-03T12:00:00-03:00');

function athlete(overrides: Partial<RosterAthlete>): RosterAthlete {
  return {
    id: 'a1',
    nome: 'Caio F.',
    iniciais: 'CF',
    categoria: 'Sub-17',
    desde: '2026-05-10T12:00:00-03:00',
    ultimoUso: '2026-12-01T12:00:00-03:00',
    janela: null,
    checkin: null,
    ...overrides,
  };
}

describe('formatadores do elenco', () => {
  it('formata o último uso em linguagem natural', () => {
    expect(formatLastUse('2026-12-03T08:00:00-03:00', NOW)).toBe('hoje');
    expect(formatLastUse('2026-12-02T08:00:00-03:00', NOW)).toBe('ontem');
    expect(formatLastUse('2026-12-01T08:00:00-03:00', NOW)).toBe('há 2 dias');
    expect(formatLastUse(null, NOW)).toBe('nunca');
  });

  it('descreve a janela SMHAT2 e o check-in', () => {
    expect(formatSmhatWindow(null)).toEqual({ label: 'nunca enviada', state: null });
    expect(formatSmhatWindow({ nome: 'Meio', estado: 'pendente' })).toEqual({
      label: 'Meio · pendente',
      state: 'pendente',
    });
    expect(formatCheckin(null)).toBe('—');
    expect(formatCheckin({ cadencia: 'Diário', feitos: 6, total: 28 })).toBe('Diário · 6 de 28');
    expect(formatCheckin({ cadencia: 'Diário', feitos: 28, total: 28 })).toBe('Diário · ativo');
  });

  it('concorda singular e plural nos textos de ação', () => {
    expect(formatSelectedCount(1)).toBe('1 selecionado');
    expect(formatSelectedCount(3)).toBe('3 selecionados');
    expect(formatSendSmhatCta(1)).toBe('Enviar para 1 atleta');
    expect(formatSendSmhatCta(3)).toBe('Enviar para 3 atletas');
  });

  it('nomeia a área pelo vocabulário da trilha', () => {
    const t = (key: string, options?: { plural?: boolean; maiuscula?: boolean }) => {
      if (key === 'conjunto') return options?.maiuscula ? 'Elenco' : 'elenco';
      return options?.plural ? 'Participantes' : 'Participante';
    };
    expect(rosterTitle('clube', t)).toBe('Elenco');
    expect(rosterTitle('instituicao', t)).toBe('Participantes');
  });
});

describe('categorias', () => {
  it('normaliza o nome digitado', () => {
    expect(normalizeCategoryName('  Sub   14  ')).toBe('Sub 14');
    expect(normalizeCategoryName('x'.repeat(40))).toHaveLength(24);
  });

  it('une sugestões, categorias em uso e criadas sem duplicar', () => {
    const merged = mergeCategories(
      [athlete({ categoria: 'sub-17' }), athlete({ categoria: 'Base' })],
      ['Aspirantes'],
    );
    expect(merged).toEqual(['Sub-15', 'Sub-17', 'Sub-20', 'Profissional', 'Aspirantes', 'Base']);
  });

  it('acha categoria existente ignorando caixa e acento', () => {
    expect(findCategory(['Sub-17', 'Profissional'], 'profissional')).toBe('Profissional');
    expect(findCategory(['Sub-17'], 'Sub-20')).toBeNull();
  });
});

describe('filtros e busca', () => {
  const seed = buildRosterSeed(NOW);

  it('parte dos 23 atletas do demo, sem coluna de alertas', () => {
    expect(seed).toHaveLength(23);
    expect(Object.keys(seed[0])).not.toContain('alertas');
  });

  it('conta os chips de categoria, pouco uso, check-in e pesquisa pendente', () => {
    const chips = buildFilterChips(seed, NOW, {
      todasLabel: 'Todas as categorias',
      includeClubChips: true,
    });
    const byId = Object.fromEntries(chips.map((chip) => [chip.id, chip.count]));
    expect(byId.todas).toBe(23);
    expect(byId[categoryFilterId('Sub-17')]).toBe(12);
    expect(byId[categoryFilterId('Sub-20')]).toBe(11);
    expect(byId.checkin_ativo).toBe(seed.filter((item) => item.checkin).length);
    expect(byId.pesquisa_pendente).toBe(seed.filter(hasPendingSurvey).length);
  });

  it('esconde os chips do clube na instituição', () => {
    const ids = buildFilterChips(seed, NOW, {
      todasLabel: 'Todos os grupos',
      includeClubChips: false,
    }).map((chip) => chip.id);
    expect(ids).not.toContain('checkin_ativo');
    expect(ids).not.toContain('pesquisa_pendente');
  });

  it('filtra por categoria e busca sem acento, ordenando por nome', () => {
    const list = [
      athlete({ id: 'b', nome: 'Zeca', categoria: 'Sub-20' }),
      athlete({ id: 'a', nome: 'Álvaro', categoria: 'Sub-20' }),
      athlete({ id: 'c', nome: 'Caio', categoria: 'Sub-17' }),
    ];
    expect(filterRoster(list, categoryFilterId('Sub-20'), '', NOW).map((item) => item.id)).toEqual([
      'a',
      'b',
    ]);
    expect(filterRoster(list, 'todas', 'alvaro', NOW).map((item) => item.id)).toEqual(['a']);
  });

  it('marca quem está sem uso há 7 dias ou mais', () => {
    const list = [
      athlete({ id: 'recente', nome: 'Recente', ultimoUso: '2026-12-02T12:00:00-03:00' }),
      athlete({ id: 'parado', nome: 'Parado', ultimoUso: '2026-11-20T12:00:00-03:00' }),
      athlete({ id: 'nunca', nome: 'Nunca', ultimoUso: null }),
    ];
    expect(filterRoster(list, 'sem_uso', '', NOW).map((item) => item.id)).toEqual([
      'nunca',
      'parado',
    ]);
  });
});

describe('destinatários da pesquisa SMHAT2', () => {
  const list = [
    athlete({ id: 'a', categoria: 'Sub-17' }),
    athlete({ id: 'b', categoria: 'Sub-20' }),
    athlete({ id: 'c', categoria: 'Sub-17' }),
  ];

  it('resolve todo o elenco, uma categoria ou os selecionados', () => {
    expect(resolveSmhatRecipients({ tipo: 'todos' }, list, [])).toEqual(['a', 'b', 'c']);
    expect(resolveSmhatRecipients({ tipo: 'categoria', categoria: 'Sub-17' }, list, [])).toEqual([
      'a',
      'c',
    ]);
    expect(resolveSmhatRecipients({ tipo: 'selecionados' }, list, ['c', 'x'])).toEqual(['c']);
  });
});

describe('buildRemoveAthleteCopy', () => {
  it('usa o copy do Figma no elenco e adapta a instituição', () => {
    const club = buildRemoveAthleteCopy('Caio F.', {
      listNoun: 'elenco',
      institutionLabel: 'clube',
    });
    expect(club.title).toBe('Remover Caio F. do elenco?');
    expect(club.body).toContain('sem o Premium do clube');
    expect(club.body).toContain('somem da casadobud em 30 dias');
    expect(club.body).toContain('“vínculo encerrado”');
    expect(club.confirm).toBe('Remover');

    const inst = buildRemoveAthleteCopy('Ana', {
      listNoun: 'lista',
      institutionLabel: 'instituição',
    });
    expect(inst.title).toBe('Remover Ana da lista?');
    expect(inst.body).toContain('sem o Premium da instituição');
  });
});

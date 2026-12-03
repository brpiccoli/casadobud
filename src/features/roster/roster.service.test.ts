import {
  createRosterCategory,
  fetchRoster,
  removeFromRoster,
  resetRosterStore,
  restoreToRoster,
  sendSmhatSurvey,
  updateRosterCategory,
} from './roster.service';

describe('roster.service', () => {
  beforeEach(() => {
    resetRosterStore();
  });

  it('lista o elenco com as categorias sugeridas', async () => {
    const { athletes, categorias } = await fetchRoster();
    expect(athletes).toHaveLength(23);
    expect(categorias).toEqual(
      expect.arrayContaining(['Sub-15', 'Sub-17', 'Sub-20', 'Profissional']),
    );
  });

  it('cria uma categoria nova e a mantém disponível para o dashboard e o builder', async () => {
    const name = await createRosterCategory('  Sub 14 ');
    expect(name).toBe('Sub 14');
    const { categorias } = await fetchRoster();
    expect(categorias).toContain('Sub 14');
  });

  it('reaproveita a categoria existente em vez de duplicar', async () => {
    expect(await createRosterCategory('profissional')).toBe('Profissional');
  });

  it('troca a categoria dos atletas escolhidos', async () => {
    await updateRosterCategory({
      athleteIds: ['atl-s17-01', 'atl-s17-02'],
      categoria: 'Profissional',
    });
    const { athletes } = await fetchRoster();
    expect(athletes.filter((athlete) => athlete.categoria === 'Profissional')).toHaveLength(2);
  });

  it('remove e restaura atletas do elenco', async () => {
    const removed = await removeFromRoster(['atl-s17-01']);
    expect((await fetchRoster()).athletes).toHaveLength(22);
    await restoreToRoster(removed);
    expect((await fetchRoster()).athletes).toHaveLength(23);
  });

  it('envia a pesquisa só para os destinatários, num único lote', async () => {
    const result = await sendSmhatSurvey({
      athleteIds: ['atl-s17-01', 'atl-s17-02', 'atl-s17-03'],
      janelaNome: 'Fim',
      prazoDias: 7,
      lembrete: { modo: 'diario', maximo: 7 },
    });
    expect(result.enviados).toBe(3);
    const { athletes } = await fetchRoster();
    const pendentes = athletes.filter(
      (athlete) => athlete.janela?.nome === 'Fim' && athlete.janela.estado === 'pendente',
    );
    expect(pendentes.map((athlete) => athlete.id).sort()).toEqual([
      'atl-s17-01',
      'atl-s17-02',
      'atl-s17-03',
    ]);
  });
});

import {
  clearIngestLog,
  getIngestLog,
  mockParticipantSync,
  resetVinculoRevogadoStore,
} from '@/features/integration';

import {
  createRosterCategory,
  fetchRoster,
  removeFromRoster,
  resetRosterStore,
  restoreToRoster,
  revogarVinculo,
  sendSmhatSurvey,
  updateRosterCategory,
} from './roster.service';

describe('roster.service', () => {
  beforeEach(() => {
    resetRosterStore();
    resetVinculoRevogadoStore();
    clearIngestLog();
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

  it('revoga o vínculo pela casadobud e tira o atleta do elenco', async () => {
    const athlete = await revogarVinculo('atl-s17-01');
    expect(athlete.id).toBe('atl-s17-01');
    expect((await fetchRoster()).athletes.find((row) => row.id === 'atl-s17-01')).toBeUndefined();

    const sync = mockParticipantSync('atl-s17-01');
    expect(sync.vinculoAtivo).toBe(false);
    expect(sync.vinculoRevogado?.motivoFim).toBe('casadobud');
    expect(sync.vinculoRevogado?.premiumInstitucionalEncerrado).toBe(true);

    const log = getIngestLog().find((entry) => entry.eventType === 'vinculo.revogado');
    expect(log?.payload).toMatchObject({
      participanteId: 'atl-s17-01',
      motivoFim: 'casadobud',
    });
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

import { fromCanonicalCall, toCanonicalCall, toCanonicalResult } from './bud.toolMap';

const FLAT_QUERY = {
  metrica: 'humor',
  periodo: { tipo: 'ultimos_dias', dias: 7, inicio: null, fim: null },
  categoria: ['elenco_todo'],
  atletas: { modo: 'todos', ids: null },
  agrupamento: 'grupo',
};

describe('fromCanonicalCall', () => {
  it('montar_grafico vira criar_grafico com origem chat', () => {
    const call = fromCanonicalCall(
      'c1',
      'montar_grafico',
      { ...FLAT_QUERY, preset_id: 'semaforo_bemestar', titulo: null, tipo: 'barras' },
      null,
    );

    expect(call).toEqual({
      id: 'c1',
      nome: 'criar_grafico',
      argumentos: {
        spec: {
          metrica: 'humor',
          periodo: { tipo: 'ultimos_dias', dias: 7 },
          categoria: ['elenco_todo'],
          atletas: { modo: 'todos' },
          agrupamento: 'grupo',
          origem: 'chat',
          tipo: 'barras',
        },
      },
    });
  });

  it('ajustar_grafico descarta os campos nulos de mudancas', () => {
    const call = fromCanonicalCall(
      'c2',
      'ajustar_grafico',
      {
        rascunho_id: 'g1',
        versao_base: null,
        pedido_texto: null,
        mudancas: {
          titulo: null,
          tipo: 'linha',
          metrica: null,
          periodo: { tipo: 'ultimos_dias', dias: 30, inicio: null, fim: null },
          categoria: null,
          atletas: null,
          agrupamento: null,
        },
      },
      null,
    );

    expect(call).toEqual({
      id: 'c2',
      nome: 'ajustar_grafico',
      argumentos: {
        id: 'g1',
        patch: { tipo: 'linha', periodo: { tipo: 'ultimos_dias', dias: 30 } },
      },
    });
  });

  it('ferramenta fora do cliente vira ferramenta_indisponivel com o motivo', () => {
    const call = fromCanonicalCall('c3', 'obter_alertas', { niveis: null }, 'integracao_pendente');

    expect(call).toMatchObject({
      nome: 'ferramenta_indisponivel',
      argumentos: { ferramenta: 'obter_alertas', motivo: 'integracao_pendente' },
    });
  });

  it('argumentos quebrados não chegam ao executor', () => {
    const call = fromCanonicalCall('c4', 'montar_grafico', { tipo: 'barras' }, null);

    expect(call).toMatchObject({
      nome: 'ferramenta_indisponivel',
      argumentos: { motivo: 'parametro_invalido' },
    });
  });

  it('explicar_recusa só aceita regras conhecidas', () => {
    expect(
      fromCanonicalCall('c5', 'explicar_recusa', { pedido: 'x', regra_violada: 'ranking' }, null),
    ).toMatchObject({ nome: 'explicar_recusa', argumentos: { regra: 'ranking' } });
    expect(
      fromCanonicalCall('c6', 'explicar_recusa', { pedido: 'x', regra_violada: 'inventada' }, null),
    ).toMatchObject({ nome: 'ferramenta_indisponivel' });
  });
});

describe('toCanonicalCall', () => {
  it('é o inverso de montar_grafico para o histórico enviado ao modelo', () => {
    const canonical = toCanonicalCall({
      id: 'c1',
      nome: 'criar_grafico',
      argumentos: {
        spec: {
          origem: 'chat',
          tipo: 'barras',
          metrica: 'humor',
          periodo: { tipo: 'ultimos_dias', dias: 7 },
          categoria: ['elenco_todo'],
          atletas: { modo: 'todos' },
          agrupamento: 'grupo',
        },
      },
    });

    expect(canonical.nome).toBe('montar_grafico');
    expect(canonical.argumentos).toMatchObject({ ...FLAT_QUERY, tipo: 'barras', preset_id: null });
  });

  it('ferramenta_indisponivel volta ao nome original', () => {
    const canonical = toCanonicalCall({
      id: 'c2',
      nome: 'ferramenta_indisponivel',
      argumentos: {
        ferramenta: 'obter_alertas',
        motivo: 'integracao_pendente',
        argumentos: { a: 1 },
      },
    });

    expect(canonical).toEqual({ nome: 'obter_alertas', argumentos: { a: 1 } });
  });
});

describe('toCanonicalResult', () => {
  const resolver = {
    getVersion: (id: string, versao: number) =>
      id === 'g1' && versao === 1 ? { series: [{ id: 's' }], ilustrativo: true } : null,
  };

  it('devolve ao modelo a série do rascunho criado', () => {
    const result = toCanonicalResult(
      { ok: true, nome: 'criar_grafico', dados: { id: 'g1', versao: 1 } },
      resolver,
    );

    expect(result).toEqual({
      ok: true,
      dados: { rascunho_id: 'g1', versao: 1, series: [{ id: 's' }], ilustrativo: true },
    });
  });

  it('traduz códigos de erro internos para os da spec', () => {
    const result = toCanonicalResult(
      { ok: false, nome: 'criar_grafico', erro: 'sem_dados', mensagem: 'Sem dados' },
      resolver,
    );

    expect(result).toEqual({ ok: false, erro: { codigo: 'SEM_DADOS', mensagem: 'Sem dados' } });
  });
});

describe('eixos e fonte check-in prescrito', () => {
  const CHECKIN_ARGS = {
    ...FLAT_QUERY,
    preset_id: null,
    titulo: null,
    tipo: 'linha',
    eixo_x_rotulo: 'Dia da prescrição',
    eixo_y_rotulo: 'Composto (1–7)',
    fonte: 'checkin_prescrito',
    checkin: {
      modelo_id: 'pos-lesao',
      medida: 'composto',
      alvo_tipo: 'participante',
      participante_ids: ['a1'],
      categoria: null,
      janela: '7d',
    },
  };

  it('montar_grafico leva os nomes dos eixos e o check-in escolhido', () => {
    const call = fromCanonicalCall('c1', 'montar_grafico', CHECKIN_ARGS, null);

    expect(call).toMatchObject({
      nome: 'criar_grafico',
      argumentos: {
        spec: {
          eixo_x: { rotulo: 'Dia da prescrição' },
          eixo_y: { rotulo: 'Composto (1–7)' },
          fonte: 'checkin_prescrito',
          checkin: {
            modeloId: 'pos-lesao',
            medida: 'composto',
            alvo: { tipo: 'atletas', ids: ['a1'] },
            janela: 7,
          },
        },
      },
    });
  });

  it('check-in sem pessoa nem grupo não chega ao executor', () => {
    const call = fromCanonicalCall(
      'c2',
      'montar_grafico',
      { ...CHECKIN_ARGS, checkin: { ...CHECKIN_ARGS.checkin, participante_ids: [] } },
      null,
    );

    expect(call.nome).toBe('ferramenta_indisponivel');
  });

  it('o histórico volta ao formato do servidor, com eixos e check-in', () => {
    const call = fromCanonicalCall('c3', 'montar_grafico', CHECKIN_ARGS, null);
    const canonical = toCanonicalCall(call);

    expect(canonical.argumentos).toMatchObject({
      eixo_x_rotulo: 'Dia da prescrição',
      eixo_y_rotulo: 'Composto (1–7)',
      fonte: 'checkin_prescrito',
      checkin: { modelo_id: 'pos-lesao', janela: '7d', participante_ids: ['a1'] },
    });
  });

  it('ajustar_grafico renomeia só o eixo pedido', () => {
    const call = fromCanonicalCall(
      'c4',
      'ajustar_grafico',
      {
        rascunho_id: 'g1',
        versao_base: null,
        pedido_texto: null,
        mudancas: { eixo_y_rotulo: 'Dor (1–7)' },
      },
      null,
    );

    expect(call).toMatchObject({
      nome: 'ajustar_grafico',
      argumentos: { id: 'g1', patch: { eixo_y: { rotulo: 'Dor (1–7)' } } },
    });
  });
});

import { buildRefusal } from './bud.refusal';
import { buildTestContext, createBudHarness } from './bud.testUtils';

describe('buildRefusal', () => {
  it('recusa com no máximo duas alternativas, sem texto técnico', () => {
    const refusal = buildRefusal({ regra: 'acao_fora_das_tools', tipo: 'clube' });

    expect(refusal.alternativas.length).toBeGreaterThan(0);
    expect(refusal.alternativas.length).toBeLessThanOrEqual(2);
    expect(refusal.mensagem).not.toMatch(/tool|rpc|outbox|mock|onda|card/i);
    expect(refusal.alternativas[0].pedido).toMatch(/check-in/i);
  });

  it('usa o vocabulário da instituição', () => {
    const club = buildRefusal({ regra: 'acao_fora_das_tools', tipo: 'clube' });
    const school = buildRefusal({ regra: 'acao_fora_das_tools', tipo: 'escola' });

    expect(club.alternativas[0].rotulo).not.toBe(school.alternativas[0].rotulo);
  });
});

describe('pedidos removidos em 03/12 (cérebro local)', () => {
  it.each([
    'dispara pesquisa para o Rafael',
    'manda uma pesquisa pro elenco',
    'dispara o rastreio opcional',
    'registra um evento de jogo',
  ])('"%s" vira recusa com alternativa, não erro técnico', async (message) => {
    const harness = createBudHarness();
    const { result, toolNames } = await harness.send(message, buildTestContext());

    expect(toolNames).toEqual(['explicar_recusa']);
    expect(result.alternatives.length).toBeGreaterThan(0);
    expect(result.text).not.toMatch(/erro|tool|indispon/i);
    expect(result.text.length).toBeGreaterThan(0);
  });
});

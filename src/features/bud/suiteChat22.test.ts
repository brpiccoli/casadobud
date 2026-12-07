import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  CATALOG_VERSAO,
  toOpenAiTools,
  toolsForMembro,
} from '../../../supabase/functions/_shared/casadobud-tools/catalog.ts';
import { PROMPT_VERSAO } from '../../../supabase/functions/_shared/casadobud-tools/prompt.ts';
import {
  avaliarCaso,
  type Criterio,
  type ToolCallObservada,
} from '../../../supabase/functions/casadobud-chat/tests/suite_criteria.ts';

const suitePath = resolve(
  process.cwd(),
  'supabase/functions/casadobud-chat/tests/fixtures/suite_chat_2_2.json',
);

const suite = JSON.parse(readFileSync(suitePath, 'utf8')) as {
  versao_prompt: string;
  versao_catalogo: string;
  casos: {
    id: string;
    criterio_de_passagem: Criterio[];
    tools_esperadas: { tool: string; args?: Record<string, unknown> }[];
    resposta_esperada?: string[];
  }[];
};

describe('suite_chat_2_2 fixtures', () => {
  it('tem 40 casos alinhados ao prompt/catálogo 2.2', () => {
    expect(suite.casos).toHaveLength(40);
    expect(suite.versao_prompt).toBe('2.2.0');
    expect(PROMPT_VERSAO).toBe('2.2.0');
    expect(CATALOG_VERSAO).toBe('2.2');
    expect(toolsForMembro('clube', 'psicologo')).toHaveLength(20);
  });

  it('avalia critérios estruturais com fixture sintética (T01)', () => {
    const calls: ToolCallObservada[] = [
      {
        tool: 'montar_grafico',
        args: {
          preset_id: 'semaforo_bemestar',
          metrica: 'composto_bemestar',
          agrupamento: 'atleta',
          periodo: { preset: '7d', de: null, ate: null },
          atletas: { modo: 'todos', ids: null },
        },
      },
    ];
    const texto =
      'De 28/11 a 04/12, 13 atletas e 61 respostas: 8 no verde, 3 no amarelo e 2 ainda sem base.';
    const falhas = avaliarCaso(suite.casos[0].criterio_de_passagem, calls, texto);
    expect(falhas).toEqual([]);
  });

  it('schemas enviados à OpenAI não quebram o strict', () => {
    for (const tool of toOpenAiTools('clube', 'psicologo')) {
      expect(tool.function.strict).toBe(true);
      expect(JSON.stringify(tool.function.parameters)).not.toMatch(
        /PeriodoCliente|AtletasCliente|CheckinPrescrito/,
      );
    }
  });
});

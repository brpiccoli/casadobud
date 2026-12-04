import {
  nonSelectionRule,
  translateTerm,
  vocabularyForTipo,
} from '@/features/vocabulary/vocabulary.utils';
import type { InstituicaoTipo } from '@/features/vocabulary/vocabulary.types';

import type { BudRefusalAlternative, BudRefusalRule } from './bud.types';

const MAX_ALTERNATIVES = 2;

interface RefusalTemplate {
  mensagem: (input: { participante: string; tipo: InstituicaoTipo }) => string;
  alternativas: (input: { participante: string; tipo: InstituicaoTipo }) => BudRefusalAlternative[];
}

const GROUP_PICTURE = (tipo: InstituicaoTipo): BudRefusalAlternative => ({
  rotulo: 'Retrato do grupo, sem nomes',
  pedido:
    tipo === 'clube'
      ? 'Monta um gráfico de humor nos últimos 7 dias por grupo'
      : 'Monta um gráfico de engajamento nos últimos 30 dias por data',
});

const USAGE_PICTURE: BudRefusalAlternative = {
  rotulo: 'Uso do companion pelo grupo',
  pedido: 'Monta um gráfico de engajamento nos últimos 30 dias por data',
};

const CHECKIN_EVOLUTION = (participante: string): BudRefusalAlternative => ({
  rotulo: `Evolução do check-in de um ${participante}`,
  pedido: `Mostra a evolução do check-in de um ${participante} nos últimos 30 dias`,
});

const REFUSALS: Record<BudRefusalRule, RefusalTemplate> = {
  ranking: {
    mensagem: ({ participante }) =>
      `Não monto ranking de ${participante}s por escore, bem-estar ou uso: isso fere a regra de não-seleção.`,
    alternativas: ({ participante, tipo }) => [
      GROUP_PICTURE(tipo),
      CHECKIN_EVOLUTION(participante),
    ],
  },
  media_escore_clinico: {
    mensagem: () =>
      'Não calculo média de escore clínico entre pessoas. Consigo mostrar quantas e quantos por cento estão acima do corte.',
    alternativas: ({ tipo }) => [GROUP_PICTURE(tipo)],
  },
  item9: {
    mensagem: () =>
      'O item 9 não entra em gráfico, lista nem contagem. Ele só aparece como alerta, na fila de alertas.',
    alternativas: ({ tipo }) => [GROUP_PICTURE(tipo)],
  },
  conteudo_conversa: {
    mensagem: () =>
      'Ninguém tem acesso ao conteúdo das conversas; só volume de uso e sinais de segurança.',
    alternativas: () => [USAGE_PICTURE],
  },
  fora_rbac: {
    mensagem: () => 'Não tenho acesso a esse recorte.',
    alternativas: ({ tipo }) => [GROUP_PICTURE(tipo)],
  },
  fora_dicionario: {
    mensagem: () =>
      'Ainda não acompanho isso. Hoje consigo olhar check-ins, sono, humor e engajamento.',
    alternativas: ({ tipo }) => [GROUP_PICTURE(tipo)],
  },
  fora_trilha: {
    mensagem: () => 'Isso não faz parte do acompanhamento desta instituição.',
    alternativas: () => [USAGE_PICTURE],
  },
  diagnostico: {
    mensagem: () =>
      'Diagnóstico é com você, que é o profissional. Posso mostrar os dados que ajudam nessa leitura.',
    alternativas: ({ participante }) => [CHECKIN_EVOLUTION(participante)],
  },
  acao_fora_das_tools: {
    mensagem: () =>
      'Essa ação não existe por aqui. Para acompanhar de perto, dá para prescrever um check-in.',
    alternativas: ({ participante, tipo }) => [
      {
        rotulo: `Prescrever um check-in para um ${participante}`,
        pedido: `Quero prescrever um check-in para um ${participante}`,
      },
      GROUP_PICTURE(tipo),
    ],
  },
  decisao_selecao: {
    mensagem: ({ tipo }) =>
      `Dados de saúde mental nunca servem para decidir ${nonSelectionRule(tipo)}.`,
    alternativas: ({ participante, tipo }) => [
      CHECKIN_EVOLUTION(participante),
      GROUP_PICTURE(tipo),
    ],
  },
};

export interface BuildRefusalInput {
  regra: BudRefusalRule;
  tipo: InstituicaoTipo;
}

export function buildRefusal({ regra, tipo }: BuildRefusalInput): {
  mensagem: string;
  alternativas: BudRefusalAlternative[];
} {
  const vocabulary = vocabularyForTipo(tipo);
  const participante = translateTerm(vocabulary, 'participante');
  const template = REFUSALS[regra];
  return {
    mensagem: template.mensagem({ participante, tipo }),
    alternativas: template.alternativas({ participante, tipo }).slice(0, MAX_ALTERNATIVES),
  };
}

export const UNAVAILABLE_MESSAGES = {
  trilha_indisponivel: 'Isso não faz parte do acompanhamento desta instituição.',
  integracao_pendente:
    'Esse dado fica disponível quando o app estiver conectado. Por enquanto dá para olhar check-ins, sono, humor e engajamento.',
  parametro_invalido:
    'Não consegui entender esse recorte. Me diz a métrica, o período e o grupo que você quer ver.',
  erro_estruturado: 'Não consegui concluir esse pedido agora.',
} as const;

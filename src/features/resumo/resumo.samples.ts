import type { ResumoSpec } from './resumo.types';

/** Amostra alinhada ao Figma Chat · Resumo visual (248:2 / 249:2). */
export const RESUMO_CHAT_SAMPLE: ResumoSpec = {
  titulo: 'Sub-17 · semana de 30/11 a 06/12',
  tag: 'Resumo',
  layout: 'chat',
  blocos: [
    {
      tipo: 'kpi',
      itens: [
        { valor: '19 de 22', rotulo: 'responderam o check-in', contexto: '86%' },
        { valor: '4,6', rotulo: 'sono médio (1 a 7)', contexto: 'semana anterior 5,1' },
        { valor: '2', rotulo: 'alertas abertos', contexto: '1 âmbar · 1 azul' },
      ],
    },
    {
      tipo: 'serie_mini',
      serie: {
        titulo: 'Sono do grupo · 14 dias',
        pontos: [5.2, 5.0, 5.1, 4.9, 5.3, 4.8, 4.4, 4.2, 4.5, 4.6, 4.7, 4.8, 4.6, 4.5],
        banda: { min: 4.8, max: 5.4 },
      },
    },
    {
      tipo: 'topicos',
      titulo: 'Em destaque',
      itens: [
        { texto: 'Queda do sono depois do jogo de quarta' },
        { texto: 'Humor estável na semana' },
        { texto: '3 atletas sem responder há 3 dias' },
      ],
    },
    {
      tipo: 'destaque',
      destaque: {
        tom: 'atencao',
        texto: 'Correlação não é causa: use como hipótese para a conversa.',
      },
    },
  ],
};

/** Amostra alinhada ao Figma Visão do atleta · Resumo do Bud (246:2 / 247:2). */
export const RESUMO_ATLETA_SAMPLE: ResumoSpec = {
  titulo: 'Rafael M. em linguagem simples',
  tag: 'Resumo do Bud',
  layout: 'atleta',
  blocos: [
    {
      tipo: 'semaforo',
      titulo: 'Como está agora',
      itens: [
        { nivel: 'vermelho', nome: 'Bem-estar', frase: 'bem abaixo do normal dele' },
        { nivel: 'laranja', nome: 'Sono', frase: 'abaixo do normal' },
        { nivel: 'verde', nome: 'Check-ins', frase: 'respondeu 6 de 7' },
      ],
    },
    {
      tipo: 'serie_mini',
      serie: {
        titulo: 'O que mudou',
        pontos: [28, 27, 26, 24, 22, 21, 20, 19, 18, 17, 18, 17, 16, 15, 16, 15, 14, 15, 14, 13, 14],
        banda: { min: 22, max: 30 },
        frase:
          'Desde a lesão de 12/ago, o bem-estar dele está abaixo do habitual há 6 respostas seguidas.',
        explicacao:
          'Comparamos com o normal dele (últimas respostas válidas). “Bem abaixo” equivale a z menor que −1,5.',
      },
    },
    {
      tipo: 'topicos',
      titulo: 'Pontos de atenção',
      itens: [
        {
          texto: 'Alerta vermelho reaberto em 04/12, por sinal de segurança na pesquisa.',
          nivel: 'vermelho',
        },
        {
          texto: 'Sono e fadiga são os itens que mais caíram.',
          nivel: 'cinza',
        },
      ],
    },
    {
      tipo: 'topicos',
      titulo: 'Ideias para a conversa',
      itens: [
        { texto: 'Como tem sido voltar a treinar depois da lesão?' },
        { texto: 'O que tem atrapalhado o sono nesta semana?' },
      ],
    },
  ],
  rodape: 'Gerado por Bruno Perna em 06/12 às 10:40 · usa a pesquisa de 01/12 e 21 check-ins',
};

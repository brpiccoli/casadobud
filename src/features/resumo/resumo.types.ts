/** Níveis do semáforo no ResumoSpec (Figma · Visão do atleta / chat). */
export type ResumoSemaforoNivel = 'verde' | 'amarelo' | 'laranja' | 'vermelho' | 'cinza';

/** Tom da faixa de destaque. */
export type ResumoDestaqueTom = 'info' | 'atencao' | 'cuidado';

export interface ResumoKpiItem {
  valor: string;
  rotulo: string;
  contexto?: string;
}

export interface ResumoSemaforoItem {
  nivel: ResumoSemaforoNivel;
  nome: string;
  frase: string;
}

export interface ResumoSerieMini {
  titulo: string;
  pontos: number[];
  /** Faixa do “normal” (preenchimento em acento a 12%). */
  banda?: { min: number; max: number };
  /** Frase leiga sob o mini gráfico (Visão do atleta). */
  frase?: string;
  /** Texto do “o que é isso?” (tooltip). */
  explicacao?: string;
}

export interface ResumoTopicoItem {
  texto: string;
  /** Cor do ponto; default = acento. */
  nivel?: ResumoSemaforoNivel | 'acento';
}

export interface ResumoDestaque {
  tom: ResumoDestaqueTom;
  texto: string;
}

export type ResumoBloco =
  | { tipo: 'kpi'; itens: ResumoKpiItem[] }
  | { tipo: 'semaforo'; titulo?: string; itens: ResumoSemaforoItem[] }
  | { tipo: 'serie_mini'; serie: ResumoSerieMini }
  | { tipo: 'topicos'; titulo?: string; itens: ResumoTopicoItem[] }
  | { tipo: 'destaque'; destaque: ResumoDestaque };

/**
 * JSON renderizado por `montar_resumo` / `resumir_participante`.
 * Chat: largura ~620. Visão do atleta: largura total com grade de 4 colunas.
 */
export interface ResumoSpec {
  titulo: string;
  tag?: string;
  layout?: 'chat' | 'atleta';
  blocos: ResumoBloco[];
  rodape?: string;
}

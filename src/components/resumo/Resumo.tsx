import { CircleAlert, Info, TriangleAlert } from 'lucide-react';

import { cn } from '@/lib/utils';
import type { ResumoBloco, ResumoSemaforoNivel } from '@/features/resumo/resumo.types';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import {
  resumoDestaqueVariants,
  resumoDotToneVariants,
  resumoSemaforoDotVariants,
  resumoStyles as styles,
} from './Resumo.styles';
import { ResumoSerieMini } from './ResumoSerieMini';
import type { ResumoProps } from './Resumo.types';

function DestaqueIcon({ tom }: { tom: 'info' | 'atencao' | 'cuidado' }) {
  if (tom === 'cuidado') return <CircleAlert className={styles.destaqueIcon} aria-hidden />;
  if (tom === 'atencao') return <TriangleAlert className={styles.destaqueIcon} aria-hidden />;
  return <Info className={styles.destaqueIcon} aria-hidden />;
}

function SemaforoBlock({
  titulo,
  itens,
}: {
  titulo?: string;
  itens: { nivel: ResumoSemaforoNivel; nome: string; frase: string }[];
}) {
  return (
    <div className={styles.section}>
      {titulo ? <h3 className={styles.sectionTitle}>{titulo}</h3> : null}
      <ul className={styles.semaforoList}>
        {itens.map((item) => (
          <li key={`${item.nome}-${item.frase}`} className={styles.semaforoRow}>
            <span className={resumoSemaforoDotVariants({ nivel: item.nivel })} aria-hidden />
            <span className={styles.semaforoNome}>{item.nome}</span>
            <span className={styles.semaforoFrase}>{item.frase}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TopicosBlock({
  titulo,
  itens,
  headingStyle,
}: {
  titulo?: string;
  itens: { texto: string; nivel?: ResumoSemaforoNivel | 'acento' }[];
  headingStyle: 'label' | 'title';
}) {
  return (
    <div className={styles.section}>
      {titulo ? (
        <p className={headingStyle === 'title' ? styles.sectionTitle : styles.sectionLabel}>
          {titulo}
        </p>
      ) : null}
      <ul className={styles.topicosList}>
        {itens.slice(0, 5).map((item) => (
          <li key={item.texto} className={styles.topicoRow}>
            <span
              className={cn(
                styles.topicoDotSm,
                resumoDotToneVariants({ nivel: item.nivel ?? 'acento' }),
              )}
              aria-hidden
            />
            <span className={styles.topicoText}>{item.texto}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SerieMiniBlock({
  bloco,
  isAtleta,
}: {
  bloco: Extract<ResumoBloco, { tipo: 'serie_mini' }>;
  isAtleta: boolean;
}) {
  return (
    <div className={cn(styles.section, !isAtleta && styles.bodyChatMidItem)}>
      {isAtleta ? <h3 className={styles.sectionTitle}>{bloco.serie.titulo}</h3> : null}
      <ResumoSerieMini serie={isAtleta ? { ...bloco.serie, titulo: '' } : bloco.serie} />
      {bloco.serie.frase ? <p className={styles.serieFrase}>{bloco.serie.frase}</p> : null}
      {bloco.serie.explicacao ? (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" className={styles.serieHelp}>
                <Info className="size-[13px]" aria-hidden />
                o que é isso?
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs text-left">
              {bloco.serie.explicacao}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : null}
    </div>
  );
}

function renderBloco(bloco: ResumoBloco, key: string, isAtleta: boolean) {
  switch (bloco.tipo) {
    case 'kpi':
      return (
        <div key={key} className={styles.kpiGrid}>
          {bloco.itens.map((item) => (
            <div key={`${item.valor}-${item.rotulo}`} className={styles.kpiCard}>
              <p className={styles.kpiValue}>{item.valor}</p>
              <p className={styles.kpiLabel}>{item.rotulo}</p>
              {item.contexto ? <p className={styles.kpiContext}>{item.contexto}</p> : null}
            </div>
          ))}
        </div>
      );
    case 'semaforo':
      return <SemaforoBlock key={key} titulo={bloco.titulo} itens={bloco.itens} />;
    case 'serie_mini':
      return <SerieMiniBlock key={key} bloco={bloco} isAtleta={isAtleta} />;
    case 'topicos':
      return (
        <div key={key} className={cn(!isAtleta && styles.bodyChatMidItem)}>
          <TopicosBlock
            titulo={bloco.titulo}
            itens={bloco.itens}
            headingStyle={isAtleta ? 'title' : 'label'}
          />
        </div>
      );
    case 'destaque':
      return (
        <div key={key} className={resumoDestaqueVariants({ tom: bloco.destaque.tom })} role="note">
          <DestaqueIcon tom={bloco.destaque.tom} />
          <span>{bloco.destaque.texto}</span>
        </div>
      );
  }
}

export function Resumo({ spec, className, headerAction, footerAction }: ResumoProps) {
  const layout = spec.layout ?? 'chat';
  const isAtleta = layout === 'atleta';
  const tag = spec.tag ?? 'Resumo';

  const kpiBlocks = spec.blocos.filter((bloco) => bloco.tipo === 'kpi');
  const destaqueBlocks = spec.blocos.filter((bloco) => bloco.tipo === 'destaque');
  const bodyBlocks = spec.blocos.filter(
    (bloco) => bloco.tipo !== 'kpi' && bloco.tipo !== 'destaque',
  );
  const chatMidBlocks = bodyBlocks.filter(
    (bloco) => bloco.tipo === 'serie_mini' || bloco.tipo === 'topicos',
  );
  const chatRestBlocks = bodyBlocks.filter(
    (bloco) => bloco.tipo !== 'serie_mini' && bloco.tipo !== 'topicos',
  );

  return (
    <article
      className={cn(styles.root, isAtleta ? styles.rootAtleta : styles.rootChat, className)}
    >
      <header className={isAtleta ? styles.headerAtleta : styles.header}>
        <span className={styles.tag}>{tag}</span>
        {isAtleta ? (
          <h2 className={cn(styles.titleAtleta, styles.headerTitleGrow)}>{spec.titulo}</h2>
        ) : (
          <h2 className={styles.title}>{spec.titulo}</h2>
        )}
        {headerAction}
      </header>

      {kpiBlocks.map((bloco, index) => renderBloco(bloco, `kpi-${index}`, isAtleta))}

      {isAtleta ? (
        <div className={styles.bodyAtleta}>
          {bodyBlocks.map((bloco, index) => renderBloco(bloco, `body-${index}`, true))}
        </div>
      ) : (
        <div className={styles.bodyChat}>
          {chatMidBlocks.length > 0 ? (
            <div className={styles.bodyChatMid}>
              {chatMidBlocks.map((bloco, index) => renderBloco(bloco, `mid-${index}`, false))}
            </div>
          ) : null}
          {chatRestBlocks.map((bloco, index) => renderBloco(bloco, `rest-${index}`, false))}
        </div>
      )}

      {destaqueBlocks.map((bloco, index) => renderBloco(bloco, `destaque-${index}`, isAtleta))}

      {spec.rodape || footerAction ? (
        <footer className={footerAction ? styles.footerRow : styles.footer}>
          {spec.rodape ? <span>{spec.rodape}</span> : <span />}
          {footerAction ? <div className={styles.footerAction}>{footerAction}</div> : null}
        </footer>
      ) : null}
    </article>
  );
}

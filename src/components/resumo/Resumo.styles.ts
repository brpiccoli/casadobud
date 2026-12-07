import { cva } from 'class-variance-authority';

export const resumoStyles = {
  root: 'flex w-full flex-col gap-3.5 rounded-[20px] border border-mint/22 bg-card px-5 py-[18px]',
  rootChat: 'max-w-[620px]',
  rootAtleta: 'max-w-none',

  header: 'flex flex-col gap-2',
  headerAtleta: 'flex flex-wrap items-center gap-2.5',
  headerTitleGrow: 'min-w-0 flex-1 overflow-hidden',
  tag: 'inline-flex w-fit items-center rounded-full bg-mint/12 px-3 py-[5px] text-[10.5px] font-semibold tracking-[0.14em] text-mint-ink uppercase',
  title: 'font-heading text-[20px] leading-normal text-foreground',
  titleAtleta: 'truncate text-[14.5px] font-medium leading-normal text-foreground',
  serieFrase: 'text-[13px] leading-[19px] text-muted-foreground',
  serieHelp: 'mt-1 inline-flex items-center gap-1 text-[12px] leading-[19px] text-muted-foreground underline decoration-solid underline-offset-2',
  footerRow: 'flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3',
  footerAction: 'text-[12.5px] leading-normal text-mint-ink',

  kpiGrid: 'grid grid-cols-1 gap-2.5 sm:grid-cols-3',
  kpiCard: 'flex flex-col gap-0.5 rounded-[14px] bg-background px-3.5 py-3',
  kpiValue: 'font-heading text-[26px] leading-[30px] text-foreground',
  kpiLabel: 'text-[12.5px] leading-normal text-muted-foreground',
  kpiContext: 'text-[11.5px] leading-normal text-mint-ink',

  bodyChat: 'flex flex-col gap-3.5',
  bodyChatMid: 'flex flex-col gap-4 sm:flex-row sm:gap-4',
  bodyChatMidItem: 'min-w-0 flex-1',
  bodyAtleta: 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4',
  section: 'flex min-w-0 flex-col gap-2.5',
  sectionTitle: 'font-heading text-[17px] leading-normal text-foreground',
  sectionLabel: 'text-[11.5px] leading-normal text-foreground-subtle',

  semaforoList: 'flex flex-col gap-2',
  semaforoRow: 'flex items-baseline gap-2',
  semaforoDot: 'mt-[3px] size-[9px] shrink-0 rounded-[4.5px]',
  semaforoNome: 'shrink-0 text-[13.5px] leading-normal text-foreground',
  semaforoFrase: 'min-w-0 text-[12.5px] leading-normal text-muted-foreground',

  serieWrap: 'flex flex-col gap-1.5',
  serieChart: 'h-16 w-full',

  topicosList: 'flex flex-col gap-1.5',
  topicoRow: 'flex items-start gap-2',
  topicoDotSm: 'mt-1.5 size-[7px] shrink-0 rounded-[3.5px]',
  topicoText: 'text-[13px] leading-[19px] text-foreground',

  destaque:
    'flex w-full items-center gap-2 rounded-[12px] px-3 py-[9px] text-[12.5px] leading-normal',
  destaqueIcon: 'size-3.5 shrink-0',

  footer: 'border-t border-border pt-3 text-[12px] leading-normal text-foreground-subtle',
} as const;

export const resumoDotToneVariants = cva('', {
  variants: {
    nivel: {
      verde: 'bg-semaforo-green',
      amarelo: 'bg-alert-amber',
      laranja: 'bg-alert-orange',
      vermelho: 'bg-alert-red',
      cinza: 'bg-alert-gray',
      acento: 'bg-mint',
    },
  },
  defaultVariants: { nivel: 'acento' },
});

export const resumoSemaforoDotVariants = cva(resumoStyles.semaforoDot, {
  variants: {
    nivel: {
      verde: 'bg-semaforo-green',
      amarelo: 'bg-alert-amber',
      laranja: 'bg-alert-orange',
      vermelho: 'bg-alert-red',
      cinza: 'bg-alert-gray',
      acento: 'bg-mint',
    },
  },
  defaultVariants: { nivel: 'acento' },
});

export const resumoDestaqueVariants = cva(resumoStyles.destaque, {
  variants: {
    tom: {
      info: 'bg-mint/8 text-mint-ink',
      atencao: 'bg-alert-amber/8 text-alert-amber',
      cuidado: 'bg-alert-red/10 text-alert-red',
    },
  },
  defaultVariants: { tom: 'info' },
});

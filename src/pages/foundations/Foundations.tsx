import { useState } from 'react';
import { Calendar, ChartColumn, ChevronDown, Ellipsis, Mail, Pencil } from 'lucide-react';
import { toast } from 'sonner';

import { AuthField } from '@/components/auth/AuthField';
import { BudWordmark } from '@/components/brand/BudWordmark';
import { ChartArea } from '@/components/charts/ChartArea';
import { ChartBarras } from '@/components/charts/ChartBarras';
import { ChartBarrasH } from '@/components/charts/ChartBarrasH';
import { ChartBarrasPareadas } from '@/components/charts/ChartBarrasPareadas';
import { ChartCardFrame } from '@/components/charts/ChartCardFrame';
import { ChartLinha } from '@/components/charts/ChartLinha';
import { ChartMatrizAlertas } from '@/components/charts/ChartMatrizAlertas';
import { ChartVisual } from '@/components/charts/ChartVisual';
import { ChatComposer } from '@/components/chat/ChatComposer';
import { Digitando } from '@/components/chat/Digitando';
import { EmptyState, ErrorState } from '@/components/feedback';
import { Resumo } from '@/components/resumo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tag } from '@/components/ui/tag';
import { APP_ICONS, type AppIconName } from '@/constants/icons';
import { useTheme, type ThemeMode } from '@/contexts/ThemeContext';
import {
  ALERT_MATRIX_CELLS,
  ANATOMY_CHART,
  AXIS_SAMPLE_WIDTHS,
  AXIS_SAMPLES,
  COLOR_SWATCHES,
  HORIZONTAL_BARS_CHART,
  TYPE_SCALE,
} from '@/features/foundations/foundations.constants';
import { RESUMO_ATLETA_SAMPLE, RESUMO_CHAT_SAMPLE } from '@/features/resumo';
import { useCssVariable } from '@/hooks/useCssVariable';
import { cn } from '@/lib/utils';

import { foundationsStyles as styles } from './Foundations.styles';
import type { AxisSampleChartProps, FoundationsPanelProps, SwatchProps } from './Foundations.types';

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'dark', label: 'Escuro' },
  { mode: 'light', label: 'Claro' },
];

const ICON_NAMES = Object.keys(APP_ICONS) as AppIconName[];

function Panel({ title, children, wide = false }: FoundationsPanelProps) {
  return (
    <section className={cn(styles.panel, wide && styles.panelWide)}>
      <h2 className={styles.panelTitle}>{title}</h2>
      {children}
    </section>
  );
}

function Swatch({ swatch }: SwatchProps) {
  const value = useCssVariable(swatch.cssVar);

  return (
    <li className={styles.swatch}>
      <span className={cn(styles.swatchColor, swatch.className)} aria-hidden />
      <span className={styles.swatchLabel}>{swatch.label}</span>
      <span className={styles.swatchValue}>{value}</span>
    </li>
  );
}

function ColorsPanel() {
  return (
    <Panel title="Cores">
      <ul className={styles.swatches}>
        {COLOR_SWATCHES.map((swatch) => (
          <Swatch key={swatch.cssVar} swatch={swatch} />
        ))}
      </ul>
    </Panel>
  );
}

function TypographyPanel() {
  return (
    <Panel title="Tipografia">
      <div>
        <p className={styles.typeHero}>O que você tem em mente?</p>
        <p className={styles.typeCaption}>Fraunces Regular · display e títulos</p>
        <p className={styles.typeBody}>
          O Bud acompanha o time todos os dias e transforma as conversas em sinais que você consegue
          ler em minutos.
        </p>
        <p className={styles.typeCaption}>Instrument Sans · corpo e interface</p>
        <p className={styles.typeTag}>Chips e labels em uppercase</p>
      </div>
      <ul className={styles.typeScale}>
        {TYPE_SCALE.map((item) => (
          <li key={item.token} className={styles.typeRow}>
            <span className={styles.typeToken}>{item.token}</span>
            <span className={cn(styles.typeSample, item.className)}>{item.sample}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ButtonsPanel() {
  const [primarySwitch, setPrimarySwitch] = useState(true);
  const [secondarySwitch, setSecondarySwitch] = useState(false);

  return (
    <Panel title="Botões e chips">
      <div className={styles.row}>
        <Button>Entrar</Button>
        <Button variant="ghost">
          <Pencil />
          Editar layout
        </Button>
      </div>
      <div className={styles.row}>
        <Button variant="accent">
          <ChartColumn />
          Abrir nos Gráficos
        </Button>
      </div>
      <div className={styles.row}>
        <Chip>
          <Calendar />
          Últimos 30 dias
          <ChevronDown />
        </Chip>
        <Tag>Pré-definido</Tag>
        <Tag tone="accent">Personalizado</Tag>
        <Tag tone="standard">Padrão</Tag>
      </div>
      <div className={styles.row}>
        <Switch
          checked={primarySwitch}
          onCheckedChange={setPrimarySwitch}
          aria-label="Exemplo de interruptor ligado"
        />
        <Switch
          checked={secondarySwitch}
          onCheckedChange={setSecondarySwitch}
          aria-label="Exemplo de interruptor desligado"
        />
        <Chip size="sm" selected>
          v2 · barras
        </Chip>
      </div>
    </Panel>
  );
}

function InputsPanel() {
  const [draft, setDraft] = useState('');

  return (
    <Panel title="Campos">
      <div className={styles.inputs}>
        <AuthField label="Email" icon={Mail} type="email" placeholder="bruno@clube.com.br" />
        <div className={styles.composer}>
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSubmit={() => setDraft('')}
            onAddAttachments={() => undefined}
            onDictate={() => undefined}
          />
        </div>
      </div>
    </Panel>
  );
}

function IconsPanel() {
  return (
    <Panel title="Ícones">
      <ul className={styles.icons}>
        {ICON_NAMES.map((name) => {
          const Icon = APP_ICONS[name];
          return (
            <li key={name} className={styles.iconCell}>
              <Icon className="size-4.5" aria-hidden />
              <span className={styles.iconLabel}>{name}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function ChartAnatomyPanel() {
  return (
    <Panel title="Anatomia do cartão de gráfico">
      <ChartCardFrame
        className={styles.anatomyCard}
        title={ANATOMY_CHART.title}
        footerMeta={{
          n: 128,
          period: 'Últimos 30 dias',
          notices: '2 pontos ocultos para proteger o anonimato',
        }}
        tag={<Tag>Pré-definido</Tag>}
        menu={
          <Button
            variant="quiet"
            size="icon-xs"
            className={styles.anatomyMenu}
            aria-label="Opções do gráfico"
          >
            <Ellipsis />
          </Button>
        }
      >
        <ChartVisual chart={ANATOMY_CHART} />
      </ChartCardFrame>
      <p className={styles.anatomyNote}>
        <span className={styles.anatomyHighlight}>Header</span> com tag de origem, título e menu ·{' '}
        <span className={styles.anatomyHighlight}>corpo</span> com o gráfico ·{' '}
        <span className={styles.anatomyHighlight}>rodapé</span> com n, período e avisos.
      </p>
    </Panel>
  );
}

function FeedbackPanel() {
  return (
    <Panel title="Estados vazio, erro e carregamento">
      <div className={styles.feedbackStack}>
        <EmptyState
          title="Seu dashboard está vazio"
          description="Crie um gráfico ou peça para o Bud montar um no chat."
          action={
            <Button size="sm">
              <ChartColumn />
              Novo gráfico
            </Button>
          }
        />
        <ErrorState onRetry={() => undefined} />
        <div className={styles.skeletonRow}>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
    </Panel>
  );
}

function DigitandoPanel() {
  return (
    <Panel title="Digitando">
      <div className={styles.digitandoStack}>
        <div className={styles.digitandoRow}>
          <span className={styles.budMark} aria-hidden>
            b
          </span>
          <Digitando variant="sozinho" />
        </div>
        <div className={styles.digitandoRow}>
          <span className={styles.budMark} aria-hidden>
            b
          </span>
          <Digitando variant="com_rotulo" rotulo="Montando o gráfico" />
        </div>
      </div>
    </Panel>
  );
}

function ResumoPanel() {
  return (
    <Panel title="Resumo (ResumoSpec)" wide>
      <div className={styles.resumoStack}>
        <Resumo spec={RESUMO_CHAT_SAMPLE} />
        <Resumo spec={RESUMO_ATLETA_SAMPLE} />
      </div>
    </Panel>
  );
}

function ChartSpecsPanel() {
  return (
    <Panel title="Barras horizontais e matriz de alertas">
      <ChartCardFrame
        className={styles.chartDemoCard}
        title={HORIZONTAL_BARS_CHART.title}
        tag={<Tag>Pré-definido</Tag>}
        footerMeta={{ n: 42, period: 'Última janela', notices: 'vs. anterior' }}
        menu={
          <Button variant="quiet" size="icon-xs" className={styles.anatomyMenu} aria-label="Opções">
            <Ellipsis />
          </Button>
        }
      >
        <ChartBarrasH chart={HORIZONTAL_BARS_CHART} />
      </ChartCardFrame>
      <ChartCardFrame
        className={styles.chartDemoCard}
        title="Matriz de alertas"
        tag={<Tag tone="standard">Padrão</Tag>}
        footerMeta={{ n: 14, period: '7 dias', notices: 'por severidade' }}
        menu={
          <Button variant="quiet" size="icon-xs" className={styles.anatomyMenu} aria-label="Opções">
            <Ellipsis />
          </Button>
        }
      >
        <ChartMatrizAlertas cells={ALERT_MATRIX_CELLS} columns={7} />
      </ChartCardFrame>
    </Panel>
  );
}

function AxisSampleChart({ sample }: AxisSampleChartProps) {
  switch (sample.kind) {
    case 'linha':
      return <ChartLinha chart={sample.chart} showAxis />;
    case 'barras':
      return <ChartBarras chart={sample.chart} showAxis />;
    case 'barrasH':
      return <ChartBarrasH chart={sample.chart} showAxis />;
    case 'pareadas':
      return <ChartBarrasPareadas chart={sample.chart} showAxis />;
    case 'area':
      return <ChartArea chart={sample.chart} showAxis />;
  }
}

function AxisLabelsPanel() {
  return (
    <Panel title="Rótulos dos eixos" wide>
      {AXIS_SAMPLES.map((sample) => (
        <div key={sample.id} className={styles.axisGroup}>
          <p className={styles.axisGroupTitle}>{sample.title}</p>
          <div className={styles.axisRow}>
            {AXIS_SAMPLE_WIDTHS.map((width) => (
              <div key={width.id} className={styles.axisCell}>
                <span className={styles.axisWidthLabel}>{width.label}</span>
                <ChartCardFrame
                  className={cn(styles.axisCard, width.className)}
                  title={sample.chart.title}
                  tag={<Tag tone="accent">Personalizado</Tag>}
                  footerMeta={{ n: 128, period: 'Últimos 7 dias' }}
                >
                  <AxisSampleChart sample={sample} />
                </ChartCardFrame>
              </div>
            ))}
          </div>
        </div>
      ))}
    </Panel>
  );
}

function OverlaysPanel() {
  const showToast = () => {
    toast.success('Gráfico salvo no dashboard', {
      description: 'Ele aparece em Gráficos com a tag Personalizado.',
      action: { label: 'Desfazer', onClick: () => undefined },
    });
  };

  return (
    <Panel title="Avatar, toast, popover e modal">
      <div className={styles.row}>
        <Avatar size="sm">
          <AvatarFallback>B</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>B</AvatarFallback>
        </Avatar>
        <Avatar size="lg">
          <AvatarFallback>B</AvatarFallback>
        </Avatar>
      </div>
      <div className={styles.row}>
        <Button variant="ghost" onClick={showToast}>
          Mostrar toast
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost">Abrir popover</Button>
          </PopoverTrigger>
          <PopoverContent align="start">
            <PopoverHeader>
              <PopoverTitle>Período do dashboard</PopoverTitle>
              <PopoverDescription>Vale para todos os gráficos desta tela.</PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost">Abrir modal</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Excluir gráfico?</DialogTitle>
              <DialogDescription>
                “Título do gráfico” sai do dashboard. Você pode desfazer logo em seguida.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Cancelar</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive">Excluir gráfico</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Panel>
  );
}

export function Foundations() {
  const { mode, setMode } = useTheme();

  return (
    <main className={styles.root}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <BudWordmark size="md" />
          <h1 className={styles.title}>Fundações</h1>
          <p className={styles.subtitle}>Cores, tipos, componentes e ícones das telas.</p>
        </div>
        <div className={styles.themeSwitch} role="group" aria-label="Tema">
          {THEME_OPTIONS.map((option) => (
            <Chip
              key={option.mode}
              size="sm"
              selected={mode === option.mode}
              aria-pressed={mode === option.mode}
              onClick={() => void setMode(option.mode)}
            >
              {option.label}
            </Chip>
          ))}
        </div>
      </header>

      <div className={styles.grid}>
        <ColorsPanel />
        <TypographyPanel />
        <ButtonsPanel />
        <InputsPanel />
        <IconsPanel />
        <ChartAnatomyPanel />
        <FeedbackPanel />
        <DigitandoPanel />
        <ChartSpecsPanel />
        <AxisLabelsPanel />
        <ResumoPanel />
        <OverlaysPanel />
      </div>
    </main>
  );
}

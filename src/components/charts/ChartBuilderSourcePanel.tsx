import { Activity, ChevronDown, MessageCircle } from 'lucide-react';

import { ChartBuilderAxisFields } from '@/components/charts/ChartBuilderAxisFields';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tag } from '@/components/ui/tag';
import { GRAPH_TYPE_LABELS } from '@/features/bud/bud.constants';
import type { GraphType } from '@/features/bud/bud.types';
import { typePatch } from '@/features/charts/charts.builder';
import {
  CHECKIN_PRESETS,
  CHECKIN_WINDOW_OPTIONS,
  checkinAlternative,
  checkinAthletesPatch,
  checkinCategoryPatch,
  checkinMeasurePatch,
  checkinModelPatch,
  checkinPresetOf,
  checkinPresetPatch,
  checkinSourceMeta,
  checkinSourcePatch,
  checkinWindowPatch,
  isCheckinSpec,
  metricSourcePatch,
  toggleCheckinAthlete,
} from '@/features/charts/charts.checkinSource';
import { CATEGORIA_LABELS } from '@/features/checkins/checkins.constants';
import { CHECKIN_COMPOSITE_ID, CHECKIN_COMPOSITE_LABEL } from '@/features/checkins/checkins.graph';
import { cn } from '@/lib/utils';

import { chartBuilderSourcePanelStyles as styles } from './ChartBuilderSourcePanel.styles';
import type {
  ChartBuilderPresetProps,
  ChartBuilderSourcePanelProps,
} from './ChartBuilderSourcePanel.types';

const SERIES_TYPES: GraphType[] = ['linha', 'barras', 'area'];

export function ChartBuilderPreset({ spec, roster, onPatch }: ChartBuilderPresetProps) {
  const current = checkinPresetOf(spec);
  if (!current) return null;

  return (
    <div className={styles.preset}>
      <span className={styles.presetLabel}>Preset</span>
      <span>Evolução do check-in</span>
      <div className={styles.presetToggle} role="group" aria-label="Evolução do check-in">
        {CHECKIN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            aria-pressed={current === preset.id}
            className={cn(styles.presetOption, current === preset.id && styles.presetOptionOn)}
            onClick={() => {
              const patch = checkinPresetPatch(spec, roster, preset.id);
              if (patch) onPatch(patch);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ChartBuilderSourcePanel({
  spec,
  sources,
  roster,
  checkinEnabled,
  canSave,
  onPatch,
  onBackToChat,
  onDiscard,
  onSave,
}: ChartBuilderSourcePanelProps) {
  const checkinMode = isCheckinSpec(spec);
  const checkin = checkinMode ? spec.checkin : null;
  const modelo = checkin ? sources.find((item) => item.modeloId === checkin.modeloId) : undefined;
  const alternative = checkin ? checkinAlternative(sources, checkin.modeloId) : undefined;
  const selectedIds = checkin?.alvo.tipo === 'atletas' ? checkin.alvo.ids : [];
  const categories = Array.from(new Set(roster.map((item) => item.categoria)));

  const apply = (patch: ReturnType<typeof checkinWindowPatch>) => {
    if (patch) onPatch(patch);
  };

  const selectCheckinSource = () => {
    apply(checkinSourcePatch(spec, sources, roster));
  };

  return (
    <aside className={styles.root} aria-label="Fonte dos dados">
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <h2 className={styles.title}>Novo gráfico</h2>
          <Button variant="quiet" size="sm" className={styles.back} onClick={onBackToChat}>
            <MessageCircle />
            Conversar com o Bud
          </Button>
        </div>
        <Tag tone="accent">Personalizado</Tag>
      </header>

      <div className={styles.body}>
        <section className={styles.section}>
          <p className={styles.sectionLabel}>Fonte</p>
          <div className={styles.chips}>
            <Chip
              size="sm"
              selected={!checkinMode && spec.metrica === 'check_ins'}
              onClick={() => onPatch(metricSourcePatch('check_ins'))}
            >
              Check-ins do app
            </Chip>
            <Chip size="sm" disabled title="Em breve">
              SMHAT2
            </Chip>
            <Chip
              size="sm"
              selected={!checkinMode && spec.metrica === 'engajamento'}
              onClick={() => onPatch(metricSourcePatch('engajamento'))}
            >
              Engajamento
            </Chip>
            {checkinEnabled ? (
              <Chip
                size="sm"
                selected={checkinMode}
                disabled={sources.length === 0 || roster.length === 0}
                onClick={selectCheckinSource}
              >
                Check-in prescrito
              </Chip>
            ) : null}
          </div>
        </section>

        {checkin ? (
          <>
            <section className={styles.section}>
              <p className={styles.sectionLabel}>Check-in</p>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className={styles.select}>
                    <span className={styles.selectIcon}>
                      <Activity className="size-4" aria-hidden />
                    </span>
                    <span className={styles.selectText}>
                      <span className={styles.selectName}>{checkin.modeloNome}</span>
                      {modelo ? (
                        <span className={styles.selectMeta}>{checkinSourceMeta(modelo)}</span>
                      ) : null}
                    </span>
                    <ChevronDown className={styles.selectChevron} aria-hidden />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className={styles.menu}>
                  {sources.map((item) => (
                    <DropdownMenuItem
                      key={item.modeloId}
                      className={styles.menuItem}
                      onSelect={() => apply(checkinModelPatch(spec, item))}
                    >
                      {item.nome}
                      <span className={styles.menuItemMeta}>{checkinSourceMeta(item)}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {alternative ? (
                <button
                  type="button"
                  className={styles.alternative}
                  onClick={() => apply(checkinModelPatch(spec, alternative))}
                >
                  ou: {alternative.nome} ({checkinSourceMeta(alternative)})
                </button>
              ) : null}
            </section>

            <section className={styles.section}>
              <p className={styles.sectionLabel}>O que mostrar</p>
              <div className={styles.chips}>
                <Chip
                  size="sm"
                  selected={checkin.medida === CHECKIN_COMPOSITE_ID}
                  onClick={() => apply(checkinMeasurePatch(spec, modelo, CHECKIN_COMPOSITE_ID))}
                >
                  {CHECKIN_COMPOSITE_LABEL}
                </Chip>
                {modelo?.itens.map((item) => (
                  <Chip
                    key={item.id}
                    size="sm"
                    selected={checkin.medida === item.id}
                    onClick={() => apply(checkinMeasurePatch(spec, modelo, item.id))}
                  >
                    {item.label}
                  </Chip>
                ))}
              </div>
            </section>

            <section className={styles.section}>
              <p className={styles.sectionLabel}>Para quem</p>
              <div className={styles.chips}>
                {selectedIds.map((id) => {
                  const athlete = roster.find((item) => item.id === id);
                  return (
                    <Chip
                      key={id}
                      size="sm"
                      selected
                      onClick={() => {
                        const next = toggleCheckinAthlete(spec, id);
                        if (next) apply(checkinAthletesPatch(spec, next));
                      }}
                    >
                      {athlete?.nomeCurto ?? 'Atleta'}
                    </Chip>
                  );
                })}
                {categories.map((categoria) => (
                  <Chip
                    key={categoria}
                    size="sm"
                    selected={
                      checkin.alvo.tipo === 'categoria' && checkin.alvo.categoria === categoria
                    }
                    onClick={() => apply(checkinCategoryPatch(spec, categoria))}
                  >
                    {CATEGORIA_LABELS[categoria]}
                  </Chip>
                ))}
                <Popover>
                  <PopoverTrigger asChild>
                    <Chip size="sm">Escolher atletas…</Chip>
                  </PopoverTrigger>
                  <PopoverContent align="start" className={styles.people}>
                    <div className={styles.peopleBody}>
                      {roster.map((athlete) => (
                        <label key={athlete.id} className={styles.peopleRow}>
                          <Checkbox
                            checked={selectedIds.includes(athlete.id)}
                            onCheckedChange={() => {
                              const next = toggleCheckinAthlete(spec, athlete.id);
                              if (next) apply(checkinAthletesPatch(spec, next));
                            }}
                            aria-label={athlete.nome}
                          />
                          {athlete.nome}
                          <span className={styles.peopleMeta}>{athlete.categoria}</span>
                        </label>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </section>

            <section className={styles.section}>
              <p className={styles.sectionLabel}>Período</p>
              <div className={styles.chips}>
                {CHECKIN_WINDOW_OPTIONS.map((option) => (
                  <Chip
                    key={String(option.value)}
                    size="sm"
                    selected={checkin.janela === option.value}
                    onClick={() => apply(checkinWindowPatch(spec, option.value))}
                  >
                    {option.label}
                  </Chip>
                ))}
              </div>
            </section>
          </>
        ) : null}

        <section className={styles.section}>
          <p className={styles.sectionLabel}>Tipo</p>
          <div className={styles.chips}>
            {SERIES_TYPES.map((tipo) => (
              <Chip
                key={tipo}
                size="sm"
                selected={spec.tipo === tipo}
                onClick={() => onPatch(typePatch(tipo, spec))}
              >
                {GRAPH_TYPE_LABELS[tipo]}
              </Chip>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <p className={styles.sectionLabel}>Eixos</p>
          <ChartBuilderAxisFields spec={spec} onPatch={onPatch} />
        </section>
      </div>

      <footer className={styles.footer}>
        <Button variant="ghost" onClick={onDiscard}>
          Descartar
        </Button>
        <Button onClick={onSave} disabled={!canSave}>
          Salvar no dashboard
        </Button>
      </footer>
    </aside>
  );
}

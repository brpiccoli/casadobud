import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { athletePath, ROUTES } from '@/constants/routes';
import { fetchAlertasAbertos } from '@/features/alerts/alerts.service';
import type { AlertaSeed } from '@/features/alerts/alerts.types';
import {
  COMPANION_BLOCKER_PREFIX,
  ingestSinalRisco,
  MOCK_SINAIS_RISCO,
} from '@/features/integration';

import { alertsCareStyles as styles } from './AlertsCare.styles';
import type { AlertsCareLocationState } from './AlertsCare.types';

export function AlertsCare() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as AlertsCareLocationState | null) ?? {};
  const [alertas, setAlertas] = useState<AlertaSeed[]>([]);
  const [nota, setNota] = useState('');
  const [selectedId, setSelectedId] = useState(state.alertaId ?? '');
  const [riscoNote, setRiscoNote] = useState(
    'Risco no chat: ingest mock disponível · classificador Companion bloqueado.',
  );

  useEffect(() => {
    void fetchAlertasAbertos().then((items) => {
      setAlertas(items);
      if (!selectedId && items[0]) setSelectedId(items[0].id);
    });
  }, [selectedId]);

  const selected = alertas.find((item) => item.id === selectedId) ?? null;

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Alertas e cuidado</h1>
        <p className={styles.subtitle}>
          Fila, Registrar contato, SLA e escalonamento · Figma 147:650 · motor mock até Realtime.
        </p>
      </div>

      <Banner>{riscoNote}</Banner>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            const sinal = MOCK_SINAIS_RISCO[0];
            if (!sinal) return;
            const result = ingestSinalRisco(sinal);
            setRiscoNote(
              `${result.message} Origem ${sinal.origem} · categoria clínica só após login · nunca o texto.`,
            );
            toast.success(result.createdAlertaId ? 'Vermelho mock criado' : 'Ingest risco ok');
          }}
        >
          Simular risco chat → vermelho
        </Button>
        <Button type="button" variant="ghost" onClick={() => navigate(ROUTES.integration)}>
          Console integração
        </Button>
      </div>

      <ul className={styles.list}>
        {alertas.map((alerta) => (
          <li key={alerta.id}>
            <button
              type="button"
              className={styles.row}
              onClick={() => setSelectedId(alerta.id)}
            >
              <div>
                <p className="text-ui-sm font-medium text-foreground">{alerta.nome}</p>
                <p className={styles.muted}>
                  {alerta.origemLabel} · {alerta.slaLabel}
                </p>
              </div>
              <Tag>{alerta.nivel.replace('_', ' ')}</Tag>
            </button>
          </li>
        ))}
      </ul>

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (!selected) return;
          toast.success('Contato registrado · alerta fechado (mock)');
          if (selected.participanteId) navigate(athletePath(selected.participanteId));
          else navigate(-1);
        }}
      >
        <p className="text-ui-sm text-foreground">
          Registrar contato
          {selected ? ` · ${selected.nome}` : ' · selecione um alerta'}
        </p>
        <label className={styles.label}>
          Nota do contato
          <textarea
            className={styles.input}
            rows={4}
            value={nota}
            onChange={(event) => setNota(event.target.value)}
            placeholder="O que foi feito, com quem e próximo passo"
            required
          />
        </label>
        <p className={styles.muted}>
          Plano de emergência do Clube Demo está preenchido · vermelho escala se SLA vencer.{' '}
          {COMPANION_BLOCKER_PREFIX} Notificação push/e-mail e classificador no Companion.
        </p>
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!selected}>
            Registrar e fechar alerta
          </Button>
        </div>
      </form>
    </div>
  );
}

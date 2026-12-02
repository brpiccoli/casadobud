import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { CLUBE_DEMO_PARTICIPANTES } from '@/features/alerts/alerts.mocks';
import { COMPANION_BLOCKER_PREFIX, enqueueOutboundPedido } from '@/features/integration';

import { prescribeCheckinStyles as styles } from './PrescribeCheckin.styles';
import type {
  CheckinCadencia,
  CheckinContexto,
  CheckinDuracao,
  PrescribeCheckinLocationState,
} from './PrescribeCheckin.types';

export function PrescribeCheckin() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as PrescribeCheckinLocationState | null) ?? {};
  const [participanteId, setParticipanteId] = useState(
    state.participanteId ?? CLUBE_DEMO_PARTICIPANTES[0]?.id ?? '',
  );
  const [cadencia, setCadencia] = useState<CheckinCadencia>('diario');
  const [duracao, setDuracao] = useState<CheckinDuracao>(4);
  const [contexto, setContexto] = useState<CheckinContexto>('pos_lesao');

  const submit = () => {
    const result = enqueueOutboundPedido('checkin.prescrito', {
      participanteId,
      cadencia,
      duracaoSemanas: duracao,
      contexto,
    });
    toast.success(result.message);
    navigate(state.participanteId ? `${ROUTES.athlete}/${state.participanteId}` : ROUTES.charts);
  };

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Prescrever check-in</h1>
        <p className={styles.subtitle}>
          Modal 99:1068 · outbox mock `checkin.prescrito` · Companion ainda não consome.
        </p>
      </div>

      <Banner>{COMPANION_BLOCKER_PREFIX} Card Atividades + app_checkin_responder.</Banner>

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className={styles.label}>
          Atleta
          <select
            className={styles.input}
            value={participanteId}
            onChange={(event) => setParticipanteId(event.target.value)}
          >
            {CLUBE_DEMO_PARTICIPANTES.map((athlete) => (
              <option key={athlete.id} value={athlete.id}>
                {athlete.nome} · {athlete.categoria}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.label}>
          Cadência
          <select
            className={styles.input}
            value={cadencia}
            onChange={(event) => setCadencia(event.target.value as CheckinCadencia)}
          >
            <option value="diario">Diário</option>
            <option value="3x_semana">3× por semana</option>
            <option value="semanal">Semanal</option>
          </select>
        </label>
        <label className={styles.label}>
          Duração (semanas)
          <select
            className={styles.input}
            value={duracao}
            onChange={(event) => setDuracao(Number(event.target.value) as CheckinDuracao)}
          >
            <option value={2}>2</option>
            <option value={4}>4</option>
            <option value={8}>8</option>
          </select>
        </label>
        <label className={styles.label}>
          Contexto
          <select
            className={styles.input}
            value={contexto}
            onChange={(event) => setContexto(event.target.value as CheckinContexto)}
          >
            <option value="pos_lesao">Pós-lesão</option>
            <option value="viagem">Viagem</option>
            <option value="pre_competicao">Pré-competição</option>
            <option value="outro">Outro</option>
          </select>
        </label>
        <p className={styles.hint}>
          Origem: {state.origem ?? 'direto'} · nada é enviado ao app até Onda 5.
        </p>
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit">Prescrever</Button>
        </div>
      </form>
    </div>
  );
}

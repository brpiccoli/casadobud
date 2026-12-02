import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/ui/button';
import { CLUBE_DEMO_PARTICIPANTES } from '@/features/alerts/alerts.mocks';
import { COMPANION_BLOCKER_PREFIX, enqueueOutboundPedido } from '@/features/integration';

import { rastreioOpcionalStyles as styles } from './RastreioOpcional.styles';
import type { RastreioInstrumento, RastreioOpcionalLocationState } from './RastreioOpcional.types';

export function RastreioOpcional() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as RastreioOpcionalLocationState | null) ?? {};
  const [participanteId, setParticipanteId] = useState(
    state.participanteId ?? CLUBE_DEMO_PARTICIPANTES[0]?.id ?? '',
  );
  const [instrumento, setInstrumento] = useState<RastreioInstrumento>('asrs6');
  const [motivo, setMotivo] = useState('');

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Disparar rastreio opcional</h1>
        <p className={styles.subtitle}>
          Modal 105:5 · outbox mock `rastreio.disparado` · Companion ainda não consome.
        </p>
      </div>

      <Banner>{COMPANION_BLOCKER_PREFIX} Envelope Opcional + app_rastreio_* .</Banner>

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const result = enqueueOutboundPedido('rastreio.disparado', {
            participanteId,
            instrumento,
            motivoPsicologo: motivo || null,
            origem: state.origem ?? 'visao_atleta',
          });
          toast.success(result.message);
          navigate(-1);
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
                {athlete.nome}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.label}>
          Instrumento
          <select
            className={styles.input}
            value={instrumento}
            onChange={(event) => setInstrumento(event.target.value as RastreioInstrumento)}
          >
            <option value="asrs6">ASRS-6</option>
            <option value="mdq">MDQ</option>
            <option value="pgsi">PGSI</option>
            <option value="pg13r">PG-13-R</option>
            <option value="ocir">OCI-R</option>
            <option value="pq16">PQ-16</option>
          </select>
        </label>
        <label className={styles.label}>
          Motivo (opcional)
          <input
            className={styles.input}
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            placeholder="Ex.: suspeita clínica após Passo 3"
          />
        </label>
        <p className={styles.hint}>
          Origem: {state.origem ?? 'visao_atleta'} · Confirmar enfileira outbox até Companion Onda 5.
        </p>
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
            Cancelar
          </Button>
          <Button type="submit">Confirmar</Button>
        </div>
      </form>
    </div>
  );
}

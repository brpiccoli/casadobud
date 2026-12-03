import { Check, Lock } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { EmergencyPlanDraft } from '@/features/notifications/notifications.types';
import { EMERGENCY_ESCALATION_OPTIONS_MIN } from '@/features/notifications/notifications.constants';
import {
  emergencyPlanTitle,
  isEmergencyPlanComplete,
} from '@/features/notifications/notifications.utils';

import type { EmergencyPlanCardProps, PlanFieldProps } from './ProfileNotifications.types';
import { profileNotificationsStyles as styles } from './ProfileNotifications.styles';

function PlanField({ id, label, value, type = 'text', onChange }: PlanFieldProps) {
  return (
    <div className={styles.field}>
      <Label htmlFor={id} className={styles.fieldLabel}>
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        className={styles.input}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function EmergencyPlanCard({
  instituicaoLabel,
  trilha,
  primaryName,
  plan,
  onChange,
}: EmergencyPlanCardProps) {
  const complete = isEmergencyPlanComplete(plan);
  const update = (patch: Partial<EmergencyPlanDraft>) => onChange({ ...plan, ...patch });

  return (
    <section className={styles.card} aria-labelledby="emergency-plan-title">
      <h2 id="emergency-plan-title" className={styles.cardTitle}>
        {emergencyPlanTitle(trilha, instituicaoLabel)}
      </h2>
      <p className={styles.planText}>
        Quem a casadobud aciona quando um alerta vermelho não é reconhecido a tempo.
      </p>

      <div className={styles.fieldsRow}>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Contato primário</span>
          <div className={styles.inputLocked}>
            <span className={styles.inputLockedText}>Você · {primaryName}</span>
            <Lock aria-hidden />
          </div>
        </div>
        <div className={styles.field}>
          <Label htmlFor="plan-escalar" className={styles.fieldLabel}>
            Escalar ao secundário após
          </Label>
          <Select
            value={String(plan.escalarAposMin)}
            onValueChange={(value) => update({ escalarAposMin: Number(value) })}
          >
            <SelectTrigger id="plan-escalar" className={styles.selectTrigger}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {EMERGENCY_ESCALATION_OPTIONS_MIN.map((minutes) => (
                <SelectItem key={minutes} value={String(minutes)}>
                  {minutes} min
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <h3 className={styles.subTitle}>Contato secundário</h3>
      <div className={styles.fieldsRowQuad}>
        <PlanField
          id="plan-nome"
          label="Nome"
          value={plan.secundarioNome}
          onChange={(value) => update({ secundarioNome: value })}
        />
        <PlanField
          id="plan-papel"
          label="Papel"
          value={plan.secundarioPapel}
          onChange={(value) => update({ secundarioPapel: value })}
        />
        <PlanField
          id="plan-telefone"
          label="Telefone"
          type="tel"
          value={plan.secundarioTelefone}
          onChange={(value) => update({ secundarioTelefone: value })}
        />
        <PlanField
          id="plan-email"
          label="E-mail"
          type="email"
          value={plan.secundarioEmail}
          onChange={(value) => update({ secundarioEmail: value })}
        />
      </div>
      <PlanField
        id="plan-orientacao"
        label="Orientação ao secundário"
        value={plan.orientacao}
        onChange={(value) => update({ orientacao: value })}
      />

      {complete ? (
        <p className={`${styles.planStatus} ${styles.planComplete}`}>
          <Check aria-hidden />
          Plano completo
        </p>
      ) : (
        <p className={`${styles.planStatus} ${styles.planPending}`}>
          O alerta vermelho só funciona com o plano preenchido
        </p>
      )}
    </section>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Lock } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { z } from 'zod';

import { AuthField } from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { PASSWORD_MIN_LENGTH } from '@/constants/auth';
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';

import { authPageStyles as styles } from './auth.styles';

const firstAccessSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `A senha deve ter no mínimo ${PASSWORD_MIN_LENGTH} caracteres`),
    confirmPassword: z.string().min(1, 'Confirme a senha'),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });

type FirstAccessFormValues = z.infer<typeof firstAccessSchema>;

/**
 * Primeiro acesso · definir senha + vínculo (Figma 152:486).
 * Conta criada pelo dev; sem CRP/termos nesta tela (decisão 09/11).
 * Após senha: dashboard padrão da trilha é criado no 1º login (charts.service).
 * Bloqueio Companion: convite/vínculo app ↔ casadobud só na Onda 5.
 */
export function FirstAccess() {
  const { updatePassword, session } = useAuth();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  /** Mock do payload do link até Auth carregar membro + instituição. */
  const invitePreview = {
    nome: 'Pedro Clube',
    email: 'pedro.clube@demo.falecombud.com.br',
    instituicao: 'Clube Demo',
    papel: 'Psicólogo',
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FirstAccessFormValues>({
    resolver: zodResolver(firstAccessSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setSubmitError(null);
    const { error } = await updatePassword(password);
    if (error) {
      setSubmitError(error.message);
      return;
    }
    navigate(DEFAULT_AUTHENTICATED_ROUTE, { replace: true });
  });

  return (
    <AuthLayout
      title="Definir senha"
      subtitle={`${invitePreview.nome} · ${invitePreview.papel} · ${invitePreview.instituicao}. Conta criada pelo time Bud · link vale 7 dias.`}
      footer={
        session ? null : (
          <>
            Link expirado?{' '}
            <Link to={ROUTES.forgotPassword} className={styles.footerLink}>
              Peça um novo ao time Bud
            </Link>
          </>
        )
      }
    >
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <p className="mb-1 text-ui-sm text-muted-foreground">
          Vínculo: {invitePreview.email} → {invitePreview.instituicao} (mock até Auth +
          membro_grupo).
        </p>
        {submitError ? (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle className={styles.errorIcon} aria-hidden />
            <span>{submitError}</span>
          </div>
        ) : null}

        <div className={styles.fields}>
          <AuthField
            label="Nova senha"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <AuthField
            label="Confirmar senha"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
        </div>

        <Button type="submit" size="xl" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? 'Salvando…' : 'Definir senha e entrar'}
        </Button>
      </form>
    </AuthLayout>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Building2, Loader2, Lock, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { AuthField } from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { BUD_CONTACT_URL, PASSWORD_MIN_LENGTH } from '@/constants/auth';
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import {
  firstAccessSchema,
  type FirstAccessFormValues,
} from '@/features/auth/auth.schemas';
import { buildFirstAccessSubtitle } from '@/features/auth/auth.utils';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';

import { authPageStyles as styles } from './auth.styles';

export function FirstAccess() {
  const { updatePassword, session } = useAuth();
  const { email, profile, displayName } = useCurrentStaff();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const accountEmail = email || session?.user.email || null;
  const accountName =
    displayName?.trim() ||
    profile?.name?.trim() ||
    (typeof session?.user.user_metadata?.full_name === 'string'
      ? session.user.user_metadata.full_name.trim()
      : null);
  const institutionName =
    profile?.company_name?.trim() ||
    (typeof session?.user.user_metadata?.company_name === 'string'
      ? session.user.user_metadata.company_name.trim()
      : null);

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

  if (!session) {
    return (
      <AuthLayout
        title="Link expirado"
        subtitle="Esse link de primeiro acesso não é mais válido. Peça um novo ao time Bud."
        footer={
          <>
            Já tenho conta?{' '}
            <Link to={ROUTES.login} className={styles.footerLink}>
              Entrar
            </Link>
          </>
        }
      >
        <Button asChild size="xl" className={styles.submit}>
          <a href={BUD_CONTACT_URL}>Pedir novo link ao time Bud</a>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Definir sua senha"
      subtitle={buildFirstAccessSubtitle(institutionName)}
      footer={
        <Link to={ROUTES.login} className={styles.footerLink}>
          Já tenho conta
        </Link>
      }
    >
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        {submitError ? (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle className={styles.errorIcon} aria-hidden />
            <span>{submitError}</span>
          </div>
        ) : null}

        <div className={styles.fields}>
          {accountName ? (
            <AuthField label="Nome" type="text" icon={User} value={accountName} readOnly tabIndex={-1} />
          ) : null}
          {accountEmail ? (
            <AuthField
              label="Email"
              type="email"
              icon={Mail}
              value={accountEmail}
              readOnly
              tabIndex={-1}
            />
          ) : null}
          {institutionName ? (
            <AuthField
              label="Instituição"
              type="text"
              icon={Building2}
              value={institutionName}
              readOnly
              tabIndex={-1}
            />
          ) : null}
          <AuthField
            label={`Nova senha (mínimo ${PASSWORD_MIN_LENGTH} caracteres)`}
            type="password"
            icon={Lock}
            autoComplete="new-password"
            error={errors.password?.message}
            disabled={isSubmitting}
            {...register('password')}
          />
          <AuthField
            label="Confirmar senha"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            disabled={isSubmitting}
            {...register('confirmPassword')}
          />
        </div>

        <Button type="submit" size="xl" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Salvando…
            </>
          ) : (
            'Definir senha e entrar'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';

import { AuthField } from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { APP_VERSION_LABEL } from '@/config/appVersion';
import { BUD_CONTACT_URL } from '@/constants/auth';
import { DEFAULT_AUTHENTICATED_ROUTE, ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { loginSchema, type LoginFormValues } from '@/features/auth/auth.schemas';
import type { LoginLocationState } from '@/types/navigation.types';

import { authPageStyles as styles } from './auth.styles';

export function Login() {
  const { signIn } = useAuth();
  const { t } = useVocabulary();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setSubmitError(null);
    const { error } = await signIn(email, password);

    if (error) {
      setSubmitError(error.message);
      return;
    }

    const from = (location.state as LoginLocationState | null)?.from;
    navigate(from ?? DEFAULT_AUTHENTICATED_ROUTE, { replace: true });
  });

  const conjunto = t('conjunto');
  const emailPlaceholder = t('email_exemplo');
  const subtitle =
    conjunto === 'elenco'
      ? 'Entre para acompanhar o seu elenco.'
      : `Entre para acompanhar ${conjunto}.`;

  return (
    <>
      <AuthLayout
        title="Bem-vindo"
        subtitle={subtitle}
        footer={
          <>
            Ainda não tem acesso?{' '}
            <a href={BUD_CONTACT_URL} className={styles.footerLink}>
              Fale com o Bud
            </a>
          </>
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
            <AuthField
              label="Email"
              type="email"
              icon={Mail}
              autoComplete="email"
              placeholder={emailPlaceholder}
              error={errors.email?.message}
              disabled={isSubmitting}
              {...register('email')}
            />
            <AuthField
              label="Senha"
              type="password"
              icon={Lock}
              autoComplete="current-password"
              placeholder="••••••••"
              error={errors.password?.message}
              invalid={Boolean(submitError) && !errors.password}
              disabled={isSubmitting}
              {...register('password')}
            />
          </div>

          <div className={styles.forgotLinkRow}>
            <Link to={ROUTES.forgotPassword} className={styles.link}>
              Esqueci minha senha
            </Link>
          </div>

          <Button type="submit" size="xl" className={styles.submit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Entrando…
              </>
            ) : (
              'Entrar'
            )}
          </Button>
        </form>
      </AuthLayout>
      <p className={styles.appVersion} aria-label={`Versão publicada ${APP_VERSION_LABEL}`}>
        {APP_VERSION_LABEL}
      </p>
    </>
  );
}

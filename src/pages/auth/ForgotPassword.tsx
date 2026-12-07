import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';

import mailCheckUrl from '@/assets/auth/mail-check.svg';
import { AuthField } from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from '@/features/auth/auth.schemas';
import { maskEmail } from '@/features/auth/auth.utils';

import { authPageStyles as styles } from './auth.styles';

const RESEND_COOLDOWN_SECONDS = 60;

type ForgotPasswordLocationState = {
  forgotPasswordEmail?: string;
};

export function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const { t } = useVocabulary();
  const navigate = useNavigate();
  const location = useLocation();
  const locationEmail = (location.state as ForgotPasswordLocationState | null)?.forgotPasswordEmail;
  const isSentRoute = location.pathname === ROUTES.forgotPasswordSent;
  const [sentTo, setSentTo] = useState<string | null>(
    isSentRoute && locationEmail ? locationEmail : null,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(
    isSentRoute && locationEmail ? RESEND_COOLDOWN_SECONDS : 0,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (isSentRoute && !locationEmail) {
      navigate(ROUTES.forgotPassword, { replace: true });
    }
  }, [isSentRoute, locationEmail, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const onSubmit = handleSubmit(async ({ email }) => {
    setSubmitError(null);
    // Sempre mesma resposta na UI (não revelar se o e-mail existe).
    await requestPasswordReset(email);
    setSentTo(email);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    navigate(ROUTES.forgotPasswordSent, {
      replace: true,
      state: { forgotPasswordEmail: email } satisfies ForgotPasswordLocationState,
    });
  });

  const handleResend = async () => {
    if (!sentTo || cooldown > 0) return;
    await requestPasswordReset(sentTo);
    toast.success('Link reenviado');
    setCooldown(RESEND_COOLDOWN_SECONDS);
  };

  if (sentTo) {
    return (
      <AuthLayout title="Link enviado" subtitle="Agora é só conferir seu email.">
        <div className={styles.form}>
          <span className={styles.sentIconWrap} aria-hidden>
            <img src={mailCheckUrl} alt="" className="size-7" />
          </span>
          <p className={styles.sentText}>
            Enviamos o link de redefinição para{' '}
            <span className={styles.sentEmail}>{maskEmail(sentTo)}</span>. Ele vale por 1 hora.
          </p>
          <Button asChild size="xl" className={styles.submit}>
            <Link to={ROUTES.login}>Voltar ao login</Link>
          </Button>
          <p className={styles.resendRow}>
            Não chegou?{' '}
            <button
              type="button"
              className={styles.resendButton}
              onClick={() => void handleResend()}
              disabled={cooldown > 0}
            >
              {cooldown > 0 ? `Reenviar em ${cooldown}s` : 'Reenviar'}
            </button>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Recuperar senha"
      subtitle="Digite o email da sua conta e enviaremos um link para você criar uma senha nova."
      footer={
        <Link to={ROUTES.login} className={styles.footerLink}>
          Voltar ao login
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

        <AuthField
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder={t('email_exemplo')}
          error={errors.email?.message}
          disabled={isSubmitting}
          {...register('email')}
        />

        <Button type="submit" size="xl" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Enviando…
            </>
          ) : (
            'Enviar link'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}

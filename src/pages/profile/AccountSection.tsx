import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { profileNameSchema, type ProfileNameFormValues } from '@/features/auth/auth.schemas';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { useCurrentStaff } from '@/hooks/useCurrentStaff';
import { useUpdateStaffProfileMutation } from '@/hooks/useStaffProfileQuery';

import { profilePageStyles as styles } from './Profile.styles';

export function AccountSection() {
  const { displayName, roleLabel, initials, avatarUrl, email } = useCurrentStaff();
  const { instituicaoNome, t } = useVocabulary();
  const { mutateAsync: updateProfile } = useUpdateStaffProfileMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileNameFormValues>({
    resolver: zodResolver(profileNameSchema),
    defaultValues: { name: displayName },
  });

  useEffect(() => {
    reset({ name: displayName });
  }, [displayName, reset]);

  const onSubmit = handleSubmit(async ({ name }) => {
    try {
      await updateProfile({ name });
      toast.success('Nome atualizado.');
    } catch {
      toast.error('Não foi possível salvar seu nome.');
    }
  });

  return (
    <section className={styles.section} aria-labelledby="profile-account-title">
      <h2 id="profile-account-title" className={styles.sectionTitle}>
        Conta
      </h2>

      <div className={styles.identityRow}>
        <Avatar size="lg">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className={styles.identity}>
          <span className={styles.identityName}>{displayName}</span>
          {roleLabel ? (
            <span className={styles.identityRole}>
              {roleLabel}
              {instituicaoNome ? ` · ${instituicaoNome}` : ` · ${t('instituicao')}`}
            </span>
          ) : null}
        </div>
      </div>

      <form className={styles.fieldsRow} onSubmit={onSubmit} noValidate>
        <div className={styles.field}>
          <Label htmlFor="profile-name">Nome</Label>
          <Input
            id="profile-name"
            autoComplete="name"
            aria-invalid={errors.name ? true : undefined}
            {...register('name')}
          />
          {errors.name ? <p className={styles.fieldError}>{errors.name.message}</p> : null}
        </div>
        <div className={styles.field}>
          <Label htmlFor="profile-email">E-mail</Label>
          <Input id="profile-email" value={email} readOnly />
          <p className={styles.inviteHint}>Troca de e-mail fica com o suporte.</p>
        </div>
        {isDirty ? (
          <div className={styles.inlineActions}>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando…' : 'Salvar'}
            </Button>
            <Button
              type="button"
              variant="quiet"
              size="sm"
              onClick={() => reset({ name: displayName })}
            >
              Cancelar
            </Button>
          </div>
        ) : null}
      </form>
    </section>
  );
}

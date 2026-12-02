import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';

import { AuthField } from '@/components/auth/AuthField';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { changePasswordSchema, type ChangePasswordFormValues } from '@/features/auth/auth.schemas';

import { profilePageStyles as styles } from './Profile.styles';

export function SecuritySection() {
  const { changePassword } = useAuth();
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const close = () => {
    setOpen(false);
    reset();
  };

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    const { error } = await changePassword(currentPassword, newPassword);

    if (error) {
      toast.error(error.message);
      return;
    }

    close();
    toast.success('Senha alterada com sucesso.');
  });

  return (
    <section className={styles.section} aria-labelledby="profile-security-title">
      <h2 id="profile-security-title" className={styles.sectionTitle}>
        Segurança
      </h2>
      <p className={styles.planText}>Proteja o acesso à sua conta.</p>
      <Button variant="ghost" className={styles.securitySubmit} onClick={() => setOpen(true)}>
        <Lock />
        Alterar senha
      </Button>

      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Alterar senha</DialogTitle>
            <DialogDescription>
              Informe a senha atual e a nova senha (mínimo 8 caracteres).
            </DialogDescription>
          </DialogHeader>
          <form className={styles.securityForm} onSubmit={onSubmit} noValidate>
            <AuthField
              label="Senha atual"
              type="password"
              icon={Lock}
              autoComplete="current-password"
              placeholder="••••••••"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
            <AuthField
              label="Nova senha"
              type="password"
              icon={Lock}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={close}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Alterando…' : 'Salvar senha'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}

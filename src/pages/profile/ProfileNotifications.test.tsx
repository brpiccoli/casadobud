import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { VocabularyProvider } from '@/contexts/VocabularyContext';
import { NOTIFICATION_PREFS_STORAGE_KEY } from '@/features/notifications/notifications.constants';

import { ProfileNotifications } from './ProfileNotifications';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));
vi.mock('@/hooks/useCurrentStaff', () => ({
  useCurrentStaff: () => ({ displayName: 'Bruno Perna' }),
}));

function renderPage(papel: 'psicologo' | 'gestao' = 'psicologo') {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter>
        <VocabularyProvider tipo="clube" papel={papel} instituicaoNome="Juventus Mooca">
          <ProfileNotifications />
        </VocabularyProvider>
      </MemoryRouter>,
    ),
  };
}

describe('ProfileNotifications', () => {
  beforeEach(() => {
    window.localStorage.removeItem(NOTIFICATION_PREFS_STORAGE_KEY);
  });

  it('traz o plano de emergência dentro de Notificações por e-mail, em texto humano', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Notificações por e-mail' })).toBeInTheDocument();
    expect(screen.getByText('Plano de emergência do Clube')).toBeInTheDocument();
    expect(screen.getByText('Você · Bruno Perna')).toBeInTheDocument();
    expect(screen.getByText('Alerta vermelho · sempre')).toBeInTheDocument();
    expect(screen.getByText('Quando')).toBeInTheDocument();
    expect(screen.getByText('Assunto:')).toHaveTextContent('Novo alerta âmbar · Juventus Mooca');

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/rastreio|evento|SLA|RPC|mock|scaffolding|outbox|companion/i);
  });

  it('marca o plano como completo só com o contato secundário preenchido', async () => {
    const { user } = renderPage();
    expect(screen.getByText('O alerta vermelho só funciona com o plano preenchido')).toBeVisible();

    await user.type(screen.getByLabelText('Nome'), 'Dra. Lúcia Prado');
    await user.type(screen.getByLabelText('Telefone'), '11988772210');
    await user.type(screen.getByLabelText('E-mail'), 'lucia@clube.com.br');

    expect(screen.getByText('Plano completo')).toBeVisible();
  });

  it('troca a prévia do e-mail ao mudar o Como', async () => {
    const { user } = renderPage();

    expect(screen.getByText('Assunto:')).toHaveTextContent('Novo alerta âmbar · Juventus Mooca');
    await user.click(screen.getByRole('button', { name: 'Tudo junto num resumo' }));
    expect(screen.getByText('Assunto:')).toHaveTextContent('Seu resumo de quinta, 3 de dezembro');
    expect(screen.getByText('Ver tudo na casadobud')).toBeInTheDocument();
  });

  it('salva frequência, dias e horário no formato de membro_preferencia', async () => {
    const { user } = renderPage();

    await user.click(screen.getByRole('button', { name: 'Semanal' }));
    await user.click(screen.getByRole('button', { name: 'Salvar preferências' }));

    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw ?? '{}') as {
      frequencia: string;
      membro_preferencia: {
        notif_frequencia: string;
        notif_hora: string;
        notif_dias: number[];
      };
    };
    expect(parsed.frequencia).toBe('semanal');
    expect(parsed.membro_preferencia.notif_frequencia).toBe('semanal');
    expect(parsed.membro_preferencia.notif_hora).toBe('08:00');
    expect(parsed.membro_preferencia.notif_dias).toEqual([1, 2, 3, 4, 5]);
  });

  it('quem não é psicólogo não vê o plano', () => {
    renderPage('gestao');
    const page = within(document.body);
    expect(page.queryByText('Plano de emergência do Clube')).not.toBeInTheDocument();
  });
});

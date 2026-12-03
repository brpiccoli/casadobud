import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { VocabularyProvider } from '@/contexts/VocabularyContext';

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
  it('traz o plano de emergência dentro de Notificações por e-mail, em texto humano', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Notificações por e-mail' })).toBeInTheDocument();
    expect(screen.getByText('Plano de emergência do clube')).toBeInTheDocument();
    expect(screen.getByText('Você · Bruno Perna')).toBeInTheDocument();
    expect(screen.getByText('Alerta vermelho · sempre')).toBeInTheDocument();
    expect(screen.getByText('Assunto:')).toHaveTextContent('Novo alerta âmbar · Juventus Mooca');

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/rastreio|evento|SLA|RPC|mock|escala para/i);
  });

  it('marca o plano como completo só com o contato secundário preenchido', async () => {
    const { user } = renderPage();
    expect(screen.getByText(/Sem o plano completo, o alerta vermelho não escala/)).toBeVisible();

    await user.type(screen.getByLabelText('Nome'), 'Dra. Lúcia Prado');
    await user.type(screen.getByLabelText('Telefone'), '11988772210');
    await user.type(screen.getByLabelText('E-mail'), 'lucia@clube.com.br');

    expect(screen.getByText('Plano completo')).toBeVisible();
  });

  it('quem não é psicólogo não vê o plano', () => {
    renderPage('gestao');
    const page = within(document.body);
    expect(page.queryByText('Plano de emergência do clube')).not.toBeInTheDocument();
  });
});

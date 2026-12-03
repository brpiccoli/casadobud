import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { VocabularyProvider } from '@/contexts/VocabularyContext';

import { Profile } from './Profile';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ signOut: vi.fn(), changePassword: vi.fn() }),
}));
vi.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({ isDarkMode: true, setMode: vi.fn() }),
}));
vi.mock('@/hooks/useCurrentStaff', () => ({
  useCurrentStaff: () => ({
    displayName: 'Bruno Perna',
    roleLabel: 'Psicólogo',
    initials: 'BP',
    avatarUrl: null,
    email: 'bruno@clube.com.br',
  }),
}));
vi.mock('@/hooks/useStaffProfileQuery', () => ({
  useUpdateStaffProfileMutation: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock('@/hooks/useRoster', () => ({
  useRosterQuery: () => ({
    data: {
      athletes: Array.from({ length: 23 }, (_, index) => ({ id: `a-${index}` })),
      categorias: [],
    },
  }),
}));

function renderPage(tipo: 'clube' | 'escola' = 'clube') {
  return render(
    <MemoryRouter>
      <VocabularyProvider tipo={tipo} papel="psicologo" instituicaoNome="Juventus Mooca">
        <Profile />
      </VocabularyProvider>
    </MemoryRouter>,
  );
}

describe('Profile', () => {
  it('tem uma entrada só de preferências, sem card de plano de emergência', () => {
    renderPage();

    const headings = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent);
    expect(headings).toEqual(['Conta', 'Segurança', 'Preferências', 'Seu link de convite']);
    expect(screen.queryByText(/plano de emergência/i)).not.toBeInTheDocument();

    const preferences = within(screen.getByRole('region', { name: 'Preferências' }));
    expect(preferences.getByLabelText('Tema claro')).toBeInTheDocument();
    expect(
      preferences.getByRole('button', { name: 'Notificações por e-mail' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sair da conta/ })).toBeInTheDocument();
  });

  it('mostra o atalho para o elenco com a contagem de vinculados', () => {
    renderPage();

    expect(screen.getByText('23 atletas vinculados')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver elenco →' })).toHaveAttribute('href', '/elenco');
  });

  it('usa participantes fora do clube', () => {
    renderPage('escola');

    expect(screen.getByText('23 participantes vinculados')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver participantes →' })).toHaveAttribute(
      'href',
      '/participantes',
    );
  });

  it('não usa jargão técnico', () => {
    renderPage();

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/somente leitura|RPC|mock|SLA|endpoint|payload/i);
  });
});

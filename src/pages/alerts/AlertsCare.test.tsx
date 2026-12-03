import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { resetAthletesStore } from '@/features/athletes/athletes.service';

import { AlertsCare } from './AlertsCare';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function renderAlerts() {
  const router = createMemoryRouter([{ path: '/alertas', Component: AlertsCare }], {
    initialEntries: ['/alertas'],
  });

  return {
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  };
}

describe('AlertsCare', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    resetAthletesStore();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mostra a fila sem rótulo de contato nem origem de rastreio ou evento', async () => {
    renderAlerts();
    await screen.findByRole('heading', { name: 'Alertas e cuidado' });

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/Registrar contato|Nota do contato|rastreio|evento|gatilho/i);
    expect(screen.getByRole('button', { name: 'Registrar intervenção' })).toBeInTheDocument();
  });

  it('abre o mesmo modal da ficha do atleta e fecha o alerta ao registrar', async () => {
    const { user } = renderAlerts();
    await screen.findByRole('heading', { name: 'Alertas e cuidado' });
    expect(screen.getAllByText('João S.').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Registrar intervenção' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('switch', { name: 'Fechar o alerta vermelho' })).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Seguro com plano' }));
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));

    await waitFor(() => expect(screen.queryByText('João S.')).not.toBeInTheDocument());
    expect(screen.getAllByText('Pedro L.').length).toBeGreaterThan(0);
  });

  it('alerta de grupo não oferece intervenção individual', async () => {
    const { user } = renderAlerts();
    await screen.findByRole('heading', { name: 'Alertas e cuidado' });

    await user.click(screen.getByRole('button', { name: /3 pesquisas vencidas/ }));
    expect(screen.queryByRole('button', { name: 'Registrar intervenção' })).not.toBeInTheDocument();
    expect(screen.getByText(/Este alerta é do grupo/)).toBeInTheDocument();
  });
});

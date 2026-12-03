import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { toast } from 'sonner';

import { VocabularyProvider } from '@/contexts/VocabularyContext';
import { fetchAthleteClinical, resetAthletesStore } from '@/features/athletes/athletes.service';
import { listAthleteCheckins } from '@/features/checkins/checkins.service';
import { AthleteView } from '@/pages/athletes/AthleteView';

import { PrescribeCheckinDialog } from './PrescribeCheckinDialog';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function withProviders(children: React.ReactNode) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <VocabularyProvider tipo="clube">{children}</VocabularyProvider>
    </QueryClientProvider>
  );
}

function renderDialog(initialParticipanteId?: string) {
  const onOpenChange = vi.fn();
  return {
    onOpenChange,
    user: userEvent.setup(),
    ...render(
      withProviders(
        <PrescribeCheckinDialog
          open
          onOpenChange={onOpenChange}
          initialParticipanteId={initialParticipanteId}
        />,
      ),
    ),
  };
}

function itemsCounter(dialog: HTMLElement, text: string) {
  return within(dialog).getByText(
    (_, element) => element?.tagName === 'P' && element.textContent === text,
  );
}

describe('PrescribeCheckinDialog', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    vi.mocked(toast.success).mockClear();
    resetAthletesStore();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('abre no Pré-definido com o Hooper, lembrete padrão e sem texto técnico', async () => {
    renderDialog();
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByRole('heading', { name: 'Prescrever check-in' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('tab', { name: 'Pré-definido' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      within(dialog).getByText('5 itens · 45 seg · sono, fadiga, dor, estresse, humor'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Sono, fadiga, dor, estresse, humor')).toBeInTheDocument();
    expect(within(dialog).getByText('0/5')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /Horário do lembrete: Horário 09:00/ }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /Repetir a cada 4 h até responder/ }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Máximo 3 por dia/ })).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /Início: Hoje · 09:00/ }),
    ).toBeInTheDocument();

    const text = dialog.textContent ?? '';
    expect(text).not.toMatch(/Modal|99:1068|outbox|mock|Companion|Onda|RPC/i);
    expect(await within(dialog).findByRole('button', { name: 'Prescrever' })).toBeEnabled();
  });

  it('só oferece cadência, duração e contexto da definição única', async () => {
    renderDialog();
    const dialog = await screen.findByRole('dialog');

    const cadencia = within(within(dialog).getByRole('group', { name: 'Cadência' }));
    expect(cadencia.getAllByRole('button').map((item) => item.textContent)).toEqual([
      'Diário',
      '3× por semana',
      'Semanal',
    ]);
    const duracao = within(within(dialog).getByRole('group', { name: 'Duração em semanas' }));
    expect(duracao.getAllByRole('button').map((item) => item.textContent)).toEqual([
      '2',
      '4',
      '8 semanas',
    ]);
    const contexto = within(within(dialog).getByRole('group', { name: 'Contexto' }));
    expect(contexto.getAllByRole('button').map((item) => item.textContent)).toEqual([
      'Pós-lesão',
      'Viagem',
      'Pré-competição',
      'Outro',
    ]);
  });

  it('Outro exige um texto curto antes de prescrever', async () => {
    const { user } = renderDialog();
    const dialog = await screen.findByRole('dialog');
    const submit = await within(dialog).findByRole('button', { name: 'Prescrever' });

    await user.click(within(dialog).getByRole('button', { name: 'Outro' }));
    expect(submit).toBeDisabled();
    await user.type(within(dialog).getByLabelText('Contexto em texto curto'), 'Concentração');
    expect(submit).toBeEnabled();
  });

  it('Novo check-in: prévia mostra os itens como o atleta verá e cria o modelo próprio', async () => {
    const { user, onOpenChange } = renderDialog('atl-s17-06');
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('tab', { name: 'Novo check-in' }));

    const submit = within(dialog).getByRole('button', { name: 'Prescrever' });
    expect(submit).toBeDisabled();
    expect(itemsCounter(dialog, 'Itens · 0 de 7')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Nome do check-in'), 'Pós-lesão · joelho');
    await user.type(within(dialog).getByLabelText('Item 1'), 'Dor no joelho hoje');
    await user.type(within(dialog).getByLabelText('Item 2'), 'Confiança para treinar');
    await user.type(within(dialog).getByLabelText('Item 3'), 'Sono');

    expect(itemsCounter(dialog, 'Itens · 3 de 7')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Dor no joelho hoje, confiança para treinar, sono'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('0/3')).toBeInTheDocument();
    expect(within(dialog).getByText(/Check-in de hoje · 30 seg/)).toBeInTheDocument();

    await waitFor(() => expect(submit).toBeEnabled());
    await user.click(submit);

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(toast.success).toHaveBeenCalledWith(
      'Check-in prescrito para Caio F.',
      expect.objectContaining({ description: 'Chega ao atleta quando o app estiver conectado.' }),
    );
    const prescribed = listAthleteCheckins('atl-s17-06');
    expect(prescribed).toHaveLength(1);
    expect(prescribed[0]?.modelo.itens.map((item) => item.label)).toEqual([
      'Dor no joelho hoje',
      'Confiança para treinar',
      'Sono',
    ]);
  });

  it('limita o check-in rápido a 7 itens', async () => {
    const { user } = renderDialog();
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('tab', { name: 'Novo check-in' }));

    for (let index = 0; index < 4; index += 1) {
      await user.click(within(dialog).getByRole('button', { name: /Adicionar item/ }));
    }
    expect(itemsCounter(dialog, 'Itens · 0 de 7')).toBeInTheDocument();
    expect(within(dialog).getAllByLabelText(/^Item \d$/)).toHaveLength(7);
    expect(within(dialog).getByRole('button', { name: /Adicionar item/ })).toBeDisabled();
  });

  it('avisa quando a nova prescrição substitui um check-in ativo', async () => {
    const { user } = renderDialog('atl-s17-01');
    const dialog = await screen.findByRole('dialog');

    expect(
      await within(dialog).findByText(
        '1 atleta já tem um check-in ativo. A nova prescrição substitui a anterior.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Elenco Sub-20' }));
    expect(within(dialog).queryByText(/já tem(?:m)? um check-in ativo/)).not.toBeInTheDocument();
  });
});

describe('Prescrever check-in sobre a Visão do atleta', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    resetAthletesStore();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('abre como modal sem trocar de rota e o atleta ganha o check-in como série', async () => {
    const router = createMemoryRouter(
      [
        { path: '/atletas/:participanteId', Component: AthleteView },
        { path: '/graficos', Component: () => <p>Dashboard</p> },
      ],
      { initialEntries: ['/atletas/atl-s20-09'] },
    );
    const user = userEvent.setup();
    render(withProviders(<RouterProvider router={router} />));
    await screen.findByRole('heading', { name: 'Renato Vieira' });

    await user.click(screen.getByRole('button', { name: 'Prescrever check-in' }));
    const dialog = await screen.findByRole('dialog');
    expect(router.state.location.pathname).toBe('/atletas/atl-s20-09');
    expect(await within(dialog).findByRole('button', { name: 'Renato V.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(dialog).getByRole('tab', { name: 'Novo check-in' }));
    await user.type(within(dialog).getByLabelText('Nome do check-in'), 'Viagem');
    await user.type(within(dialog).getByLabelText('Item 1'), 'Sono');
    await user.click(within(dialog).getByRole('button', { name: 'Prescrever' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/atletas/atl-s20-09');
    expect(await screen.findByText('Prescrição ativa · check-in diário')).toBeInTheDocument();
    expect(
      await screen.findByRole('tab', { name: /Viagem · 1 item · 0 de 28/ }),
    ).toBeInTheDocument();

    const snapshot = await fetchAthleteClinical('atl-s20-09');
    expect(snapshot?.prescricao?.cadencia).toBe('diário');
  });
});

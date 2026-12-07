import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { VocabularyProvider } from '@/contexts/VocabularyContext';
import { buildSessionContext } from '@/features/bud/bud.context';
import { getActiveSpec } from '@/features/bud/bud.store';
import { hashGraphSpec } from '@/features/bud/graphSpec.utils';
import { buildTemplateSpec } from '@/features/charts/charts.templates';
import { createChatSession, type ChatSession } from '@/features/chat/chat.session';
import { runChatTurn } from '@/features/chat/chat.turn';
import type { ChartBuilderLocationState } from '@/types/navigation.types';

import { ChartBuilder } from './ChartBuilder';

const mocks = vi.hoisted(() => ({
  session: null as ChatSession | null,
  addChart: vi.fn(),
  saveConversation: vi.fn(),
}));

vi.mock('@/hooks/useChatSession', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useChatSession')>();
  return {
    ...actual,
    useChatSession: () => mocks.session!,
  };
});

vi.mock('@/hooks/useCurrentStaff', () => ({
  useCurrentStaff: () => ({ displayName: 'Bruno Perna' }),
}));

vi.mock('@/hooks/useDashboardChartsQuery', () => ({
  useAddDashboardChart: () => mocks.addChart,
}));

vi.mock('@/hooks/useStaffConversationsQuery', () => ({
  useStaffConversationsQuery: () => ({ data: [] }),
}));

vi.mock('@/hooks/useStaffConversationMutations', () => ({
  useSaveStaffConversationMutation: () => ({ mutate: mocks.saveConversation }),
}));

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function renderBuilder(path: string, state?: ChartBuilderLocationState) {
  const router = createMemoryRouter(
    [
      { path: '/graficos', element: <p>Dashboard</p> },
      { path: '/graficos/novo', Component: ChartBuilder },
      { path: '/graficos/novo/:graphId', Component: ChartBuilder },
    ],
    { initialEntries: [{ pathname: path, state }] },
  );

  return {
    router,
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider client={new QueryClient()}>
        <VocabularyProvider tipo="clube">
          <RouterProvider router={router} />
        </VocabularyProvider>
      </QueryClientProvider>,
    ),
  };
}

function createSession() {
  let count = 0;
  return createChatSession('test-user', {
    saveToDashboard: async () => 'dash-1',
    storage: memoryStorage(),
    createId: () => {
      count += 1;
      return `id-${count}`;
    },
  });
}

describe('construtor de gráfico', () => {
  beforeEach(() => {
    mocks.addChart.mockReset().mockResolvedValue(undefined);
    mocks.saveConversation.mockReset();
    mocks.session = createSession();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
  });

  it('modelo pronto vira rascunho com os nomes dos eixos já preenchidos', async () => {
    renderBuilder('/graficos/novo', { template: 'barras' });

    expect(
      await screen.findByRole('heading', { name: 'Barras · rascunho' }, { timeout: 8_000 }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Eixo X (horizontal)')).toHaveValue('Dia da semana');
    expect(screen.getByLabelText('Eixo Y (vertical)')).toHaveValue('Check-ins');
    expect(screen.getByText('Nome que aparece no gráfico')).toBeInTheDocument();
  }, 20_000);

  it('editar o nome do eixo gera uma nova versão e não aceita eixo vazio', async () => {
    const { user } = renderBuilder('/graficos/novo', { template: 'linha' });

    const vertical = await screen.findByLabelText('Eixo Y (vertical)', {}, { timeout: 8_000 });
    await user.clear(vertical);
    await user.type(vertical, 'Atletas ativos');
    await user.tab();

    await waitFor(() => {
      const drafts = Object.values(mocks.session!.store.getState().drafts);
      expect(getActiveSpec(drafts[0])?.eixo_y?.rotulo).toBe('Atletas ativos');
    });

    await user.clear(screen.getByLabelText('Eixo Y (vertical)'));
    await user.tab();

    expect(await screen.findByText('Dê um nome ao eixo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Eixo Y (vertical)')).toHaveValue('Atletas ativos');
  }, 20_000);

  it('o chat do construtor usa a mesma conversa do chat principal', async () => {
    const session = mocks.session!;
    const context = buildSessionContext({ userName: 'Bruno Perna', screen: 'chat' });
    const created = await session
      .executorFor('conv-1')
      .createGraph(buildTemplateSpec('linha'), context);
    if (!created.ok || created.nome !== 'criar_grafico') throw new Error('rascunho não criado');
    const graphId = created.dados.id;

    const { user } = renderBuilder(`/graficos/novo/${graphId}`, { conversationId: 'conv-1' });

    const input = await screen.findByRole('textbox', { name: 'Mensagem para o Bud' });
    await user.click(input);
    await user.paste('Mostra só as últimas 7 dias');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      const texts = session.store.getThread('conv-1').messages.map((message) => message.text);
      expect(texts).toContain('Mostra só as últimas 7 dias');
    });
    expect(
      Object.keys(session.store.getState().threads).filter((key) => key.startsWith('builder:')),
    ).toEqual([]);
    await waitFor(() => expect(mocks.saveConversation).toHaveBeenCalled());
    expect(mocks.saveConversation).toHaveBeenCalledWith(expect.objectContaining({ id: 'conv-1' }));
  }, 20_000);

  it('o mesmo pedido gera o mesmo gráfico no chat e no construtor', async () => {
    const session = mocks.session!;
    const text = 'Crie um gráfico de check-ins em barras por dia do Sub-17';

    await runChatTurn({
      session,
      threadKey: 'conv-chat',
      text,
      baseContext: buildSessionContext({ userName: 'Bruno Perna', screen: 'chat' }),
    });
    await runChatTurn({
      session,
      threadKey: 'conv-builder',
      text,
      baseContext: buildSessionContext({ userName: 'Bruno Perna', screen: 'builder' }),
    });

    const specs = Object.values(session.store.getState().drafts).map((draft) =>
      getActiveSpec(draft),
    );
    expect(specs).toHaveLength(2);
    const [chatSpec, builderSpec] = specs;
    if (!chatSpec || !builderSpec) throw new Error('gráficos não criados');
    expect(hashGraphSpec(builderSpec)).toBe(hashGraphSpec(chatSpec));
  }, 20_000);
});

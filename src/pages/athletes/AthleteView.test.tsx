import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { VocabularyProvider } from '@/contexts/VocabularyContext';
import { resetAthletesStore } from '@/features/athletes/athletes.service';

import { AthleteView } from './AthleteView';

vi.mock('sonner', () => ({ toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() } }));

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function renderAthlete(participanteId = 'atl-s17-03') {
  const router = createMemoryRouter(
    [
      { path: '/atletas/:participanteId', Component: AthleteView },
      { path: '/graficos', Component: () => <p>Dashboard</p> },
    ],
    { initialEntries: [`/atletas/${participanteId}`] },
  );

  return {
    user: userEvent.setup(),
    router,
    ...render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <VocabularyProvider tipo="clube">
          <RouterProvider router={router} />
        </VocabularyProvider>
      </QueryClientProvider>,
    ),
  };
}

describe('AthleteView', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    resetAthletesStore();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renderiza os blocos clínicos do seed sem texto técnico, rastreio ou SMHAT individual', async () => {
    renderAthlete();

    expect(await screen.findByRole('heading', { name: 'Rafael Mendes' })).toBeInTheDocument();
    expect(
      screen.getByText('Linha do tempo clínica · PHQ-9 e GAD-7 por janela'),
    ).toBeInTheDocument();
    expect(screen.getByText('Radar dos 7 domínios')).toBeInTheDocument();
    expect(screen.getByText('Check-ins')).toBeInTheDocument();
    expect(screen.getByText('Alertas e intervenções')).toBeInTheDocument();
    expect(screen.getByText('Alerta vermelho · reaberto')).toBeInTheDocument();
    expect(screen.getByText('Prescrição ativa · check-in diário')).toBeInTheDocument();
    expect(screen.getByText('6 dias abaixo da base · z −1,8')).toBeInTheDocument();
    expect(screen.getByText(/· Presencial$/)).toBeInTheDocument();
    expect(screen.getByText(/reaberto após/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resumo do Bud' })).toBeInTheDocument();

    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(
      /Disparar pesquisa|Registrar contato|rastreio|gatilho|SMHAT2 individual/i,
    );
    expect(text).not.toMatch(/Onda 5|BLOQUEIO|Companion|outbox|mock|RPC|Sync/i);
    expect(text).not.toMatch(/\bitem\s*9\b/i);
    expect(screen.queryByRole('button', { name: /SMHAT/i })).not.toBeInTheDocument();
  });

  it('gera Resumo do Bud em versões e mostra a mais recente', async () => {
    const { user } = renderAthlete();
    await screen.findByRole('heading', { name: 'Rafael Mendes' });

    await user.click(screen.getByRole('button', { name: 'Resumo do Bud' }));
    expect(await screen.findByText('Rafael M. em linguagem simples')).toBeInTheDocument();
    expect(screen.getByText('Como está agora')).toBeInTheDocument();
    expect(screen.getByText(/versão 1/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Gerar novo' }));
    expect(await screen.findByText(/versão 2/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver anteriores (1)' })).toBeInTheDocument();
  });

  it('breadcrumb volta para Gráficos', async () => {
    const { user, router } = renderAthlete();
    await screen.findByRole('heading', { name: 'Rafael Mendes' });

    await user.click(screen.getByRole('link', { name: 'Voltar para Gráficos' }));
    expect(router.state.location.pathname).toBe('/graficos');
  });

  it('mostra o mínimo de check-ins quando não há linha de base', async () => {
    renderAthlete('atl-s17-09');
    await screen.findByRole('heading', { name: 'Diego Santos' });

    expect(
      screen.getByText(/Mínimo de 10 check-ins para a linha de base \(tem\s+6\)/),
    ).toBeInTheDocument();
  });

  it('registra intervenção sem alerta aberto e ela aparece no bloco Intervenções', async () => {
    const { user } = renderAthlete('atl-s17-04');
    await screen.findByRole('heading', { name: 'Lucas Pereira' });
    expect(screen.getByText('Nenhum alerta ou intervenção ainda.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Registrar intervenção' }));
    const dialog = await screen.findByRole('dialog');
    const register = within(dialog).getByRole('button', { name: 'Registrar' });
    expect(register).toBeDisabled();

    await user.click(within(dialog).getByRole('button', { name: 'Telefone' }));
    await user.type(within(dialog).getByLabelText('Nota da intervenção'), 'Conversa rápida');
    await user.click(within(dialog).getByRole('button', { name: 'Seguro com plano' }));
    expect(within(dialog).queryByText(/Fechar o alerta/)).not.toBeInTheDocument();
    expect(register).toBeEnabled();

    await user.click(register);

    expect(await screen.findByText(/· Telefone$/)).toBeInTheDocument();
    expect(screen.getByText('“Conversa rápida”')).toBeInTheDocument();
  });

  it('Passo 3 preenchido pela metade bloqueia o registro', async () => {
    const { user } = renderAthlete('atl-s17-03');
    await screen.findByRole('heading', { name: 'Rafael Mendes' });

    await user.click(screen.getByRole('button', { name: 'Registrar intervenção' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Seguro com plano' }));
    expect(within(dialog).getByRole('button', { name: 'Registrar' })).toBeEnabled();

    await user.click(within(dialog).getByRole('button', { name: 'Tratar aqui' }));
    expect(within(dialog).getByRole('button', { name: 'Registrar' })).toBeDisabled();
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Complete os quatro eixos');
  });

  it('fechar o alerta ao registrar remove o alerta aberto', async () => {
    const { user } = renderAthlete('atl-s17-01');
    await screen.findByRole('heading', { name: 'João Silva' });
    expect(screen.getByText('1 alerta aberto')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Registrar intervenção' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('switch', { name: 'Fechar o alerta vermelho' })).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Seguro com plano' }));
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));

    expect(await screen.findByText('fechou alerta vermelho')).toBeInTheDocument();
    expect(screen.queryByText('1 alerta aberto')).not.toBeInTheDocument();
  });
});

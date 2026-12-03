import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { NewChartDialog } from './NewChartDialog';

function renderDialog() {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    onSelectTemplate: vi.fn(),
    onCreateWithBud: vi.fn(),
  };
  render(<NewChartDialog {...props} />);
  return props;
}

describe('NewChartDialog', () => {
  it('mostra os 6 cards (5 modelos + Criar com o Bud) e nenhum botão Cancelar solto', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog');
    const names = ['Linha', 'Barras', 'Donut', 'Área', 'Indicador (KPI)', 'Criar com o Bud'];
    names.forEach((name) => {
      expect(
        within(dialog).getByRole('button', { name: new RegExp(name.replace(/[()]/g, '\\$&')) }),
      ).toBeInTheDocument();
    });
    expect(within(dialog).queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
  });

  it('fecha pelo X do canto', async () => {
    const props = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /fechar|close/i }));

    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it('o donut do modelo mostra só o anel, sem o número', () => {
    renderDialog();

    expect(within(screen.getByRole('button', { name: /Donut/ })).queryByText(/%/)).toBeNull();
  });

  it('escolher um modelo e Criar com o Bud chamam os handlers certos', async () => {
    const props = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /Barras/ }));
    await userEvent.click(screen.getByRole('button', { name: /Criar com o Bud/ }));

    expect(props.onSelectTemplate).toHaveBeenCalledWith('barras');
    expect(props.onCreateWithBud).toHaveBeenCalled();
  });
});

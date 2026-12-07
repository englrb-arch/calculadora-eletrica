import { render, screen, userEvent } from '@testing-library/react-native';

import { downloadAllStoredData } from '@/shared/lib/storage/downloadAllStoredData';

import { ErrorState, LoadingState } from './ScreenStates';

jest.mock('@/shared/lib/storage/downloadAllStoredData', () => ({
  downloadAllStoredData: jest.fn().mockResolvedValue(undefined),
}));

describe('LoadingState', () => {
  it('announces that content is loading', async () => {
    await render(<LoadingState />);

    expect(screen.getByLabelText('Carregando')).toBeOnTheScreen();
  });
});

describe('ErrorState', () => {
  it('explains the problem and lets the user retry', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState onRetry={onRetry} />);

    expect(screen.getByRole('header', { name: 'Algo deu errado' })).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the error details so they can be reported', async () => {
    await render(<ErrorState error={new TypeError('x is undefined')} />);

    expect(screen.getByText('Detalhes: TypeError: x is undefined')).toBeOnTheScreen();
  });

  it('lets the user save all stored data even while the screen is broken', async () => {
    await render(<ErrorState />);

    await userEvent.setup().press(screen.getByRole('button', { name: 'Baixar meus dados' }));

    expect(downloadAllStoredData).toHaveBeenCalled();
    expect(await screen.findByText(/^Arquivo salvo/)).toBeOnTheScreen();
  });

  it('accepts a custom message and hides retry when not possible', async () => {
    await render(<ErrorState message="Não foi possível ler seus dados." />);

    expect(screen.getByText('Não foi possível ler seus dados.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeOnTheScreen();
  });
});

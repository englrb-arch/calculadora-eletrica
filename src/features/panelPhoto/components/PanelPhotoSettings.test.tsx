import { render, screen, userEvent } from '@testing-library/react-native';

import { createMemoryKeyValueStorage } from '@/shared/lib/storage';
import { createQueryTestWrapper } from '@/shared/testing/createQueryTestWrapper';

import {
  AccessCodeRepositoryProvider,
  createAccessCodeRepository,
} from '../services/accessCodeRepository';
import {
  disabledPanelReader,
  PanelReaderProvider,
  type PanelReader,
} from '../services/panelReader';
import { PanelPhotoSettings } from './PanelPhotoSettings';

const enabledReader: PanelReader = { enabled: true, read: jest.fn() };

async function renderSettings(reader: PanelReader) {
  const repository = createAccessCodeRepository(createMemoryKeyValueStorage());
  const wrapper = createQueryTestWrapper((children) => (
    <AccessCodeRepositoryProvider value={repository}>
      <PanelReaderProvider value={reader}>{children}</PanelReaderProvider>
    </AccessCodeRepositoryProvider>
  ));
  await render(<PanelPhotoSettings />, { wrapper });
  return repository;
}

describe('PanelPhotoSettings', () => {
  it('stores the access code on the device', async () => {
    const repository = await renderSettings(enabledReader);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Código de acesso'), ' segredo-123 ');
    await user.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Código salvo.')).toBeOnTheScreen();
    expect(await repository.get()).toBe('segredo-123');
  });

  it('is hidden when the app has no photo reader', async () => {
    await renderSettings(disabledPanelReader);

    expect(screen.queryByText('Leitura por foto')).not.toBeOnTheScreen();
  });
});

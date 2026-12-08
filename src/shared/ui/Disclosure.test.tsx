import { render, screen, userEvent } from '@testing-library/react-native';

import { AppText } from './AppText';
import { Disclosure } from './Disclosure';

describe('Disclosure', () => {
  it('hides its content until opened, then can close again', async () => {
    await render(
      <Disclosure label="Ver mais" openLabel="Ver menos">
        <AppText>Detalhe</AppText>
      </Disclosure>,
    );
    const user = userEvent.setup();

    expect(screen.queryByText('Detalhe')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Ver mais' }));
    expect(screen.getByText('Detalhe')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Ver menos' }));
    expect(screen.queryByText('Detalhe')).not.toBeOnTheScreen();
  });
});

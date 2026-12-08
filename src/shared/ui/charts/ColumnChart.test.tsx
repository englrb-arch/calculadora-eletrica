import { render, screen } from '@testing-library/react-native';

import { BarCompare } from './BarCompare';
import { ColumnChart } from './ColumnChart';

describe('ColumnChart', () => {
  it('writes each value and describes each column', async () => {
    await render(
      <ColumnChart
        columns={[
          {
            key: 'a',
            label: 'nov',
            valueLabel: 'R$ 50',
            segments: [{ value: 50, color: '#000' }],
            accessibilityLabel: 'nov: R$ 50',
          },
          {
            key: 'b',
            label: 'dez',
            valueLabel: 'R$ 0',
            segments: [{ value: 0, color: '#000' }],
            accessibilityLabel: 'dez: R$ 0',
          },
        ]}
      />,
    );

    expect(screen.getByLabelText('nov: R$ 50')).toBeOnTheScreen();
    expect(screen.getByText('R$ 0')).toBeOnTheScreen();
  });
});

describe('BarCompare', () => {
  it('labels every bar with its name and value', async () => {
    await render(
      <BarCompare
        rows={[
          { key: 'a', label: 'Elétrico', value: 13, valueLabel: 'R$ 0,13/km', color: '#000' },
          { key: 'b', label: 'Combustão', value: 58, valueLabel: 'R$ 0,58/km', color: '#111' },
        ]}
      />,
    );

    expect(screen.getByLabelText('Elétrico, R$ 0,13/km')).toBeOnTheScreen();
    expect(screen.getByLabelText('Combustão, R$ 0,58/km')).toBeOnTheScreen();
  });
});

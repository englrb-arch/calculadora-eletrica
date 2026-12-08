import { render, screen, userEvent } from '@testing-library/react-native';

import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'week', label: '7 dias' },
  { value: 'all', label: 'Tudo' },
] as const;

describe('SegmentedControl', () => {
  it('marks the chosen option and reports a new choice', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl label="Período" options={options} value="all" onChange={onChange} />,
    );

    expect(screen.getByRole('radio', { name: 'Tudo' })).toBeChecked();
    await userEvent.setup().press(screen.getByRole('radio', { name: '7 dias' }));

    expect(onChange).toHaveBeenCalledWith('week');
  });
});

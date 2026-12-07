import { render, screen, userEvent } from '@testing-library/react-native';

import { ChoiceChips } from './ChoiceChips';

const options = [
  { value: 'home', label: 'Casa' },
  { value: 'public', label: 'Posto' },
] as const;

describe('ChoiceChips', () => {
  it('marks the selected option as checked', async () => {
    await render(<ChoiceChips label="Local" options={options} value="home" onChange={jest.fn()} />);

    expect(screen.getByRole('radio', { name: 'Casa' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Posto' })).not.toBeChecked();
  });

  it('clears the choice when the selected option is tapped again, if allowed', async () => {
    const onClear = jest.fn();
    const onChange = jest.fn();
    await render(
      <ChoiceChips
        label="Local"
        options={options}
        value="home"
        onChange={onChange}
        onClear={onClear}
      />,
    );

    await userEvent.setup().press(screen.getByRole('radio', { name: 'Casa' }));

    expect(onClear).toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports the option the user picks', async () => {
    const onChange = jest.fn();
    await render(<ChoiceChips label="Local" options={options} value="home" onChange={onChange} />);

    await userEvent.setup().press(screen.getByRole('radio', { name: 'Posto' }));

    expect(onChange).toHaveBeenCalledWith('public');
  });
});

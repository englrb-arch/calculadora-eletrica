import { render, screen } from '@testing-library/react-native';

import { StationsCard } from './StationsCard';

describe('StationsCard', () => {
  it('names the cheapest station only when it is really cheaper', async () => {
    await render(
      <StationsCard
        stations={[
          { name: 'Shopping', recharges: 1, averagePriceCentsPerKwh: 150 },
          { name: 'Rodovia', recharges: 2, averagePriceCentsPerKwh: 200 },
        ]}
      />,
    );
    expect(screen.getByText('Shopping (mais barato)')).toBeOnTheScreen();
  });

  it('does not pick a winner on a tie', async () => {
    await render(
      <StationsCard
        stations={[
          { name: 'A', recharges: 1, averagePriceCentsPerKwh: 182 },
          { name: 'B', recharges: 1, averagePriceCentsPerKwh: 182 },
        ]}
      />,
    );
    expect(screen.queryByText(/mais barato/)).not.toBeOnTheScreen();
  });
});

import {
  co2AvoidedKg,
  combustionReferenceSchema,
  compareWithCombustion,
  efficiencyOf,
} from './combustion';

describe('compareWithCombustion', () => {
  it('estimates what the same distance would cost in a combustion car', () => {
    const comparison = compareWithCombustion({
      distanceKm: 500,
      electricCostCents: 5400,
      reference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10 },
    });

    expect(comparison).toEqual({
      liters: 50,
      combustionCostCents: 31450,
      combustionCostPerKmCents: 62.9,
      savingsCents: 26050,
    });
  });

  it('reports negative savings when the electric car cost more', () => {
    const comparison = compareWithCombustion({
      distanceKm: 100,
      electricCostCents: 9000,
      reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 12 },
    });

    expect(comparison.combustionCostCents).toBe(5000);
    expect(comparison.savingsCents).toBe(-4000);
  });

  it('rounds the combustion cost to whole cents', () => {
    const comparison = compareWithCombustion({
      distanceKm: 10,
      electricCostCents: 0,
      reference: { fuelPriceCentsPerLiter: 599, kmPerLiter: 11 },
    });

    expect(comparison.combustionCostCents).toBe(545);
  });
});

describe('compareWithCombustion with city and highway efficiency', () => {
  const reference = { fuelPriceCentsPerLiter: 600, kmPerLiter: 15, kmPerLiterCity: 10 };

  it('uses the city figure for city km and the highway figure for highway km', () => {
    // 100 km city = 10 L, 150 km highway = 10 L → 20 L × R$ 6,00.
    const comparison = compareWithCombustion({
      distanceKm: 250,
      cityKm: 100,
      highwayKm: 150,
      electricCostCents: 3000,
      reference,
    });

    expect(comparison.combustionCostCents).toBe(12000);
    expect(comparison.combustionCostPerKmCents).toBeCloseTo(48);
    expect(comparison.savingsCents).toBe(9000);
  });

  it('uses half city, half highway for mixed or unmarked km', () => {
    // Mixed efficiency: 2 / (1/10 + 1/15) = 12 km/L; 120 km = 10 L.
    const comparison = compareWithCombustion({ distanceKm: 120, electricCostCents: 0, reference });

    expect(comparison.combustionCostCents).toBe(6000);
  });

  it('uses the single figure for everything when the city one is not set', () => {
    const comparison = compareWithCombustion({
      distanceKm: 300,
      cityKm: 100,
      highwayKm: 100,
      electricCostCents: 0,
      reference: { fuelPriceCentsPerLiter: 600, kmPerLiter: 12 },
    });

    expect(comparison.combustionCostCents).toBe(15000);
  });
});

describe('efficiencyOf', () => {
  it('derives the mixed efficiency from city and highway', () => {
    const efficiency = efficiencyOf({
      fuelPriceCentsPerLiter: 600,
      kmPerLiter: 15,
      kmPerLiterCity: 10,
    });

    expect(efficiency.cityKmPerLiter).toBe(10);
    expect(efficiency.highwayKmPerLiter).toBe(15);
    expect(efficiency.mixedKmPerLiter).toBeCloseTo(12);
  });
});

describe('combustionReferenceSchema', () => {
  it('requires a positive fuel price in whole cents and a positive efficiency', () => {
    expect(
      combustionReferenceSchema.safeParse({ fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 })
        .success,
    ).toBe(true);
    expect(
      combustionReferenceSchema.safeParse({ fuelPriceCentsPerLiter: 0, kmPerLiter: 10 }).success,
    ).toBe(false);
    expect(
      combustionReferenceSchema.safeParse({ fuelPriceCentsPerLiter: 629.5, kmPerLiter: 10 })
        .success,
    ).toBe(false);
    expect(
      combustionReferenceSchema.safeParse({ fuelPriceCentsPerLiter: 629, kmPerLiter: 0 }).success,
    ).toBe(false);
  });
});

describe('co2AvoidedKg', () => {
  it('subtracts the grid emissions from what the fuel would emit', () => {
    // 50 L × 2,0 kg − 60 kWh × 0,05 kg.
    expect(co2AvoidedKg({ liters: 50, gridKwh: 60 })).toBeCloseTo(97);
  });
});

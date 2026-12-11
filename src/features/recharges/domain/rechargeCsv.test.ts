import type { Recharge } from './recharge';
import { rechargesToCsvRows, type RechargeCsvHeaders } from './rechargeCsv';

const headers: RechargeCsvHeaders = {
  date: 'Data',
  location: 'Local',
  energy: 'Energia (kWh)',
  cost: 'Valor (R$)',
  pricePerKwh: 'Preço por kWh (R$)',
  odometer: 'Odômetro (km)',
  startPercent: 'Bateria antes (%)',
  endPercent: 'Bateria depois (%)',
  energySource: 'Origem da energia',
  usage: 'Uso',
  panelDistance: 'Km (painel)',
  panelConsumption: 'Consumo (painel)',
  panelSpeed: 'Velocidade média (painel)',
  panelAc: 'Ar-condicionado (%)',
  chargerType: 'Tipo',
  duration: 'Tempo (min)',
  station: 'Posto',
};
const usageLabel = (usage: string) => ({ city: 'Cidade', highway: 'Estrada' })[usage] ?? usage;
const energySourceLabel = (source: string) =>
  ({ charger: 'Carregador', batteryEstimate: 'Estimada pela %' })[source] ?? source;
const locationLabel = (location: string) =>
  ({ home: 'Casa', free: 'Grátis' })[location] ?? location;

const recharges: Recharge[] = [
  {
    id: 'r2',
    vehicleId: 'v1',
    date: '2026-12-02',
    location: 'free',
    energyKwh: 12.5,
    costCents: 0,
    odometerKm: 16450,
    startPercent: 60,
    endPercent: 90,
    energySource: 'batteryEstimate',
  },
  {
    id: 'r1',
    vehicleId: 'v1',
    date: '2026-11-20',
    location: 'home',
    energyKwh: 30.5,
    costCents: 2745,
    odometerKm: 15200,
    startPercent: 20,
    endPercent: 90,
    usage: 'highway',
    panelDistanceKm: 199,
    panelConsumptionKwhPer100Km: 13.5,
    panelAverageSpeedKmh: 72,
    panelAcPercent: 1,
  },
];

describe('rechargesToCsvRows', () => {
  it('writes a header and one row per recharge, oldest first, in Brazilian number format', () => {
    expect(
      rechargesToCsvRows(recharges, { headers, locationLabel, energySourceLabel, usageLabel }),
    ).toEqual([
      [
        'Data',
        'Local',
        'Energia (kWh)',
        'Valor (R$)',
        'Preço por kWh (R$)',
        'Odômetro (km)',
        'Bateria antes (%)',
        'Bateria depois (%)',
        'Origem da energia',
        'Uso',
        'Km (painel)',
        'Consumo (painel)',
        'Velocidade média (painel)',
        'Ar-condicionado (%)',
        'Tipo',
        'Tempo (min)',
        'Posto',
      ],
      [
        '20/11/2026',
        'Casa',
        '30,5',
        '27,45',
        '0,90',
        '15200',
        '20',
        '90',
        'Carregador',
        'Estrada',
        '199',
        '13,5',
        '72',
        '1',
        '',
        '',
        '',
      ],
      [
        '02/12/2026',
        'Grátis',
        '12,5',
        '0,00',
        '0,00',
        '16450',
        '60',
        '90',
        'Estimada pela %',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
      ],
    ]);
  });
});

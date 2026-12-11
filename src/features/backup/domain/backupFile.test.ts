import type { Recharge } from '@/features/recharges/model';

import { createBackup, parseBackup, summarizeBackup, type BackupData } from './backupFile';

const recharge: Recharge = {
  id: 'r1',
  vehicleId: 'v1',
  date: '2026-11-20',
  location: 'home',
  energyKwh: 30,
  costCents: 2700,
  odometerKm: 15200,
};
const data: BackupData = {
  vehicle: { id: 'v1', name: 'Geely EX2', batteryCapacityKwh: 39.4, initialOdometerKm: 15000 },
  recharges: [recharge],
  expenses: [
    { id: 'e1', vehicleId: 'v1', date: '2026-11-25', category: 'insurance', amountCents: 250000 },
  ],
  combustionReference: { fuelPriceCentsPerLiter: 629, kmPerLiter: 10.5 },
  reminders: [{ id: 'm1', vehicleId: 'v1', kind: 'service', dueKm: 25000, repeatKm: 10000 }],
};

describe('backup file', () => {
  it('round-trips every record through the file text', () => {
    const text = createBackup(data, new Date('2026-12-07T20:15:00Z'));

    expect(JSON.parse(text)).toMatchObject({
      app: 'calculadora-eletrica',
      version: 1,
      exportedAt: '2026-12-07T20:15:00.000Z',
    });
    expect(parseBackup(text)).toEqual({
      ok: true,
      backup: { exportedAt: '2026-12-07T20:15:00.000Z', data },
    });
  });

  it('restores an empty app too', () => {
    const empty: BackupData = {
      vehicle: null,
      recharges: [],
      expenses: [],
      combustionReference: null,
      reminders: [],
    };
    expect(parseBackup(createBackup(empty, new Date()))).toMatchObject({
      ok: true,
      backup: { data: empty },
    });
  });

  it.each([
    ['not JSON', 'isto não é json', 'invalid_file'],
    ['another JSON file', JSON.stringify({ hello: 'world' }), 'not_a_backup'],
    [
      'a newer format',
      JSON.stringify({
        app: 'calculadora-eletrica',
        version: 2,
        exportedAt: '2027-01-01T00:00:00Z',
        data: {},
      }),
      'newer_version',
    ],
  ])('rejects %s', (_, text, error) => {
    expect(parseBackup(text)).toEqual({ ok: false, error });
  });

  it('reads backups made before reminders existed', () => {
    const text = createBackup(data, new Date());
    const old = JSON.parse(text) as { data: { reminders?: unknown } };
    delete old.data.reminders;

    expect(parseBackup(JSON.stringify(old))).toMatchObject({
      ok: true,
      backup: { data: { reminders: [] } },
    });
  });

  it('rejects a backup with an invalid record instead of restoring part of it', () => {
    const text = createBackup(data, new Date());
    const broken = JSON.parse(text) as { data: { recharges: { energyKwh: number }[] } };
    broken.data.recharges[0]!.energyKwh = -5;

    expect(parseBackup(JSON.stringify(broken))).toEqual({ ok: false, error: 'invalid_data' });
  });

  it('summarizes what a backup holds', () => {
    expect(summarizeBackup(data)).toEqual({
      vehicleName: 'Geely EX2',
      recharges: 1,
      expenses: 1,
    });
  });
});

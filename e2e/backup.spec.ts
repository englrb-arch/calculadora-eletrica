import { expect, onActiveScreen, registerVehicle, test, saveNewRecharge } from './fixtures';

test('data survives being wiped when restored from a backup file', async ({ page }, testInfo) => {
  const screen = onActiveScreen(page);
  await registerVehicle(page);

  await screen.tab(/Recargas/).click();
  await screen.button('Registrar recarga').click();
  await screen.field('Energia (kWh)').fill('30');
  await screen.field('Valor pago (R$)').fill('27');
  await screen.field('Odômetro (km)').fill('15300');
  await saveNewRecharge(page);
  await expect(screen.button(/30,0 kWh/)).toBeVisible();

  // Back up.
  await screen.tab(/Ajustes/).click();
  const downloadPromise = page.waitForEvent('download');
  await screen.button('Fazer backup').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^calculadora-eletrica-backup-.*\.json$/);
  const backupPath = testInfo.outputPath('backup.json');
  await download.saveAs(backupPath);
  await expect(screen.text(/^Último backup:/)).toBeVisible();

  // Lose everything, as when the browser data is cleared.
  await page.evaluate(() => localStorage.clear());
  await page.goto('/recharges');
  await expect(screen.text('Cadastre seu veículo')).toBeVisible();

  // Restore.
  await page.goto('/settings');
  const chooserPromise = page.waitForEvent('filechooser');
  await screen.button('Restaurar backup').click();
  await (await chooserPromise).setFiles(backupPath);
  await expect(screen.text('Geely EX2 · 1 recargas · 0 gastos')).toBeVisible();
  await screen.button('Substituir meus dados').click();
  await expect(screen.text('Dados restaurados.')).toBeVisible();

  await screen.tab(/Recargas/).click();
  await expect(screen.button(/30,0 kWh/)).toBeVisible();
});

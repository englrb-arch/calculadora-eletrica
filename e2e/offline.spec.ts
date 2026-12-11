import { expect, onActiveScreen, registerVehicle, test, saveNewRecharge } from './fixtures';

test('opens and keeps working without internet after the first visit', async ({
  page,
  context,
}) => {
  const screen = onActiveScreen(page);
  await registerVehicle(page);
  // The service worker caches the app on the first visit.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);

  await page.goto('/');
  await expect(screen.text('Sem dados ainda')).toBeVisible();

  // A deep link and a stack screen open offline too, and data can still be saved.
  await page.goto('/recharges/new');
  await screen.field('Energia (kWh)').fill('30');
  await screen.field('Valor pago (R$)').fill('27');
  await screen.field('Odômetro (km)').fill('15300');
  await saveNewRecharge(page);

  // Still offline: the list opens from the cache and shows the saved recharge.
  await page.goto('/recharges');
  await expect(screen.button(/30,0 kWh/)).toBeVisible();
});

import assert from 'node:assert/strict';

// Wait for the driver and any scheduled passengers to finish, so the
// following input measures time in control of the vehicle or on foot.
export function finishTransfer(city) {
  for (let frame = 0; frame < 120 * 7; frame++) {
    if (!city.transition && !city.pool.animation && !city.parking) return;
    city.step(1 / 120);
  }
  assert.fail('The vehicle did not finish parking or boarding.');
}

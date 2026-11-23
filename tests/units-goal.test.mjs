import test from 'node:test';
import assert from 'node:assert/strict';
import {unitsForRevenue} from '../dist/planning.mjs';

test('meta em unidades arredonda para cima e não inventa preço ausente', () => {
 assert.equal(unitsForRevenue(10001, 2500), 5);
 assert.equal(unitsForRevenue(10000, 2500), 4);
 assert.equal(unitsForRevenue(0, 2500), 0);
 assert.equal(unitsForRevenue(10000, null), null);
 assert.equal(unitsForRevenue(10000, 0), null);
});

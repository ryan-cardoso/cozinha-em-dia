import test from 'node:test';
import assert from 'node:assert/strict';
import {compareSales} from '../dist/comparison.mjs';

const sale = (date, amount) => ({type:'sale', date, amount});
test('compara um mês em andamento com o mesmo número de dias anterior', () => {
 const comparison = compareSales([sale('2026-11-12', 15000), sale('2026-10-12', 10000), sale('2026-10-13', 80000)], 'month', '2026-11-12', '2026-11-12');
 assert.deepEqual([comparison.days, comparison.now.end, comparison.before.end, comparison.percent], [12, '2026-11-12', '2026-10-12', 50]);
});
test('meses com durações diferentes usam somente a quantidade equivalente de dias', () => {
 const comparison = compareSales([sale('2026-03-28', 20000), sale('2026-03-31', 10000), sale('2026-02-28', 10000)], 'month', '2026-03-31', '2026-05-01');
 assert.deepEqual([comparison.days, comparison.now.end, comparison.before.end, comparison.percent], [28, '2026-03-28', '2026-02-28', 100]);
});
test('ausência de lançamentos não vira porcentagem nem é tratada como venda zero', () => {
 const comparison = compareSales([sale('2026-11-01', 10000)], 'month', '2026-11-12', '2026-11-12');
 assert.equal(comparison.percent, null);
 assert.equal(comparison.before.count, 0);
 assert.equal(compareSales([], 'month', '2027-01-01', '2026-11-12'), null);
});
test('semana atravessa o ano e ano bissexto respeita duração equivalente', () => {
 const week = compareSales([], 'week', '2027-01-01', '2027-01-01');
 assert.deepEqual([week.now.start, week.now.end, week.before.start, week.before.end], ['2026-12-28','2027-01-01','2026-12-21','2026-12-25']);
 const year = compareSales([], 'year', '2024-12-31', '2025-01-01');
 assert.deepEqual([year.days, year.now.end, year.before.end], [365, '2024-12-30', '2023-12-31']);
});

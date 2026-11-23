import test from 'node:test';
import assert from 'node:assert/strict';
import {recordedPaymentDateError} from '../dist/payment-date.mjs';

test('pagamento ocorrido é aceito apenas em data válida entre o lançamento e hoje', () => {
 assert.equal(recordedPaymentDateError('2026-11-12','2026-11-10','2026-11-12'),null);
 assert.match(recordedPaymentDateError('2026-11-09','2026-11-10','2026-11-12'),/Confira/);
 assert.match(recordedPaymentDateError('2026-11-13','2026-11-10','2026-11-12'),/ainda não chegou/);
 assert.match(recordedPaymentDateError('2026-02-30','2026-02-01','2026-11-12'),/Confira/);
});

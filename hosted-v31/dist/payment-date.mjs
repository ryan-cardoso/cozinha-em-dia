import {parseDate, todayISO} from './calculations.mjs?v=20261204-validacao';

/** Pagamentos são fatos já ocorridos; o vencimento registra uma previsão. */
export function recordedPaymentDateError(date, entryDate, reference = todayISO()) {
 if (!parseDate(date) || !parseDate(entryDate) || date < entryDate) return 'Confira a data do pagamento ou recebimento.';
 if (date > reference) return 'Esta data ainda não chegou. Deixe o lançamento pendente e informe a previsão de recebimento ou o vencimento.';
 return null;
}

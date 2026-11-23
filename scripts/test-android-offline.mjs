import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const app = 'br.com.cozinhaemdia.app.teste';
const activity = app + '/br.com.cozinhaemdia.app.MainActivity';
const apk = process.argv[2];
assert.ok(apk, 'Informe o APK que será testado.');

function adb(...args) {
  return execFileSync('adb', args, { encoding: 'utf8', timeout: 45000 }).trim();
}

async function waitFor(check, label, ms = 25000) {
  const deadline = Date.now() + ms;
  let reason;
  while (Date.now() < deadline) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      reason = error;
    }
    await delay(600);
  }
  throw new Error('Tempo esgotado: ' + label, { cause: reason });
}

async function launch() {
  adb('shell', 'am', 'start', '-W', '-n', activity);
  const pid = await waitFor(() => adb('shell', 'pidof', app).split(' ')[0], 'processo do aplicativo');
  const port = adb('forward', 'tcp:0', 'localabstract:webview_devtools_remote_' + pid);
  const page = await waitFor(async () => {
    const response = await fetch('http://127.0.0.1:' + port + '/json/list');
    const targets = await response.json();
    return targets.find(item => item.url?.startsWith('https://appassets.androidplatform.net/'));
  }, 'página local no WebView');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  async function evaluate(fn) {
    const id = ++nextId;
    const response = await new Promise((resolve, reject) => {
      function receive(event) {
        const message = JSON.parse(event.data);
        if (message.id !== id) return;
        clearTimeout(timer);
        ws.removeEventListener('message', receive);
        resolve(message);
      }
      const timer = setTimeout(() => {
        ws.removeEventListener('message', receive);
        reject(new Error('Sem retorno do WebView.'));
      }, 15000);
      ws.addEventListener('message', receive);
      ws.send(JSON.stringify({
        id, method: 'Runtime.evaluate', params: {
          expression: '(' + fn.toString() + ')()', awaitPromise: true, returnByValue: true
        }
      }));
    });
    if (response.error || response.result?.exceptionDetails) {
      throw new Error(response.result?.exceptionDetails?.exception?.description ??
        response.error?.message ?? 'Erro de execução no WebView.');
    }
    return response.result.result.value;
  }
  return { evaluate, close: () => ws.close() };
}

adb('install', apk);
adb('shell', 'cmd', 'connectivity', 'airplane-mode', 'enable');
adb('shell', 'svc', 'wifi', 'disable');
adb('shell', 'svc', 'data', 'disable');
assert.equal(adb('shell', 'settings', 'get', 'global', 'airplane_mode_on'), '1');
await waitFor(() => /Active default network:\s*none\b/i.test(adb('shell', 'dumpsys', 'connectivity')), 'emulador sem rede padrão');
console.log('Modo avião ativo e nenhuma rede padrão.');

let web = await launch();
try {
  await waitFor(() => web.evaluate(() => !!document.querySelector('[data-form="onboard"]')), 'primeira abertura offline');
  await web.evaluate(() => {
    const form = document.querySelector('[data-form="onboard"]');
    form.elements.name.value = 'Cozinha teste';
    form.requestSubmit();
  });
  await waitFor(() => web.evaluate(() => !!document.querySelector('[data-action="new"][data-type="sale"]')), 'painel após configuração');
  console.log('Primeira abertura e cadastro feitos offline.');
  await web.evaluate(() => {
    document.querySelector('[data-action="new"][data-type="sale"]').click();
    const form = document.querySelector('dialog[open] [data-form="entry"]');
    form.elements.description.value = 'Hamburguer teste';
    form.elements.amount.value = '80,50';
    form.requestSubmit();
  });
  await waitFor(() => web.evaluate(() => !document.querySelector('dialog[open]')), 'registro da venda offline');
  await web.evaluate(() => { location.hash = 'movimentos'; });
  await waitFor(() => web.evaluate(() => document.body.innerText.includes('Hamburguer teste') &&
    document.body.innerText.includes('80,50')), 'venda e valor nos movimentos');
  web.close();
  adb('shell', 'am', 'force-stop', app);
  web = await launch();
  await waitFor(() => web.evaluate(() => !!document.querySelector('[data-action="new"][data-type="sale"]')), 'reabertura após encerrar o processo');
  await web.evaluate(() => { location.hash = 'movimentos'; });
  await waitFor(() => web.evaluate(() => document.body.innerText.includes('Hamburguer teste') &&
    document.body.innerText.includes('80,50')), 'venda persistida após reabertura');
  console.log('Venda de R$ 80,50 persistiu após fechar e reabrir o app.');

  await web.evaluate(async () => {
    document.querySelector('[data-action="new"][data-type="purchase"]').click();
    const canvas = document.createElement('canvas');
    canvas.width = 1050;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'black';
    ctx.font = 'bold 56px monospace';
    ['MERCADO MODELO', '18/11/2026', 'TOMATE     64,00', 'TOTAL R$ 64,00'].forEach((line, index) => {
      ctx.fillText(line, 60, 100 + 100 * index);
    });
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], 'nota-teste.png', { type: 'image/png' }));
    const input = document.querySelector('dialog[open] [name="receiptFile"]');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const scan = await waitFor(async () => {
    const result = await web.evaluate(() => {
      const form = document.querySelector('dialog[open] [data-form="entry"]');
      return {
        status: form.querySelector('[data-ocr-status]').textContent,
        text: form.querySelector('[data-ocr-text]').textContent,
        amount: form.elements.amount.value
      };
    });
    return /^(Sugestão preenchida|Não foi possível)/.test(result.status) ? result : null;
  }, 'processamento de OCR offline', 120000);
  assert.match(scan.text, /TOTAL/i, scan.status);
  assert.equal(scan.amount, '64,00', 'OCR deve preencher o valor total: ' + scan.text);
  await web.evaluate(() => document.querySelector('dialog[open] [data-form="entry"]').requestSubmit());
  await waitFor(() => web.evaluate(() => !document.querySelector('dialog[open]') &&
    document.body.innerText.includes('64,00')), 'compra registrada após leitura da imagem');
  console.log('OCR leu a nota de teste, sugeriu R$ 64,00 e a compra foi registrada.');
} finally {
  web.close();
}

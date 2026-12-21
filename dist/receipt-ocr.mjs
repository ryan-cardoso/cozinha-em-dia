import {runningInAndroid} from './app-platform.mjs?v=20261221b';
const CACHE = 'cozinha-em-dia-ocr-v2';
const ASSETS = ['tesseract.esm.min.js','worker.min.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','tesseract-core-relaxedsimd-lstm.wasm.js','por.traineddata'];
const base = new URL('./ocr/', import.meta.url);
export async function prepareReceiptReader(onStatus = () => {}) {
 if (runningInAndroid) return;
 if (!globalThis.caches) throw new Error('A leitura de fotos precisa de um navegador com armazenamento local. Você pode registrar a compra manualmente.');
 const cache = await caches.open(CACHE), urls = ASSETS.map(name => new URL(name,base).href);
 const existing = await Promise.all(urls.map(url => cache.match(url)));
 if (existing.some(item => !item)) {
  onStatus('Preparando a leitura no aparelho pela primeira vez. Isso pode levar um pouco e precisa de conexão.');
  await cache.addAll(urls);
  await caches.delete('cozinha-em-dia-ocr-v1');
 }
}
export async function recognizeReceipt(file, onStatus = () => {}) {
 if (!file || !String(file.type || '').startsWith('image/') || file.size > 12000000) throw new Error('Escolha uma imagem de até 12 MB.');
 await prepareReceiptReader(onStatus);
 onStatus('Lendo a foto neste aparelho…');
 const Tesseract = (await import('./ocr/tesseract.esm.min.js')).default;
 const dir = base.href.replace(/\/$/,'');
 const worker = await Tesseract.createWorker('por',1,{workerPath:new URL('worker.min.js',base).href,corePath:dir,langPath:dir,gzip:false,workerBlobURL:false,logger:m=>{if(m.status==='recognizing text')onStatus(`Lendo a foto neste aparelho… ${Math.round((m.progress||0)*100)}%`);}});
 try {const result=await worker.recognize(file);return result.data.text||'';} finally {try {await worker.terminate();} catch {}}
}

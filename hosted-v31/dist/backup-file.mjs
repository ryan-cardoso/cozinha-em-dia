import {assertBackupSize,serializeBackup,encryptBackup,decryptBackup,keyFor} from './backup.mjs?v=20261204-validacao';

const encoder = new TextEncoder();
const magic = encoder.encode('CEDGZIP1');
const headerSize = 37;
const smallSize = 4 * 1024 * 1024;
export const packedLimit = 192 * 1024 * 1024;
const maxFile = packedLimit + 1024 * 1024;
const collectionLimits = {entries:50000, products:10000, orders:50000, ingredients:10000, inventoryAdjustments:50000, ingredientAliases:10000};
const invalid = () => new Error('O arquivo está incompleto ou tem um formato inválido.');
function readJson(text) {
  try {return JSON.parse(text);} catch (error) {if (error instanceof SyntaxError) throw invalid();throw error;}
}
function decodeUtf8(decoder, bytes, options) {
  try {return decoder.decode(bytes, options);} catch (error) {if (error instanceof TypeError) throw invalid();throw error;}
}
const tooLarge = () => new Error('Esta cópia supera 192 MiB de dados. Os registros deste aparelho continuam disponíveis.');

// Cada linha é um registro completo. Quebras de linha em descrições são escapadas pelo JSON.
function* records(payload) {
  const {data,...metadata} = payload;
  const scalar = {...data}, collections = [];
  for (const name of Object.keys(collectionLimits)) {
    if (!Object.hasOwn(data,name)) continue;
    if (!Array.isArray(data[name]) || data[name].length > collectionLimits[name]) throw invalid();
    delete scalar[name];
    collections.push(name);
  }
  yield JSON.stringify(['cabecalho',metadata,scalar,collections]) + '\n';
  for (const name of collections) {
    for (const row of data[name]) yield JSON.stringify([name,row]) + '\n';
  }
  yield '["fim"]\n';
}

function large(payload) {
  let chars = 0;
  for (const line of records(payload)) {
    chars += line.length;
    if (chars >= smallSize) return true;
  }
  return false;
}

function recordStream(payload) {
  const iterator = records(payload);
  let size = 0;
  return new ReadableStream({
    pull(controller) {
      const lines = [];
      let length = 0, done = false;
      while (length < 131072) {
        const record = iterator.next();
        if (record.done) {done = true;break;}
        lines.push(record.value);
        length += record.value.length;
      }
      if (length) {
        const bytes = encoder.encode(lines.join(''));
        size += bytes.length;
        if (size > packedLimit) throw tooLarge();
        controller.enqueue(bytes);
      }
      if (done) controller.close();
    }
  });
}

function parameters(header) {
  return {name:'AES-GCM',iv:header.slice(25,37),additionalData:header};
}

export async function makeBackupFile(payload, password = null) {
  if (password !== null && (typeof password !== 'string' || password.length < 8)) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
  if (!large(payload) || typeof CompressionStream === 'undefined') {
    const contents = password === null ? payload : await encryptBackup(payload,password);
    return {blob:new Blob([serializeBackup(contents)],{type:'application/json'}),extension:'json'};
  }
  const compressed = await new Response(recordStream(payload).pipeThrough(new CompressionStream('gzip'))).blob();
  const header = new Uint8Array(headerSize);
  header.set(magic);
  let body = compressed;
  if (password !== null) {
    if (!globalThis.crypto?.subtle) throw new Error('Este navegador não oferece proteção por senha.');
    header[8] = 1;
    crypto.getRandomValues(header.subarray(9));
    const key = await keyFor(password,header.slice(9,25),310000,'encrypt');
    body = await crypto.subtle.encrypt(parameters(header),key,await compressed.arrayBuffer());
  }
  return {blob:new Blob([header,body],{type:'application/octet-stream'}),extension:'ced'};
}

export async function backupKind(file) {
  const bytes = new Uint8Array(await file.slice(0,headerSize).arrayBuffer());
  if (!magic.every((value,index)=>bytes[index]===value)) return 'json';
  if (bytes.length !== headerSize || bytes[8] > 1 || file.size <= headerSize) throw invalid();
  if (file.size > maxFile) throw tooLarge();
  if (!bytes[8] && bytes.subarray(9).some(n=>n!==0)) throw invalid();
  return bytes[8] ? 'protected' : 'packed';
}

async function unpack(compressed) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Abra a cópia em um navegador atualizado que leia arquivos compactados.');
  const stream = compressed.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let payload = null, complete = false, partial = '', size = 0;
  const active = new Set();
  function take(line) {
    const row = readJson(line);
    if (!Array.isArray(row) || complete) throw invalid();
    const [name,value,scalar,collections] = row;
    if (!payload) {
      if (row.length!==4 || name!=='cabecalho' || value?.format!=='cozinha-em-dia-backup' || value.version!==1 || !scalar || typeof scalar!=='object' || Array.isArray(scalar) || !Array.isArray(collections)) throw invalid();
      const data = {...scalar};
      for (const n of collections) {
        if (typeof n!=='string' || !Object.hasOwn(collectionLimits,n) || active.has(n) || Object.hasOwn(data,n)) throw invalid();
        active.add(n);data[n]=[];
      }
      if (!active.has('entries') || !active.has('products')) throw invalid();
      payload = {...value,data};
    } else if (name==='fim' && row.length===1) {
      complete = true;
    } else {
      if (row.length!==2 || !active.has(name) || payload.data[name].length>=collectionLimits[name]) throw invalid();
      payload.data[name].push(value);
    }
  }
  try {
    while (true) {
      const {done,value} = await stream.read().catch(()=>{throw invalid();});
      if (done) break;
      size += value.length;
      if (size > packedLimit) throw tooLarge();
      const lines = (partial+decodeUtf8(decoder,value,{stream:true})).split('\n');
      partial = lines.pop();
      for (const line of lines) take(line);
    }
    partial += decodeUtf8(decoder);
    if (!complete || partial) throw invalid();
    return payload;
  } finally {
    await stream.cancel().catch(()=>{});
    stream.releaseLock();
  }
}

export async function openBackupFile(file,password=null) {
  const kind = await backupKind(file);
  if (kind==='json') {
    assertBackupSize(file.size);
    const parsed = readJson(await file.text());
    if (parsed?.format==='cozinha-em-dia-backup-criptografado') {
      if (password===null) return {locked:true};
      return {payload:await decryptBackup(parsed,password)};
    }
    return {payload:parsed};
  }
  let body = file.slice(headerSize);
  if (kind==='protected') {
    if (password===null) return {locked:true};
    try {
      const header = new Uint8Array(await file.slice(0,headerSize).arrayBuffer());
      const key = await keyFor(password,header.slice(9,25),310000,'decrypt');
      const bytes = await crypto.subtle.decrypt(parameters(header),key,await body.arrayBuffer());
      body = new Blob([bytes]);
    } catch {throw new Error('Senha incorreta ou backup danificado.');}
  }
  return {payload:await unpack(body)};
}

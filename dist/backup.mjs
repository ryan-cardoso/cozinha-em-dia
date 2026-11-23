const ITERATIONS=310000;
// O mesmo teto é aplicado à gravação e à leitura; nenhuma cópia é oferecida se não puder ser restaurada.
export const MAX_BACKUP_BYTES=64*1024*1024;
const encoder=new TextEncoder(),decoder=new TextDecoder();
export function assertBackupSize(size){if(!Number.isSafeInteger(size)||size<0||size>MAX_BACKUP_BYTES)throw new Error('A cópia ultrapassa o limite de 64 MiB desta versão. Não apague os dados deste aparelho; peça suporte antes de restaurar ou trocar de dispositivo.');}
export function serializeBackup(payload){const text=JSON.stringify(payload,null,2);assertBackupSize(new Blob([text]).size);return text;}
function to64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
function from64(text){if(typeof text!=='string'||text.length>MAX_BACKUP_BYTES)throw new Error('Arquivo de backup inválido.');const raw=atob(text),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes;}
export async function keyFor(password,salt,iterations,usage){const raw=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,[usage]);}
export async function encryptBackup(payload,password){
 if(!globalThis.crypto?.subtle)throw new Error('Este navegador não oferece proteção por senha.');if(typeof password!=='string'||password.length<8)throw new Error('A senha precisa ter pelo menos 8 caracteres.');
 const data=encoder.encode(JSON.stringify(payload));if(Math.ceil((data.byteLength+16)/3)*4+1024>MAX_BACKUP_BYTES)throw new Error('A cópia protegida ultrapassaria o limite de 64 MiB desta versão. Não apague os dados deste aparelho; peça suporte antes de trocar de dispositivo.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const key=await keyFor(password,salt,ITERATIONS,'encrypt');
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data);
 return {format:'cozinha-em-dia-backup-criptografado',version:1,kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:to64(salt),iv:to64(iv),data:to64(new Uint8Array(encrypted))};
}
export async function decryptBackup(envelope,password){
 if(!globalThis.crypto?.subtle)throw new Error('Este navegador não oferece proteção por senha.');
 if(envelope?.format!=='cozinha-em-dia-backup-criptografado'||envelope.version!==1||envelope.kdf!=='PBKDF2-SHA256'||!Number.isInteger(envelope.iterations)||envelope.iterations<100000||envelope.iterations>1000000)throw new Error('Arquivo de backup inválido.');
 try{const salt=from64(envelope.salt),iv=from64(envelope.iv),data=from64(envelope.data);if(salt.length!==16||iv.length!==12||data.length<16)throw new Error();const key=await keyFor(password,salt,envelope.iterations,'decrypt');const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,data);return JSON.parse(decoder.decode(plain));}catch{throw new Error('Senha incorreta ou backup danificado.');}
}

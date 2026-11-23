export const runningInAndroid = location.origin === 'https://appassets.androidplatform.net' && location.pathname.startsWith('/assets/web/');

let installEvent;
if (!runningInAndroid) {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
  });
  window.addEventListener('appinstalled', () => { installEvent = undefined; });
}

export async function promptInstall() {
  const event = installEvent;
  if (!event) return null;
  installEvent = undefined;
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

let exporting = false;

function nativeRequest(bridge, message, timeout = 20000) {
  return new Promise((resolve,reject) => {
    function clear() { clearTimeout(timer); bridge.onmessage = null; }
    const timer = setTimeout(() => {
      clear();
      reject(new Error('O Android demorou para responder. Tente salvar novamente.'));
    },timeout);
    bridge.onmessage = event => {
      clear();
      if (event.data === 'ok') resolve(true);
      else if (event.data === 'cancelled') resolve(false);
      else reject(new Error('O Android não conseguiu concluir a gravação. Tente salvar em outra pasta.'));
    };
    try { bridge.postMessage(JSON.stringify(message)); }
    catch (error) { clear(); reject(error); }
  });
}

export async function saveLocalFile(blob, filename) {
  if (!runningInAndroid) {
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
    return true;
  }
  const bridge = window.CozinhaArquivo;
  if (!bridge) throw new Error('Atualize o Android System WebView para salvar arquivos neste aplicativo.');
  if (exporting) throw new Error('Conclua a gravação que já está aberta.');
  exporting = true;
  try {
    const accepted = await nativeRequest(bridge,{action:'start',filename,size:blob.size},300000);
    if (!accepted) return false;
    const block = 48*1024;
    for (let offset=0; offset<blob.size; offset+=block) {
      const bytes = new Uint8Array(await blob.slice(offset,offset+block).arrayBuffer());
      const data = btoa(String.fromCharCode(...bytes));
      if (!await nativeRequest(bridge,{action:'write',data})) return false;
    }
    return await nativeRequest(bridge,{action:'finish'});
  } catch (error) {
    try { bridge.postMessage('{"action":"abort"}'); } catch {}
    throw error;
  } finally {
    exporting = false;
  }
}

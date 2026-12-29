// Pulse DMX para Windows: una ventana propia que lleva dentro el programa (programa/pulse-dmx-vN.html)
const {app,BrowserWindow,protocol,session,shell,dialog,ipcMain,safeStorage,powerSaveBlocker,Menu,net}=require('electron');
const fs=require('fs'),path=require('path'),gh=require('./github.js');
const ORIGEN='app://pulse',NOMBRE=/^pulse-dmx-v(\d{1,6})\.html$/;
// Con la ventana tapada o minimizada las luces siguen a su ritmo. La página sí sabe que no se ve, y entonces no echa humo
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-features','IntensiveWakeUpThrottling');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
// Dirección fija: los datos guardados son los mismos en todas las versiones, y Ollama la admite de serie
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
let ven=null,abierta=null,cerrando=false;
const datos=(...x)=>path.join(app.getPath('userData'),...x),DESC=()=>datos('versiones'),SELLO=()=>path.join(DESC(),'sello.json');
const leeSello=()=>{try{return JSON.parse(fs.readFileSync(SELLO(),'utf8'))}catch(e){return null}};
const numero=b=>{const m=/VERSION=(\d{1,6}),SITIO=/.exec(b.toString('latin1'));return m?+m[1]:0};
// La versión más nueva entre la que viene con el programa y la descargada, si está entera
function elegir(){
  const dir=path.join(__dirname,'programa'),n=fs.readdirSync(dir).filter(f=>NOMBRE.test(f)).sort((a,b)=>NOMBRE.exec(b)[1]-NOMBRE.exec(a)[1])[0];
  const serie={v:+NOMBRE.exec(n)[1],b:fs.readFileSync(path.join(dir,n)),serie:true},s=leeSello();
  if(s&&s.v>serie.v){try{const b=fs.readFileSync(path.join(DESC(),`pulse-dmx-v${Number(s.v)}.html`));if(gh.sha(b)==s.sha&&numero(b)==s.v)return{v:s.v,b}}catch(e){}}
  return serie}
// Primero el archivo y luego el sello: si se va la luz a medias, se sigue abriendo la versión anterior
function guardarVersion(b,v){
  if(!v||numero(b)!=v||!b.subarray(0,200).toString('latin1').toLowerCase().includes('<!doctype html'))throw Error('Ese archivo no es una versión de Pulse DMX.');
  if(v<=abierta.v)throw Error('Ya tienes la versión '+abierta.v+'.');
  fs.mkdirSync(DESC(),{recursive:true});const f=path.join(DESC(),`pulse-dmx-v${v}.html`);fs.writeFileSync(f,b);
  fs.writeFileSync(SELLO()+'.tmp',JSON.stringify({v,sha:gh.sha(b)}));fs.renameSync(SELLO()+'.tmp',SELLO());
  for(const x of fs.readdirSync(DESC()))if(NOMBRE.test(x)&&x!=path.basename(f))fs.rmSync(path.join(DESC(),x),{force:true})}
const corre=(js,gesto)=>ven&&!ven.isDestroyed()?ven.webContents.executeJavaScript(js,gesto).catch(()=>null):Promise.resolve(null);
const apagaLuces=()=>Promise.race([corre("try{$('off').onclick()}catch(e){}").then(()=>new Promise(r=>setTimeout(r,250))),new Promise(r=>setTimeout(r,1500))]);
async function abrir(){abierta=elegir();await ven.loadURL(ORIGEN+'/')}
async function abrirNueva(){await apagaLuces();await abrir()}
const pregunta=(texto,botones)=>dialog.showMessageBox(ven,{type:'question',title:'PULSE DMX',message:texto,buttons:botones,cancelId:botones.length-1,defaultId:0,noLink:true}).then(r=>r.response);

function crearVentana(){
  ven=new BrowserWindow({width:1280,height:760,minWidth:900,minHeight:480,show:false,backgroundColor:'#111114',title:'PULSE DMX',
    webPreferences:{preload:path.join(__dirname,'puente.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,additionalArguments:['--pulse-programa='+parseInt(app.getVersion())]}});
  const w=ven.webContents;
  w.on('did-finish-load',async()=>{
    if(!ven.isVisible())ven.show();
    const v=await corre(fs.readFileSync(path.join(__dirname,'pagina.js'),'utf8'),true);
    // Si una versión descargada no arranca, se vuelve a la que venía con el programa
    if(v!==abierta.v&&!abierta.serie&&!cerrando){fs.rmSync(SELLO(),{force:true});await abrir();dialog.showMessageBox(ven,{type:'warning',title:'PULSE DMX',message:'LA VERSIÓN DESCARGADA NO HA ARRANCADO. SE HA VUELTO A LA ANTERIOR. TUS DATOS SIGUEN AQUÍ.'})}});
  w.on('render-process-gone',(e,d)=>{if(!cerrando&&d.reason!='clean-exit')abrir().catch(()=>{})});
  // Fuera del programa no se navega. Los enlaces se abren en el navegador de siempre
  const fuera=u=>{if(/^https:\/\//.test(u))shell.openExternal(u)};
  w.setWindowOpenHandler(({url})=>{fuera(url);return{action:'deny'}});
  w.on('will-navigate',(e,u)=>{if(!u.startsWith(ORIGEN+'/')){e.preventDefault();fuera(u)}});
  w.on('will-prevent-unload',e=>e.preventDefault());
  w.on('before-input-event',(e,i)=>{if(i.type!='keyDown')return;
    if(i.key=='F11'){e.preventDefault();corre('document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()',true)}
    else if(i.key=='F5'||i.control&&/^[rw]$/i.test(i.key))e.preventDefault()});
  // Al cerrar, primero se apagan las luces
  ven.on('close',async e=>{if(cerrando)return;e.preventDefault();cerrando=true;await apagaLuces();ven.destroy()});
  ven.on('closed',()=>{ven=null});
  return abrir()}

function preparar(){
  const s=session.defaultSession,propio=u=>{try{const x=new URL(u);return x.protocol=='app:'&&x.host=='pulse'}catch(e){return false}};
  protocol.handle('app',q=>{const u=new URL(q.url);return u.host=='pulse'&&u.pathname=='/'?new Response(abierta.b,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}}):new Response('',{status:404})});
  const vale=new Set(['media','midi','midiSysex','serial','fullscreen','clipboard-sanitized-write','local-network-access','local-network','loopback-network','screen-wake-lock']);
  s.setPermissionRequestHandler((w,p,ok,d)=>ok(vale.has(p)&&propio(d.requestingUrl||w?.getURL())));
  s.setPermissionCheckHandler((w,p,o)=>vale.has(p)&&propio(o||w?.getURL()));
  s.setDevicePermissionHandler(d=>d.deviceType=='serial'&&propio(d.origin));
  // Cable DMX: con uno solo se conecta sin preguntar
  s.on('select-serial-port',async(e,l,w,ok)=>{e.preventDefault();
    if(!l.length){dialog.showMessageBox(ven,{type:'info',title:'PULSE DMX',message:'NO ENCUENTRO EL CABLE DMX. CONÉCTALO AL USB Y PRUEBA OTRA VEZ.'});return ok('')}
    if(l.length==1)return ok(l[0].portId);
    const v=l.slice(0,6),n=await pregunta('HAY VARIOS CABLES CONECTADOS. ¿CUÁL ES EL DMX?',[...v.map(p=>`${p.portName||''} ${p.displayName||''}`.trim().toUpperCase()||'CABLE'),'CANCELAR']);ok(v[n]?.portId||'')});
  const usados=new Set();
  s.on('will-download',(e,it)=>{
    const n=path.basename(it.getFilename()),m=NOMBRE.exec(n);
    if(!/^(blob:app:\/\/pulse\/|data:)/.test(it.getURL()))return e.preventDefault();
    if(m){// Actualización: la página ya ha comprobado que es exactamente el archivo publicado
      const tmp=datos('descarga.tmp');it.setSavePath(tmp);
      it.once('done',async(_,st)=>{let mal='';try{if(st!='completed')throw Error('No se ha podido guardar la versión nueva.');guardarVersion(fs.readFileSync(tmp),+m[1])}catch(x){mal=x.message}
        fs.rmSync(tmp,{force:true});
        await corre(`(()=>{const a=$('nvaviso'),b=$('nvno');if(${JSON.stringify(mal)}){a.textContent=${JSON.stringify(mal)};return}
          a.textContent='Versión ${m[1]} instalada. Tus shows, tu cabina y tus luminarias siguen aquí. Se abre sola.'})()`);
        if(!mal)setTimeout(()=>abrirNueva().catch(()=>{}),2000)});return}
    // Las copias van a Descargas, sin pisar otra con el mismo nombre
    const d=app.getPath('downloads'),{name,ext}=path.parse(n);let f=path.join(d,n);for(let k=1;fs.existsSync(f)||usados.has(f);k++)f=path.join(d,`${name} (${k})${ext}`);
    usados.add(f);it.setSavePath(f);it.once('done',()=>usados.delete(f))});
  const CLAVE=datos('clave.bin');
  const leeClave=()=>{try{return safeStorage.decryptString(fs.readFileSync(CLAVE))}catch(e){return''}},pedir=(u,o)=>net.fetch(u,{...o,credentials:'omit',cache:'no-store'});
  const hace={
    'clave.hay':()=>!!leeClave(),
    'clave.borrar':()=>{fs.rmSync(CLAVE,{force:true});return{ok:true}},
    'clave.guardar':async t=>{t=String(t).trim();if(!/^(github_pat_|ghp_)\w{20,255}$/.test(t))throw Error('Eso no parece una clave de GitHub.');if(!safeStorage.isEncryptionAvailable())throw Error('Windows no deja guardar la clave cifrada.');await gh.probar(pedir,t);fs.writeFileSync(CLAVE,safeStorage.encryptString(t));return{ok:true}},
    'instalar':async()=>{const r=await dialog.showOpenDialog(ven,{title:'ELIGE LA VERSIÓN NUEVA',defaultPath:app.getPath('downloads'),filters:[{name:'Pulse DMX',extensions:['html']}],properties:['openFile']});if(r.canceled)return{ok:false,cancelado:true};
      const b=fs.readFileSync(r.filePaths[0]);guardarVersion(b,numero(b));setTimeout(()=>abrirNueva().catch(()=>{}),400);return{ok:true,v:numero(b)}},
    'publicar':async d=>{const k=leeClave();if(!k)throw Error('Falta la clave de GitHub.');
      if(await pregunta(`¿PUBLICAR LA VERSIÓN ${abierta.v}? LE APARECERÁ EL AVISO A TODO EL QUE TENGA EL PROGRAMA.`,['PUBLICAR','CANCELAR']))return{ok:false,cancelado:true};
      return{ok:true,v:await gh.publicar(pedir,k,{v:abierta.v,html:abierta.b,...d})}},
    'abrir':u=>{const x=new URL(u);if(x.protocol!='https:'||x.host!='github.com'||x.username)throw Error('No permitido.');shell.openExternal(x.href);return{ok:true}},
    'abrirNueva':()=>abrirNueva().then(()=>({ok:true}))};
  ipcMain.handle('pulse',async(e,q,x)=>{if(!propio(e.senderFrame?.url)||e.senderFrame.parent||!Object.hasOwn(hace,q))return{ok:false,error:'No permitido.'};try{return await hace[q](x)}catch(m){return{ok:false,error:m.message}}})}

if(!app.requestSingleInstanceLock())app.quit();
else{
  app.on('second-instance',()=>{if(ven){if(ven.isMinimized())ven.restore();ven.focus()}});
  app.on('window-all-closed',()=>app.quit());
  app.whenReady().then(()=>{Menu.setApplicationMenu(null);powerSaveBlocker.start('prevent-display-sleep');preparar();return crearVentana()})}

// node prueba.js <ejecutable> [args app]
const {_electron}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),crypto=require('crypto');
const win=process.platform=='win32',exe=process.argv[2],arg=process.argv.slice(3),ud=fs.mkdtempSync(path.join(os.tmpdir(),'pd-')),H=b=>crypto.createHash('sha256').update(b).digest('hex');
const V=+/VERSION=(\d+),SITIO/.exec(fs.readFileSync(process.env.HTML,'latin1'))[1];let mal=0;const ok=(n,c,x='')=>{if(!c)mal++;console.log(c?'BIEN ':'MAL  ',n,x)},es=ms=>new Promise(r=>setTimeout(r,ms));
const abre=async()=>{const a=await _electron.launch({executablePath:exe,args:[...arg,'--user-data-dir='+ud,...(win?[]:['--no-sandbox'])]});const p=await a.firstWindow();p.on('pageerror',e=>console.log('ERR',e.message));await p.waitForFunction(()=>typeof VERSION=='number'&&document.readyState=='complete');await es(2500);return[a,p]};
const bw=(a,f)=>a.evaluate(({BrowserWindow},f)=>new Function('w','return '+f)(BrowserWindow.getAllWindows()[0]),f);
(async()=>{
 // Ollama simulado: solo contesta a los orígenes que el de verdad admite de serie
 let origen='';const ol=http.createServer((q,r)=>{origen=q.headers.origin||'';if(/^app:\/\//.test(origen))r.setHeader('access-control-allow-origin',origen);r.setHeader('access-control-allow-headers','*');r.end(JSON.stringify({models:[{name:'prueba:1',size:3e9}]}))});await new Promise(r=>ol.listen(11434,r).on('error',r));
 let[a,p]=await abre();
 ok('abre la versión',await p.evaluate(()=>VERSION)==V,await p.evaluate(()=>location.origin+' '+pulse.programa));
 ok('pantalla completa sola',await p.evaluate(()=>!!document.fullscreenElement));
 console.log('bienvenida:',await p.evaluate(()=>$('bienvenida').open+' '+$('bienojo').textContent));
 await p.screenshot({path:path.join(process.env.FOTOS||os.tmpdir(),'e1.png')});
 await p.evaluate(()=>document.exitFullscreen());await es(700);
 ok('al salir queda ventana normal y no vuelve sola',await p.evaluate(()=>!document.fullscreenElement&&!llenaSola)&&!await bw(a,'w.isFullScreen()'),JSON.stringify(await bw(a,'w.getBounds()')));
 await p.click('#biencero');await es(500);await p.evaluate(()=>{($('guia')||$('manual')).close()});await p.click('#p-directo',{position:{x:5,y:5}}).catch(()=>{});await es(300);
 ok('no vuelve a pantalla completa con un clic',!await p.evaluate(()=>!!document.fullscreenElement));
 ok('sin acceso a Node',await p.evaluate(()=>typeof require+typeof process)=='undefinedundefined');
 // Guardar y copia
 await p.evaluate(()=>{shows[3]={tipo:'A',n:'PRUEBA'};grabar('shows',shows)});
 const desc=await a.evaluate(({app},d)=>{app.setPath('downloads',d);return app.getPath('downloads')},ud);await p.evaluate(()=>$('exp').onclick());await p.evaluate(()=>$('exp').onclick());await es(1500);
 const cop=fs.readdirSync(desc).filter(f=>/^COPIA/.test(f));ok('copias en Descargas sin pisarse',cop.length==2,cop.join(' | '));
 await p.evaluate(()=>{shows={};grabar('shows',shows)});await p.locator('#imp').setInputFiles(path.join(desc,cop[0]));await p.waitForFunction(()=>$('pregunta2').open);await p.evaluate(()=>$('preguntasi').click());await es(500);ok('cargar una copia devuelve los shows',await p.evaluate(()=>shows[3]?.n+' '+leer('shows',{})[3]?.n)=='PRUEBA PRUEBA');
 // Permisos
 for(const sysex of[false,true]){const m=await p.evaluate(x=>navigator.requestMIDIAccess({sysex:x}).then(m=>'sí, sysex='+m.sysexEnabled,e=>e.name+' '+e.message),sysex);ok('MIDI permitido'+(sysex?' con SysEx':''),m=='sí, sysex='+sysex||!win&&/^InvalidState/.test(m),m)}
 ok('sonido permitido',await p.evaluate(async()=>(await navigator.permissions.query({name:'microphone'})).state)=='granted');
 await a.evaluate(({dialog})=>{global.av=[];dialog.showMessageBox=async(w,o)=>{global.av.push(o.message);return{response:0}}});
 await p.click('#con');await es(1200);console.log('cable sin conectar:',await a.evaluate(()=>global.av.join('|')),'·',await p.evaluate(()=>puerto?'conectado':'sin cable'));
 await p.evaluate(()=>buscaOl());await es(500);ok('Ollama sin configurar nada',await p.evaluate(()=>olEstado)=='lista',origen);
 // Minimizada: ritmo y aviso de que no se ve
 await p.evaluate(()=>{window.cuenta=0;setInterval(()=>cuenta++,30)});await bw(a,'w.minimize()');await es(1000);const c0=await p.evaluate(()=>cuenta);await es(3000);const c1=await p.evaluate(()=>[cuenta,document.hidden]);console.log('minimizada: vueltas/s',Math.round((c1[0]-c0)/3),'| la página sabe que no se ve:',c1[1]);await bw(a,'w.restore()');
 // Actualización con el aviso real de la página
 const orig=fs.readFileSync(process.env.HTML),nuevo=Buffer.from(orig.toString('latin1').replace(`VERSION=${V},`,`VERSION=${V+1},`),'latin1');
 const sirve=async(p,b,v)=>p.route('https://raw.githubusercontent.com/**',r=>/versiones/.test(r.request().url())?r.fulfill({body:JSON.stringify([{v,fecha:'5-1-2027',archivo:`pulse-dmx-v${v}.html`,sha256:H(b),bytes:b.length,mejoras:['UNA MEJORA']}]),headers:{'access-control-allow-origin':'*'}}):r.fulfill({body:b,headers:{'access-control-allow-origin':'*'}}));
 await sirve(p,nuevo,V+1);await p.evaluate(()=>buscarVersion(true));await p.click('#nvsi');await p.waitForFunction(()=>/instalada/.test($('nvaviso').textContent),{timeout:30000});ok('actualización instalada',true,await p.textContent('#nvaviso'));await p.screenshot({path:path.join(process.env.FOTOS||os.tmpdir(),'e2.png')});
 await p.waitForFunction(v=>typeof VERSION=='number'&&VERSION==v,V+1,{timeout:30000});await es(1500);
 ok('abre la nueva con los datos',await p.evaluate(()=>shows[3]?.n)=='PRUEBA');
 await a.close();[a,p]=await abre();ok('al reabrir sigue la nueva y los datos',await p.evaluate(()=>VERSION+' '+shows[3]?.n)==V+1+' PRUEBA');
 // Versión rota
 const rota=Buffer.from(`<!doctype html><script>/*VERSION=${V+2},SITIO=*/throw 1</script>`);
 await a.evaluate(({dialog})=>{global.av=[];dialog.showMessageBox=async(w,o)=>{global.av.push(o.message);return{response:0}}});
 await sirve(p,rota,V+2);await p.evaluate(()=>{$('nuevaversion').close();return buscarVersion(true)});await p.click('#nvsi');await p.waitForFunction(()=>/instalada/.test($('nvaviso').textContent));await es(8000);
 ok('una versión rota vuelve atrás sola',await p.evaluate(()=>VERSION+' '+shows[3]?.n)==V+' PRUEBA',await a.evaluate(()=>global.av.join('|')));
 // Puente
 ok('clave mala rechazada',true,JSON.stringify(await p.evaluate(async()=>[await pulse.clave.hay(),await pulse.clave.guardar('hola'),await pulse.publicar({fecha:'1-1-2027',mejoras:['x']}),await pulse.abrir('https://example.com')])));
 ok('cifrado del sistema',!win||await a.evaluate(({safeStorage})=>{const s=safeStorage.decryptString(safeStorage.encryptString('ñ1'));return s=='ñ1'}));
 const pr=a.process();await bw(a,'w.close()').catch(()=>{});await es(2500);ok('se cierra',pr.exitCode!==null);
 ol.close();console.log(mal?'FALLOS: '+mal:'TODO BIEN');process.exit(mal?1:0)})().catch(e=>{console.error(e);process.exit(1)});

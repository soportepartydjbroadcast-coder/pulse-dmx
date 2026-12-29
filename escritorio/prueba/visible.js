// Sin Playwright, que finge que la página siempre se ve: ritmo y document.hidden con la ventana minimizada o tapada
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'pv-')));require('../principal.js');
const es=ms=>new Promise(r=>setTimeout(r,ms)),out=[];
app.whenReady().then(async()=>{try{await es(6000);const w=BrowserWindow.getAllWindows()[0],j=x=>w.webContents.executeJavaScript(x);await j("document.fullscreenElement&&document.exitFullscreen();window.cuenta=0;setInterval(()=>cuenta++,30);0");await es(1000);
  const mide=async n=>{await es(1500);const a=await j('cuenta');await es(3000);const[b,h]=await j('[cuenta,document.hidden]');out.push(`${n}: ${Math.round((b-a)/3)} vueltas/s, oculta=${h}`)};
  await mide('a la vista');w.minimize();await mide('minimizada');w.restore();await mide('de vuelta');const t=new BrowserWindow({fullscreen:true,backgroundColor:'#000000'});await t.loadURL('data:text/html,tapa');await es(1500);await mide('tapada');
 }catch(e){out.push('MAL '+e.stack)}
 fs.mkdirSync(path.join(__dirname,'../dist'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../dist/visible.txt'),out.join('\n'));app.exit(0)});

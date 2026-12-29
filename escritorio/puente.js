// Lo único del ordenador que ve la página. La clave de GitHub entra, pero nunca sale
const {contextBridge,ipcRenderer}=require('electron');
const pide=(q,x)=>ipcRenderer.invoke('pulse',q,x);
contextBridge.exposeInMainWorld('pulse',{
  programa:Number(process.argv.find(a=>a.startsWith('--pulse-programa='))?.split('=')[1])||0,
  clave:{hay:()=>pide('clave.hay'),guardar:t=>pide('clave.guardar',String(t)),borrar:()=>pide('clave.borrar')},
  instalar:()=>pide('instalar'),
  publicar:d=>pide('publicar',{fecha:String(d?.fecha??''),mejoras:Array.isArray(d?.mejoras)?d.mejoras.map(String):[],programa:Number(d?.programa)||0}),
  abrir:u=>pide('abrir',String(u)),
  abrirNueva:()=>pide('abrirNueva')});

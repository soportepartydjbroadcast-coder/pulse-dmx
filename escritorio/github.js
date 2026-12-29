// Sube a GitHub la versión abierta. Solo toca este repositorio
const {createHash}=require('crypto');
const REPO='soportepartydjbroadcast-coder/pulse-dmx',API='https://api.github.com/repos/'+REPO;
const sha=b=>createHash('sha256').update(b).digest('hex');
function api(pedir,clave){return async(ruta,cuerpo,metodo)=>{
  let r;try{r=await pedir(API+ruta,{method:metodo||(cuerpo?'POST':'GET'),headers:{accept:'application/vnd.github+json',authorization:'Bearer '+clave,'x-github-api-version':'2022-11-28','user-agent':'pulse-dmx',...(cuerpo&&{'content-type':'application/json'})},body:cuerpo&&JSON.stringify(cuerpo)})}
  catch(e){throw Error('No hay conexión con GitHub.')}
  if(r.ok)return r.json();
  throw Object.assign(Error(r.status==401?'La clave de GitHub no vale o ha caducado.':[403,404].includes(r.status)?'La clave no tiene permiso para escribir en el repositorio.':'GitHub ha contestado con el error '+r.status+'.'),{estado:r.status})}}
// Una clave solo de lectura también lee un repositorio público: crear un objeto suelto prueba que puede escribir y no publica nada
const probar=(pedir,clave)=>api(pedir,clave)('/git/blobs',{content:'pulse-dmx',encoding:'utf-8'});
// Datos que no deben acabar en un repositorio público
function personales(html){// Los bloques enormes en base64 (el lector de fotos) no se miran: una expresión larga sobre ellos desborda la pila
  const t=html.split(/["'<>\s]/).filter(p=>p.length<400||/[^A-Za-z0-9+/=]/.test(p)).join(' ');return /[\w.+-]+@[\w-]+\.[a-z]{2,}|C:\\+Users|\/home\/\w+|gh[ps]_\w{20,}|github_pat_\w{20,}|sk-\w{16,}/i.test(t)}
async function publicar(pedir,clave,{v,html,fecha,mejoras,programa}){
  const m=mejoras.map(x=>x.trim()).filter(Boolean);
  if(!m.length||m.some(x=>x.length>160))throw Error('Faltan las mejoras de esta versión, o alguna pasa de 160 letras.');
  if(!/^\d{1,2}-\d{1,2}-\d{4}$/.test(fecha))throw Error('La fecha no está bien escrita.');
  if(personales(html.toString('utf8')))throw Error('El archivo parece llevar datos personales. No se ha publicado.');
  const g=api(pedir,clave),base=(await g('/git/ref/heads/main')).object.sha,arbol=(await g('/git/commits/'+base)).tree.sha,cosas=(await g('/git/trees/'+arbol)).tree;
  let lista=[];const j=cosas.find(x=>x.path=='versiones.json');
  if(j){try{lista=JSON.parse(Buffer.from((await g('/git/blobs/'+j.sha)).content,'base64').toString('utf8'))}catch(e){throw e.estado?e:Error('La lista de versiones de GitHub está estropeada.')}}
  if(lista.some(x=>x.v>=v))throw Error('Esa versión, o una más nueva, ya está publicada.');
  const archivo='pulse-dmx-v'+v+'.html';lista.unshift({v,fecha,archivo,sha256:sha(html),bytes:html.length,mejoras:m,...(Number.isInteger(programa)&&programa>1&&{programa})});
  const b=await g('/git/blobs',{content:html.toString('base64'),encoding:'base64'});
  const tree=[{path:archivo,mode:'100644',type:'blob',sha:b.sha},{path:'versiones.json',mode:'100644',type:'blob',content:JSON.stringify(lista,null,1)+'\n'},
    ...cosas.filter(x=>/^pulse-dmx-v\d+\.html$/.test(x.path)&&x.path!=archivo).map(x=>({path:x.path,mode:'100644',type:'blob',sha:null}))];
  if(!cosas.some(x=>x.path=='.gitattributes'))tree.push({path:'.gitattributes',mode:'100644',type:'blob',content:'*.html -text\n'});
  const t=await g('/git/trees',{base_tree:arbol,tree}),quien={name:'Pulse DMX',email:'noreply@github.com'};
  const c=await g('/git/commits',{message:'Publicar Pulse DMX versión '+v,tree:t.sha,parents:[base],author:quien,committer:quien});
  // Sin forzar: si alguien ha cambiado main mientras tanto, GitHub lo rechaza y no se pisa nada
  await g('/git/refs/heads/main',{sha:c.sha,force:false},'PATCH');return v}
module.exports={sha,probar,publicar,personales};

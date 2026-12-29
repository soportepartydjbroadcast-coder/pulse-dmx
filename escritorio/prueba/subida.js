// GitHub simulado: comprueba lo que se subiría, sin publicar nada
const gh=require('../github.js'),http=require('crypto'),assert=require('assert');
const git=b=>http.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function nube(estado=200){const o={},n={main:'c0'};const pon=b=>{const s=git(b);o[s]=b;return s};
  const a={'README.md':pon(Buffer.from('hola')),'pulse-dmx-v30.html':pon(Buffer.from('viejo')),'versiones.json':pon(Buffer.from('[{"v":30}]'))},T={t0:a},C={c0:'t0'};let i=0;
  return{n,T,C,o,pedir:async(u,q)=>{assert(q.headers.authorization=='Bearer k');const r=u.replace(/.*pulse-dmx/,''),b=q.body&&JSON.parse(q.body),si=x=>({ok:true,json:async()=>x});if(estado!=200)return{ok:false,status:estado};
    if(r=='/git/blobs')return si({sha:pon(Buffer.from(b.content,b.encoding))});
    if(r.startsWith('/git/blobs/'))return si({content:o[r.slice(11)].toString('base64')});
    if(r=='/git/ref/heads/main')return si({object:{sha:n.main}});
    if(r=='/git/commits'){const s='c'+ ++i;assert.deepEqual(b.parents,[n.main]);C[s]=b.tree;return si({sha:s})}
    if(r.startsWith('/git/commits/'))return si({tree:{sha:C[r.slice(13)]}});
    if(r=='/git/trees'){const x={...T[b.base_tree]};for(const e of b.tree){if(e.sha===null)delete x[e.path];else x[e.path]=e.sha||pon(Buffer.from(e.content))}T['t'+ ++i]=x;return si({sha:'t'+i})}
    if(r.startsWith('/git/trees/'))return si({tree:Object.entries(T[r.slice(11)]).map(([path,sha])=>({path,sha}))});
    if(r=='/git/refs/heads/main'){assert(q.method=='PATCH'&&b.force===false);n.main=b.sha;return si({})}
    throw Error('ruta '+r)}}}
(async()=>{const x=nube(),html=Buffer.from('<!doctype html>ñ VERSION=32'),d={v:32,html,fecha:'29-12-2026',mejoras:['UNA',' ']};
  await gh.probar(x.pedir,'k');assert(await gh.publicar(x.pedir,'k',{...d,programa:2})==32);
  const f=x.T[x.C[x.n.main]];assert.deepEqual(Object.keys(f).sort(),['.gitattributes','README.md','pulse-dmx-v32.html','versiones.json']);assert(x.o[f['pulse-dmx-v32.html']].equals(html));
  const l=JSON.parse(x.o[f['versiones.json']]);assert.deepEqual(l[0],{v:32,fecha:'29-12-2026',archivo:'pulse-dmx-v32.html',sha256:gh.sha(html),bytes:html.length,mejoras:['UNA'],programa:2});assert(l[1].v==30);
  const falla=(p,q,r)=>assert.rejects(gh.publicar(p,'k',{...d,...q}),r);
  await falla(x.pedir,{},/ya está publicada/);await falla(x.pedir,{v:33,mejoras:[]},/mejoras/);await falla(x.pedir,{v:33,html:Buffer.from('a@b.com')},/personales/);await falla(nube(401).pedir,{},/caducado/);await falla(nube(403).pedir,{},/permiso/);await falla(async()=>{throw 1},{},/conexión/);
  // El programa de verdad se puede publicar, y si llevara un correo no
  const fs=require('fs'),dir=__dirname+'/../programa/',n=fs.readdirSync(dir)[0],r=fs.readFileSync(dir+n);assert(!gh.personales(r.toString('utf8')));assert(gh.personales(r.toString('utf8')+' alguien@correo.com'));
  assert(await gh.publicar(nube().pedir,'k',{...d,v:+/\d+/.exec(n)[0],html:r})>30);
  console.log('SUBIDA SIMULADA: TODO BIEN')})()

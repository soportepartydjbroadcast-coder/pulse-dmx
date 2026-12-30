// node datos.js guarda|mira <exe>: los shows de quien ya lo tenía siguen tras cambiar de carpeta (usa los datos de siempre, no unos de prueba)
const {_electron}=require('playwright');(async()=>{const[,,q,exe]=process.argv,a=await _electron.launch({executablePath:exe}),p=await a.firstWindow();
await p.waitForFunction(()=>typeof VERSION=='number'&&document.readyState=='complete');await p.waitForTimeout(2000);
if(q=='guarda')await p.evaluate(()=>{shows[3]={tipo:'A',n:'PRUEBA'};grabar('shows',shows);grabar('empezado',1)});
const r=await p.evaluate(()=>VERSION+' '+shows[3]?.n);console.log(q,r,await a.evaluate(({app})=>app.getPath('userData')+' | '+app.getPath('exe')));await a.close();
process.exit(/ PRUEBA$/.test(r)?0:1)})().catch(e=>{console.log(e);process.exit(1)})

// Se ejecuta dentro de la página al abrirla: adapta a la ventana propia lo que está escrito para el navegador
(()=>{
  const cambia=(o,k,v)=>{try{o[k]=v}catch(e){}};
  const texto=t=>t.replace(/ Si Chrome pide permiso, acéptalo\./,'').replace(/no cierres esta ventana/,'no cierres el programa');
  try{for(const k in DICEOL)cambia(DICEOL,k,texto(DICEOL[k]));verIA()}catch(e){}
  try{const o=$('bienojo');if($('bienvenida').open&&/Chrome/.test(o.textContent))o.textContent='¿Ya usabas el programa en Chrome? Ábrelo allí, pulsa «Guardar copia de todo» en Ajustes, y aquí elige «Cargar una copia».'}catch(e){}
  // Pantalla completa al abrir. A partir de ahí manda la página: Esc la quita y no vuelve sola
  if(!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});
  return typeof VERSION=='number'?VERSION:0})()

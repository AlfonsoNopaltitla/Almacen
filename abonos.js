/* ===== ABONOS EN COTIZACIONES (se refleja solo en Ventas) ===== */
const paidOf=c=>r2(sum((c.pagos||[]).map(p=>p.amt)));
const pedPagos=(from,to)=>cots.flatMap(c=>c.state==='Rechazada'?[]:(c.pagos||[]).filter(p=>p.date>=from&&p.date<=to).map(p=>({c,p})));
const addPed=(t,pp)=>{pp.forEach(({c,p})=>{t.money+=p.amt;if(c.q.total)t.cost+=c.q.cost*p.amt/c.q.total});return t};
const baseRows=(q,l)=>(q.disc?l.filter(x=>x.price).map(x=>line('Por pieza con descuento: '+esc(x.name),money(x.price*(1-q.pct/100)))).join(''):'')+line('Subtotal',money(q.sub))+line('Descuento por volumen ('+q.pct+'%)','−'+money(q.disc))+(q.delivery?line('Entrega',money(q.delivery)):'')+line('Total a pagar',money(q.total));
function cotPaid(id,v){
 const c=cots.find(x=>x.id===id),old=paidOf(c),now=Math.min(num(v),c.q.total),dlt=r2(now-old);
 if(dlt){const l=cots.map(x=>x.id===id?{...x,pagos:[...(x.pagos||[]),{date:ymd(new Date()),amt:dlt}]}:x);if(store('almacen_cots',l)){cots=l;render()}}
 cotDoc(id);
}
function cotView(a){
 $('#hint').textContent='Pedidos con descuento por volumen';
 a.innerHTML='<button class="b w" onclick="cotNew()">➕ Nueva cotización</button><button class="b g w" onclick="cfgEdit()">⚙️ Descuentos y anticipo</button>'+cots.map(c=>`<div class="card" style="margin-top:10px" onclick="cotDoc('${c.id}')"><div class="name">${esc(c.folio)} ${esc(c.client||'Cliente')}: ${money(c.q.total)}</div><div class="sub">${c.date}, ${c.q.pz} piezas. ${c.state||'Pendiente'}.${paidOf(c)>=c.q.total?' ✅ Pagada.':paidOf(c)?' Abonado '+money(paidOf(c))+', falta '+money(r2(c.q.total-paidOf(c)))+'.':''} Toca para ver</div></div>`).join('');
}
function cotDoc(id){
 const c=cots.find(x=>x.id===id),logo=load('almacen_logo','')||LOGO,pd=paidOf(c);
 $('#sheet').innerHTML=`<div style="text-align:center">${logo?`<img src="${logo}" alt="Logotipo" style="max-width:120px;max-height:120px">`:''}<h2 style="margin:4px 0">El Sabor de Mamá</h2><b>COTIZACIÓN ${c.folio}</b></div><div class="sub">Elaborada: ${c.date}<br>Cliente: ${esc(c.client||'-')}<br>Entrega: ${c.event||'Por definir'}</div><div class="card">${c.lines.map(x=>line(x.qty+' × '+esc(x.name)+' a '+money(x.price),money(x.qty*x.price))).join('')}<hr>${baseRows(c.q,c.lines)}${pd>0?line('Ya abonado',money(pd))+line('Falta por pagar',money(r2(c.q.total-pd)))+(pd>=c.q.total?'<div class="tag ok">✅ Pagada</div>':''):line('Anticipo ('+c.q.dp+'%)',money(c.q.dep))+line('Saldo pendiente',money(c.q.rest))}</div>
 <div class="card"><label style="margin-top:0">Ya me abonaron ($)</label><input type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${pd||''}" onchange="cotPaid('${id}',this.value)">${pd<c.q.total?`<button class="b w" onclick="cotPaid('${id}',${c.q.total})">✅ Ya me pagaron todo (faltan ${money(r2(c.q.total-pd))})</button>`:''}</div>${c.notes?`<p>${esc(c.notes)}</p>`:''}<p><b>${plazo(c)}</b></p><p class="sub">${GRACIAS}</p>
 <button class="b w" onclick="cotPdf('${id}',1)">📤 Enviar PDF por WhatsApp</button><button class="b w" onclick="cotPdf('${id}')">⬇️ Descargar PDF</button>
 <label class="b g w" style="text-align:center">🖼️ Elegir logotipo<input type="file" accept="image/*" hidden onchange="setLogo(this.files[0],'${id}')"></label>
 <label>Estado</label><select onchange="cotState('${id}',this.value)">${['Pendiente','Aceptada','Rechazada'].map(e=>`<option ${e===(c.state||'Pendiente')?'selected':''}>${e}</option>`).join('')}</select>
 <button class="b g w" onclick="closeM()">Cerrar</button><button class="b r w" onclick="cotDel('${id}')">Borrar cotización</button>`;
 $('#modal').classList.add('open');
}
function cotDel(id){const c=cots.find(x=>x.id===id);if(!confirm(paidOf(c)?'Esta cotización tiene abonos. Si la borras, esos abonos también salen de Ventas. ¿Borrar?':'¿Borrar esta cotización?'))return;const l=cots.filter(x=>x.id!==id);if(store('almacen_cots',l)){cots=l;closeM();render()}}
/* ===== DINERO ACUMULADO, GASTOS Y RETIROS ===== */
const movs=()=>load('almacen_movs',[]);
const saldo=()=>r2(sum(Object.values(cajas).map(x=>x.cash+x.transfer))+sum(pedPagos('0000','9999').map(x=>x.p.amt))-sum(movs().map(m=>m.amt)));
const addMov=(type,amt,note,date)=>{if(store('almacen_movs',[...movs(),{id:String(Date.now()),type,amt,note,date}]))render()};
function gastoSave(){
 const amt=r2(num($('#gamt').value)),note=$('#gnote').value.trim();
 if(!(amt>0))return alert('Escribe cuánto gastaste.');
 if(!note)return alert('Escribe el concepto del gasto.');
 if(store('almacen_movs',[...movs(),{id:String(Date.now()),type:'gasto',amt,note,date:ymd(new Date())}])){render();cajaOpen()}
}
function retirar(){
 const s=saldo();
 if(s<=0)return alert('No hay dinero para retirar.');
 if(confirm('¿Retirar '+money(s)+'? El acumulado quedará en cero.')&&store('almacen_movs',[...movs(),{id:String(Date.now()),type:'retiro',amt:s,note:'',date:ymd(new Date())}])){render();cajaOpen()}
}
function cajaOpen(){
 const mv=movs().slice().reverse().slice(0,30);
 $('#sheet').innerHTML=`<h2 style="margin-top:0">Dinero en caja</h2><div class="card" style="text-align:center"><div class="total">${money(saldo())}</div><button class="b w" onclick="retirar()">💵 Retirar todo y dejar en cero</button></div>
 <h2>Registrar gasto</h2><div class="card"><label style="margin-top:0">Gasto ($)</label><input id="gamt" type="number" inputmode="decimal" min="0" step="any" placeholder="0"><label>Concepto</label><input id="gnote" type="text" placeholder="Ej. Abarrotes, grenetina"><button class="b w" onclick="gastoSave()">➖ Restar gasto</button></div>
 ${mv.length?'<h2>Gastos y retiros</h2>'+mv.map(m=>`<div class="card"><div class="sum"><span>${m.type==='gasto'?esc(m.note):'Retiro'}</span><span>−${money(m.amt)}</span></div><div class="sub">${m.date}</div><button class="b g" onclick="movDelC('${m.id}')">Borrar</button></div>`).join(''):''}
 <button class="b g w" onclick="closeM()">Cerrar</button>`;
 $('#modal').classList.add('open');
}
function movDelC(id){if(confirm('¿Borrar este movimiento? El dinero regresa al acumulado.')&&store('almacen_movs',movs().filter(m=>m.id!==id))){render();cajaOpen()}}
function movDel(id){if(confirm('¿Borrar este movimiento? El dinero regresa al acumulado.')&&store('almacen_movs',movs().filter(m=>m.id!==id)))render()}
function venView(a){
 $('#hint').textContent='Ventas y cierre de caja';
 const [from,to]=range(),l=ventas.filter(v=>v.date>=from&&v.date<=to).sort((x,y)=>y.date.localeCompare(x.date)),pp=pedPagos(from,to),t=addPed(totals(l),pp),g=t.money-t.cost,cj=Object.entries(cajas).filter(([d])=>d>=from&&d<=to),enCaja=sum(cj.map(([,x])=>x.cash+x.transfer))+sum(pp.map(x=>x.p.amt));
 let h=`<button class="b w" onclick="venEdit()">➕ Registrar venta</button>
 <label>Fecha</label><input type="date" value="${day}" onchange="if(this.value){day=this.value;render()}">
 <div class="row" style="margin:10px 0;gap:6px">${Object.keys(PER).map(k=>`<button class="b ${k===per?'':'g'} grow" style="padding:10px 2px;font-size:15px" onclick="per='${k}';render()">${PER[k]}</button>`).join('')}</div>
 <div class="card"><div class="sub">${from===to?from:from+' a '+to}</div>${line('Total vendido',money(t.money))}${pp.length?'<div class="sub">Incluye '+money(sum(pp.map(x=>x.p.amt)))+' de abonos de pedidos</div>':''}${line('Dinero en caja',money(enCaja))}<div class="sub">Suma de tus cierres de caja${cj.length?' ('+cj.length+(cj.length>1?' días':' día')+')':''} y los abonos de pedidos</div>${line('Piezas vendidas',t.pz)}${line('Costo de lo vendido',money(t.cost))}${line('Ganancia bruta',money(g))}</div>`;
 if(per==='dia'){const c=cajas[day],ab=sum(pp.map(x=>x.p.amt)),dif=c?Math.round((c.cash+c.transfer+ab-t.money)*100)/100:0;
  h+=`<h2>Cierre de caja</h2><div class="card"><label>Efectivo recibido <small>sin el cambio inicial</small></label><input id="cash" type="number" inputmode="decimal" min="0" step="any" value="${c?c.cash:''}"><label>Transferencias</label><input id="transfer" type="number" inputmode="decimal" min="0" step="any" value="${c?c.transfer:''}"><button class="b w" onclick="cierre()">Guardar cierre</button>${ab?'<div class="sub">Los abonos de pedidos de hoy ('+money(ab)+') se suman solos. No los anotes aquí.</div>':''}${c?line('Total en caja',money(c.cash+c.transfer+ab))+line(dif?(dif>0?'Sobra':'Falta'):'Caja cuadrada',money(Math.abs(dif))):''}</div>`}
 const pr=Object.entries(t.prod).sort((x,y)=>y[1].pz-x[1].pz);
 if(pr.length)h+='<h2>Más vendidos</h2>'+pr.map(([n,p])=>`<div class="card"><div class="name">${esc(n)}: ${p.pz} piezas</div><div class="sub">Vendido ${money(p.money)}. Costo ${money(p.cost)}. Ganancia ${money(p.money-p.cost)}</div></div>`).join('');
 const ped=pp.sort((x,y)=>y.p.date.localeCompare(x.p.date)).map(({c,p})=>`<div class="card" onclick="cotDoc('${c.id}')"><div class="name">${p.amt<0?'Ajuste de abono':'Abono de pedido'} ${p.date}</div><div class="sum"><span>${esc(c.folio)} ${esc(c.client||'Cliente')}</span><span>${money(p.amt)}</span></div><div class="sub">Falta por cobrar: ${money(r2(c.q.total-paidOf(c)))}. Toca para ver la cotización</div></div>`).join('');
 h+='<h2>Movimientos</h2>'+ped+(l.length?l.map(v=>`<div class="card" ${v.cancel?'style="opacity:.6"':''}><div class="name">${TIPOS[v.type]} ${v.date}${v.cancel?' (cancelado)':''}</div>${v.lines.map(x=>`<div class="sum"><span>${x.qty} × ${esc(x.name)} a ${money(x.price)}</span><span>${money(x.qty*x.price)}</span></div>`).join('')}${v.log.length?`<details><summary class="sub">Historial</summary>${v.log.map(e=>`<div class="sub">${new Date(e.at).toLocaleString('es-MX')}: ${e.what}. Antes: ${esc(e.before)}</div>`).join('')}</details>`:''}${v.cancel?'':`<div class="row" style="margin-top:8px"><button class="b g grow" onclick="venEdit('${v.id}')">Editar</button><button class="b g grow" onclick="venCancel('${v.id}')">Cancelar registro</button></div>`}</div>`).join(''):(ped?'':'<div class="empty">Sin movimientos en este periodo.</div>'));
 a.innerHTML=h;
}
function makePdf(c){
 const d=new window.jspdf.jsPDF({format:'a5'}),q=c.q,W=148,logo=load('almacen_logo','')||LOGO;
 const VINO=[117,0,20],CAFE=[69,20,5],CREMA=[251,245,226],ARENA=[217,184,145],BLANCO=[255,250,240];
 const m=n=>'$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2}),fecha=f=>f?f.split('-').reverse().join('/'):'Por definir';
 let y;
 const fondo=()=>{d.setFillColor(...CREMA);d.rect(0,0,W,210,'F');d.setDrawColor(...VINO);d.setLineWidth(1.6);d.roundedRect(5,5,138,200,6,6);d.setDrawColor(...ARENA);d.setLineWidth(.5);d.roundedRect(7.5,7.5,133,195,4.5,4.5)};
 const txt=(t,x,size,color,style,align,font)=>{d.setFont(font||'helvetica',style||'normal');d.setFontSize(size);d.setTextColor(...color);d.text(t,x,y,{align:align||'left'})};
 const page=h=>{if(y+h>195){d.addPage();fondo();y=18}};
 fondo();
 const p=d.getImageProperties(logo),k=Math.min(40/p.width,40/p.height);d.addImage(logo,'PNG',(W-p.width*k)/2,11,p.width*k,p.height*k);
 d.setFillColor(...CAFE);d.roundedRect(29,53,90,10,2,2,'F');y=59.6;txt('COTIZACIÓN '+c.folio,W/2,12,BLANCO,'bold','center');
 y=71;[['Cliente',c.client||'-'],['Fecha',fecha(c.date)],['Entrega o evento',fecha(c.event)]].forEach(r=>{txt(r[0],14,9,VINO,'bold');txt(String(r[1]),48,10,CAFE);y+=5.5});
 const head=()=>{d.setFillColor(...VINO);d.roundedRect(12,y,124,8,2,2,'F');y+=5.4;txt('Producto',15,9,BLANCO,'bold');txt('Piezas',q.disc?66:82,9,BLANCO,'bold','right');txt('P. unitario',q.disc?89:108,9,BLANCO,'bold','right');if(q.disc)txt('Con desc.',111,9,BLANCO,'bold','right');txt('Importe',133,9,BLANCO,'bold','right');y+=8};
 y+=2;head();
 c.lines.forEach(x=>{const n=d.splitTextToSize(x.name,q.disc?38:52);if(y+n.length*5>190){d.addPage();fondo();y=14;head()}
  txt(n,15,10,CAFE);txt(String(x.qty),q.disc?66:82,10,CAFE,'normal','right');txt(m(x.price),q.disc?89:108,10,CAFE,'normal','right');if(q.disc)txt(m(x.price*(1-q.pct/100)),111,10,VINO,'bold','right');txt(m(x.qty*x.price),133,10,CAFE,'normal','right');y+=n.length*5-1;d.setDrawColor(...ARENA);d.setLineWidth(.3);d.line(12,y,136,y);y+=5.5});
 const rows=[['Subtotal',m(q.sub)]];if(q.disc)rows.push(['Descuento por volumen ('+q.pct+'%)','-'+m(q.disc)]);if(q.delivery)rows.push(['Entrega',m(q.delivery)]);
 page(45);rows.forEach(r=>{txt(r[0],66,10,CAFE);txt(r[1],133,10,CAFE,'normal','right');y+=5.5});
 d.setFillColor(...VINO);d.roundedRect(62,y-2,74,11,2,2,'F');y+=5.3;txt('TOTAL',66,13,BLANCO,'bold');txt(m(q.total),133,14,BLANCO,'bold','right');y+=10.5;
 const pd=paidOf(c),ab=pd>0?[['Ya abonado',m(pd)],['Saldo pendiente',m(q.total-pd)]]:(q.dep?[['Anticipo solicitado ('+q.dp+'%)',m(q.dep)],['Saldo pendiente',m(q.rest)]]:[]);
 ab.forEach(r=>{txt(r[0],66,10,VINO,'bold');txt(r[1],133,10,VINO,'bold','right');y+=5.5});
 d.setFont('helvetica','bold');d.setFontSize(9);const pl=d.splitTextToSize(plazo(c),120);page(pl.length*4.5+5);y+=4;txt(pl,W/2,9,VINO,'bold','center');y+=pl.length*4.5;
 if(c.notes){d.setFontSize(9);const n=d.splitTextToSize('Observaciones: '+c.notes,120);page(n.length*4.5+5);y+=3;txt(n,14,9,CAFE);y+=n.length*4.5}
 d.setFont('times','italic');d.setFontSize(10);const g=d.splitTextToSize(GRACIAS,122);page(g.length*4.5+10);y=Math.max(y+5,194-g.length*4.5);
 txt(g,W/2,10,CAFE,'italic','center','times');y+=g.length*4.5+3;txt('Hecho con amor',W/2,12,VINO,'bolditalic','center','times');
 return d;
}

function venForm(){
 $('#sheet').innerHTML=`<h2 style="margin-top:0">${V.id?'Editar':'Nuevo'} registro</h2>
 <label>Tipo</label><select onchange="V.type=this.value">${Object.keys(TIPOS).filter(k=>k!=='regalo'&&(k!=='merma'||V.type==='merma')).map(k=>`<option value="${k}" ${k===V.type?'selected':''}>${TIPOS[k]}</option>`).join('')}</select>
 <label>Fecha</label><input type="date" value="${V.date}" onchange="V.date=this.value">`+
 V.lines.map((x,k)=>`<div class="card" style="margin-top:10px"><div class="name">${esc(x.name)}</div><div class="row"><label class="grow">Precio<input type="number" inputmode="decimal" min="0" step="any" value="${x.price}" oninput="V.lines[${k}].price=num(this.value);venSum()"></label><label class="grow">Cantidad<input type="number" inputmode="numeric" min="0" value="${x.qty||''}" oninput="V.lines[${k}].qty=num(this.value);venSum()"></label><button class="b g" onclick="V.lines.splice(${k},1);venForm()">Quitar</button></div></div>`).join('')+
 `<label>Agregar producto</label><select onchange="venAdd(this.value)"><option value="">Elegir...</option>${recs.map(r=>`<option value="${r.id}">${esc(r.name)} (${money(r.price)})</option>`).join('')}</select>
 <div class="total" id="vsum"></div><div class="row"><button class="b g grow" onclick="closeM()">Cerrar</button><button class="b grow" onclick="venSave()">Guardar</button></div>`;
 venSum();
}

/* ===== RECUADRO "DINERO EN CAJA" EN EL ENCABEZADO ===== */
function cajaBox(){
 let b=document.getElementById('cajaBox');
 if(!b){
  b=document.createElement('div');b.id='cajaBox';
  b.style.cssText='position:fixed;top:6px;right:8px;z-index:50;background:#fbf5e2;border:2px solid #750014;border-radius:12px;padding:4px 10px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.25)';
  b.onclick=cajaOpen;
  document.body.appendChild(b);
 }
 b.innerHTML='<div style="font-size:11px;color:#451405">Dinero en caja</div><div style="font-size:18px;font-weight:bold;color:#750014">'+money(saldo())+'</div>';
}
(function(){
 const r=render;
 render=function(){r.apply(this,arguments);try{cajaBox()}catch(e){}};
 try{cajaBox()}catch(e){}
})();

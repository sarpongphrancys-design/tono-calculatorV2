const ids=[...document.querySelectorAll('input,select,textarea')].map(e=>e.id).filter(Boolean);
const periodContainers=['intakePeriods','bolgaPeriods','navPeriods','giaPeriods'];
function addPeriod(container, start='', end=''){let c=document.getElementById(container);let row=document.createElement('div');row.className='period-row';row.innerHTML=`<label>Start<input type="time" value="${start}"></label><label>Stop<input type="time" value="${end}"></label><button class="remove" type="button" title="Remove">×</button>`;row.querySelector('.remove').onclick=()=>{row.remove();updatePeriodTotals();saveDraft()};c.appendChild(row);updatePeriodTotals()}
function init(){let d=document.getElementById('reportDate');d.value=localDate();if(!restoreDraft())periodContainers.forEach(x=>addPeriod(x));showDecanted();['input','change'].forEach(e=>document.addEventListener(e,()=>{showDecanted();saveDraft()}));window.addEventListener('pagehide',saveDraft);document.addEventListener('visibilitychange',saveDraft);}
const DRAFT='tono-draft';
function saveDraft(){let data={periods:{}};ids.forEach(id=>data[id]=document.getElementById(id).value);periodContainers.forEach(id=>data.periods[id]=[...document.querySelectorAll(`#${id} .period-row`)].map(r=>[...r.querySelectorAll('input')].map(i=>i.value)));try{localStorage.setItem(DRAFT,JSON.stringify(data))}catch(e){status('Could not save on this phone. Keep the app open.')}}
function fill(data){ids.forEach(id=>{if(data[id]!==undefined)document.getElementById(id).value=data[id]});periodContainers.forEach(id=>{let c=document.getElementById(id);c.innerHTML='';(data.periods?.[id]||[]).forEach(p=>addPeriod(id,p[0],p[1]));if(!c.children.length)addPeriod(id)})}
function restoreDraft(){try{let raw=localStorage.getItem(DRAFT);if(!raw)return false;fill(JSON.parse(raw));return true}catch(e){return false}}
function newReport(){if(!confirm('Clear all entries and start a new report? Press Save report first if you want to keep this one.'))return;const keep=['alumRef','alumCharge','limeRef','limeCharge','bolgaRate','bolgaHours','bolgaTarget','navTarget','giaTarget','navRate','intakeRate','alumMax','limeMax','hypoMax'];ids.filter(id=>!keep.includes(id)).forEach(id=>document.getElementById(id).value='');document.getElementById('reportDate').value=localDate();periodContainers.forEach(id=>{document.getElementById(id).innerHTML='';addPeriod(id)});showDecanted();saveDraft();status('New report started.')}
function decanted(){const has=(a,b)=>val(a)!==''&&val(b)!=='';let water=has('decInitial','decFinal')?n('decFinal')-n('decInitial'):null,loss=has('bwBefore','bwAfter')?n('bwAfter')-n('bwBefore'):null;return{water,loss,produced:water===null||loss===null?null:water-loss}}
function m3(x){return x===null?'—':fmt(x)+'m³'}
function showDecanted(){let d=decanted();const s=(id,x)=>document.getElementById(id).value=x===null?'':fmt(x);s('decTotal',d.water);s('bwLoss',d.loss);s('volProduced',d.produced);showResults()}
function diff(a,b){return val(a)===''||val(b)===''?null:n(b)-n(a)}
function processLoss(){let i=diff('intakeInitial','intakeFinal'),p=decanted().produced;return i===null||p===null?null:i-p}
function showResults(){
  updatePeriodTotals();
  const t=(id,x)=>document.getElementById(id).textContent=x;
  const kwh=(a,b)=>diff(a,b)===null?'—':fmt(power(a,b))+' kWh';
  const intake=diff('intakeInitial','intakeFinal'), bolga=diff('bolgaInitial','bolgaFinal'), nav=diff('navInitial','navFinal'), gia=diff('giaInitial','giaFinal');
  const d=decanted();
  t('rIntake','Calculated intake volume abstracted: '+m3(intake));
  t('rIntakePower','Calculated intake power consumption: '+kwh('intakePowerInitial','intakePowerFinal'));
  t('rHlPower','Calculated high lift power consumption: '+kwh('hlPowerInitial','hlPowerFinal'));
  t('rBolga','Calculated Bolga volume: '+m3(bolga));
  t('rNav','Calculated Navrongo volume: '+m3(nav));
  t('rGia','Calculated Gia volume: '+m3(gia));
  t('rDecanted','Calculated decanted volume: '+m3(d.water));
  t('rBackwash','Calculated backwashing volume/loss: '+m3(d.loss));
  const chemLine=(name,a,b,ref,charge)=>{
    const used=diff(b,a);
    return name+': '+(used===null?'—':fmt(used,1)+' cm used; '+fmt(chem(a,b,n(ref)||170,n(charge)),2)+' kg calculated');
  };
  const alum=chemicalTotal('alum');
  const lime=chemicalTotal('lime');
  t('rChem','Total alum: '+(alum===null?'—':fmt(alum,2)+' kg')+' | Total lime: '+(lime===null?'—':fmt(lime,2)+' kg'));
  extraResults(intake,alum,lime);
  t('rLoss','Process loss (intake minus volume produced): '+m3(processLoss()));
  const row=(label,value)=>`<p class="calc"><strong>${label}:</strong> ${value}</p>`;
  const live=[
    '<h3>Water volumes</h3>',
    row('Decanted volume',m3(d.water)),row('Backwashing volume/loss',m3(d.loss)),row('Volume produced (decanted minus backwashing)',m3(d.produced)),row('Intake volume abstracted',m3(intake)),row('Process loss',m3(processLoss())),
    '<h3>Transmission volumes</h3>',row('Bolga',m3(bolga)),row('Navrongo',m3(nav)),row('Gia',m3(gia)),row('Total transmitted',m3([bolga,nav,gia].some(x=>x===null)?null:bolga+nav+gia)),
    '<h3>Power consumption</h3>',row('Intake power',kwh('intakePowerInitial','intakePowerFinal')),row('High lift power',kwh('hlPowerInitial','hlPowerFinal')),
    '<h3>Chemicals</h3>',row('Alum',alum===null?'—':fmt(alum,2)+' kg'),row('Lime',lime===null?'—':fmt(lime,2)+' kg'),row('Hypo',val('hypo')===''?'—':fmt(n('hypo'))+' kg entered'),row('Chlorine gas',escapeHTML(val('clGas')||'—')),
    '<h3>Operational hours</h3>',row('Intake',duration(getPeriods('intakePeriods'))),row('Bolga',duration(getPeriods('bolgaPeriods'))),row('Navrongo',duration(getPeriods('navPeriods'))),row('Gia',duration(getPeriods('giaPeriods')))
  ];
  document.getElementById('liveSummary').innerHTML=live.join('');
}
function updatePeriodTotals(){
  periodContainers.forEach(id=>{
    const container=document.getElementById(id);
    const total=document.getElementById(id+'Total');
    if(!total)return;
    const periods=getPeriods(id);
    total.textContent=periods.length
      ? 'Operational hours: '+duration(periods)+' ('+periods.map(([a,b])=>formatDuration(periodMinutes(a,b))).join(' + ')+')'
      : 'Operational hours: —';
  });
}
function getPeriods(id){return [...document.querySelectorAll(`#${id} .period-row`)].map(r=>[r.querySelectorAll('input')[0].value,r.querySelectorAll('input')[1].value]).filter(p=>p[0]&&p[1]);}
// Calculate each period independently, then add only actual running time.
function periodMinutes(a,b){
  if(!a||!b)return 0;
  const [ah,am]=a.split(':').map(Number),[bh,bm]=b.split(':').map(Number);
  const start=ah*60+am, stop=bh*60+bm;
  return stop>=start ? stop-start : stop+1440-start;
}
function formatDuration(mins){
  return `${Math.floor(mins/60)}hrs${mins%60?` ${mins%60}mins`:''}`;
}
function duration(periods){
  if(!periods.length)return '—';
  return formatDuration(periods.reduce((total,[start,stop])=>total+periodMinutes(start,stop),0));
}
function periodsText(ps){return ps.map(([a,b])=>`${fmtTime(a)}-${fmtTime(b)}`).join('\n                 ')}
function fmtTime(t){if(!t)return '';let [h,m]=t.split(':').map(Number);let suffix=h>=12?'pm':'am';h=h%12||12;return `${h}:${m?String(m).padStart(2,'0'): '00'}${suffix}`}
function n(id){let v=document.getElementById(id).value;return v===''?0:Number(v)}
function val(id){return document.getElementById(id).value.trim()}
function volume(a,b){return n(b)-n(a)}
function power(a,b){return (n(b)-n(a))*1000000}
function chem(a,b,ref,charge){let height=n(a)-n(b);return ref>0?height/ref*charge:0}
function fmt(x,d=0){return Number.isFinite(x)?x.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:d,minimumFractionDigits:d}):'0'}
function blank(x){return x===''?'*':x}
function generate(){let date=new Date(val('reportDate')+'T12:00:00');let dateText=date.toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}).replace(', ',',');let ip=getPeriods('intakePeriods'),bp=getPeriods('bolgaPeriods'),np=getPeriods('navPeriods'),gp=getPeriods('giaPeriods');let iv=volume('intakeInitial','intakeFinal'),loss=processLoss(),variance=loss!==null&&iv?loss/iv*100:null,eff=variance===null?null:100-variance,bv=volume('bolgaInitial','bolgaFinal'),nv=volume('navInitial','navFinal'),gv=volume('giaInitial','giaFinal'),total=bv+nv+gv;
let alum=chemicalTotal('alum')??0,lime=chemicalTotal('lime')??0;
const B=x=>`*${x}*`,IND=' '.repeat(17);const per=ps=>ps.length?ps.map(([a,b],i)=>(i?IND:'Period = ')+B(`${fmtTime(a)}-${fmtTime(b)}`)):['Period = *—*'];const pumps=(id,sep='&')=>val(id).replace('Pump ','').replace(' & ',sep)||'—';const q=id=>val(id)===''?'':val(id);const ql=(label,id,unit='')=>`${label} = ${q(id)===''?'**':B(q(id)+unit)}`;const pc=x=>x===null?'—':fmt(x,2)+'%';
let lines=['*TONO HEADWORKS*',B(dateText.replace(/,\s*/,', ')),'=================','*Intake Station*','*(Raw Water)*',`Operational Hrs = ${B(duration(ip))}`,...per(ip),`Volume abstracted = ${B(m3(diff('intakeInitial','intakeFinal')))}`,`Pump(s) used = ${B(pumps('intakePumps'))}`,`Dam level @8pm = ${B((val('damLevel')||'—')+'m('+(val('damPercent')||'—')+'%)')}`,`Power consumption = ${B(fmt(power('intakePowerInitial','intakePowerFinal'))+'kWh')}`,'','*High Lift Station*','*(Final Water)*',`Volume produced = ${B(m3(decanted().produced))}`,`Process Loss = ${B(m3(loss))}`,`Variance = ${B(pc(variance))}`,`Efficiency = ${B(pc(eff))}`,`CWT Level@8pm = ${B(val('cwtPressure')!==''?'Faulty':val('cwtLevel').replace(/^(\d+(\.\d+)?)$/,'$1%')||'—')}`,`Power consumption = ${B(fmt(power('hlPowerInitial','hlPowerFinal'))+'kWh')}`,'-------------------','','*Transmissions*','_*Bolga*_',`Operational Hrs = ${B(duration(bp))}`,...per(bp),`Volume = ${B(fmt(bv)+'m³')}`,`Pump(s) used = ${B(pumps('bolgaPumps'))}`,'','_*Navrongo*_',`Operational Hrs = ${B(duration(np))}`,...per(np),`Volume = ${B(fmt(nv)+'m³')}`,`Pump(s) used = ${B(pumps('navPumps',' & '))}`,'','_*Gia*_',`Operational Hrs = ${B(duration(gp))}`,...per(gp),`Volume = ${B(fmt(gv)+'m³')}`,'==============',`Total V. Trnsmtd= ${B(fmt(total)+'m³')}`,'==============','','*Quality Averages*','_Raw Water_',ql('pH','rawPh'),ql('Turb','rawTurb','NTU'),ql('Col','rawColour'),'','_Final Water_',ql('pH','finalPh'),ql('R/Cl','resChlorine','mg/l'),ql('Turb','finalTurb','NTU'),ql('Col','finalColour'),'','*Chemicals Used*',`Alum = ${B(fmt(alum,2)+'kg')}`,`Lime = ${B(fmt(lime,2)+'kg')}`,`Hypo = ${B((val('hypo')||'—')+'kg')}`,`Cl Gas = ${B(val('clGas')||'Nil')}`,'--------------------','*NB:*',...(val('notes')?val('notes').split('\n').map(x=>x.trim()).filter(Boolean):['—'])];document.getElementById('report').value=lines.join('\n');saveDraft();document.getElementById('status').textContent='Report generated.'}
async function copyReport(){let t=document.getElementById('report').value;if(!t){generate();t=document.getElementById('report').value}try{await navigator.clipboard.writeText(t);status('Copied to clipboard — paste into WhatsApp.')}catch(e){document.getElementById('report').select();document.execCommand('copy');status('Copied.')} }
async function shareReport(){let t=document.getElementById('report').value;if(!t){generate();t=document.getElementById('report').value}if(navigator.share){try{await navigator.share({text:t})}catch(e){}}else copyReport()}
function status(t){document.getElementById('status').textContent=t}
function toggleSettings(){document.getElementById('settings').classList.toggle('hidden')}
function saveData(){let data={};ids.forEach(id=>data[id]=document.getElementById(id).value);data.periods={};periodContainers.forEach(id=>data.periods[id]=getPeriods(id));localStorage.setItem('tono-v2-'+val('reportDate'),JSON.stringify(data));status('Saved on this device for '+val('reportDate'))}
function loadData(){let raw=localStorage.getItem('tono-v2-'+val('reportDate'));if(!raw){status('No saved report for this date on this device.');return}let data=JSON.parse(raw);fill(data);showDecanted();saveDraft();status('Saved report loaded.')}

function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function chemicalTotal(name){let ref=n(name+'Ref'),charge=n(name+'Charge');if(!(ref>0&&charge>0))return null;let sum=0,any=false;for(let k of ['', '2']){let a=name+k+'Initial',b=name+k+'Final';if(val(a)===''||val(b)==='')continue;sum+=chem(a,b,ref,charge);any=true;}return any?sum:null;}
function mark(id,message,state){let el=document.getElementById(id);el.textContent=message;el.className='calc '+state;}
function performance(key,actual){
 let target=val(key+'Target'),rate=val(key+'Rate');
 let msg=actual===null?'Awaiting meter readings':fmt(actual,2)+' m³ delivered';
 let pct=null;
 if(target!==''&&n(key+'Target')>0&&actual!==null){
   pct=actual/n(key+'Target')*100;
   msg+=' | '+fmt(pct,1)+'% of target | '+fmt(n(key+'Target')-actual,2)+' m³ remaining (negative = exceeded)';
 }
 let expectedHours=null,actualHours=null;
 if(key==='bolga'){
   expectedHours=val('bolgaHours')===''?null:n('bolgaHours');
   let ps=getPeriods('bolgaPeriods');
   actualHours=ps.length?ps.reduce((sum,p)=>sum+periodMinutes(...p),0)/60:null;
 }else if(key==='nav'){
   let ps=getPeriods('navPeriods');
   expectedHours=actualHours=ps.length?ps.reduce((sum,p)=>sum+periodMinutes(...p),0)/60:null;
 }
 if(rate!==''&&Number(rate)>0&&expectedHours!==null){
   msg+=' | Expected at flow rate × '+(key==='bolga'?'planned hours':'operating hours')+': '+fmt(Number(rate)*expectedHours,2)+' m³';
   if(actual!==null&&actualHours!==null&&actualHours>0)msg+=' | Actual average: '+fmt(actual/actualHours,2)+' m³/h';
 }
 let state=actual!==null&&actual<0?'invalid':actual===null?'pending':pct!==null&&pct<100?'pending':'valid';
 mark(key+'Performance',msg,state);
}
function extraResults(intake,alum,lime){
 let ip=getPeriods('intakePeriods'), hrs=ip.reduce((s,p)=>s+periodMinutes(...p),0)/60, rate=n('intakeRate');mark('intakeRateResult',hrs>0&&intake!==null?'Actual average: '+fmt(intake/hrs,2)+' m³/h | Reference rate × hours: '+fmt(rate*hrs,2)+' m³':'Enter intake readings and operating periods','pending');

 for(let key of ['bolga','nav','gia'])performance(key,diff(key+'Initial',key+'Final'));
 let p=val('cwtPressure')===''?null:n('cwtPressure');mark('cwtEstimate',p===null?'Enter pressure':p<0||p>0.6?'Pressure outside 0–0.60 bar':fmt(p/0.6*100,1)+'% | '+fmt(p*3000,1)+' m³ remaining | '+fmt(1800-p*3000,1)+' m³ free',p===null?'pending':p<0||p>0.6?'invalid':'valid');
 let errors=[];for(let [a,b,label] of [['intakeInitial','intakeFinal','Intake'],['decInitial','decFinal','Decanted'],['bwBefore','bwAfter','Backwashing'],['bolgaInitial','bolgaFinal','Bolga'],['navInitial','navFinal','Navrongo'],['giaInitial','giaFinal','Gia'],['intakePowerInitial','intakePowerFinal','Intake power'],['hlPowerInitial','hlPowerFinal','High lift power']]){let v=diff(a,b);if(v!==null&&v<0)errors.push(label+': final below initial');}
 for(let name of ['alum','lime'])for(let k of ['','2']){let a=name+k+'Initial',b=name+k+'Final';if((val(a)==='')!==(val(b)===''))errors.push(name+' tank '+(k||1)+': incomplete pair');if(diff(a,b)!==null&&diff(a,b)>0)errors.push(name+' tank '+(k||1)+': final exceeds initial; check refill');if([a,b].some(id=>val(id)!==''&&(n(id)<0||n(id)>n(name+'Ref'))))errors.push(name+' tank '+(k||1)+': height outside range');}
 let loss=processLoss();if(loss!==null&&loss<0)errors.push('Negative process loss: check readings');if(intake===0&&decanted().produced!==null)errors.push('Zero intake: efficiency undefined');
 let warnings=[];for(let id of periodContainers){let ps=getPeriods(id);if(ps.reduce((s,p)=>s+periodMinutes(...p),0)>1440)warnings.push(id+': operating hours exceed 24');}
 let volume=intake;if(volume!==null&&volume>0){for(let [name,kg] of [['Alum',alum],['Lime',lime],['Hypo',val('hypo')===''?null:n('hypo')]])if(kg!==null){let dose=kg*1000/volume;let limitId=name.toLowerCase()+'Max';let limit=val(limitId);warnings.push(name+' estimated dose: '+fmt(dose,2)+' mg/L'+(limit!==''&&Number(limit)>0?(dose>Number(limit)?' — ABOVE configured maximum':' — within configured maximum'):' — no maximum configured'));}}
 let el=document.getElementById('validation');el.textContent=errors.length?'ERROR: '+errors.join(' • '):'No detected mathematical errors in entered pairs.';el.className='calc '+(errors.length?'invalid':'valid');document.getElementById('warnings').textContent=warnings.join(' • ');
}
function listReports(){let box=document.getElementById('savedList');box.replaceChildren();let keys=Object.keys(localStorage).filter(k=>k.startsWith('tono-v2-')).sort().reverse();if(!keys.length){box.textContent='No saved reports on this device.';return;}for(let key of keys){let b=document.createElement('button');b.className='secondary';b.textContent=key.slice(8);b.onclick=()=>{if(!confirm('Load this saved report? Current draft will be replaced.'))return;let d=JSON.parse(localStorage.getItem(key));fill(d);showDecanted();saveDraft();status('Loaded '+key.slice(8));};box.appendChild(b);}}
function exportReport(){let text=document.getElementById('report').value;if(!text){generate();text=document.getElementById('report').value;}let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download='Tono-'+val('reportDate')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
init();

function localDate(){let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}

// ===== HARIAN: ringkasan (widget + notifikasi malam), streak hemat, jadwal sangu, perkiraan goal,
// "Bisa beli ini?" =====

const MISC_KEY='sg_misc';
const miscGet=()=>{try{return JSON.parse(localStorage.getItem(MISC_KEY))||{}}catch(e){return{}}};
const miscSet=p=>{const c={...miscGet(),...p};try{localStorage.setItem(MISC_KEY,JSON.stringify(c))}catch(e){}return c};
const SH=()=>(isNative&&window.Capacitor&&Capacitor.Plugins)?Capacitor.Plugins.SanguHome:null;
const MON3=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fmtDate=d=>`${+d.slice(8)} ${MON3[+d.slice(5,7)-1]} ${d.slice(0,4)}`;
const fmtDay=d=>`${FULL_DAYS[di(d)]} ${+d.slice(8)} ${MON3[+d.slice(5,7)-1]}`;

// ---------- Streak hemat ----------
// Hari "hemat" = belanja hari itu tidak lebih dari jatah harian minggunya (sangu operasional / hari aktif).
function dayLimit(date){
  const D=wkData(mon(date)), cfg=getBudgetCfg();
  return Math.max(0,D.incOp)/Math.max(1,cfg.activeDays);
}
function streakInfo(){
  const today=td(), m=dailySpendMap();
  const firsts=[...L('tx').map(r=>r.date),...L('in').map(r=>r.date)].sort();
  if(!firsts.length)return{cur:0,best:miscGet().bestStreak||0};
  const first=firsts[0];
  let cur=0;
  for(let d=today;d>=first;d=addD(d,-1)){
    const spent=m[d]||0, lim=dayLimit(d);
    const ok=lim>0?spent<=lim:spent===0;
    if(!ok){
      if(d===today)continue;      // hari ini belum selesai: lewati dulu, jangan putus streak kemarin
      break;
    }
    cur++;
  }
  const best=Math.max(cur,miscGet().bestStreak||0);
  if(best>(miscGet().bestStreak||0))miscSet({bestStreak:best});
  return{cur,best};
}
const STREAK_BADGES=[[100,'Legenda'],[60,'Platinum'],[30,'Emas'],[14,'Perak'],[7,'Perunggu'],[3,'Mulai']];
function streakChip(){
  const s=streakInfo();
  if(s.cur<2)return'';
  const b=STREAK_BADGES.find(x=>s.cur>=x[0]);
  return`<span class="pill badge-g" title="Terbaik ${s.best} hari">Hemat ${s.cur} hari berturut${b?' · '+b[1]:''}</span>`;
}

// ---------- Jadwal sangu ----------
function sanguSchedule(){
  const days=[...new Set(L('in').filter(r=>(r.cash||0)+(r.saldo||0)>0).map(r=>r.date))].sort();
  if(days.length<3)return null;
  const gaps=[];for(let i=1;i<days.length;i++)gaps.push(daysBetween(days[i-1],days[i]));
  const recent=gaps.slice(-6), sg=[...recent].sort((a,b)=>a-b), med=sg[Math.floor(sg.length/2)];
  if(med<3||med>40)return null;
  if(recent.filter(g=>Math.abs(g-med)<=2).length/recent.length<0.6)return null;   // polanya tidak teratur
  const last=days[days.length-1], next=addD(last,med);
  return{every:med,last,next,late:daysBetween(next,td())};
}
function sanguCard(){
  const s=sanguSchedule();if(!s)return'';
  if(s.late>=2)return`<div class="card warn-card"><div class="row" style="margin:0"><div><b>Sangu terlambat ${s.late} hari</b><br><small>Biasanya masuk tiap ${s.every} hari (terakhir ${fmtDate(s.last)}).</small></div><button class="small" onclick="addIn()">Catat</button></div></div>`;
  if(s.late>=-2)return`<div class="card"><small>Sangu berikutnya diperkirakan ${fmtDay(s.next)} (tiap ${s.every} hari).</small></div>`;
  return'';
}

// ---------- Perkiraan goal tercapai ----------
function goalEta(g){
  const s=saved(g.id), rem=g.target-s;
  if(rem<=0)return{done:true};
  const since=addD(td(),-56);
  const mine=L('gtx').filter(x=>x.goal===g.id&&x.amt>0&&((x.date||iso(x.updatedAt))>=since));
  let perWeek=mine.reduce((a,x)=>a+x.amt,0)/8, basis='alokasi 8 minggu terakhir';
  if(mine.length<2||perWeek<=0){
    const ws=weeks().filter(w=>cl(w)).slice(-4);
    perWeek=ws.length?ws.reduce((a,w)=>a+weekSavedTotal(w),0)/ws.length:0;
    basis='laju tabungan mingguan, kalau semuanya masuk goal ini';
  }
  if(perWeek<=0)return{none:true};
  const wks=Math.ceil(rem/perWeek);
  return{date:addD(td(),wks*7),wks,perWeek:Math.round(perWeek),basis,rem};
}
function goalEtaLine(g){
  const e=goalEta(g);
  if(e.done)return'<small class="pos" style="display:block">Target tercapai</small>';
  if(e.none)return'<small style="display:block">Belum ada laju tabungan untuk memperkirakan.</small>';
  return`<small style="display:block">Perkiraan tercapai ${fmtDate(e.date)} (${e.wks} minggu lagi, ${rp(e.perWeek)}/minggu dari ${esc(e.basis)})</small>`;
}

// ---------- Bisa beli ini? ----------
function runoutWith(extra){
  const today=td(), dIdx=di(today), D=wkData(mon(today)), S=spendProfile(), spentToday=dailySpendMap()[today]||0;
  let bal=D.spendable-extra, idx=null;
  if(S.conf==='none')return{conf:'none',endLeft:bal,idx:null,inDays:null};
  for(let i=dIdx;i<7;i++){
    bal-=i===dIdx?Math.max(0,S.dow[i]-spentToday):S.dow[i];
    if(bal<0&&idx===null)idx=i;
  }
  return{conf:S.conf,endLeft:Math.round(bal),idx,inDays:idx===null?null:idx-dIdx};
}
function buyVerdict(a){
  const w=mon(td()), D=wkData(w), S=calcDailySafe(w), r=runoutWith(a);
  let level,head;
  if(a>D.spendable){level='bad';head=`Tidak muat. Uang operasional minggu ini kurang ${rp(a-Math.max(0,D.spendable))}.`}
  else if(a>S.remToday){level='warn';head=`Muat di uang minggu ini, tapi melewati pagu hari ini (sisa pagu ${rp(Math.max(0,S.remToday))}).`}
  else{level='ok';head='Muat di pagu hari ini.'}
  const lines=[`Sisa uang minggu ini setelah beli: ${rp(D.spendable-a)}`];
  if(r.conf==='none')lines.push('Catat pengeluaran 3 hari dulu supaya perkiraan habisnya bisa dihitung.');
  else if(r.idx!==null)lines.push(r.inDays===0?'Dengan laju belanja biasa, uang habis hari ini.':`Dengan laju belanja biasa, uang habis hari ${FULL_DAYS[r.idx]} (${r.inDays} hari lagi).`);
  else lines.push(`Dengan laju belanja biasa masih aman sampai akhir minggu, sisa sekitar ${rp(r.endLeft)}.`);
  return{level,head,lines};
}
function canBuy(){
  ask('Bisa beli ini?',[
    {k:'name',l:'Nama barang (opsional)'},
    {k:'amt',l:'Harga (Rp)',t:'number'}
  ],o=>{
    const a=nn(o.amt);
    if(!a){alert('Isi harga barang.');return false}
    setTimeout(()=>showBuy(a,o.name),0);
  });
}
function showBuy(a,name){
  const v=buyVerdict(a), d=$('#dlg');
  d.innerHTML=`<div>
    <h3 style="margin:0 0 6px">${esc(name||'Barang ini')} · ${rp(a)}</h3>
    <div class="cap-status ${v.level==='ok'?'ok':'off'}" style="${v.level==='warn'?'background:var(--w-soft,rgba(251,191,36,.15));color:var(--w)':''}"><span>${esc(v.head)}</span></div>
    ${v.lines.map(l=>`<p class="m" style="font-size:.86rem;margin:8px 0 0">${esc(l)}</p>`).join('')}
    ${v.level!=='ok'?'<p class="m" style="font-size:.8rem;margin:10px 0 0">Ragu? Taruh di Parkir 72 Jam dulu, lalu putuskan setelah tiga hari.</p>':''}
    <div class="row" style="margin-top:14px"><button class="ghost" onclick="$('#dlg').close()">Tutup</button>${v.level!=='ok'?'<button onclick="$(\'#dlg\').close();addWish()">Parkir 72 jam</button>':''}</div>
  </div>`;
  showDlg();
}

// ---------- Ringkasan untuk widget dan notifikasi malam ----------
let _pushT=null;
function pushSummary(){clearTimeout(_pushT);_pushT=setTimeout(doPushSummary,600)}
function eveningText(S){
  let t=`Hari ini ${rp(S.spentToday)} dari pagu ${rp(S.dailyCap)}`+(S.remToday>=0?` (sisa ${rp(S.remToday)}).`:` (lebih ${rp(-S.remToday)}).`);
  const pend=L('pend').length, gaps=L('gap').length;
  if(pend)t+=` ${pend} usulan belum dicatat.`;
  if(gaps)t+=` ${gaps} selisih saldo perlu dicek.`;
  const sc=sanguSchedule();if(sc&&sc.late>=2)t+=` Sangu terlambat ${sc.late} hari.`;
  const st=streakInfo();if(st.cur>=3)t+=` Hemat ${st.cur} hari berturut.`;
  return t;
}
function doPushSummary(){
  const P=SH();if(!P)return;
  try{
    const S=calcDailySafe(mon(td()));
    P.setSummary({pagu:rp(S.dailyCap),sub:`Terpakai ${rp(S.spentToday)} · ${S.remToday>=0?'sisa':'lebih'} ${rp(Math.abs(S.remToday))}`,
      eveTitle:'Ringkasan hari ini',eve:eveningText(S),day:td()}).catch(()=>{});
  }catch(e){}
}
function dailyInit(){
  const P=SH(),m=miscGet();
  if(P&&m.eveOn){try{P.setEvening({on:true,hour:m.eveH===undefined?21:m.eveH,min:m.eveM||0}).catch(()=>{})}catch(e){}}
}
async function cfgEvening(){
  const m=miscGet(), P=SH();
  let st={widgets:0};
  if(P){try{st=await P.status()}catch(e){}}
  const hh=String(m.eveH===undefined?21:m.eveH).padStart(2,'0')+':'+String(m.eveM||0).padStart(2,'0');
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Widget & Ringkasan Malam</h3>
    <small class="sec-label" style="margin-top:0">Widget layar depan</small>
    ${P?`<div class="cap-status ${st.widgets?'ok':'off'}"><span>${st.widgets?`Terpasang (${st.widgets})`:'Belum dipasang'}</span></div>
    <div class="hint">Tekan lama layar depan → Widget → SanguTracker. Angka diperbarui tiap kamu membuka app atau mencatat.</div>`
    :'<div class="hint">Widget hanya tersedia di aplikasi Android.</div>'}
    <small class="sec-label">Ringkasan malam</small>
    <label>Kirim ringkasan tiap hari<select name="on"><option value="1"${m.eveOn?' selected':''}>Ya</option><option value="0"${!m.eveOn?' selected':''}>Tidak</option></select></label>
    <label>Jam<input name="time" type="time" value="${hh}"></label>
    <div class="hint">Isinya: pengeluaran hari ini terhadap pagu, usulan yang belum dicatat, selisih saldo. Kalau kamu belum membuka app hari itu, yang dikirim hanya pengingat mencatat.</div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(e.submitter&&e.submitter.value!=='ok')return;
    const o=Object.fromEntries(new FormData(e.target)), [h,mi]=String(o.time||'21:00').split(':').map(Number);
    const on=o.on==='1';
    miscSet({eveOn:on,eveH:isNaN(h)?21:h,eveM:isNaN(mi)?0:mi});
    if(P){
      try{P.setEvening({on,hour:isNaN(h)?21:h,min:isNaN(mi)?0:mi}).catch(()=>{})}catch(x){}
      if(on){try{Capacitor.Plugins.LocalNotifications.requestPermissions().catch(()=>{})}catch(x){}}
      doPushSummary();
    }
  };
  showDlg();
}

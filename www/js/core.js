// ===== CORE: helper, ikon, penyimpanan lokal, hitungan keuangan =====
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rp=n=>(n<0?'-':'')+'Rp'+Math.abs(Math.round(n)).toLocaleString('id-ID'),nn=x=>Math.max(0,Math.round(+x||0));
const rpShort=n=>{const a=Math.abs(n);if(a>=1e6)return(n<0?'-':'')+'Rp'+(a/1e6).toFixed(1).replace(/\.0$/,'')+'jt';if(a>=1e3)return(n<0?'-':'')+'Rp'+Math.round(a/1e3)+'rb';return rp(n)};
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},td=()=>iso(new Date());
const addD=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return iso(x)},di=d=>(new Date(d+'T00:00:00').getDay()+6)%7,mon=d=>addD(d,-di(d));
const DAYS=['Sen','Sel','Rab','Kam','Jum','Sab','Min'],FULL_DAYS=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];

const SOFT_PAL=['#818cf8','#5eead4','#fda4af','#fcd34d','#7dd3fc','#c4b5fd','#fdba74','#86efac','#f9a8d4','#a5b4fc'];
const DEF_CATS=[['c_makan','Makan Pokok'],['c_bensin','Bensin'],['c_parkir','Parkir'],['c_jajan','Jajan/Kopi'],['c_kuliah','Kebutuhan Kuliah/Lain'],['c_pay','Paylater'],['c_skin','Belanja Skincare']];
const DEF_WALLETS=[
  ['w_cash','Dompet Cash','op','cash',0],
  ['w_saldo','Saldo Harian / E-Wallet','op','digital',0],
  ['w_vault','Rekening Brankas Tabungan','vault','digital',0]
];

const ICONS={
  home:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>`,
  mx:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16M15 4v16"/></svg>`,
  gl:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  ch:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 4 3 5-6"/></svg>`,
  mr:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2" fill="var(--c)"/><circle cx="15" cy="12" r="2" fill="var(--c)"/><circle cx="10" cy="17" r="2" fill="var(--c)"/></svg>`,
  sparkle:`<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.2L20 10.5l-5.8 2.3L12 19l-2.2-6.2L4 10.5l5.8-2.3L12 2z"/></svg>`,
  lock:`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  cash:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  card:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
  inflow:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v14"/><path d="M7 12l5 5 5-5"/><path d="M5 21h14"/></svg>`,
  outflow:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17V3"/><path d="M7 8l5-5 5 5"/><path d="M5 21h14"/></svg>`,
  shield:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
  pie:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>`,
  cal:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  star:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  sliders:`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>`,
  wallet:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>`,
  users:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  clock:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  bell:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  zap:`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
};

const isNative=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());

let R={},wk=mon(td()),tab='home',ch={},histFilter='all',histSearch='',histWallet='all';

// ===== Penyimpanan lokal: auto-save di perangkat ini, tanpa akun =====
const KEY='sg_guest';
function setSt(s){const e=$('#st');if(e){e.textContent=s;e.className='pill '+(s==='Gagal Simpan'?'off':'ok')}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(R));setSt('Tersimpan di HP')}catch(e){console.warn('LocalStorage penuh/diblokir:',e);setSt('Gagal Simpan')}};
const load=()=>{
  try{R=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){R={}}
  if(typeof R!=='object'||Array.isArray(R))R={};
  migrateOld();
  // buang sampah data terhapus (>30 hari)
  const cut=Date.now()-30*864e5;
  Object.keys(R).forEach(id=>{const r=R[id];if(r&&r.del&&r.updatedAt>0&&r.updatedAt<cut)delete R[id]});
};
// Gabungkan data lama (versi login Google, key sg_<uid>) yang masih ada di perangkat — sekali saja
function migrateOld(){
  try{
    if(localStorage.getItem('sg_migrated'))return;
    let n=0;
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(!k||!/^sg_/.test(k)||['sg_guest','sg_ok','sg_migrated'].includes(k))continue;
      let o;try{o=JSON.parse(localStorage.getItem(k))}catch(e){continue}
      if(!o||typeof o!=='object')continue;
      Object.values(o).forEach(r=>{if(r&&r.id&&r.type&&(!R[r.id]||(r.updatedAt||0)>(R[r.id].updatedAt||0))){R[r.id]=r;n++}});
    }
    localStorage.setItem('sg_migrated','1');
    if(n)localStorage.setItem(KEY,JSON.stringify(R));
  }catch(e){}
}
function put(r){r.id=r.id||Date.now().toString(36)+Math.random().toString(36).slice(2,7);r.updatedAt=Date.now();R[r.id]=r;save();queueNotif();render()}

const L=t=>Object.values(R).filter(r=>r.type===t&&!r.del);
const cats=()=>L('cat'),cn=id=>(cats().find(c=>c.id===id)||{name:'?'}).name,cl=w=>{const c=R['close_'+w];return c&&!c.del?c:null};

const normW=m=>m==='cash'?'w_cash':(m==='saldo'?'w_saldo':(m||'w_saldo'));
const wallets=()=>L('wallet');
const activeWallets=()=>wallets().filter(w=>!w.arch);
const wObj=id=>R[normW(id)]||{id:normW(id),name:id==='cash'?'Cash':(id==='saldo'?'Saldo':'Wadah'),role:'op',kind:id==='cash'?'cash':'digital',initBal:0};
const wn=id=>{if(id==='skin')return getBudgetCfg().pool2Name;if(id==='keep')return'Masih di Dompet/Saldo';return wObj(id).name};
const ROLE_LABEL={op:'Operasional',vault:'Brankas Tabungan',transit:'Transit / Parkir'};
const ROLE_COLOR={op:'#38bdf8',vault:'#34d399',transit:'#c4b5fd'};

const seed=()=>{
  DEF_CATS.forEach(([id,name])=>{if(!R[id])R[id]={id,type:'cat',name,arch:false,updatedAt:0}});
  DEF_WALLETS.forEach(([id,name,role,kind,initBal])=>{if(!R[id])R[id]={id,type:'wallet',name,role,kind,initBal,arch:false,updatedAt:0}});
};

// ===== Pengaturan Strategi & Personalisasi Pos Tabungan =====
function getBudgetCfg(){
  const c=R['cfg_budget'];
  return {
    saveMode:(c&&!c.del&&c.saveMode)?c.saveMode:'pct',
    savePct:(c&&!c.del&&c.savePct!==undefined)?Number(c.savePct):15,
    saveFixed:(c&&!c.del&&c.saveFixed!==undefined)?Number(c.saveFixed):50000,
    activeDays:(c&&!c.del&&c.activeDays)?Number(c.activeDays):5,
    bufferPct:(c&&!c.del&&c.bufferPct!==undefined)?Number(c.bufferPct):5,
    pool1Name:(c&&!c.del&&c.pool1Name)?c.pool1Name:'Dana Cadangan',
    pool2Name:(c&&!c.del&&c.pool2Name)?c.pool2Name:'Tabungan Skincare',
    pool2Pct:(c&&!c.del&&c.pool2Pct!==undefined)?Number(c.pool2Pct):15
  };
}

// ===== Perhitungan Keuangan Multi-Wadah + Talangan + Paylater Guard =====
function wkData(w){
  const opBals={};
  wallets().forEach(wl=>{if(wl.role==='op')opBals[wl.id]=0});
  let inc=0,upfront=0,out=0,loanOut=0,upfrontKept=0,setorSettled=0;

  L('in').forEach(r=>{
    if(r.week!==w)return;
    const wc=normW(r.wCashId||'w_cash'), ws=normW(r.wSaldoId||'w_saldo');
    const c=r.cash||0, s=r.saldo||0, sc=r.saveCash||0, ss=r.saveSaldo||0;
    const u=sc+ss, dest=r.saveDestId||'keep';
    inc+=c+s; upfront+=u;
    if(dest==='keep') upfrontKept+=u;
    if(opBals[wc]!==undefined) opBals[wc]+=c - (dest!=='keep'?sc:0);
    if(opBals[ws]!==undefined) opBals[ws]+=s - (dest!=='keep'?ss:0);
  });

  L('tx').forEach(r=>{
    if(r.week!==w || r.src==='skin')return;
    const wid=normW(r.method);
    out+=r.amt;
    if(opBals[wid]!==undefined) opBals[wid]-=r.amt;
  });

  L('tf').forEach(r=>{
    if(mon(r.date)!==w)return;
    const f=normW(r.from), to=normW(r.to), amt=r.amt, fee=r.fee||0;
    if(r.tfKind==='setor') setorSettled+=amt;
    if(opBals[f]!==undefined){opBals[f]-=(amt+fee); out+=fee;}
    if(opBals[to]!==undefined){opBals[to]+=amt;}
  });

  L('loan').forEach(r=>{
    if(r.week!==w)return;
    const wid=normW(r.walletId);
    if(opBals[wid]!==undefined) opBals[wid]-=r.amt;
    if(!r.paid){
      loanOut+=r.amt;
    }else{
      const pwid=normW(r.paidWalletId||wid);
      if(opBals[pwid]!==undefined) opBals[pwid]+=r.amt;
    }
  });

  L('emg').forEach(r=>{
    if(r.week===w && r.toMode==='op'){
      const tw=normW(r.toWalletId);
      if(opBals[tw]!==undefined) opBals[tw]+=r.amt;
    }
  });

  let physCash=0, physSal=0;
  Object.entries(opBals).forEach(([id,bal])=>{
    if(wObj(id).kind==='cash') physCash+=bal; else physSal+=bal;
  });

  const unsettledUpfront=Math.max(0, upfrontKept - setorSettled);
  const physTotal=physCash+physSal;
  const theo=physTotal - unsettledUpfront;
  const incOp=inc - upfront;

  const resBills=L('bill').filter(b=>!b.paid && (b.week===w || mon(b.dueDate)===w)).reduce((a,b)=>a+b.amt,0);
  const spendable=theo - resBills;

  return{opBals,physCash,physSal,physTotal,inc,incOp,upfront,unsettledUpfront,out,loanOut,resBills,theo,spendable};
}

function nonOpWalletBals(){
  const bals={};
  wallets().forEach(wl=>{if(wl.role!=='op')bals[wl.id]=(wl.initBal||0)});
  L('in').forEach(r=>{
    const dest=r.saveDestId||'keep', u=(r.saveCash||0)+(r.saveSaldo||0);
    if(bals[dest]!==undefined && u>0) bals[dest]+=u;
  });
  L('close').forEach(c=>{
    const dest=c.destWalletId||'w_vault', bonus=Math.max(0,(c.rc||0)+(c.rs||0));
    if(bals[dest]!==undefined && bonus>0) bals[dest]+=bonus;
  });
  L('tx').forEach(r=>{
    if(r.src==='skin'){
      const pw=normW(r.payWalletId||'w_vault');
      if(bals[pw]!==undefined) bals[pw]-=r.amt;
    }
  });
  L('tf').forEach(r=>{
    const f=normW(r.from), to=normW(r.to), amt=r.amt, fee=r.fee||0;
    if(bals[f]!==undefined) bals[f]-=(amt+fee);
    if(bals[to]!==undefined) bals[to]+=amt;
  });
  L('emg').forEach(r=>{
    const fw=normW(r.fromWalletId||'w_vault');
    if(bals[fw]!==undefined) bals[fw]-=r.amt;
  });
  L('gtx').forEach(g=>{
    if(g.pool==='out'){
      const pw=normW(g.payWalletId||'w_vault');
      if(bals[pw]!==undefined) bals[pw]-=Math.abs(g.amt);
    }
  });
  return bals;
}

function weekSavedTotal(w){
  const u=wkData(w).upfront;
  const c=cl(w);
  if(!c) return Math.max(0,u);
  const bonus=Math.max(0,(c.rc||0)+(c.rs||0));
  return Math.max(0, u + bonus + (c.adj||0));
}

function splitSaving(amount){
  const p2=(getBudgetCfg().pool2Pct)/100;
  const b=Math.max(0,amount), s=Math.round(b*p2);
  return[s, b-s]; // [pos khusus, pos utama]
}

function pools(){
  let sk=0,rs=0;
  const ws=new Set();
  L('in').forEach(r=>{if(((r.saveCash||0)+(r.saveSaldo||0))>0)ws.add(r.week)});
  L('close').forEach(c=>ws.add(c.week));
  ws.forEach(w=>{const a=splitSaving(weekSavedTotal(w));sk+=a[0];rs+=a[1]});
  L('tx').forEach(r=>{if(r.src==='skin')sk-=r.amt});
  L('gtx').forEach(g=>{if(g.pool==='skin')sk-=g.amt;else if(g.pool==='reserve')rs-=g.amt;});
  L('emg').forEach(e=>{if(e.pool==='skin')sk-=e.amt;else rs-=e.amt});
  return{sk,rs};
}

function suggestUpfront(cashIn,saldoIn,weekKey){
  const gross=cashIn+saldoIn;
  if(gross<=0)return 0;
  const cfg=getBudgetCfg();
  if(cfg.saveMode==='pct')return Math.round(gross*(cfg.savePct/100));
  if(cfg.saveMode==='fixed'){
    const rem=Math.max(0,cfg.saveFixed - wkData(weekKey).upfront);
    return Math.min(rem,Math.round(gross*0.5));
  }
  return 0;
}

function distributeCut(amt,cashAvail,saldoAvail,pref){
  const a=Math.min(nn(amt),cashAvail+saldoAvail);
  if(a<=0)return[0,0];
  if(pref==='cash'){const sc=Math.min(cashAvail,a);return[sc,Math.min(saldoAvail,a-sc)]}
  const ss=Math.min(saldoAvail,a);
  return[Math.min(cashAvail,a-ss),ss];
}

function calcDailySafe(w){
  const today=td(), dayIdx=di(today), cfg=getBudgetCfg();
  let spentToday=0;
  L('tx').forEach(r=>{if(r.week===w && r.date===today && r.src!=='skin') spentToday+=r.amt});
  L('tf').forEach(r=>{if(r.date===today) spentToday+=(r.fee||0)});

  const D=wkData(w);
  const startOfDayPool = D.spendable + spentToday;
  const remActiveDays = Math.max(1, cfg.activeDays - dayIdx);
  const bufferNominal = Math.max(0, Math.round(startOfDayPool * (cfg.bufferPct / 100)));
  const distributablePool = Math.max(0, startOfDayPool - bufferNominal);
  const dailyCap = Math.max(0, Math.round(distributablePool / remActiveDays));
  const remToday = dailyCap - spentToday;
  const overToday = Math.max(0, spentToday - dailyCap);
  const remAfterToday = Math.max(1, cfg.activeDays - (dayIdx + 1));
  const nextDayPool = Math.max(0, D.spendable - Math.round(Math.max(0, D.spendable) * (cfg.bufferPct / 100)));
  const tomorrowEst = dayIdx < 6 ? Math.round(nextDayPool / remAfterToday) : 0;

  const effectiveDenom = Math.max(1, D.incOp - D.resBills);
  const pctSpentWeek = D.incOp > 0 ? Math.min(100, Math.round((D.out / effectiveDenom) * 100)) : 0;
  const pctTimeWeek = Math.min(100, Math.round(((dayIdx + 1) / cfg.activeDays) * 100));

  return{
    dayNum:dayIdx+1, dayName:FULL_DAYS[dayIdx], remActiveDays, activeDaysTarget:cfg.activeDays,
    bufferPct:cfg.bufferPct, bufferNominal, dailyCap, spentToday, remToday, overToday, tomorrowEst,
    resBills:D.resBills, loanOut:D.loanOut, pctSpentWeek, pctTimeWeek
  };
}

const saved=id=>L('gtx').filter(x=>x.goal===id).reduce((a,x)=>a+x.amt,0);
function weeks(){const ws=Object.values(R).filter(r=>!r.del&&['in','tx','tf','close','loan','bill','emg'].includes(r.type)).map(r=>r.week||mon(r.date||r.dueDate)),cur=mon(td());let a=ws.reduce((m,x)=>x<m?x:m,cur),o=[];for(let i=0;a<=cur&&i<150;i++,a=addD(a,7))o.push(a);return o}

function savingsBreakdown(){
  const p=pools(), cfg=getBudgetCfg(), items=[];
  if(p.rs>0) items.push({label:cfg.pool1Name+' (Biasa)',val:p.rs});
  if(p.sk>0) items.push({label:cfg.pool2Name+' (Biasa)',val:p.sk});
  L('goal').forEach(g=>{const s=saved(g.id);if(s>0)items.push({label:'Goal: '+g.name,val:s})});
  return{items,total:items.reduce((a,x)=>a+x.val,0)};
}

function heroBanner(tag,title,desc,iconSvg,glowA,glowB){
  return `<div class="tab-hero" style="--hero-a:${glowA};--hero-b:${glowB}">
    <div class="hero-copy"><span class="hero-tag">${ICONS.sparkle} ${esc(tag)}</span><h2 class="hero-title">${esc(title)}</h2><p class="hero-desc">${esc(desc)}</p></div>
    <div class="hero-orn" aria-hidden="true">${iconSvg}</div>
  </div>`;
}

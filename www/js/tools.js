// ===== ALAT: bagi tagihan (patungan), laporan bulanan, foto struk, panduan awal =====

// ---------- Bagi tagihan ----------
// Total dibagi rata ke kamu dan teman. Bagianmu jadi pengeluaran, bagian teman jadi Talangan
// (uang keluar dari dompet tapi akan diganti), jadi saldo wadah tetap cocok dengan kenyataan.
function splitBill(){
  const opW=activeWallets().filter(w=>w.role==='op');
  ask('Bagi Tagihan (patungan)',[
    {k:'total',l:'Total tagihan (Rp)',t:'number'},
    {k:'names',l:'Nama teman (pisah koma)'},
    {k:'cat',l:'Kategori bagianmu',o:cats().filter(c=>!c.arch).map(c=>[c.id,c.name]),v:catOk('c_makan')?'c_makan':undefined},
    {k:'method',l:'Kamu bayar dari',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name])},
    {k:'note',l:'Catatan',v:'Patungan'}
  ],o=>{
    const total=nn(o.total), names=String(o.names||'').split(',').map(s=>s.trim()).filter(Boolean);
    if(!total||!names.length){alert('Isi total dan minimal satu nama teman.');return false}
    const n=names.length+1, share=Math.floor(total/n), mine=total-share*names.length;   // sisa pembulatan ke kamu
    const date=td(), week=mon(date), note=o.note||'Patungan';
    const quiet=r=>{r.id=r.id||Date.now().toString(36)+Math.random().toString(36).slice(2,7);r.updatedAt=Date.now();R[r.id]=r};
    quiet({type:'tx',week,date,cat:o.cat,method:o.method,src:'',payWalletId:'',amt:mine,note:note+' (bagianku)'});
    names.forEach(nm=>quiet({type:'loan',week,date,person:nm,amt:share,walletId:o.method,note,paid:false}));
    save();queueNotif();render();
    showToast(`Bagianmu ${rp(mine)}. ${names.length} talangan ${rp(share)} dibuat.`);
  });
}

// ---------- Laporan bulanan ----------
const MONTH_FULL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const ymLabel=ym=>MONTH_FULL[+ym.slice(5,7)-1]+' '+ym.slice(0,4);
const ymShift=(ym,n)=>{const t=new Date(+ym.slice(0,4),+ym.slice(5,7)-1+n,1);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')};

function monthData(ym){
  const tx=L('tx').filter(t=>t.date.startsWith(ym)&&t.src!=='skin'), byCat={}, byDay={};
  tx.forEach(t=>{byCat[t.cat]=(byCat[t.cat]||0)+t.amt;byDay[t.date]=(byDay[t.date]||0)+t.amt});
  const fees=L('tf').filter(t=>t.date.startsWith(ym)).reduce((a,t)=>a+(t.fee||0),0);
  let topDay=null;Object.entries(byDay).forEach(([d,v])=>{if(!topDay||v>topDay.v)topDay={d,v}});
  return{ym,n:tx.length,byCat,days:Object.keys(byDay).length,topDay,
    spent:tx.reduce((a,t)=>a+t.amt,0)+fees,
    sangu:L('in').filter(r=>r.date.startsWith(ym)).reduce((a,r)=>a+(r.cash||0)+(r.saldo||0),0),
    biz:L('biz').filter(r=>r.date.startsWith(ym)).reduce((a,r)=>a+r.amt,0),
    saved:weeks().filter(w=>w.startsWith(ym)).reduce((a,w)=>a+weekSavedTotal(w),0)};
}
function monthReport(ym){
  const cur=monthData(ym), prev=monthData(ymShift(ym,-1));
  const cats=Object.entries(cur.byCat).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,v])=>{
    const p=prev.byCat[id]||0;return{id,name:cn(id),v,p,delta:p>0?Math.round((v-p)/p*100):null}});
  return{...cur,prev,cats,avgDay:cur.days?Math.round(cur.spent/cur.days):0,
    delta:prev.spent>0?Math.round((cur.spent-prev.spent)/prev.spent*100):null};
}
const deltaTxt=d=>d===null?'baru':(d===0?'sama':(d>0?`naik ${d}%`:`turun ${-d}%`));

function showReport(ym){
  ym=ym||(monthData(td().slice(0,7)).n?td().slice(0,7):ymShift(td().slice(0,7),-1));
  const r=monthReport(ym), max=Math.max(1,...r.cats.map(c=>c.v)), d=$('#dlg'), cur=td().slice(0,7);
  miscSet({rptSeen:ym});
  d.innerHTML=`<div>
    <div class="wnav" style="margin-top:0"><button class="ghost" onclick="showReport('${ymShift(ym,-1)}')">◀</button><b>${ymLabel(ym)}</b><button class="ghost" ${ym>=cur?'disabled':''} onclick="showReport('${ymShift(ym,1)}')">▶</button></div>
    ${r.n?`<div class="card sum-card"><div class="grid3">
      <div><small>Belanja</small><strong class="neg">${rp(r.spent)}</strong></div>
      <div><small>Sangu masuk</small><strong class="pos">${rp(r.sangu)}</strong></div>
      <div><small>Ditabung</small><strong>${rp(r.saved)}</strong></div></div></div>
    <p class="m" style="font-size:.86rem;margin:6px 0">${r.delta===null?'Bulan lalu belum ada data pembanding.':`Belanja ${deltaTxt(r.delta)} dibanding ${ymLabel(ymShift(ym,-1))} (${rp(r.prev.spent)}).`}</p>
    <small class="sec-label" style="margin-top:6px">Kategori terbesar</small>
    ${r.cats.map(c=>`<div style="margin:8px 0"><div class="row" style="margin:0"><span style="font-size:.86rem">${esc(c.name)}</span><span style="font-size:.84rem"><b style="display:inline;font-size:1em">${rp(c.v)}</b> <small class="${c.delta>0?'neg':(c.delta<0?'pos':'')}">${deltaTxt(c.delta)}</small></span></div>
      <div class="bar"><i style="width:${Math.round(c.v/max*100)}%"></i></div></div>`).join('')}
    <div class="pred-list" style="margin-top:10px">
      ${r.topDay?`<div><span>Hari terboros</span><b>${fmtDate(r.topDay.d)} · ${rp(r.topDay.v)}</b></div>`:''}
      <div><span>Rata-rata per hari belanja</span><b>${rp(r.avgDay)} (${r.days} hari)</b></div>
      ${r.biz?`<div><span>Pemasukan usaha</span><b>${rp(r.biz)}</b></div>`:''}
    </div>`:'<div class="empty-chart">Belum ada pengeluaran di bulan ini.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" onclick="$('#dlg').close()">Tutup</button>${r.n?`<button onclick="shareReport('${ym}')">Bagikan gambar</button>`:''}</div>
  </div>`;
  showDlg();
}
function reportCard(){
  const today=td();
  if(+today.slice(8)>10)return'';
  const pm=ymShift(today.slice(0,7),-1);
  if(miscGet().rptSeen===pm||monthData(pm).n<5)return'';
  return`<div class="card rec-card"><div class="row" style="margin:0"><div><b>Laporan ${ymLabel(pm)} siap</b><br><small>Ringkasan belanja dan tabungan bulan lalu.</small></div><button class="small" onclick="showReport('${pm}')">Lihat</button></div></div>`;
}
function drawReport(r){
  const W=1080, rows=r.cats.length, H=640+rows*96;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');
  const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#1e1b4b');bg.addColorStop(1,'#0f172a');
  g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.fillStyle='#a5b4fc';g.font='600 34px sans-serif';g.fillText('SanguTracker',64,90);
  g.fillStyle='#ffffff';g.font='700 64px sans-serif';g.fillText('Laporan '+ymLabel(r.ym),64,175);
  g.fillStyle='#cbd5e1';g.font='400 34px sans-serif';g.fillText('Belanja',64,260);
  g.fillStyle='#fda4af';g.font='700 84px sans-serif';g.fillText(rp(r.spent),64,350);
  g.fillStyle='#94a3b8';g.font='400 32px sans-serif';
  g.fillText(r.delta===null?'Belum ada pembanding bulan lalu':`${deltaTxt(r.delta)} dibanding bulan lalu`,64,405);
  g.fillStyle='#cbd5e1';g.font='400 30px sans-serif';g.fillText('Sangu masuk',64,480);g.fillText('Ditabung',560,480);
  g.fillStyle='#86efac';g.font='700 44px sans-serif';g.fillText(rp(r.sangu),64,535);
  g.fillStyle='#5eead4';g.fillText(rp(r.saved),560,535);
  const max=Math.max(1,...r.cats.map(c=>c.v));
  r.cats.forEach((c,i)=>{
    const y=600+i*96;
    g.fillStyle='#e2e8f0';g.font='500 32px sans-serif';g.fillText(c.name,64,y);
    g.textAlign='right';g.fillText(rp(c.v),W-64,y);g.textAlign='left';
    g.fillStyle='rgba(255,255,255,.12)';g.fillRect(64,y+16,W-128,16);
    g.fillStyle='#818cf8';g.fillRect(64,y+16,Math.max(8,Math.round((W-128)*c.v/max)),16);
  });
  return cv;
}
async function shareReport(ym){
  const r=monthReport(ym), url=drawReport(r).toDataURL('image/png'), name=`laporan-${ym}.png`;
  try{
    if(isNative){
      const {Filesystem,Share}=Capacitor.Plugins;
      const f=await Filesystem.writeFile({path:name,data:url.split(',')[1],directory:'CACHE'});
      await Share.share({title:name,url:f.uri,dialogTitle:'Bagikan laporan'});
    }else{const a=document.createElement('a');a.href=url;a.download=name;a.click()}
  }catch(e){if(!/cancel/i.test(String((e&&e.message)||e)))alert('Gagal membagikan: '+((e&&e.message)||e))}
}

// ---------- Foto struk ----------
// Gambar disimpan di IndexedDB HP (dikecilkan dulu). Ikut backup terenkripsi kalau totalnya kecil.
let RCPT=new Set();
const idb=()=>new Promise((res,rej)=>{
  const q=indexedDB.open('sg_rcpt',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('r');
  q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);
});
async function idbRun(mode,fn){
  const d=await idb();
  return new Promise((res,rej)=>{
    const t=d.transaction('r',mode), s=t.objectStore('r'); let out;
    out=fn(s);
    t.oncomplete=()=>res(out&&'result' in out?out.result:undefined);t.onerror=()=>rej(t.error);
  });
}
const rcptGet=id=>idbRun('readonly',s=>s.get(id));
async function rcptPut(id,data){await idbRun('readwrite',s=>s.put(data,id));RCPT.add(id)}
async function rcptDel(id){await idbRun('readwrite',s=>s.delete(id));RCPT.delete(id)}
async function rcptLoad(){try{const k=await idbRun('readonly',s=>s.getAllKeys());RCPT=new Set(k||[]);render()}catch(e){}}
async function rcptExport(maxBytes){
  try{
    const keys=await idbRun('readonly',s=>s.getAllKeys()), out={};let size=0;
    for(const k of keys||[]){if(!R[k]||R[k].del)continue;const v=await rcptGet(k);if(!v)continue;size+=v.length;if(size>maxBytes)break;out[k]=v}
    return out;
  }catch(e){return{}}
}
async function rcptImport(map){
  let n=0;
  for(const [k,v] of Object.entries(map||{})){if(!RCPT.has(k)&&typeof v==='string'&&v.startsWith('data:image/')){await rcptPut(k,v);n++}}
  if(n)render();
  return n;
}
function shrinkImage(file,max=1280){
  return new Promise((res,rej)=>{
    const img=new Image(), u=URL.createObjectURL(file);
    img.onload=()=>{
      const k=Math.min(1,max/Math.max(img.width,img.height)), cv=document.createElement('canvas');
      cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      URL.revokeObjectURL(u);res(cv.toDataURL('image/jpeg',0.72));
    };
    img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Gambar tidak bisa dibaca'))};
    img.src=u;
  });
}
function rcptAttach(id){
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=async()=>{
    const f=inp.files&&inp.files[0];if(!f)return;
    try{await rcptPut(id,await shrinkImage(f));render();showToast('Foto struk disimpan')}
    catch(e){alert('Gagal menyimpan foto: '+((e&&e.message)||e))}
  };
  inp.click();
}
const rcptBtn=id=>RCPT.has(id)?rcptView(id):rcptAttach(id);
async function rcptView(id){
  const data=await rcptGet(id), d=$('#dlg');
  if(!data){RCPT.delete(id);render();return rcptAttach(id)}
  d.innerHTML=`<div><h3 style="margin:0 0 8px">Foto struk</h3>
    <img src="${data}" alt="struk" style="width:100%;max-height:60vh;object-fit:contain;border-radius:12px;background:#000">
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="$('#dlg').close()">Tutup</button><button class="ghost" onclick="$('#dlg').close();rcptAttach('${id}')">Ganti</button><button class="ghost" onclick="rcptRemove('${id}')">Hapus</button></div></div>`;
  showDlg();
}
async function rcptRemove(id){await rcptDel(id);$('#dlg').close();render()}

// ---------- Panduan awal ----------
function onbWallets(){miscSet({onbWallet:true});manageWallets()}
function onbCard(){
  const m=miscGet();
  if(m.onbDone||Object.keys(R).length>=40)return'';
  const cc=getCapCfg();
  const steps=[
    [L('in').length>0,'Isi sangu pertama','addIn()'],
    [!!m.onbWallet,'Cek dompet, e-wallet, dan brankas','onbWallets()'],
    [!!(cc.on||cc.sms),'Aktifkan catat otomatis (opsional)','cfgCapture()']
  ];
  if(steps.every(s=>s[0])){miscSet({onbDone:true});return''}
  return`<div class="card rec-card"><div class="row" style="margin:0"><b>Mulai dalam 3 langkah</b><button class="ghost small" onclick="miscSet({onbDone:true});render()">Lewati</button></div>
    ${steps.map((s,i)=>`<div class="pend-row"><div class="pr-main"><span class="pr-title">${s[0]?'✓':(i+1)+'.'} ${s[1]}</span></div>${s[0]?'<span class="pill badge-g">Selesai</span>':`<button class="small" onclick="${s[2]}">Buka</button>`}</div>`).join('')}</div>`;
}

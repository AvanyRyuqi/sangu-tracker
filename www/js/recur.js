// ===== TAGIHAN BERULANG =====
// App mencari pola di riwayat pengeluaran (kos, langganan, cicilan, pulsa). Yang kamu aktifkan akan
// otomatis dibuatkan tagihan beberapa hari sebelum jatuh tempo. Tagihan memakai penjaga yang sudah
// ada (dana operasional terkunci, pagu harian mengecil), dan lunas sendiri saat pembayarannya tercatat.

const EVERY_LABEL={week:'tiap minggu','2week':'tiap 2 minggu',month:'tiap bulan'};
const normKey=s=>String(s||'').toLowerCase().replace(/tagihan\s*:/g,' ').replace(/[0-9]+/g,' ').replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();

function addMonth(date,n,dom){
  const y=+date.slice(0,4), m=+date.slice(5,7), d=dom||+date.slice(8);
  const first=new Date(y,m-1+n,1), last=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  return iso(new Date(first.getFullYear(),first.getMonth(),Math.min(d,last)));
}
function nextAfter(rec,from){
  if(rec.every==='month')return addMonth(from,1,rec.dom);
  return addD(from,rec.every==='2week'?14:7);
}
const periodDays=e=>e==='month'?30:(e==='2week'?14:7);

// pola yang belum diaktifkan / diabaikan
function detectRecurring(){
  const today=td(), known=new Set(L('rec').map(r=>r.key)), groups={};
  L('tx').forEach(t=>{
    if(t.src==='skin'||t.amt<10000)return;
    const k=normKey(t.note);if(k.length<3)return;
    (groups[k]=groups[k]||[]).push(t);
  });
  const out=[];
  Object.entries(groups).forEach(([key,arr])=>{
    if(known.has(key))return;
    arr.sort((a,b)=>a.date.localeCompare(b.date));
    const days=[...new Set(arr.map(t=>t.date))];
    if(days.length<3)return;
    const gaps=[];for(let i=1;i<days.length;i++)gaps.push(daysBetween(days[i-1],days[i]));
    const sg=[...gaps].sort((a,b)=>a-b), med=sg[Math.floor(sg.length/2)];
    let every=null;
    if(med>=6&&med<=8&&gaps.every(g=>g>=5&&g<=9))every='week';
    else if(med>=13&&med<=15&&gaps.every(g=>g>=12&&g<=16))every='2week';
    else if(med>=27&&med<=32&&gaps.every(g=>g>=25&&g<=35))every='month';
    if(!every)return;
    const amts=arr.map(t=>t.amt).sort((a,b)=>a-b), ma=amts[Math.floor(amts.length/2)];
    if(!amts.every(a=>Math.abs(a-ma)<=ma*0.25))return;
    const last=arr[arr.length-1];
    if(daysBetween(last.date,today)>periodDays(every)*2+3)return;      // polanya sudah berhenti
    const rec={every,dom:+last.date.slice(8)};
    let next=nextAfter(rec,last.date),g=0;
    while(next<today&&g++<3)next=nextAfter(rec,next);
    const cc={};arr.forEach(t=>cc[t.cat]=(cc[t.cat]||0)+1);
    out.push({key,name:last.note,amt:ma,every,dom:rec.dom,nextDue:next,n:days.length,
      cat:Object.entries(cc).sort((a,b)=>b[1]-a[1])[0][0],method:last.method});
  });
  return out.sort((a,b)=>a.nextDue.localeCompare(b.nextDue));
}

const activeRecs=()=>L('rec').filter(r=>r.status==='active');

// Dipanggil di awal render(). Membuat tagihan, melunasinya, dan memajukan jatuh tempo.
// Mengembalikan true kalau ada perubahan (pemanggil yang menyimpan).
function syncRec(){
  const today=td();
  let changed=false;
  const quiet=r=>{r.updatedAt=Date.now();R[r.id]=r;changed=true};
  activeRecs().forEach(rec=>{
    const bid='bill_'+rec.id+'_'+rec.nextDue, billAny=R[bid];
    const bill=billAny&&!billAny.del?billAny:null;
    const tx=L('tx').find(t=>{
      if(t.recId||t.src==='skin')return false;
      if(Math.abs(t.amt-rec.amt)>rec.amt*0.25)return false;
      const dd=daysBetween(rec.nextDue,t.date);
      if(dd<-5||dd>7)return false;
      const k=normKey(t.note);
      return !!k&&(k.includes(rec.key)||rec.key.includes(k));
    });
    if(tx){                                   // pembayaran tercatat -> lunas, maju satu siklus
      tx.recId=rec.id;quiet(tx);
      if(bill&&!bill.paid){bill.paid=true;bill.paidDate=tx.date;quiet(bill)}
      rec.lastPaid=tx.date;rec.nextDue=nextAfter(rec,rec.nextDue);quiet(rec);
      return;
    }
    if(bill&&bill.paid){rec.nextDue=nextAfter(rec,rec.nextDue);quiet(rec);return}   // dibayar lewat tombol Bayar
    const until=daysBetween(today,rec.nextDue);
    if(until<-14){                            // lewat 2 minggu tanpa pembayaran: lepas kunci, lanjut
      if(bill){bill.del=true;quiet(bill)}
      rec.nextDue=nextAfter(rec,rec.nextDue);quiet(rec);
      return;
    }
    if(!billAny&&until<=(rec.lead||3)){       // sudah masuk masa persiapan: buat tagihan (kunci dana)
      quiet({id:bid,type:'bill',week:mon(today),dueDate:rec.nextDue,name:rec.name,amt:rec.amt,paid:false,recId:rec.id,auto:true});
    }
  });
  return changed;
}

// ---------- tampilan ----------
function recCard(){
  const det=detectRecurring();
  if(!det.length)return'';
  return`<div class="card rec-card"><div class="row" style="margin:0">
    <div><b>${det.length} tagihan berulang terdeteksi</b><br><small>${det.slice(0,3).map(d=>esc(d.name)).join(', ')}${det.length>3?'…':''}</small></div>
    <button class="small" onclick="manageRec()">Lihat</button></div></div>`;
}

const dueStr=d=>{const n=daysBetween(td(),d);return`${d.slice(8)}/${d.slice(5,7)}${n===0?' (hari ini)':n>0&&n<=14?` (${n} hari lagi)`:n<0?' (lewat)':''}`};

function manageRec(){
  const det=detectRecurring(), act=activeRecs().sort((a,b)=>a.nextDue.localeCompare(b.nextDue)), d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Tagihan Berulang</h3><button style="padding:7px 12px;font-size:.82rem" onclick="editRec()">+ Tambah</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Tagihan aktif dikunci dari pagu harian beberapa hari sebelum jatuh tempo, dan lunas sendiri saat pembayarannya tercatat.</p>
    ${det.length?`<small class="sec-label" style="margin-top:4px">Terdeteksi dari riwayat</small>
    ${det.map(x=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(x.name)} · ${rp(x.amt)}</strong><br><small>${EVERY_LABEL[x.every]} · ${x.n}× tercatat · berikutnya ${dueStr(x.nextDue)}</small></div>
      <div class="hist-actions"><button style="padding:6px 10px;font-size:.78rem" onclick="recAdopt('${esc(x.key)}')">Aktifkan</button><button class="icon-btn" onclick="recIgnore('${esc(x.key)}')">✕</button></div>
    </div>`).join('')}`:''}
    <small class="sec-label" style="margin-top:8px">Aktif (${act.length})</small>
    ${act.map(r=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(r.name)} · ${rp(r.amt)}</strong><br><small>${EVERY_LABEL[r.every]} · berikutnya ${dueStr(r.nextDue)} · kunci ${r.lead||3} hari sebelumnya</small></div>
      <div class="hist-actions"><button class="icon-btn" onclick="editRec('${r.id}')">Edit</button><button class="icon-btn" onclick="recStop('${r.id}')">✕</button></div>
    </div>`).join('')||'<div class="empty-chart">Belum ada tagihan berulang aktif.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}
function recAdopt(key){
  const x=detectRecurring().find(d=>d.key===key);if(!x)return;
  put({type:'rec',status:'active',lead:3,...x});
  manageRec();
}
function recIgnore(key){
  put({type:'rec',status:'ignored',key,name:key,amt:0,every:'month',nextDue:td()});
  manageRec();
}
function recStop(id){
  const r=R[id];if(!r)return;
  if(!confirm('Hentikan tagihan berulang "'+r.name+'"? Tagihan yang sudah dibuat tetap ada.'))return;
  r.status='ignored';put(r);manageRec();
}
function editRec(id){
  const r=id?R[id]:null;
  ask(r?'Edit Tagihan Berulang':'Tagihan Berulang Baru',[
    {k:'name',l:'Nama (sama dengan catatan pembayaran, misal: Kos / Spotify)',v:r?r.name:''},
    {k:'amt',l:'Nominal (Rp)',t:'number',v:r?r.amt:''},
    {k:'every',l:'Berulang',o:[['month','Tiap bulan'],['2week','Tiap 2 minggu'],['week','Tiap minggu']],v:r?r.every:'month'},
    {k:'nextDue',l:'Jatuh tempo berikutnya',t:'date',v:r?r.nextDue:addD(td(),7)},
    {k:'lead',l:'Kunci dana sebelum jatuh tempo',o:[['3','3 hari'],['5','5 hari'],['7','7 hari'],['1','1 hari']],v:String(r?(r.lead||3):3)}
  ],o=>{
    const a=nn(o.amt), key=normKey(o.name);
    if(key.length<3||!a){alert('Nama (huruf, minimal 3) dan nominal wajib diisi.');return false}
    const due=o.nextDue||addD(td(),7);
    put({...(r||{type:'rec',cat:'c_pay',method:'w_saldo'}),status:'active',key,name:o.name.trim(),amt:a,every:o.every,dom:+due.slice(8),nextDue:due,lead:+o.lead||3});
    setTimeout(manageRec,0);
  });
}

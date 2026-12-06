// ===== CATAT DARI NOTIFIKASI + SMS BANK / E-WALLET =====
// Android membaca notifikasi dan SMS transaksi, disimpan sementara di HP.
// Di sini teks diurai jadi usulan transaksi. Kamu ketuk "Catat", atau mode otomatis
// mencatat sendiri yang sudah pasti. Semua diproses di HP. Tidak ada data dikirim keluar.

const NC=()=>(isNative&&window.Capacitor&&Capacitor.Plugins)?Capacitor.Plugins.NotifCapture:null;

// nama app (daftar paket yang sama ada di SanguListenerService.java)
const CAP_APPS={
  'com.gojek.app':['Gojek/GoPay','gopay'],'com.gojek.gopay':['GoPay','gopay'],
  'ovo.id':['OVO','ovo'],'id.dana':['DANA','dana'],'com.shopee.id':['ShopeePay','shopee'],
  'com.telkom.mwallet':['LinkAja','linkaja'],'id.co.bri.brimo':['BRImo','bri'],
  'com.bca':['BCA mobile','bca'],'com.bca.mybca.omni.android':['myBCA','bca'],
  'com.bcadigital.blu':['blu','blu'],'id.bmri.livin':['Livin','mandiri'],
  'src.com.bni':['BNI Mobile','bni'],'id.bni.wondr':['wondr','bni'],
  'com.jago.digitalBanking':['Jago','jago'],'com.btpn.dc':['Jenius','jenius'],
  'com.bsm.activity2':['BSI Mobile','bsi'],'id.co.seabank.android':['SeaBank','seabank']
};
const isSms=p=>String(p||'').startsWith('sms:');
const capAppName=p=>isSms(p)?'SMS '+String(p).slice(4):(CAP_APPS[p]?CAP_APPS[p][0]:String(p||'App').split('.').pop());
const capKey=p=>isSms(p)?String(p).slice(4).toLowerCase():(CAP_APPS[p]?CAP_APPS[p][1]:'');

const CAP_DEF={on:false,broad:false,pkgs:'',sms:false,auto:false,autoMax:200000,bizPkgs:'',seen:{}};
const getCapCfg=()=>{const c=R['cfg_capture'];return{...CAP_DEF,...((c&&!c.del)?c:{})}};
const pkgList=s=>String(s||'').split(/[,\s]+/).filter(Boolean);
const allPkgs=c=>[...new Set([...pkgList(c.pkgs),...pkgList(c.bizPkgs)])].join(', ');

// ---------- Urai teks ----------
function parseAmt(s){
  let t=String(s).replace(/[.,]+$/,'');
  if(/,\d{1,2}$/.test(t))t=t.replace(/,\d{1,2}$/,'');
  const n=Number(t.replace(/[.,]/g,''));
  return isFinite(n)?n:0;
}
const SKIP_RE=/(otp|kode verifikasi|kode rahasia|promo|diskon|voucher|undian|hadiah|gratis|klaim|jatuh tempo|segera|ayo |top\s?up|isi saldo|tarik tunai)/i;
const OUT_RE=/(pembayaran|membayar|bayar|pembelian|belanja|transfer|trsf|trf|mengirim|kirim uang|penarikan|debit|debet|dibebankan|payment|purchase)/i;
const IN_STRONG=/(menerima|diterima|uang masuk|dana masuk|transfer masuk|transfer dari|trsf dari|trf dari|setoran|received|saldo bertambah)/i;
const IN_WEAK=/(kredit|cashback|refund|pengembalian)/i;
const SETTLE_RE=/(pencairan|dicairkan|settlement|dana cair|sudah cair|telah cair)/i;
// "Sisa saldo Rp..." dibaca sebagai saldo asli (untuk rekonsiliasi), bukan nominal transaksi
const BAL_G=/(?:sisa\s+)?(?:saldo|balance)[^0-9]{0,25}(?:rp|idr)\.?\s*([0-9][0-9.,]*)/gi;

function guessMerchant(txt,dir){
  // buang ID teknis QRIS (NMID, MPAN, TID, nomor panjang)
  const t=txt.replace(/\b(?:nmid|mpan|tid|mid|rrn|ref(?:erensi)?|no\.?\s*ref)\b[\s:.#-]*[A-Za-z0-9]*/gi,' ').replace(/\b\d{8,}\b/g,' ').replace(/\s+/g,' ');
  const kw=dir==='in'?'dari|from|pembayar|pelanggan|customer':'di|ke|untuk|kepada|to|at|merchant|toko|penjual';
  const re=new RegExp('(?:\\b(?:'+kw+')\\b)[\\s:]+([A-Za-z0-9&.\'\\-][A-Za-z0-9&.\'\\- ]{2,30}?)(?=\\s+(?:berhasil|sukses|sebesar|senilai|pada|dengan|melalui|via|rp|idr|tanggal|jam|qris)\\b|[,.!()]|$)','i');
  const m=t.match(re);
  let name=m?m[1].trim().replace(/\s+/g,' ').slice(0,28):'';
  if(/^(qris|merchant|toko)$/i.test(name))name='';
  return name;
}

// opts.bizPkgs: daftar paket app merchant (semua uang masuknya dianggap usaha)
// Hasil: {amt,dir,merchant,app,qris,biz,settle,bal}. bal = saldo asli dari teks (atau null).
// balOnly:true kalau notifikasi hanya memuat saldo tanpa transaksi.
function parseNotif(it,opts){
  opts=opts||{};
  const raw=((it.title||'')+' '+(it.text||'')).replace(/\s+/g,' ').trim();
  if(!raw||SKIP_RE.test(raw))return null;
  let bal=null;
  // buang kalimat "sisa saldo Rp..." supaya tidak salah ambil angka ("saldo bertambah Rp..." tetap dipakai)
  const txt=raw.replace(BAL_G,(m,g)=>{if(/bertambah|berkurang/i.test(m))return m;if(bal===null)bal=parseAmt(g);return' '});
  const app=capAppName(it.pkg);
  const balOnly=()=>bal!==null?{amt:0,dir:null,merchant:'',app,qris:false,biz:false,settle:false,bal,balOnly:true}:null;
  const mm=txt.match(/(?:rp|idr)\.?\s*([0-9][0-9.,]*)/i);
  if(!mm)return balOnly();
  const amt=parseAmt(mm[1]);
  if(amt<100)return balOnly();
  const qris=/qris/i.test(txt);
  const settle=SETTLE_RE.test(txt);
  let dir=null;
  if(settle)dir='in';
  else if(IN_STRONG.test(txt))dir='in';
  else if(OUT_RE.test(txt))dir='out';
  else if(IN_WEAK.test(txt))dir='in';
  if(!dir)return balOnly();
  const fromMerchantApp=(opts.bizPkgs||[]).includes(it.pkg);
  const biz=!settle&&dir==='in'&&(fromMerchantApp||(qris&&/(diterima|masuk|berhasil|pelanggan|customer)/i.test(txt)));
  return{amt,dir,merchant:settle?'':guessMerchant(txt,dir),app,qris,biz,settle,bal};
}

// ---------- Tebakan kategori & wadah ----------
const CAT_RULES=[
  ['c_pay',/(spaylater|paylater|kredivo|akulaku|cicilan|atome)/i],
  ['c_skin',/(skin|sociolla|watsons|guardian|somethinc|scarlett|skintific|glad2glow|kosmetik)/i],
  ['c_bensin',/(pertamina|spbu|shell|\bbp\b|bensin|pertalite|vivo energy)/i],
  ['c_parkir',/(parkir|parking|e-?toll|\btol\b)/i],
  ['c_kuliah',/(kampus|univ|fotokopi|print|gramedia|buku|\bukt\b|\bspp\b|alat tulis|\batk\b)/i],
  ['c_jajan',/(kopi|coffee|starbucks|janji jiwa|kenangan|\bfore\b|chatime|boba|mixue|tomoro|cafe|kafe|minuman|es teh|donut|dunkin|indomaret|alfamart|alfamidi)/i],
  ['c_makan',/(warteg|resto|kfc|mcd|mcdonald|burger|bakso|\bmie\b|nasi|ayam|pizza|geprek|soto|sate|kantin|gofood|grabfood|shopeefood|warung|bebek|padang|makan)/i]
];
const mKey=s=>String(s||'').toLowerCase().trim();
const learnedMap=()=>{const c=R['cfg_notifmap'];return(c&&!c.del&&c.map)?c.map:{}};
function learnMerchant(p,cat){
  const k=mKey(p.merchant);if(!k)return;
  const map={...learnedMap()};
  if(map[k]===cat)return;
  map[k]=cat;put({id:'cfg_notifmap',type:'cfg',map});
}
function unlearnMerchant(p){
  const k=mKey(p&&p.merchant);if(!k)return;
  const map={...learnedMap()};
  if(!(k in map))return;
  delete map[k];put({id:'cfg_notifmap',type:'cfg',map});
}
const catOk=id=>cats().some(c=>c.id===id&&!c.arch);
function guessCat(p){
  const map=learnedMap(), k=mKey(p.merchant);
  if(k&&map[k]&&catOk(map[k]))return map[k];
  const txt=(p.merchant||'')+' '+(p.text||'');
  for(const[id,re]of CAT_RULES){if(re.test(txt)&&catOk(id))return id}
  if(catOk('c_kuliah'))return'c_kuliah';
  const a=cats().find(c=>!c.arch);
  return a?a.id:'c_kuliah';
}
function guessWallet(pkg){
  const key=capKey(pkg);
  const opW=activeWallets().filter(w=>w.role==='op');
  if(key){
    const hit=opW.find(w=>w.name.toLowerCase().includes(key))||activeWallets().find(w=>w.name.toLowerCase().includes(key));
    if(hit)return hit.id;
  }
  const dig=opW.find(w=>w.kind!=='cash');
  return dig?dig.id:(opW[0]?opW[0].id:'w_saldo');
}

// ---------- Tarik antrean dari Android ----------
function sameEvent(x,pkg,p,ts){
  if(x.type!=='pend'||x.amt!==p.amt||x.dir!==p.dir||Math.abs(x.ts-ts)>=180000)return false;
  return x.pkg===pkg||isSms(x.pkg)||isSms(pkg); // notifikasi + SMS untuk transaksi yang sama
}
async function syncCapture(){
  const P=NC();if(!P)return;
  const c=getCapCfg();if(!c.on&&!c.sms)return;
  try{
    const r=await P.drain(), items=(r&&r.items)||[];
    const bizPkgs=pkgList(c.bizPkgs), known=new Set([...Object.keys(CAP_APPS),...pkgList(c.pkgs),...bizPkgs]);
    let n=0, auto=0, seenChanged=false, balChanged=false;
    const seen={...(c.seen||{})}, bmap={...balMap()};
    items.forEach(it=>{
      if(it.pkg&&!isSms(it.pkg)&&!known.has(it.pkg)){
        const s=seen[it.pkg]||{n:0,sample:''};
        seen[it.pkg]={n:s.n+1,sample:String((it.title?it.title+': ':'')+(it.text||'')).slice(0,70),ignored:!!s.ignored};
        seenChanged=true;
      }
      const p=parseNotif(it,{bizPkgs});if(!p)return;
      const ts=Number(it.ts)||Date.now();
      // rekonsiliasi saldo: hanya akun pribadi (bukan uang usaha / pencairan)
      const rc=!p.biz&&!p.settle, ck=capKey(it.pkg)||it.pkg;
      if(p.balOnly){if(reconBal(bmap,ck,it,p.bal,ts,0))balChanged=true;return}
      if(Object.values(R).some(x=>sameEvent(x,it.pkg,p,ts))){if(rc&&reconBal(bmap,ck,it,p.bal,ts,0))balChanged=true;return}
      if(rc&&reconBal(bmap,ck,it,p.bal,ts,p.dir==='in'?p.amt:-p.amt))balChanged=true;
      const d=iso(ts);
      const maybeDup=p.dir==='out'&&L('tx').some(t=>t.amt===p.amt&&t.date===d);
      const id='pend_'+ts.toString(36)+Math.random().toString(36).slice(2,6);
      R[id]={id,type:'pend',ts,updatedAt:Date.now(),pkg:it.pkg,text:String(it.text||'').slice(0,200),maybeDup,...p};
      if(autoOk(R[id],c)){autoRecord(id);auto++}
      else n++;
    });
    if(seenChanged){R['cfg_capture']={...(R['cfg_capture']||{id:'cfg_capture',type:'cfg'}),...c,id:'cfg_capture',type:'cfg',seen,updatedAt:Date.now()}}
    if(balChanged){R['cfg_bal']={id:'cfg_bal',type:'cfg',map:bmap,updatedAt:Date.now()}}
    if(n||auto||seenChanged||balChanged){
      save();render();
      if(auto)showToast(auto+' transaksi dicatat otomatis');
      else if(n)showToast(n+' usulan baru dari notifikasi');
      else if(L('gap').length&&balChanged)showToast('Ada selisih saldo yang perlu dicek');
    }
  }catch(e){console.warn('Sync notifikasi gagal:',e)}
}
function startCapture(){
  const P=NC();if(!P)return;
  const c=getCapCfg();
  try{P.configure({on:c.on,broad:c.broad,pkgs:allPkgs(c),sms:c.sms})}catch(e){}
  syncCapture();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCapture()});
  setInterval(()=>{if(!document.hidden)syncCapture()},30000);
}

// ---------- Mode otomatis ----------
// Otomatis hanya untuk pengeluaran dari toko yang sudah pernah kamu pilih kategorinya,
// dan uang masuk usaha (QRIS). Uang masuk sangu dan nominal besar tetap minta konfirmasi.
function autoOk(p,c){
  if(!c.auto||p.maybeDup||p.settle)return false;
  if(p.biz)return true;
  if(p.dir!=='out')return false;
  if(p.amt>nn(c.autoMax))return false;
  const k=mKey(p.merchant);
  const map=learnedMap();
  return !!(k&&map[k]&&catOk(map[k]));
}
function autoRecord(id){
  const p=R[id];if(!p||p.del)return;
  if(p.biz){
    const date=iso(p.ts);
    const rec={type:'biz',week:mon(date),date,amt:p.amt,note:p.merchant||p.app,cair:!p.qris,qris:!!p.qris,fromNotif:id,auto:true};
    rec.id=id.replace('pend_','biz_');rec.updatedAt=Date.now();R[rec.id]=rec;
  }else{
    const cat=guessCat(p), date=iso(p.ts);
    const rec={type:'tx',week:mon(date),date,cat,method:guessWallet(p.pkg),src:'',payWalletId:'',amt:p.amt,note:p.merchant||p.app,fromNotif:id,auto:true};
    rec.id=id.replace('pend_','tx_');rec.updatedAt=Date.now();R[rec.id]=rec;
  }
  p.del=true;p.updatedAt=Date.now();
}
function autoCard(){
  const since=addD(td(),-1);
  const items=[...L('tx'),...L('biz')].filter(r=>r.auto&&r.date>=since).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,5);
  if(!items.length)return'';
  return`<div class="card auto-card">
    <div class="row" style="margin-top:0"><b>Dicatat otomatis</b><small>2 hari terakhir</small></div>
    ${items.map(r=>`<div class="pend-row ${r.type==='biz'?'in':'out'}">
      <div class="pr-main"><span class="pr-amt">${r.type==='biz'?'+':'−'}${rp(r.amt)}</span><span class="pr-title">${esc(r.type==='biz'?'Usaha · '+(r.note||''):cn(r.cat)+' · '+(r.note||''))}</span></div>
      <div class="pr-act"><button class="ghost small" onclick="autoUndo('${r.id}')">Urungkan</button><button class="icon-btn" onclick="autoOkAck('${r.id}')">OK</button></div>
    </div>`).join('')}
  </div>`;
}
function autoUndo(id){
  const r=R[id];if(!r)return;
  const pid=r.fromNotif, p=R[pid];
  r.del=true;put(r);
  if(p){unlearnMerchant(p);const q=R[pid];if(q){q.del=false;put(q)}}
  showToast('Dikembalikan ke usulan');
}
function autoOkAck(id){const r=R[id];if(!r)return;r.auto=false;put(r)}

// ---------- Tampilan usulan ----------
const timeStr=ts=>new Date(ts).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
function pendRow(p){
  const tag=p.settle?'<span class="pill badge-p">Cair</span>':(p.biz?'<span class="pill badge-g">Usaha</span>':(p.qris?'<span class="pill badge-p">QRIS</span>':''));
  return`<div class="pend-row ${p.dir}">
    <div class="pr-main">
      <span class="pr-amt">${p.dir==='in'?'+':'−'}${rp(p.amt)} ${tag}</span>
      <span class="pr-title">${esc(p.merchant||p.app)}</span>
      <small>${esc(p.app)} · ${timeStr(p.ts)}${p.maybeDup?' · <span class="neg">mungkin dobel</span>':''}</small>
    </div>
    <div class="pr-act">
      <button onclick="pendQuick('${p.id}')">Catat</button>
      <button class="ghost" onclick="pendEdit('${p.id}')">Ubah</button>
      <button class="icon-btn" onclick="pendDrop('${p.id}')">✕</button>
    </div>
  </div>`;
}
function pendCard(){
  const items=L('pend').sort((a,b)=>b.ts-a.ts);
  if(!items.length)return'';
  return`<div class="card pend-card">
    <div class="row" style="margin-top:0"><b>Dari notifikasi (${items.length})</b>${items.length>3?'<button class="ghost small" onclick="managePend()">Lihat semua</button>':''}</div>
    ${items.slice(0,3).map(pendRow).join('')}
  </div>`;
}
function managePend(){
  const items=L('pend').sort((a,b)=>b.ts-a.ts), d=$('#dlg');
  d.innerHTML=`<div>
    <h3 style="margin:0 0 6px">Usulan dari notifikasi</h3>
    <p class="m" style="font-size:.8rem;margin:0 0 8px">Ketuk Catat untuk simpan dengan tebakan kategori. Ubah kalau tebakan salah.</p>
    ${items.slice(0,40).map(pendRow).join('')||'<div class="empty-chart">Tidak ada usulan.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}
const pendRefresh=()=>{const d=$('#dlg');if(d.open&&d.querySelector('.pend-row')&&L('pend').length)managePend();else if(d.open&&d.querySelector('.pend-row'))d.close()};

function pendDrop(id){
  const p=R[id];if(!p||p.del)return;
  put({...p,del:true});
  showToast('Usulan diabaikan',()=>{const q=R[id];if(q){q.del=false;put(q)}});
  pendRefresh();
}

// ---------- Catat cepat (satu ketuk) ----------
function pendQuick(id){
  const p=R[id];if(!p||p.del)return;
  if(p.settle)return pendSettle(id);
  if(p.biz)return pendBiz(id);
  if(p.dir==='in')return pendIn(id);
  const cat=guessCat(p), method=guessWallet(p.pkg), date=iso(p.ts);
  const lim=catLimit(cat), after=catSpent(cat,mon(date))+p.amt;
  const rec={type:'tx',week:mon(date),date,cat,method,src:'',payWalletId:'',amt:p.amt,note:p.merchant||p.app,fromNotif:id};
  learnMerchant(p,cat);
  put(rec);
  put({...R[id],del:true});
  const warn=lim>0&&after>lim?` · lewat batas ${cn(cat)}!`:'';
  showToast(`✓ ${rp(p.amt)} · ${cn(cat)}${warn}`,()=>{
    const r=R[rec.id];if(r){r.del=true;put(r)}
    const q=R[id];if(q){q.del=false;put(q)}
  });
  pendRefresh();
}

// ---------- Ubah dulu, baru catat ----------
function pendEdit(id){
  const p=R[id];if(!p||p.del)return;
  if(p.settle)return pendSettle(id);
  if(p.biz)return pendBiz(id,true);
  if(p.dir==='in')return pendIn(id);
  const opW=activeWallets().filter(w=>w.role==='op');
  ask('Catat dari Notifikasi',[
    {k:'amt',l:'Jumlah (Rp)',t:'number',v:p.amt},
    {k:'cat',l:'Kategori',o:cats().filter(c=>!c.arch).map(c=>[c.id,c.name]),v:guessCat(p)},
    {k:'method',l:'Bayar dari',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name]),v:guessWallet(p.pkg)},
    {k:'note',l:'Catatan',v:p.merchant||p.app}
  ],o=>{
    const a=nn(o.amt);
    if(!a){alert('Jumlah wajib diisi.');return false}
    const date=iso(p.ts);
    learnMerchant(p,o.cat);
    put({type:'tx',week:mon(date),date,cat:o.cat,method:o.method,src:'',payWalletId:'',amt:a,note:o.note||p.app,fromNotif:id});
    put({...R[id],del:true});
    pendRefresh();
  });
}

// ---------- Uang masuk jadi Sangu ----------
function pendIn(id){
  const p=R[id];if(!p||p.del)return;
  const date=iso(p.ts), w=mon(date);
  const dig=activeWallets().filter(x=>x.role==='op'&&x.kind!=='cash');
  const vault=activeWallets().find(x=>x.role==='vault');
  ask('Catat Sangu Masuk',[
    {k:'amt',l:'Jumlah (Rp)',t:'number',v:p.amt},
    {k:'wid',l:'Masuk ke',o:(dig.length?dig:activeWallets()).map(x=>[x.id,x.name]),v:guessWallet(p.pkg)},
    {k:'cut',l:'Potong tabungan awal (Rp)',t:'number',v:suggestUpfront(0,p.amt,w)},
    {k:'note',l:'Catatan',v:p.merchant?'Dari '+p.merchant:p.app}
  ],o=>{
    const a=nn(o.amt);
    if(!a){alert('Jumlah wajib diisi.');return false}
    const [sc,ss]=distributeCut(nn(o.cut),0,a,'auto');
    const cashW=activeWallets().find(x=>x.role==='op'&&x.kind==='cash');
    put({type:'in',week:w,date,wCashId:cashW?cashW.id:'w_cash',cash:0,wSaldoId:o.wid,saldo:a,
      saveCash:sc,saveSaldo:ss,saveDestId:(sc+ss)>0?'keep':(vault?vault.id:'keep'),note:o.note||'',fromNotif:id});
    put({...R[id],del:true});
    pendRefresh();
  });
}

// ---------- Pemasukan usaha (QRIS penerima) ----------
// Tidak ikut hitungan pagu sangu. Punya status "cair" karena QRIS sering cair H+1.
function pendBiz(id,edit){
  const p=R[id];if(!p||p.del)return;
  const date=iso(p.ts);
  const save1=(a,note,cair)=>{
    const rec={type:'biz',week:mon(date),date,amt:a,note,cair,qris:!!p.qris,fromNotif:id};
    put(rec);put({...R[id],del:true});
    showToast(`✓ Usaha +${rp(a)}${cair?'':' (belum cair)'}`,()=>{
      const r=R[rec.id];if(r){r.del=true;put(r)}
      const q=R[id];if(q){q.del=false;put(q)}
    });
    pendRefresh();
  };
  if(!edit)return save1(p.amt,p.merchant||p.app,!p.qris);
  ask('Pemasukan Usaha',[
    {k:'amt',l:'Jumlah (Rp)',t:'number',v:p.amt},
    {k:'note',l:'Catatan',v:p.merchant||p.app},
    {k:'cair',l:'Status dana',o:[['0','Belum cair'],['1','Sudah cair']],v:p.qris?'0':'1'}
  ],o=>{
    const a=nn(o.amt);
    if(!a){alert('Jumlah wajib diisi.');return false}
    save1(a,o.note||p.app,o.cair==='1');
  });
}
// notifikasi "dana QRIS cair": tandai pemasukan usaha tertua yang belum cair
function pendSettle(id){
  const p=R[id];if(!p||p.del)return;
  let left=p.amt, n=0;
  L('biz').filter(b=>!b.cair).sort((a,b)=>a.date.localeCompare(b.date)||a.updatedAt-b.updatedAt).forEach(b=>{
    if(b.amt<=left){left-=b.amt;n++;b.cair=true;b.updatedAt=Date.now();R[b.id]=b}
  });
  put({...p,del:true});
  showToast(n?`✓ ${n} pemasukan ditandai cair`:'Tidak ada pemasukan usaha yang cocok untuk ditandai');
  pendRefresh();
}
const bizSum=w=>{const a=L('biz').filter(b=>b.week===w);return{n:a.length,tot:a.reduce((s,b)=>s+b.amt,0),wait:a.filter(b=>!b.cair).reduce((s,b)=>s+b.amt,0)}};
function bizCard(w){
  const S=bizSum(w);if(!S.n)return'';
  return`<div class="card sum-card"><div class="row" style="margin:0"><div><small>Pemasukan usaha minggu ini</small><strong class="pos" style="display:block;font-size:1.05rem">${rp(S.tot)}</strong>${S.wait>0?`<small>Belum cair ${rp(S.wait)}</small>`:'<small>Semua sudah cair</small>'}</div><button class="ghost small" onclick="manageBiz()">Kelola</button></div></div>`;
}
function manageBiz(){
  const items=L('biz').sort((a,b)=>b.date.localeCompare(a.date)||b.updatedAt-a.updatedAt).slice(0,40), d=$('#dlg');
  const wait=L('biz').filter(b=>!b.cair).reduce((s,b)=>s+b.amt,0);
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Pemasukan Usaha</h3><button style="padding:7px 12px;font-size:.82rem" onclick="addBiz()">+ Tambah</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Uang jualan, terpisah dari sangu dan pagu harian. Belum cair: <b style="display:inline;color:var(--w)">${rp(wait)}</b>.</p>
    ${items.map(b=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>+${rp(b.amt)}</strong> ${b.cair?'<span class="pill badge-g">Cair</span>':'<span class="pill badge-w">Belum cair</span>'}<br><small>${b.date}${b.note?' · '+esc(b.note):''}${b.qris?' · QRIS':''}</small></div>
      <div class="hist-actions">${!b.cair?`<button style="padding:6px 10px;font-size:.78rem" onclick="bizCair('${b.id}')">Cair</button>`:''}<button class="icon-btn" onclick="delBiz('${b.id}')">✕</button></div>
    </div>`).join('')||'<div class="empty-chart">Belum ada pemasukan usaha.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}
function bizCair(id){const b=R[id];if(!b)return;b.cair=true;put(b);manageBiz()}
function delBiz(id){const b=R[id];if(!b)return;if(!confirm('Hapus pemasukan ini?'))return;b.del=true;put(b);manageBiz()}
function addBiz(){
  ask('Pemasukan Usaha',[
    {k:'amt',l:'Jumlah (Rp)',t:'number'},
    {k:'note',l:'Catatan (misal: QRIS toko)'},
    {k:'date',l:'Tanggal',t:'date',v:td()},
    {k:'cair',l:'Status dana',o:[['1','Sudah cair'],['0','Belum cair']]}
  ],o=>{
    const a=nn(o.amt);
    if(!a){alert('Jumlah wajib diisi.');return false}
    const date=o.date||td();
    put({type:'biz',week:mon(date),date,amt:a,note:o.note||'',cair:o.cair==='1'});
    setTimeout(manageBiz,0);
  });
}

// ---------- Pengaturan ----------
function capSave(patch){
  const c=getCapCfg();
  put({...c,...patch,id:'cfg_capture',type:'cfg'});
  const n=getCapCfg(), P=NC();
  if(P){try{P.configure({on:n.on,broad:n.broad,pkgs:allPkgs(n),sms:n.sms})}catch(e){}}
}
function capAddPkg(pkg,biz){
  const c=getCapCfg(), list=new Set(pkgList(c.pkgs));list.add(pkg);
  const patch={pkgs:[...list].join(', ')};
  if(biz){const b=new Set(pkgList(c.bizPkgs));b.add(pkg);patch.bizPkgs=[...b].join(', ')}
  const seen={...c.seen};delete seen[pkg];patch.seen=seen;
  capSave(patch);cfgCapture();
}
function capIgnorePkg(pkg){
  const c=getCapCfg(), seen={...c.seen};
  if(seen[pkg])seen[pkg]={...seen[pkg],ignored:true};
  capSave({seen});cfgCapture();
}
function capAskSms(){
  const P=NC();if(!P)return;
  P.requestSms().then(r=>{
    if(!(r&&r.smsPerm))alert('Izin SMS belum diberikan. Kalau tombol izin ditolak otomatis: Info Aplikasi → ⋮ → Izinkan setelan terbatas, lalu coba lagi.');
    cfgCapture();
  }).catch(()=>cfgCapture());
}

async function cfgCapture(){
  const d=$('#dlg'), P=NC(), c=getCapCfg();
  if(!P){
    d.innerHTML=`<div><h3 style="margin-top:0">Catat Otomatis</h3>
      <div class="hint" style="margin:0">Fitur ini hanya jalan di aplikasi Android. Buka lewat APK hasil build.</div>
      <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div></div>`;
    return showDlg();
  }
  let st={enabled:false,smsPerm:false};
  try{st=await P.status()}catch(e){}
  const yn=(name,v)=>`<select name="${name}"><option value="1"${v?' selected':''}>Ya</option><option value="0"${!v?' selected':''}>Tidak</option></select>`;
  const seen=Object.entries(c.seen||{}).filter(([,s])=>!s.ignored).sort((a,b)=>b[1].n-a[1].n).slice(0,6);
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Catat Otomatis</h3>
    <small class="sec-label" style="margin-top:0">Notifikasi</small>
    <div class="cap-status ${st.enabled?'ok':'off'}">
      <span>${st.enabled?'Izin notifikasi aktif ✓':'Izin notifikasi belum aktif'}</span>
      <button type="button" class="ghost small" onclick="NC().openSettings()">${st.enabled?'Buka':'Beri Izin'}</button>
    </div>
    ${st.enabled?'':`<div class="hint" style="margin-top:8px">Kalau tombol izin abu-abu (APK dipasang manual): buka <b style="display:inline;font-size:1em">Info Aplikasi</b> → titik tiga → <b style="display:inline;font-size:1em">Izinkan setelan terbatas</b>, lalu coba lagi.
      <button type="button" class="ghost small" style="margin-top:6px" onclick="NC().openAppInfo()">Buka Info Aplikasi</button></div>`}
    <label>Baca notifikasi${yn('on',c.on)}</label>
    <label>Cakupan
      <select name="broad">
        <option value="0"${!c.broad?' selected':''}>Hanya app terdaftar + paket tambahan</option>
        <option value="1"${c.broad?' selected':''}>Semua app yang ada tulisan "Rp" (untuk mencari nama paket)</option>
      </select>
    </label>
    ${seen.length?`<small class="sec-label">App lain yang terdeteksi</small>
    ${seen.map(([pk,s])=>`<div class="pend-row"><div class="pr-main"><span class="pr-title">${esc(pk)}</span><small>${s.n}× · ${esc(s.sample)}</small></div><div class="pr-act"><button type="button" class="small" onclick="capAddPkg('${esc(pk)}',false)">Tambah</button><button type="button" class="ghost small" onclick="capAddPkg('${esc(pk)}',true)">Usaha</button><button type="button" class="icon-btn" onclick="capIgnorePkg('${esc(pk)}')">✕</button></div></div>`).join('')}
    <small class="m" style="display:block;margin-top:4px">Tambah = app pembayaran biasa. Usaha = app merchant (uang masuknya dicatat sebagai pemasukan usaha).</small>`:''}
    <label>Paket app tambahan (pisah koma)<input name="pkgs" type="text" value="${esc(c.pkgs)}" placeholder="com.contoh.app, id.contoh.bank"></label>
    <label>Paket app merchant / usaha (pisah koma)<input name="bizPkgs" type="text" value="${esc(c.bizPkgs)}" placeholder="com.contoh.merchant"></label>

    <small class="sec-label">SMS bank</small>
    <div class="cap-status ${st.smsPerm?'ok':'off'}">
      <span>${st.smsPerm?'Izin baca SMS aktif ✓':'Izin baca SMS belum aktif'}</span>
      ${st.smsPerm?'':'<button type="button" class="ghost small" onclick="capAskSms()">Beri Izin</button>'}
    </div>
    <label>Baca SMS transaksi${yn('sms',c.sms)}</label>
    <small class="m" style="display:block">Hanya SMS yang memuat "Rp" dan kata transaksi. Isi SMS tidak dikirim ke mana pun.</small>

    <small class="sec-label">Otomatis penuh</small>
    <label>Catat sendiri yang sudah pasti${yn('auto',c.auto)}</label>
    <label>Batas nominal otomatis (Rp)<input name="autoMax" type="number" inputmode="numeric" min="0" value="${nn(c.autoMax)}"></label>
    <div class="hint">Otomatis hanya untuk pengeluaran dari toko yang pernah kamu pilih kategorinya, di bawah batas nominal, dan uang masuk usaha. Uang masuk sangu dan transaksi baru tetap minta konfirmasi. Semua bisa diurungkan dari kartu "Dicatat otomatis" di Beranda.</div>
    <div class="hint">Terdaftar: GoPay, OVO, DANA, ShopeePay, LinkAja, BCA, BRImo, Livin, BNI, Jago, Jenius, BSI, SeaBank, blu. Nama paket bisa beda tiap versi. Top up dan tarik tunai diabaikan.</div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      capSave({on:o.on==='1',broad:o.broad==='1',pkgs:String(o.pkgs||'').trim(),bizPkgs:String(o.bizPkgs||'').trim(),
        sms:o.sms==='1',auto:o.auto==='1',autoMax:nn(o.autoMax)});
      const n=getCapCfg();
      if(n.on||n.sms)setTimeout(syncCapture,500);
    }
  };
  showDlg();
}

// ===== CATAT DARI NOTIFIKASI BANK / E-WALLET =====
// Android membaca notifikasi (NotificationListenerService), disimpan sementara di HP.
// Di sini notifikasi diurai jadi usulan transaksi. Kamu tinggal ketuk "Catat".
// Semua diproses di HP. Tidak ada data dikirim ke mana pun.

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
const capAppName=p=>CAP_APPS[p]?CAP_APPS[p][0]:String(p||'App').split('.').pop();

const CAP_DEF={on:false,broad:false,pkgs:''};
const getCapCfg=()=>{const c=R['cfg_capture'];return{...CAP_DEF,...((c&&!c.del)?c:{})}};

// ---------- Urai teks notifikasi ----------
function parseAmt(s){
  let t=String(s).replace(/[.,]+$/,'');
  if(/,\d{1,2}$/.test(t))t=t.replace(/,\d{1,2}$/,'');
  const n=Number(t.replace(/[.,]/g,''));
  return isFinite(n)?n:0;
}
const SKIP_RE=/(otp|kode verifikasi|kode rahasia|promo|diskon|voucher|undian|hadiah|gratis|klaim|jatuh tempo|segera|ayo |top\s?up|isi saldo|tarik tunai)/i;
const OUT_RE=/(pembayaran|membayar|bayar|pembelian|belanja|transfer ke|transfer berhasil|berhasil transfer|mengirim|kirim uang|penarikan|debit|dibebankan|payment|purchase)/i;
const IN_STRONG=/(menerima|diterima|uang masuk|dana masuk|received|saldo bertambah)/i;
const IN_WEAK=/(kredit|cashback|refund|pengembalian)/i;

function guessMerchant(txt,dir){
  const kw=dir==='in'?'dari|from':'di|ke|untuk|kepada|to|at|merchant';
  const re=new RegExp('(?:\\b(?:'+kw+')\\b)\\s+([A-Za-z0-9&.\'\\-][A-Za-z0-9&.\'\\- ]{2,30}?)(?=\\s+(?:berhasil|sukses|sebesar|senilai|pada|dengan|melalui|via|rp|idr|tanggal|jam)\\b|[,.!]|$)','i');
  const m=txt.match(re);
  return m?m[1].trim().replace(/\s+/g,' ').slice(0,28):'';
}

function parseNotif(it){
  const raw=((it.title||'')+' '+(it.text||'')).replace(/\s+/g,' ').trim();
  if(!raw||SKIP_RE.test(raw))return null;
  // buang kalimat "sisa saldo Rp..." supaya tidak salah ambil angka
  const txt=raw.replace(/(?:sisa\s+)?(?:saldo|balance)[^0-9]{0,25}(?:rp|idr)\.?\s*[0-9][0-9.,]*/gi,' ');
  const mm=txt.match(/(?:rp|idr)\.?\s*([0-9][0-9.,]*)/i);
  if(!mm)return null;
  const amt=parseAmt(mm[1]);
  if(amt<100)return null;
  let dir=null;
  if(IN_STRONG.test(txt))dir='in';
  else if(OUT_RE.test(txt))dir='out';
  else if(IN_WEAK.test(txt))dir='in';
  if(!dir)return null;
  return{amt,dir,merchant:guessMerchant(txt,dir),app:capAppName(it.pkg)};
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
function learnMerchant(p,cat){
  const k=mKey(p.merchant);if(!k)return;
  const cur=R['cfg_notifmap'], map={...((cur&&!cur.del&&cur.map)?cur.map:{})};
  if(map[k]===cat)return;
  map[k]=cat;put({id:'cfg_notifmap',type:'cfg',map});
}
function guessCat(p){
  const ok=id=>cats().some(c=>c.id===id&&!c.arch);
  const cur=R['cfg_notifmap'], map=(cur&&!cur.del&&cur.map)?cur.map:{};
  const k=mKey(p.merchant);
  if(k&&map[k]&&ok(map[k]))return map[k];
  const txt=(p.merchant||'')+' '+(p.text||'');
  for(const[id,re]of CAT_RULES){if(re.test(txt)&&ok(id))return id}
  if(ok('c_kuliah'))return'c_kuliah';
  const a=cats().find(c=>!c.arch);
  return a?a.id:'c_kuliah';
}
function guessWallet(pkg){
  const key=CAP_APPS[pkg]?CAP_APPS[pkg][1]:'';
  const opW=activeWallets().filter(w=>w.role==='op');
  if(key){
    const hit=opW.find(w=>w.name.toLowerCase().includes(key))||activeWallets().find(w=>w.name.toLowerCase().includes(key));
    if(hit)return hit.id;
  }
  const dig=opW.find(w=>w.kind!=='cash');
  return dig?dig.id:(opW[0]?opW[0].id:'w_saldo');
}

// ---------- Tarik antrean dari Android ----------
async function syncCapture(){
  const P=NC();if(!P)return;
  const c=getCapCfg();if(!c.on)return;
  try{
    const r=await P.drain(), items=(r&&r.items)||[];
    let n=0;
    items.forEach(it=>{
      const p=parseNotif(it);if(!p)return;
      const ts=Number(it.ts)||Date.now();
      const dup=Object.values(R).some(x=>x.type==='pend'&&x.pkg===it.pkg&&x.amt===p.amt&&x.dir===p.dir&&Math.abs(x.ts-ts)<180000);
      if(dup)return;
      const d=iso(ts);
      const maybeDup=p.dir==='out'&&L('tx').some(t=>t.amt===p.amt&&t.date===d);
      const id='pend_'+ts.toString(36)+Math.random().toString(36).slice(2,6);
      R[id]={id,type:'pend',ts,updatedAt:Date.now(),pkg:it.pkg,text:String(it.text||'').slice(0,200),maybeDup,...p};
      n++;
    });
    if(n){save();render();showToast(n+' usulan baru dari notifikasi')}
  }catch(e){console.warn('Sync notifikasi gagal:',e)}
}
function startCapture(){
  if(!NC())return;
  const P=NC();
  const c=getCapCfg();
  try{P.configure({on:c.on,broad:c.broad,pkgs:c.pkgs})}catch(e){}
  syncCapture();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCapture()});
  setInterval(()=>{if(!document.hidden)syncCapture()},30000);
}

// ---------- Tampilan usulan ----------
const timeStr=ts=>new Date(ts).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
function pendRow(p){
  return`<div class="pend-row ${p.dir}">
    <div class="pr-main">
      <span class="pr-amt">${p.dir==='in'?'+':'−'}${rp(p.amt)}</span>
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

// ---------- Pengaturan ----------
async function cfgCapture(){
  const d=$('#dlg'), P=NC(), c=getCapCfg();
  if(!P){
    d.innerHTML=`<div><h3 style="margin-top:0">Catat dari Notifikasi</h3>
      <div class="hint" style="margin:0">Fitur ini hanya jalan di aplikasi Android. Buka lewat APK hasil build.</div>
      <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div></div>`;
    return showDlg();
  }
  let st={enabled:false};
  try{st=await P.status()}catch(e){}
  const yn=(name,v)=>`<select name="${name}"><option value="1"${v?' selected':''}>Ya</option><option value="0"${!v?' selected':''}>Tidak</option></select>`;
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Catat dari Notifikasi</h3>
    <div class="cap-status ${st.enabled?'ok':'off'}">
      <span>${st.enabled?'Izin akses notifikasi aktif ✓':'Izin akses notifikasi belum aktif'}</span>
      <button type="button" class="ghost small" onclick="NC().openSettings()">${st.enabled?'Buka':'Beri Izin'}</button>
    </div>
    ${st.enabled?'':`<div class="hint" style="margin-top:8px">Kalau tombol izin abu-abu (APK dipasang manual): buka <b style="display:inline;font-size:1em">Info Aplikasi</b> → titik tiga → <b style="display:inline;font-size:1em">Izinkan setelan terbatas</b>, lalu coba lagi.
      <button type="button" class="ghost small" style="margin-top:6px" onclick="NC().openAppInfo()">Buka Info Aplikasi</button></div>`}
    <label>Aktifkan${yn('on',c.on)}</label>
    <label>Cakupan
      <select name="broad">
        <option value="0"${!c.broad?' selected':''}>Hanya app bank & e-wallet yang terdaftar</option>
        <option value="1"${c.broad?' selected':''}>Semua app yang ada tulisan "Rp" (lebih luas)</option>
      </select>
    </label>
    <label>Nama paket app tambahan (pisah koma, opsional)<input name="pkgs" type="text" value="${esc(c.pkgs)}" placeholder="com.contoh.app, id.contoh.bank"></label>
    <div class="hint">Terdaftar: GoPay, OVO, DANA, ShopeePay, LinkAja, BCA, BRImo, Livin, BNI, Jago, Jenius, BSI, SeaBank, blu. Nama paket bisa beda di tiap versi. Kalau app kamu tidak tertangkap, pakai cakupan luas atau tambah paketnya. Top up dan tarik tunai diabaikan. Notifikasi hanya diproses di HP ini.</div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const cfg={on:o.on==='1',broad:o.broad==='1',pkgs:String(o.pkgs||'').trim()};
      put({id:'cfg_capture',type:'cfg',...cfg});
      try{P.configure(cfg)}catch(x){}
      if(cfg.on)setTimeout(syncCapture,500);
    }
  };
  showDlg();
}

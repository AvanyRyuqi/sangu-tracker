// ===== BACKUP & SINKRON TERENKRIPSI =====
// Data dienkripsi di HP (AES-256-GCM, kunci dari kata sandi lewat PBKDF2) sebelum keluar dari app.
// Disimpan ke folder pilihanmu (bisa folder Google Drive lewat pemilih folder Android) atau dibagikan
// manual. Beberapa HP bisa sinkron lewat folder yang sama dengan kata sandi yang sama.
// Pengaturan dan kunci turunan ada di localStorage terpisah (tidak ikut masuk ke backup).

const BK_KEY='sg_bk', BK_ITER=200000;
const bkCfg=()=>{try{return JSON.parse(localStorage.getItem(BK_KEY))||{}}catch(e){return{}}};
const bkSet=p=>{const c={...bkCfg(),...p};try{localStorage.setItem(BK_KEY,JSON.stringify(c))}catch(e){}return c};
const BF=()=>(isNative&&window.Capacitor&&Capacitor.Plugins)?Capacitor.Plugins.BackupFolder:null;

const b64=buf=>{let s='';const a=new Uint8Array(buf);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};

async function deriveKey(pw){
  if(!(window.crypto&&crypto.subtle))throw new Error('Enkripsi tidak tersedia di perangkat ini.');
  const enc=new TextEncoder();
  const salt=await crypto.subtle.digest('SHA-256',enc.encode(pw+'|sangutracker-v1'));   // sama di semua HP untuk kata sandi yang sama
  const base=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:BK_ITER,hash:'SHA-256'},base,256));
}
const aesKey=kb=>crypto.subtle.importKey('raw',unb64(kb),'AES-GCM',false,['encrypt','decrypt']);
async function bkEncrypt(text,kb){
  const key=await aesKey(kb), iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text));
  return JSON.stringify({app:'sangutracker',v:1,iter:BK_ITER,iv:b64(iv),ct:b64(ct)});
}
async function bkDecrypt(envText,kb){
  let e;try{e=JSON.parse(envText)}catch(x){throw new Error('File bukan backup SanguTracker.')}
  if(!e||e.app!=='sangutracker'||!e.iv||!e.ct)throw new Error('File bukan backup SanguTracker.');
  const key=await aesKey(kb);
  try{return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(e.iv)},key,unb64(e.ct)))}
  catch(x){throw new Error('Kata sandi salah atau file rusak.')}
}

// jenis catatan yang khusus satu HP (tidak digabung dari HP lain)
const DEVICE_ONLY=r=>r.type==='pend'||r.type==='gap'||r.id==='cfg_capture'||r.id==='cfg_bal';
async function bkPayload(){
  const c=bkCfg();
  // foto struk ikut kalau totalnya kecil (maks sekitar 8 MB), supaya file backup tidak membengkak
  const rcpt=typeof rcptExport==='function'?await rcptExport(8e6):{};
  return JSON.stringify({v:3,ts:Date.now(),dev:c.dev||'?',recs:Object.values(R).filter(r=>r.type!=='pend'&&r.type!=='gap'),rcpt});
}
// gabung: catatan yang lebih baru (updatedAt) menang. fromOther=true melewati pengaturan khusus HP.
function mergeRecs(recs,fromOther){
  let n=0;
  (recs||[]).forEach(r=>{
    if(!r||!r.id||!r.type)return;
    if(fromOther&&DEVICE_ONLY(r))return;
    if(!R[r.id]||(r.updatedAt||0)>(R[r.id].updatedAt||0)){R[r.id]=r;n++}
  });
  if(n){save();render()}
  return n;
}

const bkName=()=>`sangu-${bkCfg().dev}-${td()}.sgb`;
function bkEnsureDev(){const c=bkCfg();if(!c.dev)return bkSet({dev:Math.random().toString(36).slice(2,8)});return c}

async function bkSetPassword(pw){
  const kb=await deriveKey(pw);
  bkSet({keyB64:kb,pwSet:true});
}

// backup ke folder (atau bagikan kalau manual dan belum ada folder)
async function bkNow(manual){
  const c=bkEnsureDev();
  if(!c.keyB64)throw new Error('Atur kata sandi backup dulu.');
  const env=await bkEncrypt(await bkPayload(),c.keyB64), P=BF();
  if(P&&c.folder){
    await P.write({name:bkName(),data:env});
    // simpan hanya 4 backup terbaru milik HP ini
    try{
      const mine=((await P.list()).files||[]).filter(f=>f.name.startsWith('sangu-'+c.dev+'-')).sort((a,b)=>b.name.localeCompare(a.name));
      for(const f of mine.slice(4))await P.remove({id:f.id});
    }catch(e){}
    bkSet({lastTs:Date.now(),lastErr:''});
    return'folder';
  }
  if(manual){await dl(bkName(),env,'application/octet-stream');bkSet({lastTs:Date.now(),lastErr:''});return'share'}
  throw new Error('Pilih folder backup dulu.');
}

// baca backup terbaru dari HP lain di folder yang sama, gabungkan, lalu backup lagi
async function bkSync(){
  const c=bkEnsureDev(), P=BF();
  if(!P||!c.folder)throw new Error('Pilih folder backup dulu.');
  if(!c.keyB64)throw new Error('Atur kata sandi backup dulu.');
  const files=((await P.list()).files||[]).filter(f=>/^sangu-[a-z0-9]+-\d{4}-\d{2}-\d{2}\.sgb$/.test(f.name)&&!f.name.startsWith('sangu-'+c.dev+'-'));
  const latest={};
  files.sort((a,b)=>b.name.localeCompare(a.name)).forEach(f=>{const d=f.name.split('-')[1];if(!latest[d])latest[d]=f});
  let merged=0,devs=0,bad=0;
  for(const f of Object.values(latest)){
    try{
      const txt=(await P.read({id:f.id})).data;
      const j=JSON.parse(await bkDecrypt(txt,c.keyB64));
      merged+=mergeRecs(j.recs,true);if(j.rcpt)await rcptImport(j.rcpt);devs++;
    }catch(e){bad++}
  }
  await bkNow(false);
  return{merged,devs,bad};
}

async function bkRestoreText(text,pw){
  const kb=await deriveKey(pw), j=JSON.parse(await bkDecrypt(text,kb));
  if(j.rcpt)await rcptImport(j.rcpt);
  return mergeRecs(j.recs,false);
}

// otomatis: saat app dibuka dan sudah lewat interval
async function backupTick(){
  const c=bkCfg();
  if(!c.enabled||!c.keyB64||!c.folder||!BF())return;
  if(Date.now()-(c.lastTs||0)<(c.intervalDays||7)*864e5)return;
  try{
    if(c.autoSync){const r=await bkSync();showToast(`Backup dan sinkron selesai (${r.merged} catatan digabung)`)}
    else{await bkNow(false);showToast('Backup otomatis selesai')}
  }catch(e){bkSet({lastErr:String((e&&e.message)||e)})}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)backupTick()});

// ---------- tampilan ----------
function bkNudge(){
  const c=bkCfg(), n=Object.keys(R).length;
  if(n<30||(c.nudgeUntil||0)>Date.now())return'';
  const old=!c.lastTs||(Date.now()-c.lastTs>14*864e5);
  if(!old&&!c.lastErr)return'';
  const msg=c.lastErr?'Backup terakhir gagal: '+esc(c.lastErr):(c.lastTs?`Backup terakhir ${Math.round((Date.now()-c.lastTs)/864e5)} hari lalu.`:'Data belum pernah di-backup. HP hilang atau app terhapus = data hilang.');
  return`<div class="card bk-card"><div class="row" style="margin:0"><div><b>Backup</b><br><small>${msg}</small></div>
    <div class="pr-act"><button class="small" onclick="cfgBackup()">Atur</button><button class="icon-btn" onclick="bkSet({nudgeUntil:Date.now()+7*864e5});render()">Nanti</button></div></div></div>`;
}

async function cfgBackup(){
  const c=bkEnsureDev(), P=BF();
  let st={folder:'',ok:false};
  if(P){try{st=await P.status()}catch(e){}}
  const when=c.lastTs?new Date(c.lastTs).toLocaleString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'belum pernah';
  const yn=(name,v)=>`<select name="${name}"><option value="1"${v?' selected':''}>Ya</option><option value="0"${!v?' selected':''}>Tidak</option></select>`;
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Backup & Sinkron</h3>
    <div class="cap-status ${c.lastTs&&!c.lastErr?'ok':'off'}"><span>Backup terakhir: ${when}</span></div>
    ${c.lastErr?`<div class="hint" style="margin-top:8px">Gagal: ${esc(c.lastErr)}</div>`:''}

    <small class="sec-label">Kata sandi</small>
    <div class="cap-status ${c.pwSet?'ok':'off'}"><span>${c.pwSet?'Kata sandi sudah diatur ✓':'Kata sandi belum diatur'}</span>
      <button type="button" class="ghost small" onclick="bkAskPw()">${c.pwSet?'Ganti':'Atur'}</button></div>
    <div class="hint">Data dienkripsi di HP sebelum disimpan. Kalau kata sandi lupa, backup tidak bisa dibuka. Pakai kata sandi yang sama di semua HP yang mau disinkronkan.</div>

    <small class="sec-label">Folder (otomatis)</small>
    ${P?`<div class="cap-status ${st.ok?'ok':'off'}"><span>${st.ok?'Folder: '+esc(st.folder):'Folder belum dipilih'}</span>
      <button type="button" class="ghost small" onclick="bkPick()">${st.ok?'Ganti':'Pilih'}</button></div>
    <div class="hint">Pilih folder di penyimpanan HP atau di Google Drive (pada pemilih folder, buka menu ☰ lalu pilih Drive). App menulis ke folder itu tanpa menanyakan lagi.</div>
    <label>Backup otomatis${yn('enabled',c.enabled)}</label>
    <label>Seberapa sering<select name="intervalDays"><option value="1"${c.intervalDays===1?' selected':''}>Tiap hari</option><option value="3"${c.intervalDays===3?' selected':''}>Tiap 3 hari</option><option value="7"${!c.intervalDays||c.intervalDays===7?' selected':''}>Tiap minggu</option><option value="14"${c.intervalDays===14?' selected':''}>Tiap 2 minggu</option></select></label>
    <label>Gabungkan data HP lain otomatis${yn('autoSync',c.autoSync)}</label>
    <small class="m" style="display:block">Backup berjalan saat app dibuka dan sudah lewat jadwal (Android tidak mengizinkan app berjalan sendiri di latar belakang tanpa izin khusus).</small>`
    :`<div class="hint">Folder otomatis hanya jalan di aplikasi Android. Di sini kamu tetap bisa membagikan file backup terenkripsi.</div>`}

    <small class="sec-label">Aksi</small>
    <div class="acts" style="grid-template-columns:1fr 1fr;margin:0">
      <button type="button" onclick="bkDo('now')">Backup sekarang</button>
      <button type="button" class="ghost" onclick="bkDo('sync')">Sinkron dari folder</button>
      <button type="button" class="ghost" onclick="bkDo('share')">Bagikan backup</button>
      <button type="button" class="ghost" onclick="$('#impbk').click()">Pulihkan dari file</button>
    </div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Tutup</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const p={};
      if('enabled' in o)p.enabled=o.enabled==='1';
      if('intervalDays' in o)p.intervalDays=Number(o.intervalDays)||7;
      if('autoSync' in o)p.autoSync=o.autoSync==='1';
      bkSet(p);
    }
  };
  showDlg();
}

function bkAskPw(){
  ask('Kata sandi backup',[
    {k:'pw',l:'Kata sandi (minimal 6 karakter)',t:'password'},
    {k:'pw2',l:'Ulangi kata sandi',t:'password'}
  ],o=>{
    if(!o.pw||o.pw.length<6){alert('Kata sandi minimal 6 karakter.');return false}
    if(o.pw!==o.pw2){alert('Kata sandi tidak sama.');return false}
    bkSetPassword(o.pw).then(()=>{showToast('Kata sandi backup diatur');cfgBackup()}).catch(e=>alert(e.message));
  });
}
async function bkPick(){
  const P=BF();if(!P)return;
  try{const r=await P.pick();bkSet({folder:r.folder||'dipilih',enabled:true})}catch(e){if(!/batal/i.test(String(e&&e.message||e)))alert('Gagal memilih folder: '+(e&&e.message||e))}
  cfgBackup();
}
async function bkDo(what){
  try{
    if(what==='sync'){const r=await bkSync();showToast(`Sinkron selesai: ${r.merged} catatan digabung dari ${r.devs} HP lain${r.bad?` (${r.bad} file tidak terbaca)`:''}`)}
    else{const how=await bkNow(what==='share'||!BF()||!bkCfg().folder);showToast(how==='folder'?'Backup tersimpan di folder':'Backup dibagikan')}
  }catch(e){bkSet({lastErr:String((e&&e.message)||e)});alert(e.message||e)}
  cfgBackup();
}
$('#impbk').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';
  if(!f)return;
  let text;try{text=await f.text()}catch(x){return alert('File tidak bisa dibaca.')}
  // file JSON biasa (export lama): gabung langsung
  try{const j=JSON.parse(text);if(j&&Array.isArray(j.recs)){const n=mergeRecs(j.recs,false);return alert('Pulih selesai: '+n+' catatan.')}}catch(x){}
  ask('Pulihkan backup terenkripsi',[{k:'pw',l:'Kata sandi backup',t:'password'}],o=>{
    bkRestoreText(text,o.pw||'').then(n=>{alert('Pulih selesai: '+n+' catatan digabung.')}).catch(err=>alert(err.message));
  });
};

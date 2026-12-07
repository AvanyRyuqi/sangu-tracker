// ===== KUNCI APLIKASI =====
// Mode: mati / PIN / kunci layar HP (PIN, pola, atau sidik jari sesuai pengaturan HP).
// PIN disimpan sebagai hash (PBKDF2), bukan teks. Kalau lupa PIN dan HP punya kunci layar,
// bisa dibuka dengan kunci layar HP lalu PIN diganti.

const LK_KEY='sg_lock';
const lkCfg=()=>{try{return JSON.parse(localStorage.getItem(LK_KEY))||{}}catch(e){return{}}};
const lkSet=p=>{const c={...lkCfg(),...p};try{localStorage.setItem(LK_KEY,JSON.stringify(c))}catch(e){}return c};
const AL=()=>(isNative&&window.Capacitor&&Capacitor.Plugins)?Capacitor.Plugins.AppLock:null;

async function pinHash(pin,saltB64){
  const enc=new TextEncoder();
  const base=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unb64(saltB64),iterations:100000,hash:'SHA-256'},base,256));
}
async function lkSetPin(pin){
  const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
  lkSet({pinSalt:salt,pinHash:await pinHash(pin,salt),pinLen:pin.length,fails:0,lockedUntil:0});
}
async function lkCheckPin(pin){
  const c=lkCfg();
  if(Date.now()<(c.lockedUntil||0))return{ok:false,wait:Math.ceil((c.lockedUntil-Date.now())/1000)};
  const ok=!!c.pinHash&&(await pinHash(pin,c.pinSalt))===c.pinHash;
  if(ok){lkSet({fails:0,lockedUntil:0});return{ok:true}}
  const fails=(c.fails||0)+1;
  lkSet({fails:fails>=5?0:fails,lockedUntil:fails>=5?Date.now()+30000:0});
  return{ok:false,wait:fails>=5?30:0};
}

// ---------- layar kunci ----------
let LOCKED=false, lkBuf='', lkHiddenAt=0;
function lkEl(){
  let e=document.getElementById('lock');
  if(e)return e;
  e=document.createElement('div');e.id='lock';document.body.appendChild(e);
  return e;
}
function lkDots(){
  const n=lkCfg().pinLen||4;
  return Array.from({length:n},(_,i)=>`<i class="${i<lkBuf.length?'on':''}"></i>`).join('');
}
async function lockShow(){
  const c=lkCfg();
  if(!c.mode||c.mode==='off'||LOCKED)return;
  LOCKED=true;lkBuf='';
  const al=AL();
  let secure=false;
  if(al){try{secure=(await al.isSecure()).secure}catch(e){}}
  const e=lkEl();
  const pinMode=c.mode==='pin'&&c.pinHash;
  e.innerHTML=`<div class="lk-box">
    <div class="lk-title">SanguTracker terkunci</div>
    ${pinMode?`<div class="lk-dots" id="lkdots">${lkDots()}</div><div class="lk-msg" id="lkmsg"> </div>
      <div class="lk-pad">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k=>k===''?'<span></span>':`<button onclick="lkKey('${k}')">${k}</button>`).join('')}</div>`
      :'<div class="lk-msg" id="lkmsg">Gunakan kunci layar HP untuk membuka.</div>'}
    ${secure?`<button class="ghost" style="margin-top:14px" onclick="lkDevice()">${pinMode?'Lupa PIN? Pakai kunci layar HP':'Buka dengan kunci layar HP'}</button>`:''}
  </div>`;
  e.style.display='flex';
  if(!pinMode&&secure)lkDevice();
}
function lkUnlock(){LOCKED=false;lkBuf='';const e=document.getElementById('lock');if(e)e.style.display='none'}
async function lkDevice(){
  const al=AL();if(!al)return;
  try{if((await al.confirm({title:'SanguTracker',desc:'Buka kunci untuk melanjutkan'})).ok)lkUnlock()}
  catch(e){const m=document.getElementById('lkmsg');if(m)m.textContent=String((e&&e.message)||'Dibatalkan')}
}
async function lkKey(k){
  const msg=document.getElementById('lkmsg'), len=lkCfg().pinLen||4;
  if(k==='⌫')lkBuf=lkBuf.slice(0,-1);
  else if(lkBuf.length<len)lkBuf+=k;
  const dots=document.getElementById('lkdots');if(dots)dots.innerHTML=lkDots();
  if(lkBuf.length<len)return;
  const r=await lkCheckPin(lkBuf);
  if(r.ok)return lkUnlock();
  lkBuf='';if(dots)dots.innerHTML=lkDots();
  if(msg)msg.textContent=r.wait?`Terlalu banyak salah. Coba lagi ${r.wait} detik.`:'PIN salah';
}

// ---------- pemicu ----------
document.addEventListener('visibilitychange',()=>{
  const c=lkCfg();if(!c.mode||c.mode==='off')return;
  if(document.hidden){lkHiddenAt=Date.now();return}
  if(Date.now()-lkHiddenAt>=(c.after===undefined?30:c.after)*1000)lockShow();
});
function lockInit(){
  const c=lkCfg(), al=AL();
  if(al){try{al.secure({on:!!(c.mode&&c.mode!=='off'&&c.secure!==false)}).catch(()=>{})}catch(e){}}
  lockShow();
}
if(lkCfg().mode&&lkCfg().mode!=='off'){LOCKED=false;lockShow()}   // tutup layar sebelum isi app tampil

// ---------- pengaturan ----------
async function cfgLock(){
  const c=lkCfg(), al=AL();
  let secure=false;
  if(al){try{secure=(await al.isSecure()).secure}catch(e){}}
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Kunci Aplikasi</h3>
    <label>Mode<select name="mode" id="lk_mode">
      <option value="off"${!c.mode||c.mode==='off'?' selected':''}>Mati</option>
      <option value="pin"${c.mode==='pin'?' selected':''}>PIN</option>
      ${secure?`<option value="device"${c.mode==='device'?' selected':''}>Kunci layar HP (PIN / pola / sidik jari)</option>`:''}
    </select></label>
    <div id="lk_pin">
      <label>PIN baru (4 sampai 6 angka)<input name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="${c.pinHash?'kosongkan kalau tidak diganti':''}"></label>
      <label>Ulangi PIN<input name="pin2" type="password" inputmode="numeric" maxlength="6"></label>
    </div>
    <label>Kunci lagi setelah app ditinggal<select name="after">
      <option value="0"${c.after===0?' selected':''}>Langsung</option>
      <option value="30"${c.after===undefined||c.after===30?' selected':''}>30 detik</option>
      <option value="300"${c.after===300?' selected':''}>5 menit</option></select></label>
    ${al?`<label>Sembunyikan app dari tangkapan layar dan daftar aplikasi terakhir<select name="secure"><option value="1"${c.secure!==false?' selected':''}>Ya</option><option value="0"${c.secure===false?' selected':''}>Tidak</option></select></label>`:''}
    <div class="hint">${secure?'Kalau lupa PIN, buka dengan kunci layar HP lalu ganti PIN.':'HP ini tidak punya kunci layar. Kalau lupa PIN, satu-satunya jalan adalah menghapus data app lalu memulihkan dari backup.'}</div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  const sync=()=>{$('#lk_pin').style.display=$('#lk_mode').value==='pin'?'block':'none'};
  d.querySelector('#lk_mode').onchange=sync;sync();
  d.querySelector('form').onsubmit=e=>{
    if(e.submitter&&e.submitter.value!=='ok')return;
    const o=Object.fromEntries(new FormData(e.target)), mode=o.mode;
    const after=Number(o.after);
    if(mode==='pin'){
      const pin=String(o.pin||''), had=!!c.pinHash;
      if(pin||!had){
        if(!/^\d{4,6}$/.test(pin)||pin!==String(o.pin2||'')){e.preventDefault();alert('PIN harus 4 sampai 6 angka dan sama di kedua kolom.');return}
        lkSetPin(pin).then(()=>lkSet({mode,after,secure:o.secure!=='0'})).then(lockInitSoft);
        return;
      }
    }
    lkSet({mode,after,secure:o.secure!=='0'});lockInitSoft();
  };
  showDlg();
}
function lockInitSoft(){
  const c=lkCfg(), al=AL();
  if(al){try{al.secure({on:!!(c.mode&&c.mode!=='off'&&c.secure!==false)}).catch(()=>{})}catch(e){}}
  showToast(c.mode==='off'||!c.mode?'Kunci dimatikan':'Kunci aktif');
}

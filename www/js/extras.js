// ===== EXTRAS: batas kategori, template cepat, notifikasi lokal =====

// ---------- Toast (dengan tombol urungkan) ----------
let toastT;
function showToast(msg,undo){
  const t=$('#toast');if(!t)return;
  t.hidden=false;
  t.innerHTML=`<span>${esc(msg)}</span>`+(undo?'<button id="toast_undo">Urungkan</button>':'');
  if(undo)$('#toast_undo').onclick=()=>{undo();t.hidden=true};
  clearTimeout(toastT);
  toastT=setTimeout(()=>{t.hidden=true},undo?6000:3500);
}

// ---------- Batas per kategori ----------
const catLimit=id=>{const c=R[id];return c&&!c.del?nn(c.limit):0};
function catSpent(cat,week,exceptId){
  return L('tx').filter(r=>r.cat===cat&&r.week===week&&r.id!==exceptId).reduce((a,r)=>a+r.amt,0);
}
function limitsCard(w){
  const items=cats().filter(c=>c.limit>0&&!c.arch);
  if(!items.length)return'';
  return `<div class="card orn-glow" style="--card-glow:rgba(251,191,36,.18)">
    <div class="row" style="margin-top:0"><b style="font-size:1rem">Batas Kategori Minggu Ini</b><button class="ghost" style="padding:4px 10px;font-size:.75rem" onclick="tab='mr';render()">Atur</button></div>
    ${items.map(c=>{
      const sp=catSpent(c.id,w),pc=Math.min(100,Math.round(sp/c.limit*100)),over=sp>c.limit;
      return `<div class="lim-row"><div class="lim-top"><span>${esc(c.name)}</span><small class="${over?'neg':''}">${rp(sp)} / ${rp(c.limit)}${over?' (lewat '+rp(sp-c.limit)+')':''}</small></div><div class="bar ${over?'over':pc>=80?'warn':''}"><i style="width:${pc}%"></i></div></div>`;
    }).join('')}
  </div>`;
}

// ---------- Template cepat ----------
function tplStrip(){
  const items=L('tpl');
  return `<small style="display:block;margin-top:10px;font-weight:700;color:var(--t)">Template Cepat · ketuk untuk catat hari ini</small>
  <div class="tpl-strip">${items.map(t=>`<button class="tpl-chip" onclick="runTpl('${t.id}')"><strong>${esc(t.name)}</strong><small>${rp(t.amt)} · ${esc(cn(t.cat))}</small></button>`).join('')}<button class="tpl-chip add" onclick="manageTpl()">+ Template</button></div>`;
}

function runTpl(id){
  const t=R[id];if(!t||t.del)return;
  const opW=activeWallets().filter(w=>w.role==='op');
  let method=t.method;
  const wo=R[normW(method)];
  if(method!=='skin'&&!(wo&&!wo.del&&!wo.arch&&wo.role==='op'))method=opW[0]?opW[0].id:'w_saldo';
  const cat=(R[t.cat]&&!R[t.cat].del)?t.cat:(cats()[0]?cats()[0].id:'c_jajan');
  if(method==='skin'&&t.amt>pools().sk)return alert(`Saldo ${getBudgetCfg().pool2Name} tidak cukup untuk template ini.`);
  const date=td(), lim=catLimit(cat), after=catSpent(cat,mon(date))+t.amt;
  const vault=activeWallets().find(w=>w.role==='vault');
  const rec={type:'tx',week:mon(date),date,cat,method,src:method==='skin'?'skin':'',payWalletId:method==='skin'?(vault?vault.id:'w_vault'):'',amt:t.amt,note:t.note||t.name};
  put(rec);
  const warn=lim>0&&after>lim?` · lewat batas ${cn(cat)}!`:'';
  showToast(`✓ ${t.name} ${rp(t.amt)} tercatat${warn}`,()=>{const r=R[rec.id];if(r){r.del=true;put(r)}});
}

function manageTpl(){
  const items=L('tpl'), d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Template Cepat</h3><button style="padding:7px 12px;font-size:.82rem" onclick="editTpl()">+ Template</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Pengeluaran yang sering berulang. Satu ketuk di Ringkasan langsung tercatat hari ini.</p>
    ${items.map(t=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(t.name)} · ${rp(t.amt)}</strong><br><small>${esc(cn(t.cat))} · ${esc(wn(t.method))}${t.note?' · '+esc(t.note):''}</small></div>
      <div class="hist-actions"><button class="icon-btn" onclick="editTpl('${t.id}')">Edit</button><button class="icon-btn" onclick="del('${t.id}')">✕</button></div>
    </div>`).join('')||'<div class="empty-chart">Belum ada template. Contoh: "Parkir kampus" Rp3.000, "Bensin" Rp20.000.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function editTpl(id){
  const t=id?R[id]:null, cfg=getBudgetCfg();
  const opW=activeWallets().filter(w=>w.role==='op');
  ask(t?'Edit Template':'Template Baru',[
    {k:'name',l:'Nama template (misal: Parkir kampus)',v:t?t.name:''},
    {k:'amt',l:'Jumlah (Rp)',t:'number',v:t?t.amt:''},
    {k:'cat',l:'Kategori',o:cats().filter(c=>!c.arch||(t&&t.cat===c.id)).map(c=>[c.id,c.name]),v:t?t.cat:undefined},
    {k:'method',l:'Bayar dari',o:[...opW.map(w=>[w.id,w.name]),['skin',cfg.pool2Name]],v:t?(t.method==='skin'?'skin':normW(t.method)):(opW[0]?opW[0].id:undefined)},
    {k:'note',l:'Catatan (opsional)',v:t?(t.note||''):''}
  ],o=>{
    const a=nn(o.amt);
    if(!o.name.trim()||!a){alert('Nama dan jumlah wajib diisi.');return false;}
    put({...(t||{type:'tpl'}),name:o.name.trim(),amt:a,cat:o.cat,method:o.method,note:o.note||''});
  });
}

// ---------- Notifikasi lokal (hanya di aplikasi Android) ----------
const NOTIF_DEF={on:false,dailyOn:true,dailyTime:'20:00',weeklyOn:true,billsOn:true};
const getNotifCfg=()=>{const c=R['cfg_notif'];return{...NOTIF_DEF,...((c&&!c.del)?c:{})}};
const LNP=()=>(isNative&&window.Capacitor&&Capacitor.Plugins)?Capacitor.Plugins.LocalNotifications:null;
const hid=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)%400000};

async function schedNotifs(askPerm){
  const P=LNP();if(!P)return false;
  const c=getNotifCfg();
  try{
    let perm=await P.checkPermissions();
    if(c.on&&perm.display!=='granted'&&askPerm)perm=await P.requestPermissions();
    const pend=await P.getPending();
    if(pend.notifications&&pend.notifications.length)await P.cancel({notifications:pend.notifications.map(n=>({id:n.id}))});
    if(!c.on)return true;
    if(perm.display!=='granted')return false;
    try{await P.createChannel({id:'sangu',name:'Pengingat SanguTracker',importance:3,visibility:1})}catch(e){}
    const n=[];
    if(c.dailyOn){
      const [h,m]=String(c.dailyTime).split(':').map(Number);
      n.push({id:1,title:'Catat pengeluaran hari ini',body:'Jajan, parkir, bensin — catat sebelum lupa.',schedule:{on:{hour:h||20,minute:m||0},allowWhileIdle:true},channelId:'sangu'});
    }
    if(c.weeklyOn)n.push({id:2,title:'Waktunya tutup buku minggu ini',body:'Hitung sisa uang dan kunci tabunganmu.',schedule:{on:{weekday:1,hour:19,minute:0},allowWhileIdle:true},channelId:'sangu'});
    if(c.billsOn){
      const now=Date.now();
      L('bill').filter(b=>!b.paid&&b.dueDate).forEach(b=>{
        const bid=1000+hid(b.id)*2;
        [[addD(b.dueDate,-1),'Besok jatuh tempo: ',bid],[b.dueDate,'Hari ini jatuh tempo: ',bid+1]].forEach(([d,pre,id])=>{
          const at=new Date(d+'T08:00:00');
          if(at.getTime()>now)n.push({id,title:pre+b.name,body:rp(b.amt)+' — siapkan dana sebelum terlambat.',schedule:{at,allowWhileIdle:true},channelId:'sangu'});
        });
      });
    }
    if(n.length)await P.schedule({notifications:n});
    return true;
  }catch(e){console.warn('Notifikasi gagal:',e);return false}
}
let notifT;
function queueNotif(){if(!isNative)return;clearTimeout(notifT);notifT=setTimeout(()=>schedNotifs(false),1500)}

function cfgNotif(){
  const c=getNotifCfg(), d=$('#dlg');
  const yn=(name,v)=>`<select name="${name}"><option value="1"${v?' selected':''}>Ya</option><option value="0"${!v?' selected':''}>Tidak</option></select>`;
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Pengingat & Notifikasi</h3>
    ${isNative?'':'<div class="hint" style="margin:0 0 10px">Notifikasi hanya aktif di aplikasi Android. Pengaturan tetap tersimpan.</div>'}
    <label>Notifikasi aktif${yn('on',c.on)}</label>
    <label>Ingatkan catat pengeluaran tiap hari${yn('dailyOn',c.dailyOn)}</label>
    <label>Jam pengingat harian<input name="dailyTime" type="time" value="${esc(c.dailyTime)}"></label>
    <label>Ingatkan tutup buku (tiap Minggu 19:00)${yn('weeklyOn',c.weeklyOn)}</label>
    <label>Ingatkan tagihan paylater (H-1 dan hari H, jam 08:00)${yn('billsOn',c.billsOn)}</label>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const on=o.on==='1';
      put({id:'cfg_notif',type:'cfg',on,dailyOn:o.dailyOn==='1',dailyTime:/^\d{2}:\d{2}$/.test(o.dailyTime)?o.dailyTime:'20:00',weeklyOn:o.weeklyOn==='1',billsOn:o.billsOn==='1'});
      if(isNative)schedNotifs(on).then(ok=>{if(on&&!ok)alert('Izin notifikasi belum diberikan. Aktifkan lewat Pengaturan Android → Aplikasi → SanguTracker → Notifikasi.')});
    }
  };
  showDlg();
}

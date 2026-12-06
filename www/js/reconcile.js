// ===== REKONSILIASI SALDO =====
// Notifikasi bank/e-wallet memuat "Sisa saldo Rp...". Dari urutan saldo itu app tahu apakah ada
// pergerakan uang yang tidak tercatat: (saldo baru - saldo lama) harus sama dengan jumlah transaksi
// yang tertangkap di antaranya. Kalau tidak sama, selisihnya ditawarkan untuk dicatat.
// Tidak membandingkan dengan wadah di app (wadah app per minggu dan tidak membawa uang lain di akun).

const balMap=()=>{const c=R['cfg_bal'];return(c&&!c.del&&c.map)?c.map:{}};

// map = salinan peta saldo (diubah langsung). signed: + masuk / - keluar. Mengembalikan true kalau berubah.
function reconBal(map,ck,it,bal,ts,signed){
  const ch=map[ck];
  if(bal===null||bal===undefined){
    if(ch&&signed){map[ck]={...ch,acc:(ch.acc||0)+signed};return true}
    return false;
  }
  if(ch&&ts<=ch.ts)return false;           // notifikasi lama / urutan terbalik
  if(ch){
    const gap=(bal-ch.bal)-((ch.acc||0)+signed);
    if(Math.abs(gap)>=500&&L('gap').length<20){
      const id='gap_'+ts.toString(36)+Math.random().toString(36).slice(2,5);
      R[id]={id,type:'gap',key:ck,pkg:it.pkg,app:capAppName(it.pkg),gap,from:ch.ts,to:ts,bal,updatedAt:Date.now()};
    }
  }
  map[ck]={bal,ts,acc:0,app:capAppName(it.pkg),pkg:it.pkg};
  return true;
}

const agoStr=ts=>{
  const m=Math.round((Date.now()-ts)/60000);
  if(m<1)return'baru saja';if(m<60)return m+' mnt lalu';
  const h=Math.round(m/60);if(h<24)return h+' jam lalu';
  return Math.round(h/24)+' hari lalu';
};

function reconCard(){
  const gaps=L('gap').sort((a,b)=>b.to-a.to);
  const fresh=Object.values(balMap()).filter(b=>Date.now()-b.ts<3*864e5);
  if(!gaps.length&&!fresh.length)return'';
  return`<div class="card recon-card ${gaps.length?'warn':''}">
    <div class="row" style="margin-top:0"><b>Saldo asli</b><small>dari notifikasi</small></div>
    ${fresh.length?`<div class="chips" style="margin:6px 0 2px">${fresh.map(b=>`<span class="pill" title="${agoStr(b.ts)}">${esc(b.app)} ${rp(b.bal)}</span>`).join('')}</div>`:''}
    ${gaps.slice(0,3).map(g=>`<div class="pend-row ${g.gap<0?'out':'in'}">
      <div class="pr-main">
        <span class="pr-amt">${g.gap<0?'−':'+'}${rp(Math.abs(g.gap))}</span>
        <span class="pr-title">Saldo ${g.gap<0?'turun':'naik'} tanpa catatan</span>
        <small>${esc(g.app)} · ${timeStr(g.from)} → ${timeStr(g.to)}</small>
      </div>
      <div class="pr-act"><button onclick="gapFix('${g.id}')">Catat</button><button class="icon-btn" onclick="gapIgnore('${g.id}')" title="Top up / transfer sendiri">✕</button></div>
    </div>`).join('')}
    ${gaps.length>3?`<small class="m">+${gaps.length-3} selisih lain</small>`:''}
    ${gaps.length?'<small class="m" style="display:block;margin-top:6px">✕ = abaikan (misal top up atau transfer antar akun sendiri).</small>':''}
  </div>`;
}

// ubah selisih jadi usulan biasa, lalu buka dialog Ubah (jenis: keluar / sangu masuk)
function gapFix(id){
  const g=R[id];if(!g)return;
  const pid='pend_gap_'+id.slice(4);
  R[pid]={id:pid,type:'pend',ts:g.to,pkg:g.pkg,text:'',amt:Math.abs(g.gap),dir:g.gap<0?'out':'in',
    merchant:'Selisih saldo',app:g.app,qris:false,biz:false,settle:false,fromGap:id,updatedAt:Date.now()};
  g.del=true;g.updatedAt=Date.now();
  save();
  pendEdit(pid);
}
function gapIgnore(id){const g=R[id];if(!g)return;g.del=true;put(g)}

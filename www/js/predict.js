// ===== PREDIKSI: pola belanja, estimasi habis, proyeksi bulan =====
// Hitung di HP dari riwayat pengeluaran. Tidak ada data dikirim ke mana pun.

const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);

// total belanja operasional per tanggal (tanpa belanja dari pos skincare)
function dailySpendMap(){
  const m={};
  L('tx').forEach(r=>{if(r.src==='skin'||r.recId)return;m[r.date]=(m[r.date]||0)+r.amt});   // tagihan berulang bukan kebiasaan harian
  L('tf').forEach(r=>{if(r.fee)m[r.date]=(m[r.date]||0)+r.fee});
  return m;
}

// pola 8 minggu terakhir (hari ini tidak dihitung karena belum selesai)
function spendProfile(){
  const m=dailySpendMap(), today=td(), dates=Object.keys(m).sort();
  const empty={n:0,avg:0,dow:Array(7).fill(0),conf:'none',cat:{}};
  if(!dates.length)return empty;
  const first=dates[0], lim=addD(today,-56), start=first>lim?first:lim;
  const ds=Array(7).fill(0), dc=Array(7).fill(0), cs={};
  let sum=0, cnt=0;
  for(let d=start;d<today;d=addD(d,1)){
    const v=m[d]||0;sum+=v;cnt++;const i=di(d);ds[i]+=v;dc[i]++;
  }
  if(cnt===0){
    const v=m[today]||0;
    return{n:1,avg:v,dow:Array(7).fill(v),conf:'low',cat:{}};
  }
  L('tx').forEach(r=>{if(r.src==='skin'||r.recId||r.date<start||r.date>=today)return;cs[r.cat]=(cs[r.cat]||0)+r.amt});
  Object.keys(cs).forEach(k=>cs[k]=cs[k]/cnt);
  const avg=sum/cnt;
  // tiap hari: campur rata-rata hari itu (70%) dengan rata-rata umum (30%)
  const dow=ds.map((s,i)=>dc[i]>=2?(s/dc[i])*0.7+avg*0.3:avg);
  return{n:cnt,avg,dow,conf:cnt>=21?'high':(cnt>=7?'mid':'low'),cat:cs};
}

function forecast(){
  const today=td(), w=mon(today), dIdx=di(today), D=wkData(w), S=spendProfile(), m=dailySpendMap();
  const spentToday=m[today]||0;
  const out={S,conf:S.conf,spentToday,bal:D.spendable,runout:null,runoutIn:null,endLeft:D.spendable,
    monthProj:0,monthSoFar:0,peakDay:null,warn:[]};
  if(S.conf==='none'){
    const ym=today.slice(0,7);
    out.monthSoFar=Object.keys(m).filter(d=>d.startsWith(ym)).reduce((a,d)=>a+m[d],0);
    out.monthProj=out.monthSoFar;
    return out;
  }
  // simulasi hari ke hari sampai Minggu
  let bal=D.spendable;
  for(let i=dIdx;i<7;i++){
    const exp=i===dIdx?Math.max(0,S.dow[i]-spentToday):S.dow[i];
    bal-=exp;
    if(bal<0&&out.runout===null){out.runout=addD(w,i);out.runoutIn=i-dIdx}
  }
  out.endLeft=Math.round(bal);
  // proyeksi bulan ini
  const dt=new Date(today+'T00:00:00'), ym=today.slice(0,7);
  const dim=new Date(dt.getFullYear(),dt.getMonth()+1,0).getDate(), left=dim-dt.getDate();
  out.monthSoFar=Object.keys(m).filter(d=>d.startsWith(ym)).reduce((a,d)=>a+m[d],0);
  out.monthProj=Math.round(out.monthSoFar+S.avg*left);
  // hari paling boros
  let mi=0;S.dow.forEach((v,i)=>{if(v>S.dow[mi])mi=i});
  if(S.dow[mi]>0)out.peakDay={name:FULL_DAYS[mi],amt:Math.round(S.dow[mi])};
  // kategori yang diprediksi lewat batas minggu ini
  const remDays=6-dIdx;
  cats().filter(c=>c.limit>0&&!c.arch).forEach(c=>{
    const sp=catSpent(c.id,w), proj=sp+(S.cat[c.id]||0)*remDays;
    if(sp<=c.limit&&proj>c.limit)out.warn.push({name:c.name,proj:Math.round(proj),limit:c.limit});
  });
  return out;
}

function predictLine(f){
  if(f.conf==='none')return'Catat pengeluaran 3 hari dulu. Prediksi muncul setelah itu.';
  if(f.bal<=0)return'Uang operasional minggu ini sudah habis.';
  if(f.runout!==null){
    const n=f.runoutIn;
    return n===0?'Dengan laju ini, uang operasional habis hari ini.':`Dengan laju ini, uang operasional habis hari ${FULL_DAYS[di(f.runout)]} (${n} hari lagi).`;
  }
  return`Aman sampai akhir minggu. Perkiraan sisa ${rp(f.endLeft)}.`;
}

const CONF_TXT={none:'',low:'Akurasi rendah (data masih sedikit)',mid:'Akurasi sedang',high:'Akurasi bagus'};

// kartu kecil untuk Beranda
function predMini(f){
  const bad=f.conf!=='none'&&(f.bal<=0||f.runout!==null);
  return`<div class="pred-mini ${bad?'bad':''}"><span class="pm-ico">${ICONS.ch}</span><span>${esc(predictLine(f))}</span></div>`;
}

// kartu lengkap untuk tab Analisa
function predCard(f){
  const bad=f.conf!=='none'&&(f.bal<=0||f.runout!==null);
  const rows=[];
  if(f.conf!=='none'){
    rows.push(`<div class="mini-box"><small>Sisa sekarang</small><strong class="${f.bal>=0?'pos':'neg'}">${rp(f.bal)}</strong></div>`);
    rows.push(`<div class="mini-box"><small>Sisa akhir minggu</small><strong class="${f.endLeft>=0?'pos':'neg'}">${rp(f.endLeft)}</strong></div>`);
    rows.push(`<div class="mini-box"><small>Rata-rata per hari</small><strong>${rp(f.S.avg)}</strong></div>`);
  }
  return`<div class="card pred-card ${bad?'bad':''}">
    <small class="sec-label">Prediksi</small>
    <div class="pred-big">${esc(predictLine(f))}</div>
    ${rows.length?`<div class="grid3">${rows.join('')}</div>`:''}
    ${f.conf!=='none'?`<div class="pred-list">
      <div><span>Proyeksi belanja bulan ini</span><b>${rp(f.monthProj)}</b></div>
      ${f.peakDay?`<div><span>Biasanya paling boros</span><b>${esc(f.peakDay.name)} · ${rp(f.peakDay.amt)}</b></div>`:''}
      ${f.warn.map(x=>`<div class="warnrow"><span>${esc(x.name)} diprediksi lewat batas</span><b>${rp(x.proj)} / ${rp(x.limit)}</b></div>`).join('')}
    </div>
    <small class="pred-conf">${CONF_TXT[f.conf]} · ${f.S.n} hari data</small>`:''}
  </div>`;
}

// ===== TAMPILAN: beranda, tab, grafik, ekspor/impor, init =====

const pageTitle=(t,s)=>`<div class="page-head"><h2>${esc(t)}</h2>${s?`<p>${esc(s)}</p>`:''}</div>`;

// ----- Riwayat (dipisah agar kolom cari tidak kehilangan fokus) -----
function buildHistItems(w){
  const H=[];
  L('in').forEach(r=>{
    if(r.week!==w)return;
    const u=(r.saveCash||0)+(r.saveSaldo||0);
    const isLockOnly=(r.cash||0)===0&&(r.saldo||0)===0&&u>0;
    const title=isLockOnly?'Kunci Tabungan Awal':'Sangu Masuk'+(r.note?' · '+r.note:'');
    const sub=isLockOnly?`Potong tabungan awal ${rp(u)}`:`${wn(r.wCashId||'w_cash')} ${rp(r.cash)} · ${wn(r.wSaldoId||'w_saldo')} ${rp(r.saldo)}`+(u>0?` · Tabung awal ${rp(u)}`:'');
    H.push({kind:'in',date:r.date,title,sub,id:r.id,ts:r.updatedAt,wIds:[normW(r.wCashId),normW(r.wSaldoId)],editFn:`addIn('${r.id}')`});
  });
  L('tx').forEach(r=>{
    if(r.week!==w)return;
    const wLabel=r.src==='skin'?getBudgetCfg().pool2Name:wn(r.method);
    H.push({kind:'out',date:r.date,title:cn(r.cat)+(r.note?' · '+r.note:''),sub:`${rp(r.amt)} · ${wLabel}`,id:r.id,ts:r.updatedAt,wIds:[normW(r.method)],editFn:`addTx('${r.id}')`});
  });
  L('tf').forEach(r=>{
    if(mon(r.date)!==w)return;
    const tag=r.tfKind==='setor'?'Setor Brankas: ':'Tukar: ';
    H.push({kind:'tf',date:r.date,title:`${tag}${wn(r.from)} → ${wn(r.to)}`,sub:`${rp(r.amt)}${r.fee?' + admin '+rp(r.fee):''}${r.note?' · '+r.note:''}`,id:r.id,ts:r.updatedAt,wIds:[normW(r.from),normW(r.to)],editFn:`addTf('${r.id}')`});
  });
  L('loan').forEach(r=>{
    if(r.week!==w)return;
    H.push({kind:'ln',date:r.date,title:`Talangan: ${r.person} (${r.paid?'Lunas':'Belum diganti'})`,sub:`${rp(r.amt)} · ${wn(r.walletId)}${r.note?' · '+r.note:''}`,id:r.id,ts:r.updatedAt,wIds:[normW(r.walletId)],editFn:`addLoan('${r.id}')`});
  });
  L('biz').forEach(r=>{
    if(r.week!==w)return;
    H.push({kind:'biz',date:r.date,title:'Usaha'+(r.note?' · '+r.note:''),sub:`+${rp(r.amt)} · ${r.cair?'sudah cair':'belum cair'}${r.qris?' · QRIS':''}`,id:r.id,ts:r.updatedAt,wIds:[],editFn:'manageBiz()'});
  });
  H.sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
  return H.filter(x=>{
    if(histFilter!=='all'&&x.kind!==histFilter)return false;
    if(histWallet!=='all'&&!x.wIds.includes(histWallet))return false;
    if(histSearch&&!(x.title+' '+x.sub).toLowerCase().includes(histSearch.toLowerCase()))return false;
    return true;
  });
}

function renderHistHTML(filtered){
  const kindCls={in:'hist-in',out:'hist-out',tf:'hist-tf',ln:'hist-ln',biz:'hist-in'};
  return filtered.map(x=>`<div class="hist-item ${kindCls[x.kind]||''}" data-id="${x.id}" data-kind="${x.kind}">
    <div><strong>${esc(x.title)}</strong><br><small>${x.date} · ${esc(x.sub)}</small></div>
    <div class="hist-actions">
      ${x.kind==='out'?`<button class="icon-btn" onclick="rcptBtn('${x.id}')">${RCPT.has(x.id)?'Struk':'Foto'}</button>`:''}
      ${x.editFn?`<button class="icon-btn" onclick="${x.editFn}">Edit</button>`:''}
      <button class="icon-btn" onclick="del('${x.id}')">✕</button>
    </div>
  </div>`).join('')||'<div class="empty-chart">Tidak ada riwayat yang cocok dengan filter saat ini.</div>';
}

function updateHistOnly(){
  const filtered=buildHistItems(wk);
  const cnt=$('#hist-cnt'), box=$('#hist-list');
  if(cnt)cnt.textContent=`Riwayat (${filtered.length})`;
  if(box)box.innerHTML=renderHistHTML(filtered);
}

// ----- Tombol + (menu tambah) -----
function openAdd(){
  const d=$('#dlg');
  d.innerHTML=`<div>
    <h3 style="margin:0 0 12px">Tambah</h3>
    <div class="add-grid">
      <button class="add-big out" onclick="$('#dlg').close();addTx()"><span>${ICONS.outflow}</span>Keluar<small>Catat pengeluaran</small></button>
      <button class="add-big in" onclick="$('#dlg').close();addIn()"><span>${ICONS.inflow}</span>Masuk<small>Uang sangu</small></button>
      <button class="add-big" onclick="$('#dlg').close();addTf()"><span>${ICONS.wallet}</span>Tukar<small>Pindah wadah</small></button>
      <button class="add-big" onclick="$('#dlg').close();addLoan()"><span>${ICONS.users}</span>Talangan<small>Utang teman</small></button>
    </div>
    <div class="add-more">
      <button class="ghost" onclick="$('#dlg').close();splitBill()">Bagi tagihan</button>
      <button class="ghost" onclick="$('#dlg').close();canBuy()">Bisa beli ini?</button>
    </div>
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

// ----- Tab Beranda -----
const wnav=(w,n)=>`<div class="wnav"><button class="ghost" onclick="mv(-1)">◀</button><b>${n?'Minggu '+n+' · ':''}${w.slice(8)}/${w.slice(5,7)} – ${addD(w,6).slice(8)}/${addD(w,6).slice(5,7)}</b><button class="ghost" onclick="mv(1)">▶</button></div>`;

function home(){
  const w=wk,D=wkData(w),c=cl(w),cur=w===mon(td());
  const cfg=getBudgetCfg();
  let h=wnav(w,weeks().indexOf(w)+1);

  // 1) kartu utama
  if(cur){
    const S=calcDailySafe(w), f=forecast();
    const pctUsed=S.dailyCap>0?Math.min(100,Math.round((S.spentToday/S.dailyCap)*100)):(S.spentToday>0?100:0);
    const velFast=S.pctSpentWeek>(S.pctTimeWeek+18)&&S.spentToday>0;
    const badge=S.overToday>0
      ?`<span class="pill badge-r">Lewat pagu</span>`
      :(velFast?`<span class="pill badge-w">Laju cepat</span>`
      :(pctUsed>=80?`<span class="pill badge-w">Hampir batas</span>`:`<span class="pill badge-g">Aman</span>`));
    const note=S.overToday>0
      ?`Lebih ${rp(S.overToday)} hari ini. Pagu besok sekitar ${rp(S.tomorrowEst)}.`
      :(velFast?`Hari ke-${S.dayNum} dari ${S.activeDaysTarget}, tapi ${S.pctSpentWeek}% modal sudah terpakai.`:'');
    h+=`<div class="card hero-card">
      <div class="hero-top"><small class="sec-label">Pagu aman hari ini · ${esc(S.dayName)}</small>${badge}</div>
      <div class="big-num ${S.dailyCap>0?'':'neg'}">${rp(S.dailyCap)}</div>
      <div class="bar ${S.overToday>0||velFast?'warn':''}"><i style="width:${pctUsed}%"></i></div>
      <div class="hero-sub"><span>Terpakai ${rp(S.spentToday)}</span><span class="${S.remToday>=0?'pos':'neg'}">${S.remToday>=0?'Sisa':'Lebih'} ${rp(Math.abs(S.remToday))}</span></div>
      ${predMini(f)}
      ${note?`<div class="hint">${note}</div>`:''}
      <div class="chips">${streakChip()}<span class="pill" style="cursor:pointer" onclick="canBuy()">Bisa beli ini?</span></div>
      ${(S.resBills>0||S.loanOut>0)?`<div class="chips">
        ${S.resBills>0?`<span class="pill badge-r" style="cursor:pointer" onclick="manageBills()">Tagihan terkunci ${rp(S.resBills)}</span>`:''}
        ${S.loanOut>0?`<span class="pill badge-w" style="cursor:pointer" onclick="manageLoans()">Talangan ${rp(S.loanOut)}</span>`:''}
      </div>`:''}
    </div>`;
  }

  // 2) usulan dari notifikasi
  h+=onbCard();
  h+=pendCard();
  h+=autoCard();
  h+=reconCard();
  h+=sanguCard();
  h+=recCard();
  h+=reportCard();
  h+=bkNudge();

  // 3) tabungan wajib
  if(D.upfront>0){
    const [uSk,uRs]=splitSaving(D.upfront);
    h+=`<div class="pyf-strip">
      <div class="pyf-left">
        <div class="pyf-ico">${ICONS.lock}</div>
        <div class="pyf-txt">
          <strong>Tabungan wajib: <span class="pos">${rp(D.upfront)}</span></strong>
          <small>${esc(cfg.pool1Name)} ${rp(uRs)}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)} ${rp(uSk)}`:''}${D.unsettledUpfront>0?` · <span class="wip">belum setor ${rp(D.unsettledUpfront)}</span>`:' · aman di Brankas ✓'}</small>
        </div>
      </div>
      ${D.unsettledUpfront>0?`<button class="small" onclick="addTf(null,'setor')">Setor</button>`:`<span class="pill badge-g">Terkunci ✓</span>`}
    </div>`;
  } else if(D.inc>0&&!c){
    h+=`<div class="pyf-strip">
      <div class="pyf-left">
        <div class="pyf-ico" style="color:var(--w)">${ICONS.lock}</div>
        <div class="pyf-txt">
          <strong>Belum ada tabungan wajib</strong>
          <small>Sangu ${rp(D.inc)} masih 100% di operasional.</small>
        </div>
      </div>
      <button class="small" onclick="lockUpfrontNow()">Kunci</button>
    </div>`;
  }

  // 4) ringkasan minggu
  h+=`<div class="card sum-card"><div class="grid3">
    <div><small>Masuk</small><strong class="pos">${rp(D.inc)}</strong></div>
    <div><small>Keluar</small><strong class="neg">${rp(D.out)}</strong></div>
    <div><small>Sisa</small><strong>${rp(D.physTotal)}</strong></div>
  </div></div>`;
  h+=bizCard(w);

  const opEntries=Object.entries(D.opBals);
  if(opEntries.length>0){
    h+=`<div class="wallet-strip">
      ${opEntries.map(([id,bal])=>`<div class="w-chip"><i class="w-dot" style="background:${wObj(id).kind==='cash'?'#34d399':'#38bdf8'}"></i><div><small>${esc(wn(id))}</small><strong>${rp(bal)}</strong></div></div>`).join('')}
    </div>`;
  }

  h+=limitsCard(w);
  if(cur)h+=tplStrip();

  // 5) tutup buku
  if(c){
    const bonus=Math.max(0,(c.rc||0)+(c.rs||0));
    const totalSaved=weekSavedTotal(w);
    const rawTotal=(c.rawRc!==undefined?c.rawRc:c.rc)+(c.rawRs!==undefined?c.rawRs:c.rs);
    const ghost=c.mixed?((rawTotal-D.unsettledUpfront)-D.theo):(bonus-D.theo);
    const a=splitSaving(totalSaved);
    h+=`<div class="card">
      <b>Sudah tutup buku · ditabung ${rp(totalSaved)}</b>
      <small style="display:block;margin-top:3px">Tabungan awal ${rp(D.upfront)} + bonus sisa ${rp(bonus)}${c.adj<0?' · koreksi '+rp(c.adj):''}</small>
      <small style="display:block">Selisih (uang ghoib): <span class="${ghost>0?'pos':ghost<0?'neg':''}">${ghost>0?'+':''}${rp(ghost)}</span></small>
      <small style="display:block">Masuk brankas → ${esc(cfg.pool1Name)} ${rp(a[1])}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)} ${rp(a[0])}`:''}</small>
      <div class="row" style="margin-top:10px"><button class="ghost" onclick="closeBk()">Edit</button><button class="ghost" onclick="undoClose()">Undo</button></div>
    </div>`;
  } else if(cur){
    h+=`<button class="ghost wide" onclick="closeBk()">Tutup Buku Minggu Ini</button>`;
  }

  // 6) riwayat
  const filtered=buildHistItems(w);
  h+=`<div class="filter-bar">
    <h4 id="hist-cnt" style="margin:0">Riwayat (${filtered.length})</h4>
    <div class="filter-pills">
      <button class="fpill ${histFilter==='all'?'on':''}" onclick="histFilter='all';render()">Semua</button>
      <button class="fpill ${histFilter==='in'?'on-in':''}" onclick="histFilter='in';render()">Masuk</button>
      <button class="fpill ${histFilter==='out'?'on-out':''}" onclick="histFilter='out';render()">Keluar</button>
      <button class="fpill ${histFilter==='tf'?'on-tf':''}" onclick="histFilter='tf';render()">Tukar</button>
      <button class="fpill ${histFilter==='ln'?'on-ln':''}" onclick="histFilter='ln';render()">Talangan</button>
      <button class="fpill ${histFilter==='biz'?'on-in':''}" onclick="histFilter='biz';render()">Usaha</button>
    </div>
  </div>
  <details class="more-filter"${(histSearch||histWallet!=='all')?' open':''}><summary>Cari & filter wadah</summary>
    <div class="grid2" style="gap:8px;margin:8px 0">
      <input type="text" placeholder="Cari catatan / kategori..." value="${esc(histSearch)}" oninput="histSearch=this.value;updateHistOnly()" style="margin:0;padding:8px 11px;font-size:.83rem">
      <select onchange="histWallet=this.value;updateHistOnly()" style="margin:0;padding:8px 11px;font-size:.83rem">
        <option value="all"${histWallet==='all'?' selected':''}>Semua wadah</option>
        ${wallets().map(wl=>`<option value="${wl.id}"${histWallet===wl.id?' selected':''}>${esc(wl.name)}</option>`).join('')}
      </select>
    </div>
  </details>
  <div id="hist-list">${renderHistHTML(filtered)}</div>`;

  return h;
}

// ----- Tab Minggu (matrix) -----
function matrix(){
  const w=wk,tx=L('tx').filter(r=>r.week===w),tf=L('tf').filter(r=>mon(r.date)===w),cfg=getBudgetCfg();
  const rows=cats().filter(c=>!c.arch||tx.some(t=>t.cat===c.id)).map(c=>{const v=Array(7).fill(0);tx.filter(t=>t.cat===c.id).forEach(t=>v[di(t.date)]+=t.amt);return[c.name,v]});
  const fv=Array(7).fill(0);tf.forEach(t=>fv[di(t.date)]+=t.fee||0);if(fv.some(x=>x))rows.push(['Biaya Admin',fv]);
  const tot=Array(7).fill(0);rows.forEach(r=>r[1].forEach((x,i)=>tot[i]+=x));const f=n=>n?Math.round(n).toLocaleString('id-ID'):'–',sm=a=>a.reduce((x,y)=>x+y,0);
  return pageTitle('Minggu','Pengeluaran per hari dan kategori')+wnav(w,weeks().indexOf(w)+1)+`<div class="card tw"><table><tr><th>Kategori</th>${DAYS.map((d,i)=>`<th>${d}<br><small>${addD(w,i).slice(8)}</small></th>`).join('')}<th>Total</th></tr>${rows.map(r=>`<tr><td>${esc(r[0])}</td>${r[1].map(x=>`<td>${f(x)}</td>`).join('')}<td><b style="display:inline;font-size:1em">${f(sm(r[1]))}</b></td></tr>`).join('')}<tr><td><b style="display:inline;font-size:1em">Total Harian</b></td>${tot.map(x=>`<td><b style="display:inline;font-size:1em">${f(x)}</b></td>`).join('')}<td><b style="display:inline;font-size:1em;color:var(--p)">${f(sm(tot))}</b></td></tr></table></div><small>Termasuk belanja yang dibayar dari ${esc(cfg.pool2Name)}.</small>`;
}

// ----- Tab Tabungan -----
function goalsTab(){
  const p=pools(),sb=savingsBreakdown(),nonOp=nonOpWalletBals(),cfg=getBudgetCfg();
  const vaultWallets=wallets().filter(w=>w.role==='vault');
  const transitWallets=wallets().filter(w=>w.role==='transit');
  const physVaultTotal=vaultWallets.reduce((a,w)=>a+(nonOp[w.id]||0),0);
  const diffVault=physVaultTotal - sb.total;

  const syncAlert = vaultWallets.length
    ? `<div class="pyf-strip">
        <div class="pyf-left">
          <div class="pyf-ico">${ICONS.wallet}</div>
          <div class="pyf-txt">
            <strong>Rekening brankas: ${diffVault===0?'<span class="pos">klop ✓</span>':(diffVault>0?`<span class="pos">lebih ${rp(diffVault)}</span>`:`<span class="wip">kurang setor ${rp(Math.abs(diffVault))}</span>`)}</strong>
            <small>${vaultWallets.map(w=>`${esc(w.name)}: ${rp(nonOp[w.id]||0)}`).join(' · ')}${transitWallets.length?' | Transit: '+transitWallets.map(w=>`${esc(w.name)} ${rp(nonOp[w.id]||0)}`).join(', '):''}</small>
          </div>
        </div>
        <button class="ghost small" onclick="manageWallets()">Atur</button>
      </div>`
    : '';

  return pageTitle('Tabungan',`Total ${rp(sb.total)} · fisik di brankas ${rp(physVaultTotal)}`) + syncAlert + `<div class="grid2">
    <div class="card"><div class="stat-top"><small>${esc(cfg.pool1Name)} (${100-cfg.pool2Pct}%)</small><span class="stat-ico ico-mint">${ICONS.cash}</span></div><b>${rp(p.rs)}</b></div>
    <div class="card"><div class="stat-top"><small>${esc(cfg.pool2Name)} (${cfg.pool2Pct}%)</small><span class="stat-ico ico-violet">${ICONS.sparkle}</span></div><b>${rp(p.sk)}</b></div>
  </div>
  <div class="acts" style="grid-template-columns:1fr 1fr">
    <button onclick="newGoal()">+ Goal Baru</button>
    <button class="ghost" onclick="emergencyWithdraw()">Jalur Darurat</button>
  </div>`+(L('goal').map(g=>{
    const s=saved(g.id),pc=g.target?Math.min(100,Math.max(0,s/g.target*100)):0;
    return`<div class="card">
      <div class="row"><b>${esc(g.name)}</b><span class="pill badge-p">${Math.round(pc)}%</span></div>
      <div class="bar"><i style="width:${pc}%"></i></div>
      <small>${rp(s)} / ${rp(g.target)}</small>
      ${goalEtaLine(g)}
      <div class="row" style="margin-top:10px;flex-wrap:wrap">
        <button onclick="gAdd('${g.id}')">Alokasi</button>
        <button class="ghost" onclick="gUse('${g.id}')">Pakai</button>
        <button class="ghost" onclick="gRefund('${g.id}')">Kembalikan</button>
        <button class="ghost" onclick="delGoal('${g.id}')">Hapus</button>
      </div>
    </div>`;
  }).join('')||'<div class="empty-chart">Belum ada goal. Buat goal pertama supaya dana cadangan punya tujuan.</div>');
}

// ----- Tab Analisa: prediksi + grafik -----
function buildLegend(items,total){
  if(!items.length||total<=0)return'';
  return `<div class="legend-list">${items.map((x,i)=>{
    const pct=total>0?Math.round((x.val/total)*100):0, col=SOFT_PAL[i%SOFT_PAL.length];
    return `<div class="leg-item"><span class="leg-left"><i class="leg-dot" style="background:${col}"></i><span class="leg-name" title="${esc(x.label)}">${esc(x.label)}</span></span><span class="leg-val"><b>${pct}%</b> · ${rpShort(x.val)}</span></div>`;
  }).join('')}</div>`;
}

function chartsTab(){
  const catMap={};L('tx').forEach(t=>{const n=cn(t.cat);catMap[n]=(catMap[n]||0)+t.amt});
  const catItems=Object.entries(catMap).sort((a,b)=>b[1]-a[1]).map(([label,val])=>({label,val}));
  const catTotal=catItems.reduce((a,x)=>a+x.val,0);
  const sav=savingsBreakdown(), cfg=getBudgetCfg();

  const donutCatHtml=catItems.length
    ?`<div class="donut-layout"><div class="donut-wrap"><canvas id="c3"></canvas><div class="donut-center"><small>Total Belanja</small><strong>${rpShort(catTotal)}</strong></div></div>${buildLegend(catItems,catTotal)}</div>`
    :`<div class="empty-chart">Belum ada pengeluaran.</div>`;
  const donutSavHtml=sav.items.length
    ?`<div class="donut-layout"><div class="donut-wrap"><canvas id="c4"></canvas><div class="donut-center"><small>Total Tabungan</small><strong>${rpShort(sav.total)}</strong></div></div>${buildLegend(sav.items,sav.total)}</div>`
    :`<div class="empty-chart">Belum ada saldo tabungan.</div>`;

  return pageTitle('Analisa','Prediksi dan ringkasan visual')+predCard(forecast())+`<div class="charts-grid">
    <div class="card chart-card"><div class="chart-head"><div><h3 class="chart-title">Pola belanja per hari</h3><p class="chart-sub">Rata-rata 8 minggu vs minggu ini</p></div></div><div class="chart-box"><canvas id="c5"></canvas></div></div>
    <div class="card chart-card"><div class="chart-head"><div><h3 class="chart-title">Belanja per kategori</h3><p class="chart-sub">Proporsi semua pengeluaran</p></div><span class="pill badge-p">${catItems.length} pos</span></div>${donutCatHtml}</div>
    <div class="card chart-card"><div class="chart-head"><div><h3 class="chart-title">Isi tabungan</h3><p class="chart-sub">Goals, ${esc(cfg.pool1Name)}, ${esc(cfg.pool2Name)}</p></div><span class="pill badge-g">${sav.items.length} wadah</span></div>${donutSavHtml}</div>
    <div class="card chart-card"><div class="chart-head"><div><h3 class="chart-title">Sangu, belanja, tabungan</h3><p class="chart-sub">Per minggu</p></div></div><div class="chart-box"><canvas id="c1"></canvas></div></div>
    <div class="card chart-card"><div class="chart-head"><div><h3 class="chart-title">Pertumbuhan tabungan</h3><p class="chart-sub">Kumulatif ${esc(cfg.pool1Name)} & ${esc(cfg.pool2Name)}</p></div></div><div class="chart-box"><canvas id="c2"></canvas></div></div>
  </div>`;
}

function charts(){
  if(typeof Chart==='undefined')return;
  const dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
  const tickCol=dark?'#94a3b8':'#64748b', gridCol=dark?'rgba(148,163,184,.12)':'rgba(100,116,139,.12)', borderCol=dark?'#151d30':'#ffffff';
  const cfg=getBudgetCfg(), W=weeks(),D=W.map(wkData),lb=W.map((w,i)=>'M'+(i+1)),W_SAVED=W.map(weekSavedTotal);
  let sk=0,rs=0; const A=W_SAVED.map(tot=>{const a=splitSaving(tot);sk+=a[0];rs+=a[1];return[rs,sk]});
  const destroy=id=>{if(ch[id]){ch[id].destroy();delete ch[id]}};

  destroy('c5');
  if($('#c5')){
    const S=spendProfile(), m=dailySpendMap(), w0=mon(td()), today=td();
    const actual=DAYS.map((_,i)=>{const d=addD(w0,i);return d<=today?(m[d]||0):null});
    ch['c5']=new Chart($('#c5'),{type:'bar',data:{labels:DAYS,datasets:[
      {type:'bar',label:'Rata-rata',data:S.dow.map(x=>Math.round(x)),backgroundColor:'rgba(129,140,248,.55)',borderRadius:7,borderSkipped:false},
      {type:'line',label:'Minggu ini',data:actual,borderColor:'#fb7185',backgroundColor:'#fb7185',tension:.3,pointRadius:4,borderWidth:2.5,spanGaps:false}
    ]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:700,easing:'easeOutQuart'},plugins:{legend:{position:'bottom',labels:{color:tickCol,usePointStyle:true,boxWidth:8,padding:12,font:{size:11}}},tooltip:{callbacks:{label:ctx=>' '+ctx.dataset.label+': '+rp(ctx.parsed.y||0)}}},scales:{x:{grid:{display:false},ticks:{color:tickCol,font:{size:11}}},y:{grid:{color:gridCol},border:{display:false},ticks:{color:tickCol,font:{size:10},callback:v=>rpShort(v)}}}}});
  }

  destroy('c1');
  if($('#c1'))ch['c1']=new Chart($('#c1'),{type:'bar',data:{labels:lb,datasets:[{label:'Sangu Masuk',data:D.map(d=>d.inc),backgroundColor:'rgba(129,140,248,.82)',borderRadius:7,borderSkipped:false},{label:'Pengeluaran',data:D.map(d=>d.out),backgroundColor:'rgba(253,164,175,.85)',borderRadius:7,borderSkipped:false},{label:'Total Ditabung',data:W_SAVED,backgroundColor:'rgba(94,234,212,.85)',borderRadius:7,borderSkipped:false}]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:950,easing:'easeOutQuart'},plugins:{legend:{position:'bottom',labels:{color:tickCol,usePointStyle:true,boxWidth:8,padding:12,font:{size:11}}},tooltip:{callbacks:{label:ctx=>' '+ctx.dataset.label+': '+rp(ctx.parsed.y||0)}}},scales:{x:{grid:{display:false},ticks:{color:tickCol,font:{size:11}}},y:{grid:{color:gridCol},border:{display:false},ticks:{color:tickCol,font:{size:10},callback:v=>rpShort(v)}}}}});

  destroy('c2');
  if($('#c2'))ch['c2']=new Chart($('#c2'),{type:'line',data:{labels:lb,datasets:[{label:`${cfg.pool1Name} (${100-cfg.pool2Pct}%)`,data:A.map(a=>a[0]),borderColor:'#5eead4',backgroundColor:'rgba(94,234,212,.18)',fill:true,tension:.38,pointRadius:4,borderWidth:2.5},{label:`${cfg.pool2Name} (${cfg.pool2Pct}%)`,data:A.map(a=>a[1]),borderColor:'#c4b5fd',backgroundColor:'rgba(196,181,253,.18)',fill:true,tension:.38,pointRadius:4,borderWidth:2.5}]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:1050,easing:'easeOutQuart'},plugins:{legend:{position:'bottom',labels:{color:tickCol,usePointStyle:true,boxWidth:8,padding:12,font:{size:11}}},tooltip:{callbacks:{label:ctx=>' '+ctx.dataset.label+': '+rp(ctx.parsed.y||0)}}},scales:{x:{grid:{display:false},ticks:{color:tickCol,font:{size:11}}},y:{grid:{color:gridCol},border:{display:false},ticks:{color:tickCol,font:{size:10},callback:v=>rpShort(v)}}}}});

  destroy('c3');
  if($('#c3')){const m={};L('tx').forEach(t=>{const n=cn(t.cat);m[n]=(m[n]||0)+t.amt});const sorted=Object.entries(m).sort((a,b)=>b[1]-a[1]);if(sorted.length)ch['c3']=new Chart($('#c3'),{type:'doughnut',data:{labels:sorted.map(x=>x[0]),datasets:[{data:sorted.map(x=>x[1]),backgroundColor:sorted.map((_,i)=>SOFT_PAL[i%SOFT_PAL.length]),borderColor:borderCol,borderWidth:3,hoverOffset:6,borderRadius:6}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',animation:{animateRotate:true,animateScale:true,duration:1250,easing:'easeOutCubic'},plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>' '+ctx.label+': '+rp(ctx.parsed||0)}}}}});}

  destroy('c4');
  if($('#c4')){const sav=savingsBreakdown();if(sav.items.length)ch['c4']=new Chart($('#c4'),{type:'doughnut',data:{labels:sav.items.map(x=>x.label),datasets:[{data:sav.items.map(x=>x.val),backgroundColor:sav.items.map((_,i)=>SOFT_PAL[i%SOFT_PAL.length]),borderColor:borderCol,borderWidth:3,hoverOffset:6,borderRadius:6}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',animation:{animateRotate:true,animateScale:true,duration:1350,easing:'easeOutCubic'},plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>' '+ctx.label+': '+rp(ctx.parsed||0)}}}}});}
}

// ----- Tab Lainnya -----
const setRow=(ico,cls,title,desc,fn)=>`<button class="set-row" onclick="${fn}"><span class="stat-ico ${cls}">${ico}</span><span class="sr-t"><strong>${title}</strong><small>${desc}</small></span><span class="sr-go">›</span></button>`;

function manageCats(){
  const d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Kategori & Batas</h3><button style="padding:7px 12px;font-size:.82rem" onclick="editCat()">+ Tambah</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Isi batas mingguan supaya app memperingatkan kalau hampir lewat.</p>
    ${cats().map(c=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(c.name)}</strong> ${c.arch?'<small>(arsip)</small>':''}${c.limit>0?`<br><small>Batas ${rp(c.limit)}/minggu</small>`:''}</div>
      <button class="ghost small" onclick="editCat('${c.id}')">Edit</button>
    </div>`).join('')}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function more(){
  const cfg=getBudgetCfg(), nc=getNotifCfg(), cc=getCapCfg();
  const cutDesc=cfg.saveMode==='pct'?`Potong awal ${cfg.savePct}%`:(cfg.saveMode==='fixed'?`Potong awal ${rp(cfg.saveFixed)}/minggu`:'Potong awal nonaktif');
  const openLoans=L('loan').filter(x=>!x.paid).length, openBills=L('bill').filter(x=>!x.paid).length;
  return pageTitle('Lainnya','Atur app dan simpan data')+
  `<small class="sec-label">Otomatis</small>
  <div class="set-group">
    ${setRow(ICONS.inflow,'ico-mint','Catat Otomatis',(cc.on||cc.sms)?('Aktif'+(cc.sms?' + SMS':'')+(cc.auto?' · otomatis penuh':'')+(L('pend').length?' · '+L('pend').length+' usulan':'')):(isNative?'Mati':'Hanya di aplikasi Android'),'cfgCapture()')}
    ${setRow(ICONS.bell,'ico-indigo','Pengingat',nc.on?'Aktif':'Mati','cfgNotif()')}
    ${setRow(ICONS.home,'ico-sky','Widget & Ringkasan Malam',miscGet().eveOn?'Ringkasan malam aktif':'Widget layar depan','cfgEvening()')}
  </div>
  <small class="sec-label">Kelola</small>
  <div class="set-group">
    ${setRow(ICONS.wallet,'ico-sky','Rekening & Wadah',activeWallets().length+' wadah aktif','manageWallets()')}
    ${setRow(ICONS.zap,'ico-mint','Template Cepat',L('tpl').length+' template','manageTpl()')}
    ${setRow(ICONS.pie,'ico-violet','Kategori & Batas',cats().filter(c=>!c.arch).length+' kategori','manageCats()')}
    ${setRow(ICONS.users,'ico-amber','Bagi Tagihan','Patungan dengan teman','splitBill()')}
    ${setRow(ICONS.ch,'ico-violet','Laporan Bulanan','Ringkasan belanja dan tabungan','showReport()')}
    ${setRow(ICONS.cash,'ico-mint','Pemasukan Usaha',L('biz').filter(b=>!b.cair).length+' belum cair','manageBiz()')}
    ${setRow(ICONS.users,'ico-amber','Talangan',openLoans+' belum diganti','manageLoans()')}
    ${setRow(ICONS.clock,'ico-peach','Tagihan Berulang',activeRecs().length+' aktif'+(detectRecurring().length?' · '+detectRecurring().length+' terdeteksi':''),'manageRec()')}
    ${setRow(ICONS.clock,'ico-peach','Paylater & Tagihan',openBills+' belum dibayar','manageBills()')}
    ${setRow(ICONS.sparkle,'ico-violet','Parkir 72 Jam',L('wish').length+' barang ditahan','manageWishes()')}
  </div>
  <small class="sec-label">Strategi</small>
  <div class="set-group">
    ${setRow(ICONS.shield,'ico-indigo','Strategi Tabungan',`${cutDesc} · ${esc(cfg.pool1Name)} ${100-cfg.pool2Pct}% / ${esc(cfg.pool2Name)} ${cfg.pool2Pct}%`,'cfgBudget()')}
  </div>
  <small class="sec-label">Data</small>
  <div class="set-group" style="margin-bottom:10px">
    ${setRow(ICONS.lock,'ico-indigo','Kunci Aplikasi',({pin:'PIN',device:'Kunci layar HP'})[lkCfg().mode]||'Mati','cfgLock()')}
    ${setRow(ICONS.shield,'ico-sky','Backup & Sinkron',(bkCfg().lastTs?'Terakhir '+agoStr(bkCfg().lastTs):'Belum pernah')+(bkCfg().pwSet?' · terenkripsi':''),'cfgBackup()')}
  </div>
  <div class="card"><small style="display:block;margin-bottom:8px">Data tersimpan di HP ini, tanpa akun. Ganti HP atau hapus data app = data hilang. Rutin Export JSON.</small>
    <div class="acts" style="grid-template-columns:repeat(2,1fr);margin:0"><button class="ghost" onclick="expJson()">Export JSON</button><button class="ghost" onclick="$('#imp').click()">Import JSON</button><button class="ghost" onclick="expCsv()">Export CSV</button><button class="ghost" onclick="$('#impcsv').click()">Impor Mutasi</button></div>
  </div>`;
}

function render(){
  if(syncRec())save();
  const pn=L('pend').length;
  $('#nav').innerHTML=[['home','Beranda'],['mx','Minggu'],['gl','Tabungan'],['ch','Analisa'],['mr','Lainnya']].map(t=>`<button class="${tab===t[0]?'on':''}" onclick="tab='${t[0]}';render()">${ICONS[t[0]]}<span>${t[1]}</span>${t[0]==='home'&&pn?`<i class="nav-badge">${pn>9?'9+':pn}</i>`:''}</button>`).join('');
  $('#app').innerHTML={home,mx:matrix,gl:goalsTab,ch:chartsTab,mr:more}[tab]();
  const fab=$('#fab');if(fab)fab.hidden=!(tab==='home'||tab==='mx');
  if(tab==='ch')requestAnimationFrame(()=>charts());
  pushSummary();
}

// ----- Ekspor / Impor -----
async function dl(n,t,m){
  if(isNative){
    try{
      const {Filesystem,Share}=Capacitor.Plugins;
      const f=await Filesystem.writeFile({path:n,data:String(t),directory:'CACHE',encoding:'utf8'});
      await Share.share({title:n,url:f.uri,dialogTitle:'Simpan / bagikan '+n});
    }catch(e){
      const msg=String((e&&e.message)||e);
      if(!/cancel/i.test(msg))alert('Gagal mengekspor: '+msg);
    }
    return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()
}
const expJson=()=>dl('sangutracker-'+td()+'.json',JSON.stringify({v:3,recs:Object.values(R)}),'application/json');
$('#imp').onchange=async e=>{
  try{
    const j=JSON.parse(await e.target.files[0].text());
    let n=0;
    (j.recs||[]).forEach(r=>{if(r&&r.id&&r.type&&(!R[r.id]||(r.updatedAt||0)>(R[r.id].updatedAt||0))){R[r.id]=r;n++}});
    save();queueNotif();render();alert('Import selesai: '+n+' catatan.');
  }catch(x){alert('File tidak valid.')}
  e.target.value='';
};
function expCsv(){const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},cfg=getBudgetCfg(),o=[['Jenis','Tanggal','Minggu','Kategori/Keterangan','Wadah/Metode','Jumlah']];
 L('in').forEach(r=>{const u=(r.saveCash||0)+(r.saveSaldo||0);o.push(['Sangu',r.date,r.week,(r.note||'')+(u>0?' (Tabung awal '+u+')':''),wn(r.wCashId)+' '+r.cash+' / '+wn(r.wSaldoId)+' '+r.saldo,r.cash+r.saldo])});
 L('tx').forEach(r=>o.push(['Pengeluaran',r.date,r.week,cn(r.cat)+(r.note?' - '+r.note:''),r.src==='skin'?cfg.pool2Name:wn(r.method),r.amt]));
 L('tf').forEach(r=>o.push(['Tukar',r.date,mon(r.date),wn(r.from)+'->'+wn(r.to)+' admin '+(r.fee||0),'',r.amt]));
 L('biz').forEach(r=>o.push(['Usaha',r.date,r.week,(r.note||'')+(r.cair?' (Cair)':' (Belum cair)'),r.qris?'QRIS':'',r.amt]));
 L('loan').forEach(r=>o.push(['Talangan',r.date,r.week,r.person+(r.paid?' (Lunas)':' (Belum)'),wn(r.walletId),r.amt]));
 L('close').forEach(c=>{const tot=weekSavedTotal(c.week),a=splitSaving(tot);o.push(['Tutup Buku','',c.week,`Total Tabung ${tot} (${cfg.pool2Name} ${a[0]} / ${cfg.pool1Name} ${a[1]})`,'Bonus C'+c.rc+' S'+c.rs,tot])});
 dl('laporan-'+td()+'.csv',o.map(r=>r.map(q).join(',')).join('\n'),'text/csv')}

// ----- Mulai -----
function init(){
  load();seed();
  setSt('Tersimpan di HP');
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  render();
  queueNotif();
  startCapture();
  backupTick();
  dailyInit();
  lockInit();
  rcptLoad();
}
init();

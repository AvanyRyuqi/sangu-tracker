// ===== TAMPILAN: riwayat, tab, grafik, ekspor/impor, init =====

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
  H.sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
  return H.filter(x=>{
    if(histFilter!=='all'&&x.kind!==histFilter)return false;
    if(histWallet!=='all'&&!x.wIds.includes(histWallet))return false;
    if(histSearch&&!(x.title+' '+x.sub).toLowerCase().includes(histSearch.toLowerCase()))return false;
    return true;
  });
}

function renderHistHTML(filtered){
  const kindCls={in:'hist-in',out:'hist-out',tf:'hist-tf',ln:'hist-ln'};
  return filtered.map(x=>`<div class="hist-item ${kindCls[x.kind]||''}">
    <div><strong>${esc(x.title)}</strong><br><small>${x.date} · ${esc(x.sub)}</small></div>
    <div class="hist-actions">
      ${x.editFn?`<button class="icon-btn" onclick="${x.editFn}">Edit</button>`:''}
      <button class="icon-btn" onclick="del('${x.id}')">✕</button>
    </div>
  </div>`).join('')||'<div class="empty-chart">Tidak ada riwayat yang cocok dengan filter saat ini.</div>';
}

function updateHistOnly(){
  const filtered=buildHistItems(wk);
  const cnt=$('#hist-cnt'), box=$('#hist-list');
  if(cnt)cnt.textContent=`Riwayat Minggu Ini (${filtered.length})`;
  if(box)box.innerHTML=renderHistHTML(filtered);
}

// ----- Tab Ringkasan -----
const wnav=(w,n)=>`<div class="row" style="margin:6px 0 10px"><button class="ghost" onclick="mv(-1)">◀</button><b style="font-size:.98rem">${n?'Minggu '+n+' · ':''}${w.slice(8)}/${w.slice(5,7)} – ${addD(w,6).slice(8)}/${addD(w,6).slice(5,7)}</b><button class="ghost" onclick="mv(1)">▶</button></div>`;

function home(){
  const w=wk,D=wkData(w),c=cl(w),cur=w===mon(td());
  const sb=savingsBreakdown(), cfg=getBudgetCfg(), nc=getNotifCfg();
  const modeStr=cfg.saveMode==='pct'?`Auto-potong ${cfg.savePct}% di awal`:(cfg.saveMode==='fixed'?`Auto-potong ${rp(cfg.saveFixed)}/mg`:'Mode manual');

  let streak=0;
  [...weeks()].reverse().forEach((wkItem,idx)=>{if(weekSavedTotal(wkItem)>0&&(idx===streak))streak++});

  let h=heroBanner(
    `Pay Yourself First · ${modeStr}${streak>0?' · 🔥 '+streak+' Mg Streak':''}`,
    'Tabung di Awal, Kendalikan Arus Operasional',
    `Total aset tabungan aktif ${rp(sb.total)} — dilengkapi multi-rekening, penjaga paylater, & buku talangan.`,
    ICONS.shield,'rgba(129,140,248,.22)','rgba(52,211,153,.2)'
  );
  h+=wnav(w,weeks().indexOf(w)+1);

  if(D.upfront>0){
    const [uSk,uRs]=splitSaving(D.upfront);
    h+=`<div class="pyf-strip">
      <div class="pyf-left">
        <div class="pyf-ico">${ICONS.lock}</div>
        <div class="pyf-txt">
          <strong>Tabungan Wajib Minggu Ini: <span class="pos">${rp(D.upfront)}</span></strong>
          <small>${esc(cfg.pool1Name)} ${100-cfg.pool2Pct}% (${rp(uRs)})${cfg.pool2Pct>0?` + ${esc(cfg.pool2Name)} ${cfg.pool2Pct}% (${rp(uSk)})`:''}${D.unsettledUpfront>0?` · <span class="wip">Belum setor fisik: ${rp(D.unsettledUpfront)}</span>`:' · Sudah aman di Brankas ✓'}</small>
        </div>
      </div>
      ${D.unsettledUpfront>0?`<button style="padding:7px 12px;font-size:.78rem" onclick="addTf(null,'setor')">Setor ke Brankas</button>`:`<span class="pill badge-g">Terkunci ✓</span>`}
    </div>`;
  } else if(D.inc>0 && !c){
    h+=`<div class="pyf-strip">
      <div class="pyf-left">
        <div class="pyf-ico" style="color:var(--w)">${ICONS.lock}</div>
        <div class="pyf-txt">
          <strong>Belum ada Tabungan Wajib Awal minggu ini</strong>
          <small>Sangu masuk ${rp(D.inc)} masih 100% di operasional. Kunci sebagian sekarang!</small>
        </div>
      </div>
      <button style="padding:7px 12px;font-size:.8rem" onclick="lockUpfrontNow()">Kunci Sekarang</button>
    </div>`;
  }

  h+=`<div class="grid4">
    <div class="card orn-glow" style="--card-glow:rgba(52,211,153,.18)"><div class="stat-top"><small>Cash Operasional</small><span class="stat-ico ico-mint">${ICONS.cash}</span></div><b>${rp(D.physCash)}</b></div>
    <div class="card orn-glow" style="--card-glow:rgba(56,189,248,.18)"><div class="stat-top"><small>Saldo Operasional</small><span class="stat-ico ico-sky">${ICONS.card}</span></div><b>${rp(D.physSal)}</b></div>
    <div class="card orn-glow" style="--card-glow:rgba(129,140,248,.18)"><div class="stat-top"><small>Sangu Masuk</small><span class="stat-ico ico-indigo">${ICONS.inflow}</span></div><b>${rp(D.inc)}</b></div>
    <div class="card orn-glow" style="--card-glow:rgba(251,113,133,.18)"><div class="stat-top"><small>Pengeluaran</small><span class="stat-ico ico-peach">${ICONS.outflow}</span></div><b>${rp(D.out)}</b></div>
  </div>`;

  const opEntries=Object.entries(D.opBals);
  if(opEntries.length>0){
    h+=`<div class="wallet-strip">
      ${opEntries.map(([id,bal])=>`<div class="w-chip"><i class="w-dot" style="background:${wObj(id).kind==='cash'?'#34d399':'#38bdf8'}"></i><div><small>${esc(wn(id))}</small><strong>${rp(bal)}</strong></div></div>`).join('')}
      <button class="w-chip" style="cursor:pointer;justify-content:center;color:var(--p);font-weight:700;font-size:.8rem" onclick="manageWallets()">+ Rekening</button>
    </div>`;
  }

  if(cur){
    const S=calcDailySafe(w);
    const pctUsed = S.dailyCap > 0 ? Math.min(100, Math.round((S.spentToday / S.dailyCap) * 100)) : (S.spentToday > 0 ? 100 : 0);
    const velFast = S.pctSpentWeek > (S.pctTimeWeek + 18) && S.spentToday > 0;
    const statusBadge = S.overToday > 0
      ? `<span class="pill badge-r">Melewati Pagu +${rp(S.overToday)}</span>`
      : (velFast ? `<span class="pill badge-w">Laju Cepat (${S.pctSpentWeek}%)</span>`
      : (pctUsed >= 80 ? `<span class="pill badge-w">Hampir Batas (${pctUsed}%)</span>` : `<span class="pill badge-g">Aman (${pctUsed}%)</span>`));

    const noteMsg = S.overToday > 0
      ? `Kelebihan <b>${rp(S.overToday)}</b> hari ini diratakan ke sisa hari aktif sehingga estimasi pagu besok stabil di sekitar <b>${rp(S.tomorrowEst)}/hari</b>.`
      : (velFast
          ? `<b>Radar Laju Belanja:</b> Baru hari ke-${S.dayNum} dari ${S.activeDaysTarget} hari aktif (${S.pctTimeWeek}% waktu), tapi <b>${S.pctSpentWeek}%</b> modal operasional sudah terpakai.`
          : `Hari ke-${S.dayNum} (${S.dayName}) · Sisa ${S.remActiveDays} hari aktif menuju target ${S.activeDaysTarget} hari/minggu. Pagu hari ini terkunci stabil hingga malam.`);

    h+=`<div class="card orn-glow" style="--card-glow:rgba(99,102,241,.16)">
      <div class="row" style="margin-top:0">
        <div>
          <small>Pagu Aman Hari Ini (${S.dayName}, Hari ke-${S.dayNum})</small>
          <b class="${S.dailyCap>0?'pos':'neg'}" style="font-size:1.38em">${rp(S.dailyCap)}</b>
        </div>
        <div style="text-align:right">
          ${statusBadge}
          <div style="margin-top:6px"><button class="ghost" style="padding:4px 10px;font-size:.75rem" onclick="cfgBudget()">Atur Strategi</button></div>
        </div>
      </div>
      <div class="bar ${S.overToday>0||velFast?'warn':''}"><i style="width:${pctUsed}%"></i></div>
      <div class="grid3">
        <div class="mini-box"><small>Terpakai Hari Ini</small><strong>${rp(S.spentToday)}</strong></div>
        <div class="mini-box"><small>${S.remToday>=0?'Sisa Jatah Hari Ini':'Kelebihan Hari Ini'}</small><strong class="${S.remToday>=0?'pos':'neg'}">${rp(Math.abs(S.remToday))}</strong></div>
        <div class="mini-box"><small>Penyangga (${S.bufferPct}%)</small><strong>${rp(S.bufferNominal)}</strong></div>
      </div>
      ${(S.resBills>0||S.loanOut>0)?`<div class="row" style="margin-top:8px;flex-wrap:wrap">
        ${S.resBills>0?`<span class="pill badge-r" style="cursor:pointer" onclick="manageBills()">Tagihan Terkunci: ${rp(S.resBills)}</span>`:''}
        ${S.loanOut>0?`<span class="pill badge-w" style="cursor:pointer" onclick="manageLoans()">Talangan Teman: ${rp(S.loanOut)}</span>`:''}
      </div>`:''}
      <div class="hint">${noteMsg}</div>
    </div>`;
  }

  h+=limitsCard(w);

  h+=`<div class="acts"><button onclick="addTx()">+ Pengeluaran</button><button onclick="addIn()">+ Uang Sangu</button><button class="ghost" onclick="addTf()">Tukar Wadah</button><button class="ghost" onclick="closeBk()">Tutup Buku</button></div>`;

  if(cur)h+=tplStrip();

  const openLoans=L('loan').filter(x=>!x.paid).length;
  const openBills=L('bill').filter(x=>!x.paid).length;
  const activeWishes=L('wish').length;
  h+=`<div class="hub-grid">
    <button class="hub-btn" onclick="manageLoans()"><span class="stat-ico ico-amber">${ICONS.users}</span><div><strong>Talangan (${openLoans})</strong><small>Catat patungan & piutang teman</small></div></button>
    <button class="hub-btn" onclick="manageBills()"><span class="stat-ico ico-peach">${ICONS.clock}</span><div><strong>Paylater (${openBills})</strong><small>Kunci tagihan sebelum jatuh tempo</small></div></button>
    <button class="hub-btn" onclick="manageWishes()"><span class="stat-ico ico-violet">${ICONS.sparkle}</span><div><strong>Parkir 72 Jam (${activeWishes})</strong><small>Tahan belanja impulsif</small></div></button>
    <button class="hub-btn" onclick="manageWallets()"><span class="stat-ico ico-sky">${ICONS.wallet}</span><div><strong>Rekening (${activeWallets().length})</strong><small>Atur label akun & brankas</small></div></button>
    <button class="hub-btn" onclick="manageTpl()"><span class="stat-ico ico-mint">${ICONS.zap}</span><div><strong>Template (${L('tpl').length})</strong><small>Catat pengeluaran rutin sekali ketuk</small></div></button>
    <button class="hub-btn" onclick="cfgNotif()"><span class="stat-ico ico-indigo">${ICONS.bell}</span><div><strong>Pengingat (${nc.on?'Aktif':'Mati'})</strong><small>Notifikasi tagihan & tutup buku</small></div></button>
  </div>`;

  if(c){
    const bonus=Math.max(0,(c.rc||0)+(c.rs||0));
    const totalSaved=weekSavedTotal(w);
    const rawTotal=(c.rawRc!==undefined?c.rawRc:c.rc)+(c.rawRs!==undefined?c.rawRs:c.rs);
    const ghost=c.mixed?((rawTotal-D.unsettledUpfront)-D.theo):(bonus-D.theo);
    const a=splitSaving(totalSaved);
    h+=`<div class="card orn-glow" style="--card-glow:rgba(52,211,153,.2)"><span class="card-sparkle">${ICONS.sparkle}</span>
      <b>Sudah Tutup Buku · Total Ditabung: ${rp(totalSaved)}</b>
      <small style="display:block;margin-top:3px">Tabungan Awal: ${rp(D.upfront)} + Bonus Sisa Operasional: ${rp(bonus)}${c.adj<0?' · Koreksi terpakai: '+rp(c.adj):''}</small>
      Selisih (Uang Ghoib): <b style="display:inline;font-size:1em" class="${ghost>0?'pos':ghost<0?'neg':''}">${ghost>0?'+':''}${rp(ghost)}</b><br>
      <small>Total Masuk Brankas → ${esc(cfg.pool1Name)}: ${rp(a[1])}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)}: ${rp(a[0])}`:''}</small>
      <div class="row" style="margin-top:10px"><button class="ghost" onclick="closeBk()">Edit</button><button class="ghost" onclick="undoClose()">Undo</button></div>
    </div>`;
  }

  const filtered=buildHistItems(w);
  h+=`<div class="filter-bar">
    <h4 id="hist-cnt" style="margin:0">Riwayat Minggu Ini (${filtered.length})</h4>
    <div class="filter-pills">
      <button class="fpill ${histFilter==='all'?'on':''}" onclick="histFilter='all';render()">Semua</button>
      <button class="fpill ${histFilter==='in'?'on-in':''}" onclick="histFilter='in';render()">Sangu Masuk</button>
      <button class="fpill ${histFilter==='out'?'on-out':''}" onclick="histFilter='out';render()">Pengeluaran</button>
      <button class="fpill ${histFilter==='tf'?'on-tf':''}" onclick="histFilter='tf';render()">Tukar Wadah</button>
      <button class="fpill ${histFilter==='ln'?'on-ln':''}" onclick="histFilter='ln';render()">Talangan</button>
    </div>
  </div>
  <div class="grid2" style="gap:8px;margin-bottom:8px">
    <input type="text" placeholder="Cari catatan / kategori..." value="${esc(histSearch)}" oninput="histSearch=this.value;updateHistOnly()" style="margin:0;padding:8px 11px;font-size:.83rem">
    <select onchange="histWallet=this.value;updateHistOnly()" style="margin:0;padding:8px 11px;font-size:.83rem">
      <option value="all"${histWallet==='all'?' selected':''}>Semua Wadah / Rekening</option>
      ${wallets().map(wl=>`<option value="${wl.id}"${histWallet===wl.id?' selected':''}>${esc(wl.name)}</option>`).join('')}
    </select>
  </div>
  <div id="hist-list">${renderHistHTML(filtered)}</div>`;

  return h;
}

// ----- Tab Matrix -----
function matrix(){
  const w=wk,tx=L('tx').filter(r=>r.week===w),tf=L('tf').filter(r=>mon(r.date)===w),cfg=getBudgetCfg();
  const rows=cats().filter(c=>!c.arch||tx.some(t=>t.cat===c.id)).map(c=>{const v=Array(7).fill(0);tx.filter(t=>t.cat===c.id).forEach(t=>v[di(t.date)]+=t.amt);return[c.name,v]});
  const fv=Array(7).fill(0);tf.forEach(t=>fv[di(t.date)]+=t.fee||0);if(fv.some(x=>x))rows.push(['Biaya Admin',fv]);
  const tot=Array(7).fill(0);rows.forEach(r=>r[1].forEach((x,i)=>tot[i]+=x));const f=n=>n?Math.round(n).toLocaleString('id-ID'):'–',sm=a=>a.reduce((x,y)=>x+y,0);
  const hero=heroBanner('Matrix Harian & Kategori','Peta Pengeluaran Senin – Minggu','Ke samping menampilkan total per kategori, ke bawah menampilkan total harianmu secara otomatis.',ICONS.cal,'rgba(56,189,248,.22)','rgba(196,181,253,.2)');
  return hero+wnav(w,weeks().indexOf(w)+1)+`<div class="card tw orn-glow" style="--card-glow:rgba(56,189,248,.14)"><table><tr><th>Kategori</th>${DAYS.map((d,i)=>`<th>${d}<br><small>${addD(w,i).slice(8)}</small></th>`).join('')}<th>Total</th></tr>${rows.map(r=>`<tr><td>${esc(r[0])}</td>${r[1].map(x=>`<td>${f(x)}</td>`).join('')}<td><b style="display:inline;font-size:1em">${f(sm(r[1]))}</b></td></tr>`).join('')}<tr><td><b style="display:inline;font-size:1em">Total Harian</b></td>${tot.map(x=>`<td><b style="display:inline;font-size:1em">${f(x)}</b></td>`).join('')}<td><b style="display:inline;font-size:1em;color:var(--p)">${f(sm(tot))}</b></td></tr></table></div><small>Termasuk belanja yang dibayar dari ${esc(cfg.pool2Name)}.</small>`;
}

// ----- Tab Tabungan -----
function goalsTab(){
  const p=pools(),sb=savingsBreakdown(),nonOp=nonOpWalletBals(),cfg=getBudgetCfg();
  const vaultWallets=wallets().filter(w=>w.role==='vault');
  const transitWallets=wallets().filter(w=>w.role==='transit');
  const physVaultTotal=vaultWallets.reduce((a,w)=>a+(nonOp[w.id]||0),0);
  const diffVault=physVaultTotal - sb.total;

  const hero=heroBanner(
    'Brankas Multi-Rekening & Goals',
    'Pisahkan Lokasi Rekening & Tujuan Tabungan',
    `Total aset tabungan virtual: ${rp(sb.total)} · Fisik di rekening Brankas: ${rp(physVaultTotal)}.`,
    ICONS.star,'rgba(52,211,153,.24)','rgba(252,211,77,.2)'
  );

  const syncAlert = vaultWallets.length
    ? `<div class="pyf-strip">
        <div class="pyf-left">
          <div class="pyf-ico">${ICONS.wallet}</div>
          <div class="pyf-txt">
            <strong>Keselarasan Rekening Brankas: ${diffVault===0?'<span class="pos">100% Klop ✓</span>':(diffVault>0?`<span class="pos">Lebih ${rp(diffVault)}</span>`:`<span class="wip">Kurang Setor ${rp(Math.abs(diffVault))}</span>`)}</strong>
            <small>${vaultWallets.map(w=>`${esc(w.name)}: ${rp(nonOp[w.id]||0)}`).join(' · ')}${transitWallets.length?' | Transit: '+transitWallets.map(w=>`${esc(w.name)} ${rp(nonOp[w.id]||0)}`).join(', '):''}</small>
          </div>
        </div>
        <button class="ghost" style="padding:6px 11px;font-size:.78rem" onclick="manageWallets()">Atur Rekening</button>
      </div>`
    : '';

  return hero + syncAlert + `<div class="grid2">
    <div class="card orn-glow" style="--card-glow:rgba(52,211,153,.2)"><div class="stat-top"><small>${esc(cfg.pool1Name)} (${100-cfg.pool2Pct}%)</small><span class="stat-ico ico-mint">${ICONS.cash}</span></div><b>${rp(p.rs)}</b></div>
    <div class="card orn-glow" style="--card-glow:rgba(249,168,212,.24)"><div class="stat-top"><small>${esc(cfg.pool2Name)} (${cfg.pool2Pct}%)</small><span class="stat-ico ico-violet">${ICONS.sparkle}</span></div><b>${rp(p.sk)}</b></div>
  </div>
  <div class="acts" style="grid-template-columns:1fr 1fr">
    <button onclick="newGoal()">+ Goal Baru</button>
    <button class="ghost" onclick="emergencyWithdraw()">Jalur Darurat Resmi</button>
  </div>`+(L('goal').map(g=>{
    const s=saved(g.id),pc=g.target?Math.min(100,Math.max(0,s/g.target*100)):0;
    return`<div class="card orn-glow" style="--card-glow:rgba(129,140,248,.16)">
      <div class="row"><b>${esc(g.name)}</b><span class="pill badge-p">${Math.round(pc)}%</span></div>
      <div class="bar"><i style="width:${pc}%"></i></div>
      <small>${rp(s)} / ${rp(g.target)}</small>
      <div class="row" style="margin-top:10px;flex-wrap:wrap">
        <button onclick="gAdd('${g.id}')">Alokasi</button>
        <button class="ghost" onclick="gUse('${g.id}')">Pakai Belanja</button>
        <button class="ghost" onclick="gRefund('${g.id}')">Kembalikan</button>
        <button class="ghost" onclick="delGoal('${g.id}')">Hapus</button>
      </div>
    </div>`;
  }).join('')||'<div class="empty-chart">Belum ada Goal Tabungan. Buat goal pertamamu agar dana cadangan punya tujuan yang jelas!</div>');
}

// ----- Tab Grafik -----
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

  const hero=heroBanner('Analitik & Visualisasi','Ringkasan Visual Keuanganmu','Pantau proporsi pengeluaran, alokasi tabungan (goals vs biasa), dan pertumbuhan tabungan tiap minggu.',ICONS.pie,'rgba(196,181,253,.24)','rgba(253,164,175,.2)');
  const donutCatHtml=catItems.length
    ?`<div class="donut-layout"><div class="donut-wrap"><canvas id="c3"></canvas><div class="donut-center"><small>Total Belanja</small><strong>${rpShort(catTotal)}</strong></div></div>${buildLegend(catItems,catTotal)}</div>`
    :`<div class="empty-chart">Belum ada data pengeluaran untuk menampilkan komposisi kategori.</div>`;
  const donutSavHtml=sav.items.length
    ?`<div class="donut-layout"><div class="donut-wrap"><canvas id="c4"></canvas><div class="donut-center"><small>Total Tabungan</small><strong>${rpShort(sav.total)}</strong></div></div>${buildLegend(sav.items,sav.total)}</div>`
    :`<div class="empty-chart">Belum ada saldo tabungan. Input <b>+ Uang Sangu</b> atau lakukan <b>Tutup Buku</b> agar komposisi muncul.</div>`;

  return hero+`<div class="charts-grid">
    <div class="card chart-card orn-glow" style="--card-glow:rgba(253,164,175,.2)"><span class="card-sparkle">${ICONS.sparkle}</span><div class="chart-head"><div><h3 class="chart-title">Komposisi Pengeluaran Kategori</h3><p class="chart-sub">Proporsi belanja berdasarkan tiap kategori</p></div><span class="pill badge-p">${catItems.length} pos</span></div>${donutCatHtml}</div>
    <div class="card chart-card orn-glow" style="--card-glow:rgba(94,234,212,.22)"><span class="card-sparkle">${ICONS.sparkle}</span><div class="chart-head"><div><h3 class="chart-title">Komposisi Total Tabungan</h3><p class="chart-sub">Alokasi ke Goals vs ${esc(cfg.pool1Name)} / ${esc(cfg.pool2Name)}</p></div><span class="pill badge-g">${sav.items.length} wadah</span></div>${donutSavHtml}</div>
    <div class="card chart-card orn-glow" style="--card-glow:rgba(129,140,248,.18)"><div class="chart-head"><div><h3 class="chart-title">Sangu vs Pengeluaran vs Total Ditabung</h3><p class="chart-sub">Tabungan wajib awal + bonus sisa tiap minggu</p></div></div><div class="chart-box"><canvas id="c1"></canvas></div></div>
    <div class="card chart-card orn-glow" style="--card-glow:rgba(125,211,252,.2)"><div class="chart-head"><div><h3 class="chart-title">Pertumbuhan Akumulasi Tabungan</h3><p class="chart-sub">Kenaikan kumulatif ${esc(cfg.pool1Name)} & ${esc(cfg.pool2Name)}</p></div></div><div class="chart-box"><canvas id="c2"></canvas></div></div>
  </div>`;
}

function charts(){
  if(typeof Chart==='undefined')return;
  const dark=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;
  const tickCol=dark?'#94a3b8':'#64748b', gridCol=dark?'rgba(148,163,184,.12)':'rgba(100,116,139,.12)', borderCol=dark?'#151d30':'#ffffff';
  const cfg=getBudgetCfg(), W=weeks(),D=W.map(wkData),lb=W.map((w,i)=>'M'+(i+1)),W_SAVED=W.map(weekSavedTotal);
  let sk=0,rs=0; const A=W_SAVED.map(tot=>{const a=splitSaving(tot);sk+=a[0];rs+=a[1];return[rs,sk]});
  const destroy=id=>{if(ch[id]){ch[id].destroy();delete ch[id]}};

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
function more(){
  const cfg=getBudgetCfg(), nc=getNotifCfg();
  const cutDesc=cfg.saveMode==='pct'?`Potong awal ${cfg.savePct}%`:(cfg.saveMode==='fixed'?`Potong awal ${rp(cfg.saveFixed)}/minggu`:'Potong awal nonaktif');
  const hero=heroBanner('Pengaturan & Pusat Kontrol','Sesuaikan Rekening, Pos Tabungan & Pengingat','Tanpa login. Semua data tersimpan otomatis di HP ini. Rutin backup lewat Export JSON.',ICONS.sliders,'rgba(129,140,248,.22)','rgba(253,186,116,.2)');
  return hero+`<div class="card orn-glow" style="--card-glow:rgba(129,140,248,.16)"><b>Data Tersimpan di Perangkat Ini</b><small>Auto-save setiap perubahan, tanpa akun. Ganti HP atau hapus data aplikasi = data hilang, jadi simpan backup (Export JSON) lalu Import di HP baru.</small></div>
  <div class="card"><div class="row"><div><b>Pengingat & Notifikasi</b><small>${nc.on?'Aktif':'Mati'}${isNative?'':' · hanya di aplikasi Android'}</small></div><button class="ghost" onclick="cfgNotif()">Atur</button></div></div>
  <div class="card"><div class="row"><div><b>Template Cepat</b><small>${L('tpl').length} template pengeluaran rutin</small></div><button class="ghost" onclick="manageTpl()">Kelola</button></div></div>
  <div class="card"><div class="row"><div><b>Rekening & Wadah Berlabel</b><small>${activeWallets().length} wadah aktif (Operasional, Brankas, Transit)</small></div><button class="ghost" onclick="manageWallets()">Kelola</button></div></div>
  <div class="card"><div class="row"><div><b>Strategi & Pos Tabungan</b><small>${cutDesc} · ${esc(cfg.pool1Name)} ${100-cfg.pool2Pct}% / ${esc(cfg.pool2Name)} ${cfg.pool2Pct}%</small></div><button class="ghost" onclick="cfgBudget()">Ubah</button></div></div>
  <div class="card"><div class="row"><b>Kategori & Batas Mingguan</b><button onclick="editCat()">+ Tambah</button></div>${cats().map(c=>`<div class="row"><span>${esc(c.name)} ${c.arch?'<small>(arsip)</small>':''}${c.limit>0?`<br><small>Batas ${rp(c.limit)}/minggu</small>`:''}</span><button class="ghost" onclick="editCat('${c.id}')">Edit</button></div>`).join('')}</div>
  <div class="card"><b>Backup & Ekspor</b><div class="acts" style="grid-template-columns:repeat(3,1fr)"><button class="ghost" onclick="expJson()">Export JSON</button><button class="ghost" onclick="$('#imp').click()">Import JSON</button><button class="ghost" onclick="expCsv()">Export CSV</button></div></div>`;
}

function render(){
  $('#nav').innerHTML=[['home','Ringkasan'],['mx','Matrix'],['gl','Tabungan'],['ch','Grafik'],['mr','Lainnya']].map(t=>`<button class="${tab===t[0]?'on':''}" onclick="tab='${t[0]}';render()">${ICONS[t[0]]}<span>${t[1]}</span></button>`).join('');
  $('#app').innerHTML={home,mx:matrix,gl:goalsTab,ch:chartsTab,mr:more}[tab]();
  if(tab==='ch')requestAnimationFrame(()=>charts());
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
}
init();

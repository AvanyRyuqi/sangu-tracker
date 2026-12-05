// ===== DIALOG & FORM =====
function showDlg(){
  const d=$('#dlg');
  const f=d.querySelector('form');
  if(f){
    f.onkeydown=e=>{
      if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){
        e.preventDefault();
        f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}));
      }
    };
  }
  if(!d.open)d.showModal();
  const fi=d.querySelector('input:not([type="hidden"]):not([type="date"]):not([type="time"])');
  if(fi)setTimeout(()=>fi.focus(),0);
}
function ask(t,f,cb){const d=$('#dlg');d.innerHTML=`<form method="dialog"><h3 style="margin-top:0">${esc(t)}</h3>${f.map(x=>`<label>${esc(x.l)}${x.o?`<select name="${x.k}">${x.o.map(o=>{const v=Array.isArray(o)?o[0]:o;return`<option value="${esc(v)}"${v==x.v?' selected':''}>${esc(Array.isArray(o)?o[1]:o)}</option>`}).join('')}</select>`:`<input name="${x.k}" type="${x.t||'text'}" value="${esc(x.v??'')}" ${x.t==='number'?'inputmode="numeric" min="0"':''}>`}</label>`).join('')}<div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div></form>`;
 d.querySelector('form').onsubmit=e=>{if(!e.submitter||e.submitter.value==='ok'){if(cb(Object.fromEntries(new FormData(e.target)))===false)e.preventDefault()}};showDlg()}
function del(id){if(confirm('Hapus data ini?')){const r=R[id];r.del=true;put(r)}}

// ===== Strategi Auto-Tabung =====
function cfgBudget(){
  const cur=getBudgetCfg();
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Strategi Auto-Tabung & Pos Tabungan</h3>
    <label>Mode Potong Tabungan Awal (Pay Yourself First)
      <select name="saveMode" id="cb_mode">
        <option value="pct"${cur.saveMode==='pct'?' selected':''}>Persentase dari Sangu (Disarankan — adaptif saat sangu naik/turun)</option>
        <option value="fixed"${cur.saveMode==='fixed'?' selected':''}>Nominal Pasti per Minggu (Rp tetap tiap minggu)</option>
        <option value="off"${cur.saveMode==='off'?' selected':''}>Nonaktif (hanya menabung dari sisa akhir minggu)</option>
      </select>
    </label>
    <div id="cb_pct_w">
      <label>Persentase Potongan Tabungan Awal
        <select name="savePct">
          <option value="10"${cur.savePct===10?' selected':''}>10% — Ringan (santai & fleksibel)</option>
          <option value="15"${cur.savePct===15?' selected':''}>15% — Seimbang (ideal untuk rutin)</option>
          <option value="20"${cur.savePct===20?' selected':''}>20% — Progresif</option>
          <option value="25"${cur.savePct===25?' selected':''}>25% — Agresif (kebut goal)</option>
          <option value="30"${cur.savePct===30?' selected':''}>30% — Ekstra Ketat</option>
        </select>
      </label>
    </div>
    <div id="cb_fix_w">
      <label>Target Nominal Pasti per Minggu (Rp)
        <input name="saveFixed" type="number" inputmode="numeric" min="0" value="${cur.saveFixed}">
      </label>
      <small>Otomatis dibatasi maks. 50% dari satu kali pemasukan agar tidak mencekik jika sangu sedang kecil.</small>
    </div>
    <label>Target Hari Aktif Pembagian Pagu
      <select name="activeDays">
        <option value="5"${cur.activeDays===5?' selected':''}>5 Hari Aktif (Senin – Jumat, akhir pekan hemat)</option>
        <option value="6"${cur.activeDays===6?' selected':''}>6 Hari Aktif (Senin – Sabtu)</option>
        <option value="7"${cur.activeDays===7?' selected':''}>7 Hari Penuh (Senin – Minggu)</option>
      </select>
    </label>
    <label>Sabuk Penyangga Operasional (Anti-Jomplang)
      <select name="bufferPct">
        <option value="0"${cur.bufferPct===0?' selected':''}>0% — Bagi penuh modal operasional</option>
        <option value="5"${cur.bufferPct===5?' selected':''}>5% — Disarankan (penyangga tipis setelah potong awal)</option>
        <option value="10"${cur.bufferPct===10?' selected':''}>10% — Ekstra aman (serap kejutan bensin/tugas)</option>
        <option value="15"${cur.bufferPct===15?' selected':''}>15% — Ketat (maksimalkan bonus sisa akhir minggu)</option>
      </select>
    </label>
    <hr style="border:0;border-top:1px dashed var(--b);margin:12px 0">
    <small style="font-weight:700;color:var(--t)">Personalisasi 2 Pos Tabungan (Bebas Ubah Nama & Rasio)</small>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Nama Pos Utama<input name="pool1Name" type="text" value="${esc(cur.pool1Name)}" placeholder="Dana Cadangan"></label>
      <label style="margin:4px 0">Nama Pos Khusus<input name="pool2Name" type="text" value="${esc(cur.pool2Name)}" placeholder="Tabungan Skincare / Hobi"></label>
    </div>
    <label>Porsi Pos Khusus (%) — Sisanya otomatis ke Pos Utama
      <select name="pool2Pct">
        <option value="0"${cur.pool2Pct===0?' selected':''}>0% — 100% masuk ke Pos Utama saja</option>
        <option value="10"${cur.pool2Pct===10?' selected':''}>10% Khusus / 90% Utama</option>
        <option value="15"${cur.pool2Pct===15?' selected':''}>15% Khusus / 85% Utama (Default)</option>
        <option value="20"${cur.pool2Pct===20?' selected':''}>20% Khusus / 80% Utama</option>
        <option value="25"${cur.pool2Pct===25?' selected':''}>25% Khusus / 75% Utama</option>
        <option value="30"${cur.pool2Pct===30?' selected':''}>30% Khusus / 70% Utama</option>
        <option value="50"${cur.pool2Pct===50?' selected':''}>50% Khusus / 50% Utama</option>
      </select>
    </label>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan Strategi</button></div>
  </form>`;
  const syncVis=()=>{
    const m=$('#cb_mode').value;
    $('#cb_pct_w').style.display=m==='pct'?'block':'none';
    $('#cb_fix_w').style.display=m==='fixed'?'block':'none';
  };
  $('#cb_mode').onchange=syncVis;syncVis();
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      put({
        id:'cfg_budget',type:'cfg',
        saveMode:o.saveMode||'pct',savePct:Number(o.savePct)||15,saveFixed:nn(o.saveFixed),
        activeDays:Number(o.activeDays)||5,bufferPct:Number(o.bufferPct)||0,
        pool1Name:(o.pool1Name||'Dana Cadangan').trim(),
        pool2Name:(o.pool2Name||'Tabungan Skincare').trim(),
        pool2Pct:Number(o.pool2Pct)
      });
    }
  };
  showDlg();
}

// ===== 1. QUICK-ADD & EDIT TRANSAKSI (dengan penjaga batas kategori) =====
function addTx(editId){
  const ex=editId?R[editId]:null, cfg=getBudgetCfg();
  const opW=activeWallets().filter(w=>w.role==='op');
  const vaultW=activeWallets().filter(w=>w.role==='vault');
  const methodOpts=[
    ...opW.map(w=>[w.id, `${w.name} (${w.kind==='cash'?'Cash':'Operasional'})`]),
    ['skin',`${cfg.pool2Name} (${cfg.pool2Pct}%)`]
  ];
  const curMethod=ex?(ex.src==='skin'?'skin':normW(ex.method)):(opW[0]?.id||'w_saldo');
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">${ex?'Edit Pengeluaran':'Quick-Add Pengeluaran'}</h3>
    <label>Jumlah (Rp)<input id="tx_a" name="amt" type="number" inputmode="numeric" min="0" value="${ex?ex.amt:''}" placeholder="0"></label>
    <label>Kategori<select id="tx_cat" name="cat">${cats().filter(c=>!c.arch||(ex&&ex.cat===c.id)).map(c=>`<option value="${c.id}"${ex&&ex.cat===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    <div class="hint" id="tx_lim" hidden></div>
    <label>Bayar Dari Wadah / Rekening<select id="tx_m" name="method">${methodOpts.map(([v,l])=>`<option value="${v}"${v===curMethod?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <div id="tx_sk_w" style="display:none">
      <label>Ambil Uang Fisik ${esc(cfg.pool2Name)} Dari Rekening
        <select name="payWalletId">${(vaultW.length?vaultW:activeWallets()).map(w=>`<option value="${w.id}"${ex&&normW(ex.payWalletId)===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select>
      </label>
    </div>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Tanggal<input id="tx_d" name="date" type="date" value="${ex?ex.date:td()}"></label>
      <label style="margin:4px 0">Catatan<input name="note" type="text" value="${ex?esc(ex.note||''):''}" placeholder="Opsional"></label>
    </div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">${ex?'Simpan Perubahan':'Simpan'}</button></div>
  </form>`;
  const tog=()=>{ $('#tx_sk_w').style.display=$('#tx_m').value==='skin'?'block':'none'; };
  const limHint=()=>{
    const el=$('#tx_lim');if(!el)return;
    const cat=$('#tx_cat').value, lim=catLimit(cat);
    if(!lim){el.hidden=true;return}
    const sp=catSpent(cat,mon($('#tx_d').value||td()),ex?ex.id:null), a=nn($('#tx_a').value), after=sp+a;
    el.hidden=false;
    el.innerHTML=`Batas ${esc(cn(cat))} minggu ini: <b style="display:inline;font-size:1em">${rp(sp)}</b> / ${rp(lim)}`+(a>0?` · setelah ini <b style="display:inline;font-size:1em" class="${after>lim?'neg':''}">${rp(after)}</b>`:'');
  };
  $('#tx_m').onchange=tog; tog();
  $('#tx_cat').onchange=limHint; $('#tx_d').onchange=limHint; $('#tx_a').oninput=limHint; limHint();
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const a=nn(o.amt); if(!a){e.preventDefault();alert('Jumlah wajib diisi.');return;}
      const availSk=pools().sk + (ex&&ex.src==='skin'?ex.amt:0);
      if(o.method==='skin'&&a>availSk){e.preventDefault();alert(`Saldo ${cfg.pool2Name} tidak cukup.`);return;}
      const lim=catLimit(o.cat);
      if(lim>0){
        const after=catSpent(o.cat,mon(o.date||td()),ex?ex.id:null)+a;
        if(after>lim&&!confirm(`Batas ${cn(o.cat)} minggu ini ${rp(lim)}. Setelah ini jadi ${rp(after)} (lewat ${rp(after-lim)}). Tetap simpan?`)){e.preventDefault();return;}
      }
      put({
        ...(ex||{}),
        type:'tx', week:mon(o.date||td()), date:o.date||td(),
        cat:o.cat, method:o.method, src:o.method==='skin'?'skin':'',
        payWalletId:o.method==='skin'?(o.payWalletId||'w_vault'):'',
        amt:a, note:o.note||''
      });
    }
  };
  showDlg();
}

// ===== 2. UANG SANGU MASUK =====
function addIn(editId){
  const ex=editId?R[editId]:null, cfg=getBudgetCfg();
  const opCash=activeWallets().filter(w=>w.role==='op'&&w.kind==='cash');
  const opDig=activeWallets().filter(w=>w.role==='op'&&w.kind!=='cash');
  const vaultW=activeWallets().filter(w=>w.role==='vault');
  const modeLabel=cfg.saveMode==='pct'?`otomatis ${cfg.savePct}%`:(cfg.saveMode==='fixed'?`target ${rp(cfg.saveFixed)}/mg`:'nonaktif');

  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">${ex?'Edit Pemasukan Sangu':'Uang Sangu Masuk'}</h3>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Wadah Cash
        <select name="wCashId">${(opCash.length?opCash:activeWallets()).map(w=>`<option value="${w.id}"${ex&&normW(ex.wCashId)===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select>
      </label>
      <label style="margin:4px 0">Nominal Cash (Rp)
        <input id="in_c" name="cash" type="number" inputmode="numeric" min="0" value="${ex?ex.cash:''}" placeholder="0">
      </label>
    </div>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Rekening / E-Wallet Saldo
        <select name="wSaldoId">${(opDig.length?opDig:activeWallets()).map(w=>`<option value="${w.id}"${ex&&normW(ex.wSaldoId)===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select>
      </label>
      <label style="margin:4px 0">Nominal Saldo (Rp)
        <input id="in_s" name="saldo" type="number" inputmode="numeric" min="0" value="${ex?ex.saldo:''}" placeholder="0">
      </label>
    </div>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Potong Tabungan Awal (${modeLabel})
        <input id="in_cut" name="cut" type="number" inputmode="numeric" min="0" value="${ex?(ex.saveCash||0)+(ex.saveSaldo||0):0}">
      </label>
      <label style="margin:4px 0">Simpan Fisik Tabungan Ke
        <select id="in_dest" name="saveDestId">
          ${vaultW.map(w=>`<option value="${w.id}"${(!ex||ex.saveDestId===w.id)?' selected':''}>${esc(w.name)}</option>`).join('')}
          <option value="keep"${ex&&ex.saveDestId==='keep'?' selected':''}>Masih campur di dompet/saldo dulu</option>
        </select>
      </label>
    </div>
    <label>Sumber Potongan Tabungan
      <select id="in_pref" name="pref">
        <option value="auto">Otomatis (Saldo dulu, lalu Cash)</option>
        <option value="cash">Prioritaskan Cash</option>
        <option value="none"${ex&&((ex.saveCash||0)+(ex.saveSaldo||0))===0?' selected':''}>Jangan potong dulu (Rp0)</option>
      </select>
    </label>
    <div class="preview-box" id="in_prev"></div>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Tanggal<input id="in_d" name="date" type="date" value="${ex?ex.date:td()}"></label>
      <label style="margin:4px 0">Catatan<input name="note" type="text" value="${ex?esc(ex.note||''):''}" placeholder="Sangu mingguan"></label>
    </div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan & Kunci Tabungan</button></div>
  </form>`;

  let manualCut=!!ex;
  const recalc=()=>{
    const c=nn($('#in_c').value), s=nn($('#in_s').value), gross=c+s;
    const wKey=mon($('#in_d').value||td()), pref=$('#in_pref').value;
    if(pref==='none') $('#in_cut').value=0;
    else if(!manualCut) $('#in_cut').value=suggestUpfront(c,s,wKey);
    const reqCut=pref==='none'?0:nn($('#in_cut').value);
    const [sc,ss]=distributeCut(reqCut,c,s,pref);
    const cutTotal=sc+ss, opTotal=gross-cutTotal;
    const [sk,rs]=splitSaving(cutTotal);
    $('#in_prev').innerHTML=`
      <div class="preview-row"><span>Total Sangu Masuk</span><span>${rp(gross)}</span></div>
      <div class="preview-row"><span class="pos">Langsung Masuk Tabungan Awal</span><span class="pos">- ${rp(cutTotal)}</span></div>
      ${cutTotal>0?`<small style="display:block;margin-bottom:4px">↳ ${esc(cfg.pool1Name)} ${100-cfg.pool2Pct}%: ${rp(rs)}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)} ${cfg.pool2Pct}%: ${rp(sk)}`:''}</small>`:''}
      <div class="preview-row hi"><span>Modal Operasional (Basis Pagu)</span><span style="color:var(--p)">${rp(opTotal)}</span></div>
    `;
  };
  $('#in_c').oninput=recalc; $('#in_s').oninput=recalc; $('#in_d').onchange=recalc;
  $('#in_pref').onchange=()=>{if($('#in_pref').value!=='none')manualCut=false;recalc()};
  $('#in_cut').oninput=()=>{manualCut=true;if($('#in_pref').value==='none')$('#in_pref').value='auto';recalc()};
  recalc();

  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const c=nn(o.cash), s=nn(o.saldo);
      if(!c&&!s){e.preventDefault();alert('Isi minimal salah satu (Cash atau Saldo).');return;}
      const pref=o.pref||'auto', reqCut=pref==='none'?0:nn(o.cut);
      const [sc,ss]=distributeCut(reqCut,c,s,pref);
      put({
        ...(ex||{}),
        type:'in', week:mon(o.date||td()), date:o.date||td(),
        wCashId:o.wCashId||'w_cash', cash:c,
        wSaldoId:o.wSaldoId||'w_saldo', saldo:s,
        saveCash:sc, saveSaldo:ss, saveDestId:o.saveDestId||'w_vault',
        note:o.note||''
      });
    }
  };
  showDlg();
}

function lockUpfrontNow(){
  const w=wk, D=wkData(w), cfg=getBudgetCfg();
  const availCash=Math.max(0,D.physCash), availSal=Math.max(0,D.physSal), availTotal=availCash+availSal;
  if(availTotal<=0)return alert('Sisa operasional minggu ini sudah Rp0.');
  const vaultW=activeWallets().filter(wl=>wl.role==='vault');
  const sug=Math.min(availTotal, suggestUpfront(D.inc,0,w)||Math.round(D.inc*0.15));
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Kunci Tabungan Awal Minggu Ini</h3>
    <p class="m" style="margin:0 0 8px;font-size:.83rem">Sisihkan dari sisa operasional (${rp(availTotal)}) agar langsung terkunci di tabungan.</p>
    <label>Nominal Dikunci (Rp)<input id="lk_a" name="amt" type="number" inputmode="numeric" min="0" max="${availTotal}" value="${sug}"></label>
    <label>Simpan Fisik Ke Rekening
      <select name="saveDestId">
        ${vaultW.map(wl=>`<option value="${wl.id}">${esc(wl.name)}</option>`).join('')}
        <option value="keep">Masih campur di dompet/saldo</option>
      </select>
    </label>
    <label>Sumber Potongan<select id="lk_p" name="pref"><option value="auto">Otomatis (Saldo dulu, lalu Cash)</option><option value="cash">Prioritaskan Cash</option></select></label>
    <div class="preview-box" id="lk_prev"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Kunci Sekarang</button></div>
  </form>`;
  const upd=()=>{
    const [sc,ss]=distributeCut(nn($('#lk_a').value),availCash,availSal,$('#lk_p').value);
    const t=sc+ss,[sk,rs]=splitSaving(t);
    $('#lk_prev').innerHTML=`<div class="preview-row"><span>Masuk Tabungan Wajib</span><span class="pos">${rp(t)}</span></div><small>↳ ${esc(cfg.pool1Name)}: ${rp(rs)}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)}: ${rp(sk)}`:''}</small>`;
  };
  $('#lk_a').oninput=upd; $('#lk_p').onchange=upd; upd();
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const [sc,ss]=distributeCut(nn(o.amt),availCash,availSal,o.pref||'auto');
      if((sc+ss)<=0){e.preventDefault();alert('Nominal harus > Rp0.');return;}
      put({type:'in',week:w,date:td(),wCashId:'w_cash',cash:0,wSaldoId:'w_saldo',saldo:0,saveCash:sc,saveSaldo:ss,saveDestId:o.saveDestId||'w_vault',note:'Kunci Tabungan Awal'});
    }
  };
  showDlg();
}

function addTf(editId,presetKind){
  const ex=editId?R[editId]:null, allW=activeWallets();
  const defFrom=ex?normW(ex.from):(allW[0]?.id||'w_cash');
  const defTo=ex?normW(ex.to):(presetKind==='setor'?(allW.find(w=>w.role==='vault')?.id||allW[1]?.id):(allW[1]?.id||'w_saldo'));
  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">${ex?'Edit Tukar / Transfer':'Tukar / Transfer Antar Wadah'}</h3>
    <label>Dari Wadah / Rekening<select name="from">${allW.map(w=>`<option value="${w.id}"${w.id===defFrom?' selected':''}>${esc(w.name)} (${ROLE_LABEL[w.role]})</option>`).join('')}</select></label>
    <label>Ke Wadah / Rekening<select name="to">${allW.map(w=>`<option value="${w.id}"${w.id===defTo?' selected':''}>${esc(w.name)} (${ROLE_LABEL[w.role]})</option>`).join('')}</select></label>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Jumlah Diterima (Rp)<input name="amt" type="number" inputmode="numeric" min="0" value="${ex?ex.amt:''}"></label>
      <label style="margin:4px 0">Biaya Admin (Rp)<input name="fee" type="number" inputmode="numeric" min="0" value="${ex?(ex.fee||0):0}"></label>
    </div>
    <label>Jenis Transfer
      <select name="tfKind">
        <option value="normal"${(!ex&&presetKind!=='setor')||(ex&&ex.tfKind!=='setor')?' selected':''}>Tukar Wadah Biasa (Cash ↔ Saldo / Antar Akun)</option>
        <option value="setor"${presetKind==='setor'||(ex&&ex.tfKind==='setor')?' selected':''}>Setor Fisik Tabungan Wajib ke Rekening Brankas</option>
      </select>
    </label>
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Tanggal<input name="date" type="date" value="${ex?ex.date:td()}"></label>
      <label style="margin:4px 0">Catatan<input name="note" type="text" value="${ex?esc(ex.note||''):''}" placeholder="Opsional"></label>
    </div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Simpan</button></div>
  </form>`;
  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const a=nn(o.amt); if(!a){e.preventDefault();alert('Jumlah wajib diisi.');return;}
      if(o.from===o.to){e.preventDefault();alert('Wadah asal dan tujuan tidak boleh sama.');return;}
      put({...(ex||{}),type:'tf',date:o.date||td(),from:o.from,to:o.to,amt:a,fee:nn(o.fee),tfKind:o.tfKind||'normal',note:o.note||''});
    }
  };
  showDlg();
}

function closeBk(){
  const w=wk, D=wkData(w), c=cl(w), cfg=getBudgetCfg();
  const vaultW=activeWallets().filter(wl=>wl.role==='vault');
  const initRc=c?(c.rawRc!==undefined?c.rawRc:c.rc):'';
  const initRs=c?(c.rawRs!==undefined?c.rawRs:c.rs):'';
  const initMix=c&&c.mixed?'mix':'sep';

  const d=$('#dlg');
  d.innerHTML=`<form method="dialog">
    <h3 style="margin-top:0">Tutup Buku Minggu Ini</h3>
    <div class="preview-box" style="margin-top:0">
      <div class="preview-row"><span>Tabungan Wajib Awal (Terkunci)</span><span class="pos">${rp(D.upfront)}</span></div>
      <div class="preview-row"><span>Sisa Operasional (Sistem)</span><span>${rp(D.theo)}</span></div>
    </div>
    ${D.unsettledUpfront>0?`<label>Status Tabungan Awal Belum Disetor (${rp(D.unsettledUpfront)})
      <select id="cl_mix" name="mix">
        <option value="sep"${initMix==='sep'?' selected':''}>Sudah dipisah / tidak ikut dihitung di bawah</option>
        <option value="mix"${initMix==='mix'?' selected':''}>Masih campur di dompet/saldo yang saya hitung di bawah</option>
      </select>
    </label>`:`<input type="hidden" id="cl_mix" name="mix" value="sep">`}
    <div class="grid2" style="gap:10px">
      <label style="margin:4px 0">Sisa Cash Real<input id="cl_c" name="rc" type="number" inputmode="numeric" min="0" value="${initRc}" placeholder="0"></label>
      <label style="margin:4px 0">Sisa Saldo Real<input id="cl_s" name="rs" type="number" inputmode="numeric" min="0" value="${initRs}" placeholder="0"></label>
    </div>
    <label>Simpan Bonus Sisa ke Rekening Brankas
      <select name="destWalletId">
        ${vaultW.map(wl=>`<option value="${wl.id}"${c&&normW(c.destWalletId)===wl.id?' selected':''}>${esc(wl.name)}</option>`).join('')}
        <option value="keep"${c&&c.destWalletId==='keep'?' selected':''}>Belum dipindah ke rekening brankas</option>
      </select>
    </label>
    <div class="preview-box" id="cl_prev"></div>
    <div class="row" style="margin-top:14px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="submit" value="ok">Konfirmasi Tutup Buku</button></div>
  </form>`;

  const calcClose=(rcIn,rsIn,isMix)=>{
    if(isMix && D.unsettledUpfront>0){
      const totalAll=rcIn+rsIn;
      const shortfall=Math.min(0, totalAll - D.unsettledUpfront);
      const bonus=Math.max(0, totalAll - D.unsettledUpfront);
      const ratio=totalAll>0?(bonus/totalAll):0;
      const rcOp=Math.round(rcIn*ratio), rsOp=bonus-rcOp;
      const ghost=(totalAll - D.unsettledUpfront) - D.theo;
      return{rcOp,rsOp,shortfall,ghost,bonus,totalSaved:Math.max(0,D.upfront+bonus+shortfall)};
    }
    const ghost=(rcIn+rsIn)-D.theo, bonus=rcIn+rsIn;
    return{rcOp:rcIn,rsOp:rsIn,shortfall:0,ghost,bonus,totalSaved:D.upfront+bonus};
  };

  const upd=()=>{
    const rcIn=nn($('#cl_c').value), rsIn=nn($('#cl_s').value), isMix=$('#cl_mix').value==='mix';
    const r=calcClose(rcIn,rsIn,isMix);
    const [sk,rs]=splitSaving(r.totalSaved);
    $('#cl_prev').innerHTML=`
      <div class="preview-row"><span>Selisih / Uang Ghoib</span><span class="${r.ghost>0?'pos':r.ghost<0?'neg':''}">${r.ghost>0?'+':''}${rp(r.ghost)}</span></div>
      <div class="preview-row"><span>Bonus Sisa Operasional</span><span class="pos">+ ${rp(r.bonus)}</span></div>
      ${r.shortfall<0?`<div class="preview-row"><span class="neg">Terpakai dari Tabungan Awal</span><span class="neg">${rp(r.shortfall)}</span></div>`:''}
      <div class="preview-row hi"><span>Total Tertabung Minggu Ini</span><span class="pos">${rp(r.totalSaved)}</span></div>
      <small>↳ ${esc(cfg.pool1Name)} ${100-cfg.pool2Pct}%: ${rp(rs)}${cfg.pool2Pct>0?` · ${esc(cfg.pool2Name)} ${cfg.pool2Pct}%: ${rp(sk)}`:''}</small>
    `;
  };
  $('#cl_c').oninput=upd; $('#cl_s').oninput=upd;
  if($('#cl_mix'))$('#cl_mix').onchange=upd;
  upd();

  d.querySelector('form').onsubmit=e=>{
    if(!e.submitter||e.submitter.value==='ok'){
      const o=Object.fromEntries(new FormData(e.target));
      const rcIn=nn(o.rc), rsIn=nn(o.rs), isMix=o.mix==='mix';
      const r=calcClose(rcIn,rsIn,isMix);
      put({id:'close_'+w,type:'close',week:w,rc:r.rcOp,rs:r.rsOp,rawRc:rcIn,rawRs:rsIn,mixed:isMix,adj:r.shortfall,destWalletId:o.destWalletId||'w_vault'});
    }
  };
  showDlg();
}
function undoClose(){if(confirm('Batalkan tutup buku minggu ini? Bonus sisa akhir minggu akan dihapus (tabungan wajib awal tetap tersimpan).')){const c=cl(wk);c.del=true;put(c)}}

// ===== Goals =====
function newGoal(){ask('Goal Baru',[{k:'name',l:'Nama goal'},{k:'target',l:'Target (Rp)',t:'number'}],o=>{if(!o.name.trim()){alert('Nama goal wajib diisi.');return false;}put({type:'goal',name:o.name.trim(),target:nn(o.target)})})}
function gAdd(id){
  const cfg=getBudgetCfg();
  ask('Alokasikan ke Goal',[
    {k:'pool',l:'Ambil dari',o:[['reserve',`${cfg.pool1Name} (${100-cfg.pool2Pct}%)`],['skin',`${cfg.pool2Name} (${cfg.pool2Pct}%)`]]},
    {k:'amt',l:'Jumlah (Rp)',t:'number'}
  ],o=>{const a=nn(o.amt),p=pools();if(!a||a>(o.pool==='skin'?p.sk:p.rs)){alert('Jumlah tidak valid / saldo tidak cukup.');return false;}put({type:'gtx',goal:id,pool:o.pool,amt:a,date:td()})});
}
function gUse(id){
  const vaultW=activeWallets().filter(w=>w.role==='vault');
  ask('Tarik / Pakai Dana Goal (Belanja)',[
    {k:'amt',l:'Jumlah Dipakai (Rp)',t:'number'},
    {k:'payWalletId',l:'Potong dari Rekening Fisik',o:(vaultW.length?vaultW:activeWallets()).map(w=>[w.id,w.name])},
    {k:'note',l:'Untuk pembelian apa'}
  ],o=>{
    const a=nn(o.amt); if(!a||a>saved(id)){alert('Jumlah tidak valid atau melebihi saldo goal.');return false;}
    put({type:'gtx',goal:id,pool:'out',amt:-a,payWalletId:o.payWalletId||'w_vault',date:td(),note:o.note||''});
  });
}
function gRefund(id){
  const cur=saved(id), cfg=getBudgetCfg();
  if(cur<=0)return alert('Saldo goal ini masih Rp0.');
  ask(`Kembalikan Dana Goal ke Brankas (Maks: ${rp(cur)})`,[
    {k:'amt',l:'Jumlah Dikembalikan (Rp)',t:'number',v:cur},
    {k:'toPool',l:'Kembalikan ke Pos Tabungan',o:[['reserve',`${cfg.pool1Name} (${100-cfg.pool2Pct}%)`],['skin',`${cfg.pool2Name} (${cfg.pool2Pct}%)`]]},
    {k:'note',l:'Alasan (opsional)'}
  ],o=>{
    const a=nn(o.amt);
    if(!a||a>cur){alert('Jumlah tidak valid atau melebihi saldo goal.');return false;}
    put({type:'gtx',goal:id,pool:o.toPool||'reserve',amt:-a,date:td(),note:'Refund: '+(o.note||'Kembalikan ke brankas')});
  });
}
function delGoal(id){if(saved(id)>0)return alert('Kembalikan atau tarik dulu seluruh dana goal sebelum menghapus.');del(id)}

// ===== Rekening / Wadah =====
function manageWallets(){
  const wl=wallets(), d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Kelola Rekening & Wadah</h3><button style="padding:7px 12px;font-size:.82rem" onclick="editWallet()">+ Tambah</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Pisahkan peran akun agar operasional harian tidak bercampur dengan brankas tabungan.</p>
    ${wl.map(w=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(w.name)}</strong> ${w.arch?'<small>(arsip)</small>':''}<br>
        <span class="pill" style="margin-top:4px;font-size:.7rem;border-color:${ROLE_COLOR[w.role]};color:${ROLE_COLOR[w.role]}">${ROLE_LABEL[w.role]}</span>
        ${w.role!=='op'&&w.initBal?`<small style="margin-left:6px">Saldo awal: ${rp(w.initBal)}</small>`:''}
      </div>
      <button class="ghost" style="padding:6px 10px;font-size:.8rem" onclick="editWallet('${w.id}')">Edit</button>
    </div>`).join('')}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function editWallet(id){
  const w=id?R[id]:null;
  ask(w?'Edit Wadah / Rekening':'Tambah Wadah / Rekening',[
    {k:'name',l:'Nama Wadah (misal: SeaBank, GoPay, DANA, Dompet)',v:w?w.name:''},
    {k:'role',l:'Label Peran Akun',o:[['op','Operasional (Transaksi harian & basis pagu)'],['vault','Brankas Tabungan (Terkunci untuk Tabungan & Goals)'],['transit','Transit / Parkir (Saldo terpisah, tidak masuk pagu harian)']],v:w?w.role:'op'},
    {k:'kind',l:'Jenis Fisik',o:[['digital','Saldo Digital (Bank / E-Wallet)'],['cash','Uang Tunai (Cash)']],v:w?w.kind:'digital'},
    {k:'initBal',l:'Saldo Awal Fisik (Rp — khusus Brankas/Transit)',t:'number',v:w?(w.initBal||0):0},
    {k:'arch',l:'Status',o:[['0','Aktif'],['1','Arsip']],v:w&&w.arch?'1':'0'}
  ],o=>{if(!o.name.trim()){alert('Nama wadah wajib diisi.');return false;}put({...(w||{type:'wallet'}),id:w?id:'w_'+Date.now().toString(36),name:o.name,role:o.role||'op',kind:o.kind||'digital',initBal:nn(o.initBal),arch:o.arch==='1'})});
}

// ===== Talangan (kini bisa di-edit) =====
function manageLoans(){
  const items=L('loan').sort((a,b)=>(a.paid===b.paid?b.date.localeCompare(a.date):(a.paid?1:-1)));
  const openTot=items.filter(x=>!x.paid).reduce((a,x)=>a+x.amt,0);
  const d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Buku Talangan & Patungan</h3><button style="padding:7px 12px;font-size:.82rem" onclick="addLoan()">+ Talangan</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Total belum diganti teman: <b style="display:inline;color:var(--w)">${rp(openTot)}</b>.</p>
    ${items.map(x=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(x.person)} · ${rp(x.amt)}</strong> ${x.paid?'<span class="pill badge-g">Lunas</span>':'<span class="pill badge-w">Belum Diganti</span>'}<br><small>${x.date} · dari ${esc(wn(x.walletId))}${x.note?' · '+esc(x.note):''}</small></div>
      <div class="hist-actions">${!x.paid?`<button style="padding:6px 10px;font-size:.78rem" onclick="settleLoan('${x.id}')">Lunas</button>`:''}<button class="icon-btn" onclick="addLoan('${x.id}')">Edit</button><button class="icon-btn" onclick="del('${x.id}')">✕</button></div>
    </div>`).join('')||'<div class="empty-chart">Belum ada catatan talangan teman.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function addLoan(editId){
  const ex=editId?R[editId]:null;
  const opW=activeWallets().filter(w=>w.role==='op');
  ask(ex?'Edit Talangan / Patungan':'Catat Talangan / Patungan',[
    {k:'person',l:'Nama Teman / Keterangan Patungan',v:ex?ex.person:''},
    {k:'amt',l:'Jumlah Ditalangi (Rp)',t:'number',v:ex?ex.amt:''},
    {k:'walletId',l:'Keluar Dari Wadah',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name]),v:ex?normW(ex.walletId):undefined},
    {k:'date',l:'Tanggal',t:'date',v:ex?ex.date:td()},
    {k:'note',l:'Catatan (misal: Makan siang / Print)',v:ex?(ex.note||''):''}
  ],o=>{
    const a=nn(o.amt);
    if(!o.person.trim()||!a){alert('Nama dan jumlah wajib diisi.');return false;}
    const dt=o.date||td();
    put({...(ex||{}),type:'loan',week:mon(dt),date:dt,person:o.person.trim(),amt:a,walletId:o.walletId||'w_saldo',paid:ex?!!ex.paid:false,note:o.note||''});
  });
}

function settleLoan(id){
  const ln=R[id];if(!ln)return;
  const opW=activeWallets().filter(w=>w.role==='op');
  ask(`Pelunasan dari ${ln.person} (${rp(ln.amt)})`,[{k:'paidWalletId',l:'Uang Masuk Kembali Ke Wadah',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name]),v:normW(ln.walletId)}],o=>{put({...ln,paid:true,paidDate:td(),paidWalletId:o.paidWalletId||normW(ln.walletId)})});
}

// ===== Paylater & Tagihan =====
function manageBills(){
  const items=L('bill').sort((a,b)=>(a.paid===b.paid?a.dueDate.localeCompare(b.dueDate):(a.paid?1:-1)));
  const d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Penjaga Paylater & Tagihan</h3><button style="padding:7px 12px;font-size:.82rem" onclick="addBill()">+ Tagihan</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Tagihan minggu ini otomatis mengunci dana operasional sebelum jatuh tempo.</p>
    ${items.map(b=>`<div class="card row" style="padding:11px 13px;margin:7px 0">
      <div><strong>${esc(b.name)} · ${rp(b.amt)}</strong> ${b.paid?'<span class="pill badge-g">Terbayar</span>':'<span class="pill badge-r">Jatuh Tempo '+b.dueDate+'</span>'}<br><small>Minggu ${b.week}</small></div>
      <div class="hist-actions">${!b.paid?`<button style="padding:6px 10px;font-size:.78rem" onclick="payBill('${b.id}')">Bayar</button>`:''}<button class="icon-btn" onclick="del('${b.id}')">✕</button></div>
    </div>`).join('')||'<div class="empty-chart">Belum ada jadwal tagihan Paylater / rutin.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function addBill(){
  ask('Tambah Tagihan / Cicilan Paylater',[
    {k:'name',l:'Nama Tagihan (misal: SPayLater / Kos / Kuota)'},
    {k:'amt',l:'Nominal (Rp)',t:'number'},
    {k:'dueDate',l:'Tanggal Jatuh Tempo',t:'date',v:td()}
  ],o=>{const a=nn(o.amt);if(!o.name.trim()||!a){alert('Nama dan nominal wajib diisi.');return false;}const dd=o.dueDate||td();put({type:'bill',week:mon(dd),dueDate:dd,name:o.name,amt:a,paid:false})});
}

function payBill(id){
  const b=R[id];if(!b)return;
  const opW=activeWallets().filter(w=>w.role==='op');
  ask(`Bayar Tagihan: ${b.name} (${rp(b.amt)})`,[{k:'method',l:'Bayar Dari Wadah',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name])},{k:'date',l:'Tanggal Bayar',t:'date',v:td()}],o=>{const dt=o.date||td();put({...b,paid:true,paidDate:dt});put({type:'tx',week:mon(dt),date:dt,cat:'c_pay',method:o.method||'w_saldo',src:'',amt:b.amt,note:'Tagihan: '+b.name})});
}

// ===== Parkir Keinginan 72 Jam =====
function manageWishes(){
  const items=L('wish').sort((a,b)=>b.createdAt-a.createdAt), cfg=getBudgetCfg();
  const wkSaveRef=Math.max(15000, weekSavedTotal(wk)||Math.round(wkData(wk).inc*(cfg.savePct/100))||45000);
  const d=$('#dlg');
  d.innerHTML=`<div>
    <div class="row" style="margin-top:0"><h3 style="margin:0">Parkir Keinginan (72 Jam)</h3><button style="padding:7px 12px;font-size:.82rem" onclick="addWish()">+ Parkir Barang</button></div>
    <p class="m" style="font-size:.8rem;margin:6px 0 10px">Tahan belanja impulsif selama 72 jam.</p>
    ${items.map(w=>{
      const hrsLeft=Math.max(0,Math.ceil((w.unlockAt-Date.now())/3600000));
      const eqWeeks=(w.amt/wkSaveRef).toFixed(1).replace(/\.0$/,'');
      return `<div class="card" style="padding:12px 14px;margin:8px 0">
        <div class="row" style="margin:0"><strong>${esc(w.name)} · ${rp(w.amt)}</strong>${hrsLeft>0?`<span class="pill badge-w">Tunggu ${hrsLeft} jam lagi</span>`:`<span class="pill badge-g">Siap Diputuskan</span>`}</div>
        <small style="display:block;margin-top:4px">Setara <b>${eqWeeks} minggu</b> tabunganmu${w.note?' · '+esc(w.note):''}</small>
        <div class="row" style="margin-top:8px"><button class="ghost" style="padding:5px 10px;font-size:.78rem" onclick="del('${w.id}')">Batal Beli (Menang!)</button>${hrsLeft===0?`<button style="padding:5px 10px;font-size:.78rem" onclick="buyWish('${w.id}')">Beli Sekarang</button>`:''}</div>
      </div>`;
    }).join('')||'<div class="empty-chart">Belum ada barang di parkir keinginan.</div>'}
    <div class="row" style="margin-top:14px"><button class="ghost" style="width:100%" onclick="$('#dlg').close()">Tutup</button></div>
  </div>`;
  showDlg();
}

function addWish(){ask('Parkir Keinginan (Tahan 72 Jam)',[{k:'name',l:'Nama Barang / Keinginan'},{k:'amt',l:'Perkiraan Harga (Rp)',t:'number'},{k:'note',l:'Alasan ingin beli'}],o=>{const a=nn(o.amt);if(!o.name.trim()||!a){alert('Nama dan harga wajib diisi.');return false;}put({type:'wish',name:o.name,amt:a,note:o.note||'',createdAt:Date.now(),unlockAt:Date.now()+72*3600000})})}
function buyWish(id){const w=R[id];if(!w)return;put({...w,del:true});addTx()}

// ===== Jalur Darurat =====
function emergencyWithdraw(){
  const p=pools(), cfg=getBudgetCfg();
  const vaultW=activeWallets().filter(w=>w.role==='vault');
  const opW=activeWallets().filter(w=>w.role==='op');
  ask(`Jalur Darurat Resmi`,[
    {k:'pool',l:'Ambil Dari Pos Virtual',o:[['reserve',`${cfg.pool1Name} (${rp(p.rs)})`],['skin',`${cfg.pool2Name} (${rp(p.sk)})`]]},
    {k:'amt',l:'Nominal Darurat (Rp)',t:'number'},
    {k:'fromWalletId',l:'Keluar Dari Rekening Fisik',o:(vaultW.length?vaultW:activeWallets()).map(w=>[w.id,w.name])},
    {k:'toMode',l:'Tujuan Penggunaan',o:[['op','Suntik ke Operasional Minggu Ini'],['direct','Langsung Bayar Kebutuhan Darurat']]},
    {k:'toWalletId',l:'Jika Suntik Operasional, Masuk ke Wadah',o:(opW.length?opW:activeWallets()).map(w=>[w.id,w.name])},
    {k:'reason',l:'Alasan Darurat (Wajib diisi)'}
  ],o=>{
    const a=nn(o.amt), maxP=o.pool==='skin'?p.sk:p.rs;
    if(!a||a>maxP){alert('Nominal melebihi saldo tabungan tersedia.');return false;}
    if(!o.reason.trim()){alert('Tulis alasan darurat agar tetap akuntabel.');return false;}
    put({type:'emg',week:wk,date:td(),pool:o.pool||'reserve',amt:a,fromWalletId:o.fromWalletId||'w_vault',toMode:o.toMode||'op',toWalletId:o.toWalletId||'w_saldo',reason:o.reason.trim()});
  });
}

// ===== Kategori (dengan batas per minggu) =====
function editCat(id){
  const c=id?R[id]:null;
  ask('Kategori',[
    {k:'name',l:'Nama',v:c?c.name:''},
    {k:'limit',l:'Batas pengeluaran per minggu (Rp) — 0 = tanpa batas',t:'number',v:c?(c.limit||0):0},
    {k:'arch',l:'Status',o:[['0','Aktif'],['1','Arsip']],v:c&&c.arch?'1':'0'}
  ],o=>{
    if(!o.name.trim()){alert('Nama kategori wajib diisi.');return false;}
    put({...(c||{type:'cat'}),id:c?id:'cat_'+Date.now().toString(36),name:o.name.trim(),limit:nn(o.limit),arch:o.arch==='1'});
  });
}
const mv=n=>{const w=addD(wk,7*n);if(w<=mon(td())){wk=w;render()}};

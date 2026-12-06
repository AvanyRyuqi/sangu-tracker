// ===== IMPOR MUTASI (CSV dari app / internet banking) =====
// Mengisi data lama atau transaksi yang terlewat notifikasi. Format kolom dikenali otomatis
// (Tanggal, Keterangan, Debit/Kredit atau Jumlah dengan DB/CR). Diproses di HP.

const MONTHS={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,agt:8,aug:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12};

function csvParse(text){
  text=String(text||'').replace(/^\uFEFF/,'');
  const head=text.split(/\r?\n/).slice(0,15).join('\n');
  const cnt=ch=>head.split(ch).length-1;
  const delim=[',',';','\t'].map(d=>[d,cnt(d)]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){
      if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}
      else cell+=c;
    }else if(c==='"')q=true;
    else if(c===delim){row.push(cell);cell=''}
    else if(c==='\n'||c==='\r'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(cell);cell='';
      if(row.some(x=>String(x).trim()!==''))rows.push(row);
      row=[];
    }else cell+=c;
  }
  row.push(cell);
  if(row.some(x=>String(x).trim()!==''))rows.push(row);
  return rows;
}

function parseNum(s){
  if(s==null)return 0;
  let t=String(s).replace(/rp|idr|db|cr|\s/gi,'').replace(/[()+\-]/g,'');
  if(!/[0-9]/.test(t))return 0;
  t=t.replace(/[^0-9.,]/g,'');
  const lc=t.lastIndexOf(','), ld=t.lastIndexOf('.');
  if(lc>=0&&ld>=0){
    const dec=lc>ld?',':'.', th=dec===','?'.':',';
    t=t.split(th).join('').replace(dec,'.');
  }else if(lc>=0||ld>=0){
    const sep=lc>=0?',':'.', parts=t.split(sep);
    if(parts.length>2||parts[1].length===3)t=parts.join('');
    else t=parts[0]+'.'+parts[1];
  }
  return Math.round(Number(t))||0;
}

function parseDateID(s){
  s=String(s||'').trim().replace(/\s+\d{1,2}[:.]\d{2}.*$/,'').replace(/^'/,'');
  const now=new Date(), fix=(y,m,d)=>{
    if(y<100)y+=2000;
    if(m<1||m>12||d<1||d>31)return null;
    return y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  };
  let m=s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if(m)return fix(+m[1],+m[2],+m[3]);
  m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
  if(m)return fix(+m[3],+m[2],+m[1]);
  m=s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\.?,?\s+(\d{2,4})/);
  if(m&&MONTHS[m[2].slice(0,3).toLowerCase()])return fix(+m[3],MONTHS[m[2].slice(0,3).toLowerCase()],+m[1]);
  m=s.match(/^(\d{1,2})[-\/](\d{1,2})$/);   // tanpa tahun (mis. BCA): pakai tahun ini, atau tahun lalu kalau jadi di masa depan
  if(m){
    let y=now.getFullYear();
    const d=fix(y,+m[2],+m[1]);
    if(d&&d>iso(now))return fix(y-1,+m[2],+m[1]);
    return d;
  }
  return null;
}

function colRoles(cells){
  const r={date:-1,desc:-1,deb:-1,cred:-1,amt:-1,type:-1};
  cells.forEach((raw,i)=>{
    const c=String(raw||'').toLowerCase().trim();
    if(!c)return;
    if(r.date<0&&/(tanggal|tgl|date|waktu|posting)/.test(c))r.date=i;
    else if(r.deb<0&&/(debit|debet|keluar|pengeluaran|withdrawal|\bdb\b)/.test(c))r.deb=i;
    else if(r.cred<0&&/(kredit|credit|masuk|pemasukan|deposit|\bcr\b)/.test(c))r.cred=i;
    else if(r.desc<0&&/(keterangan|uraian|deskripsi|description|remark|berita|transaksi|detail|merchant|rincian)/.test(c))r.desc=i;
    else if(r.type<0&&/(tipe|type|\bdk\b|d\/k|jenis)/.test(c))r.type=i;
    else if(r.amt<0&&/(jumlah|amount|nominal|mutasi)/.test(c))r.amt=i;
  });
  return r;
}

// kembalikan [{date,desc,out,inn}] atau lempar Error
function parseMutasi(text){
  const rows=csvParse(text);
  let hi=-1,roles=null;
  for(let i=0;i<Math.min(rows.length,40);i++){
    const r=colRoles(rows[i]);
    if(r.date>=0&&(r.desc>=0||r.amt>=0||r.deb>=0||r.cred>=0)){hi=i;roles=r;break}
  }
  if(hi<0)throw new Error('Kolom tidak dikenali. Pastikan ada kolom Tanggal, Keterangan, dan Jumlah atau Debit/Kredit.');
  const out=[];
  for(let i=hi+1;i<rows.length;i++){
    const c=rows[i], date=parseDateID(c[roles.date]);
    if(!date)continue;
    const desc=String(roles.desc>=0?c[roles.desc]:'').replace(/\s+/g,' ').trim();
    if(/saldo awal|saldo akhir|opening balance|closing balance/i.test(desc))continue;
    let o=0,n=0;
    if(roles.deb>=0||roles.cred>=0){
      o=roles.deb>=0?parseNum(c[roles.deb]):0;
      n=roles.cred>=0?parseNum(c[roles.cred]):0;
    }else if(roles.amt>=0){
      const raw=String(c[roles.amt]||''), v=parseNum(raw);
      const tag=raw+' '+String(roles.type>=0?c[roles.type]:'');
      const isDb=/(\bdb\b|\bd\b|debit|debet|keluar)/i.test(tag)||/^\s*-/.test(raw)||/^\(.*\)$/.test(raw.trim());
      const isCr=/(\bcr\b|\bk\b|kredit|credit|masuk)/i.test(tag);
      if(isDb)o=v;else if(isCr)n=v;else n=v;
    }
    if(!o&&!n)continue;
    out.push({date,desc,out:o,inn:n});
  }
  if(!out.length)throw new Error('Tidak ada baris transaksi yang terbaca.');
  return out;
}

const cleanDesc=s=>String(s||'').replace(/[\/|]+/g,' ').replace(/\b[A-Za-z0-9]*\d{5,}[A-Za-z0-9]*\b/g,' ').replace(/\s+/g,' ').trim().slice(0,40);

function mutasiDup(r){
  if(r.out)return L('tx').some(t=>t.date===r.date&&t.amt===r.out);
  return L('in').some(t=>t.date===r.date&&(t.cash||0)+(t.saldo||0)===r.inn)||L('biz').some(t=>t.date===r.date&&t.amt===r.inn);
}

let MUT=[];
function showMutasi(rows){
  MUT=rows.slice(0,500).map(r=>({...r,dup:mutasiDup(r)}));
  MUT.forEach(r=>r.sel=!r.dup);
  const opW=activeWallets().filter(w=>w.role==='op'), d=$('#dlg');
  d.innerHTML=`<div>
    <h3 style="margin:0 0 4px">Impor Mutasi</h3>
    <p class="m" style="font-size:.8rem;margin:0 0 8px">${rows.length} baris terbaca${rows.length>500?' (diambil 500 pertama)':''}. Yang sudah ada di catatan ditandai dobel dan tidak dipilih.</p>
    <label>Pengeluaran dicatat dari wadah<select id="mu_w">${(opW.length?opW:activeWallets()).map(w=>`<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select></label>
    <label>Uang masuk dicatat sebagai<select id="mu_in"><option value="sangu">Sangu (tanpa potong tabungan)</option><option value="biz">Pemasukan usaha</option><option value="skip">Lewati</option></select></label>
    <div class="row" style="margin:8px 0"><button type="button" class="ghost small" onclick="mutasiAll(true)">Pilih semua</button><button type="button" class="ghost small" onclick="mutasiAll(false)">Kosongkan</button><small id="mu_cnt"></small></div>
    <div class="mu-list">${MUT.map((r,i)=>`<label class="mu-row ${r.dup?'dup':''}"><input type="checkbox" ${r.sel?'checked':''} onchange="MUT[${i}].sel=this.checked;mutasiCount()"><span class="mu-main"><b>${esc(cleanDesc(r.desc)||'(tanpa keterangan)')}</b><small>${r.date}${r.dup?' · <span class="neg">mungkin dobel</span>':''}</small></span><span class="mu-amt ${r.out?'neg':'pos'}">${r.out?'−'+rp(r.out):'+'+rp(r.inn)}</span></label>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button type="button" class="ghost" onclick="$('#dlg').close()">Batal</button><button type="button" onclick="mutasiApply()">Impor</button></div>
  </div>`;
  showDlg();mutasiCount();
}
function mutasiCount(){const e=$('#mu_cnt');if(e)e.textContent=MUT.filter(r=>r.sel).length+' dipilih'}
function mutasiAll(v){MUT.forEach(r=>r.sel=v);document.querySelectorAll('.mu-row input').forEach(i=>i.checked=v);mutasiCount()}

function mutasiApply(){
  const wid=$('#mu_w').value, mode=$('#mu_in').value;
  let nt=0,ni=0,nb=0;
  const quiet=r=>{r.id=r.id||'imp_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);r.updatedAt=Date.now();R[r.id]=r};
  MUT.filter(r=>r.sel).forEach(r=>{
    const note=cleanDesc(r.desc);
    if(r.out){
      quiet({type:'tx',week:mon(r.date),date:r.date,cat:guessCat({merchant:note,text:r.desc}),method:wid,src:'',payWalletId:'',amt:r.out,note,imported:true});nt++;
    }else if(mode==='sangu'){
      quiet({type:'in',week:mon(r.date),date:r.date,wCashId:'w_cash',cash:0,wSaldoId:wid,saldo:r.inn,saveCash:0,saveSaldo:0,saveDestId:'keep',note:note||'Impor mutasi',imported:true});ni++;
    }else if(mode==='biz'){
      quiet({type:'biz',week:mon(r.date),date:r.date,amt:r.inn,note:note||'Impor mutasi',cair:true,imported:true});nb++;
    }
  });
  save();$('#dlg').close();render();
  showToast(`Impor selesai: ${nt} keluar, ${ni} sangu, ${nb} usaha`);
}

$('#impcsv').onchange=async e=>{
  const f=e.target.files[0];
  try{
    if(!f)return;
    showMutasi(parseMutasi(await f.text()));
  }catch(x){alert(x.message||'File tidak valid.')}
  e.target.value='';
};

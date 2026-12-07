// ===== UI TAMBAHAN: sembunyikan angka, geser riwayat, tahan tombol + =====

// ---------- Sembunyikan angka ----------
function applyHide(){document.body.classList.toggle('hide-num',!!miscGet().hide);const e=document.getElementById('eye');if(e)e.setAttribute('aria-pressed',miscGet().hide?'true':'false')}
function toggleHide(){miscSet({hide:!miscGet().hide});applyHide()}
(function(){
  const right=document.querySelector('.hdr-right');
  if(right){
    const b=document.createElement('button');
    b.id='eye';b.className='icon-btn';b.setAttribute('aria-label','Sembunyikan angka');
    b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    b.onclick=toggleHide;
    right.insertBefore(b,right.firstChild);
  }
  applyHide();
})();

// ---------- Geser riwayat: kiri = hapus, kanan = ubah ----------
const SWIPE_EDIT={in:id=>addIn(id),out:id=>addTx(id),tf:id=>addTf(id),ln:id=>addLoan(id),biz:()=>manageBiz()};
(function(){
  let el=null,x0=0,y0=0,dx=0,live=false;
  const app=document.getElementById('app');
  if(!app)return;
  app.addEventListener('touchstart',e=>{
    const t=e.target.closest&&e.target.closest('.hist-item[data-id]');
    if(!t||e.target.closest('button'))return;
    el=t;x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;live=false;
  },{passive:true});
  app.addEventListener('touchmove',e=>{
    if(!el)return;
    const mx=e.touches[0].clientX-x0, my=e.touches[0].clientY-y0;
    if(!live){if(Math.abs(mx)>14&&Math.abs(mx)>Math.abs(my)*1.5)live=true;else if(Math.abs(my)>14){el=null;return}else return}
    dx=Math.max(-140,Math.min(140,mx));
    el.style.transform=`translateX(${dx}px)`;
    el.style.opacity=String(1-Math.abs(dx)/400);
    el.classList.toggle('sw-del',dx<-70);el.classList.toggle('sw-edit',dx>70);
  },{passive:true});
  const end=()=>{
    if(!el)return;
    const t=el, d=dx;
    t.style.transform='';t.style.opacity='';t.classList.remove('sw-del','sw-edit');
    el=null;dx=0;
    if(!live)return;
    const id=t.dataset.id, kind=t.dataset.kind;
    if(d<=-90)del(id);
    else if(d>=90&&SWIPE_EDIT[kind])SWIPE_EDIT[kind](id);
  };
  app.addEventListener('touchend',end,{passive:true});
  app.addEventListener('touchcancel',()=>{if(el){el.style.transform='';el.style.opacity='';el.classList.remove('sw-del','sw-edit')}el=null},{passive:true});
})();

// ---------- Tahan tombol + = langsung catat pengeluaran ----------
(function(){
  const fab=document.getElementById('fab');
  if(!fab)return;
  let timer=null,fired=false;
  const start=()=>{fired=false;timer=setTimeout(()=>{fired=true;if(navigator.vibrate)try{navigator.vibrate(30)}catch(e){}addTx()},550)};
  const stop=()=>{clearTimeout(timer)};
  fab.addEventListener('touchstart',start,{passive:true});
  fab.addEventListener('touchend',stop,{passive:true});
  fab.addEventListener('touchmove',stop,{passive:true});
  fab.addEventListener('touchcancel',stop,{passive:true});
  fab.addEventListener('contextmenu',e=>e.preventDefault());
  fab.addEventListener('click',e=>{if(fired){e.stopImmediatePropagation();e.preventDefault();fired=false}},true);
})();

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// phone menu
const b=$('.burger'),n=$('.nav');
const menu=o=>{n.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
b.addEventListener('click',()=>menu(!n.classList.contains('open')));
n.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')){menu(false);b.focus()}});
// phone booking bar: out of the way while the page's own button is on screen
const bar=$('.bar'),own=$('.glance .btn');
if(bar&&own){bar.classList.add('away');new IntersectionObserver(([x])=>bar.classList.toggle('away',x.isIntersecting),{rootMargin:'0px 0px 99999px 0px'}).observe(own)}
// payment dates that have gone by say so
const now=new Date(),today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
$$('[data-due]').forEach(t=>{if(t.dataset.due<today){t.classList.add('was');t.append(' (passed)')}});
// photo viewer
const lb=$('dialog.lb');
if(lb){
  const im=$('img',lb);let items=[],at=0;
  const show=i=>{at=(i+items.length)%items.length;im.src=items[at].dataset.full;im.alt=$('img',items[at]).alt};
  $$('.album').forEach(a=>{const own=$$('button',a);own.forEach((x,i)=>x.addEventListener('click',()=>{items=own;show(i);lb.showModal()}))});
  $('.x',lb).addEventListener('click',()=>lb.close());
  $('.p',lb).addEventListener('click',()=>show(at-1));
  $('.nx',lb).addEventListener('click',()=>show(at+1));
  lb.addEventListener('click',e=>{if(e.target===lb)lb.close()});
  lb.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
}

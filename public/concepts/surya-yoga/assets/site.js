const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// phone menu
const b=$('.burger'),n=$('.nav');
const menu=o=>{n.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
b.addEventListener('click',()=>menu(!n.classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')){menu(false);b.focus()}});
// phone booking bar: out of the way while the menu, or the page's own Book button, is on screen
const bar=$('.bar'),own=$('.hero .btn.sun,.phead .btn.sun[href="schedule.html"]');
if(bar&&own)new IntersectionObserver(([x])=>bar.classList.toggle('away',x.isIntersecting)).observe(own);
// class finder: the sun climbs with the pace of the class
const tabs=$$('.stops button');
if(tabs.length){
  const disc=$('.disc'),arc=$('#arc'),len=arc.getTotalLength();
  const pick=i=>{
    tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;$('#'+t.getAttribute('aria-controls')).hidden=k!==i});
    const p=arc.getPointAtLength(len*i/(tabs.length-1));
    disc.style.transform=`translate(${p.x}px,${p.y}px)`;
  };
  tabs.forEach((t,i)=>{
    t.addEventListener('click',()=>pick(i));
    t.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const k=(i+d+tabs.length)%tabs.length;pick(k);tabs[k].focus()}});
  });
  pick(1);
}
// gallery viewer
const lb=$('dialog.lb');
if(lb){
  const items=$$('.masonry button'),im=$('img',lb);let at=0;
  const show=i=>{at=(i+items.length)%items.length;im.src=items[at].dataset.full;im.alt=$('img',items[at]).alt};
  items.forEach((x,i)=>x.addEventListener('click',()=>{show(i);lb.showModal()}));
  $('.x',lb).addEventListener('click',()=>lb.close());
  $('.p',lb).addEventListener('click',()=>show(at-1));
  $('.nx',lb).addEventListener('click',()=>show(at+1));
  lb.addEventListener('click',e=>{if(e.target===lb)lb.close()});
  lb.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
}

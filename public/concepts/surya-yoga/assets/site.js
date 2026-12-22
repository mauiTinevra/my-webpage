const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// phone menu
const b=$('.burger'),n=$('.nav');
const menu=o=>{n.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
b.addEventListener('click',()=>menu(!n.classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')){menu(false);b.focus()}});
// phone booking bar: out of the way while the menu, or the page's own Book button, is on screen
const bar=$('.bar'),own=$('.hero .btn:not(.ghost),.phead .btn:not(.ghost)[href="schedule"]');
if(bar&&own)new IntersectionObserver(([x])=>bar.classList.toggle('away',x.isIntersecting)).observe(own);
// home page photos take turns. The next one loads only when it is about to be needed; still until asked for people who prefer less motion
const shots=$$('.shots img'),hold=$('.hold');
if(shots.length>1){
  let at=0,timer,off=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const load=i=>{const m=shots[i];if(m.dataset.srcset){m.srcset=m.dataset.srcset;delete m.dataset.srcset}return m.decode()};
  const queue=()=>{clearTimeout(timer);if(!off&&!document.hidden)timer=setTimeout(turn,6000)};
  const turn=async()=>{
    const i=(at+1)%shots.length;
    try{await load(i)}catch{return queue()}
    if(off||document.hidden)return;
    shots.forEach((m,k)=>{m.classList.toggle('was',k===at);if(k!==at){m.classList.remove('on');m.hidden=k!==i}});
    void shots[i].offsetWidth;
    shots[at].classList.remove('on');shots[i].classList.add('on');at=i;
    shots.forEach((m,k)=>m.setAttribute('aria-hidden',k!==at));
    load((at+1)%shots.length).catch(()=>{});
    queue();
  };
  const label=()=>{hold.classList.toggle('off',off);hold.setAttribute('aria-label',off?'Play the photo slideshow':'Pause the photo slideshow')};
  hold.addEventListener('click',()=>{off=!off;label();off?clearTimeout(timer):turn()});
  document.addEventListener('visibilitychange',queue);
  label();hold.hidden=false;
  const go=()=>{if(!off)load(1).catch(()=>{});queue()};
  document.readyState==='complete'?go():addEventListener('load',go);
}
// class finder: the sun climbs with the pace of the class
const tabs=$$('.stops button');
if(tabs.length){
  const disc=$('.disc'),arc=$('#arc');
  // the sky is low so everything fits in a laptop window; phones have room for a steeper climb
  if(matchMedia('(max-width:800px)').matches){$('.sky svg').setAttribute('viewBox','0 0 1148 340');arc.setAttribute('d','M115 262 C 420 256 700 190 1033 70')}
  const len=arc.getTotalLength();
  const pick=i=>{
    tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;$('#'+t.getAttribute('aria-controls')).hidden=k!==i});
    // the point on the path straight above the middle of tab i
    const x=115+229.5*i;let lo=0,hi=len;for(let n=0;n<16;n++){const m=(lo+hi)/2;arc.getPointAtLength(m).x<x?lo=m:hi=m}
    const p=arc.getPointAtLength(lo);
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
// class cards: show one pace at a time. A link to a class always shows its card
const filter=$('.filter');
if(filter){
  const bs=$$('button',filter),cards=$$('.card-c');
  const only=p=>{bs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.pace===p));let n=0;cards.forEach(c=>{c.hidden=p!==''&&c.dataset.pace!==p;n+=!c.hidden});$('.private').hidden=p!=='';return n};
  bs.forEach(b=>b.addEventListener('click',()=>{const n=only(b.dataset.pace);$('#filter-status').textContent=`${n} ${n===1?'class':'classes'} shown`}));
  addEventListener('hashchange',()=>{const c=cards.find(c=>'#'+c.id===location.hash);if(c&&c.hidden){only('');c.scrollIntoView()}});
  filter.hidden=false;
}

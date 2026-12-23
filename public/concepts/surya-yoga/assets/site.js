const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// phone menu
const b=$('.burger'),n=$('.nav');
const menu=o=>{n.classList.toggle('open',o);b.setAttribute('aria-expanded',o)};
b.addEventListener('click',()=>menu(!n.classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')){menu(false);b.focus()}});
// intensity picker: one level's classes at a time. The bars fill up in the stylesheet
const tabs=$$('.stops button');
if(tabs.length){
  const rows=tabs.map(t=>$('.picks-row',$('#'+t.getAttribute('aria-controls'))));
  const pick=i=>{tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1;$('#'+t.getAttribute('aria-controls')).hidden=k!==i});rows[i].scrollLeft=0};
  // phones: swipe the cards, or use the arrows
  rows.forEach(row=>{
    const cards=[...row.children],turn=row.nextElementSibling,count=$('span',turn),[back,on]=$$('button',turn),step=()=>cards[1].offsetLeft-cards[0].offsetLeft;let at=0;
    const see=()=>{
      const end=row.scrollLeft+row.clientWidth>=row.scrollWidth-4&&row.scrollLeft>4,now=end?cards.length-1:Math.round(row.scrollLeft/step());
      back.disabled=now===0;on.disabled=now===cards.length-1;if(now!==at){at=now;count.textContent=`${at+1} of ${cards.length}`}
    };
    const go=d=>row.scrollTo({left:(at+d)*step(),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    row.addEventListener('scroll',see,{passive:true});back.addEventListener('click',()=>go(-1));on.addEventListener('click',()=>go(1));back.disabled=true;
  });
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
// home page rows of retreats and teachers: the arrows move a row by most of a screen
const rowChecks=[...document.querySelectorAll('.faces,.tripline')].map(row=>{
  const [back,on]=row.nextElementSibling.querySelectorAll('button');
  const see=()=>{back.disabled=row.scrollLeft<4;on.disabled=row.scrollLeft+row.clientWidth>row.scrollWidth-4};
  const go=d=>row.scrollBy({left:d*row.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  back.addEventListener('click',()=>go(-1));on.addEventListener('click',()=>go(1));
  row.addEventListener('scroll',see,{passive:true});see();return see;
});
addEventListener('resize',()=>rowChecks.forEach(f=>f()));

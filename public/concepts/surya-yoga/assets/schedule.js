// Live schedule. Class times come from /api/surya-schedule (see api/surya-schedule.js).
(()=>{
const box=document.querySelector('.live');if(!box)return;
const INFO=JSON.parse(document.querySelector('#class-info')?.textContent||'{}');
const TZ='America/Denver',PHOTOS=['adriana','alma','andrew','casandra','kandy','marisol','michelle','morgan','susan'];
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids.filter(k=>k!=null));return n};
const fmt=o=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,...o});
const keyOf=d=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(d);
const noon=k=>new Date(k+'T19:00:00Z'),plus=(k,n)=>keyOf(new Date(+noon(k)+n*864e5));
const clock=fmt({hour:'numeric',minute:'2-digit'}),dayName=fmt({weekday:'long'}),short=fmt({weekday:'short'}),date=fmt({month:'long',day:'numeric'}),num=fmt({day:'numeric'}),month=fmt({month:'long'});
const status=document.querySelector('.status'),say=t=>{if(status)status.textContent=t};

function slot(c,withDay){
  const when=new Date(c.start),first=c.teacher.split(' ')[0].toLowerCase();
  const li=el('li',{className:'slot'+(c.cancelled?' off':'')});
  const day=withDay?(c.day===today?'Today':c.day===plus(today,1)?'Tomorrow':short.format(when)+', '+date.format(when))+'\n':'';
  const time=el('time',{},el('b',{textContent:clock.format(when)}),el('small',{textContent:day+c.minutes+' min'}));
  time.dateTime=c.start;
  const who=el('p',{className:'who'});
  if(c.teacher){
    if(PHOTOS.includes(first))who.append(el('img',{src:`assets/img/teacher-${first}.webp`,alt:'',width:34,height:34,loading:'lazy'}));
    who.append(el('span',{textContent:c.teacher+(c.substitute?', substituting':'')}));
  }
  const end=el('div',{className:'end'});
  if(c.cancelled)end.append(el('span',{className:'state',textContent:'Cancelled'}));
  else if(c.book){
    const full=c.spots===0;
    const a=el('a',{className:'btn',href:c.book,target:'_blank',rel:'noopener',textContent:full?'Waitlist':'Book'});
    a.setAttribute('aria-label',`${full?'Join the waitlist for':'Book'} ${c.name}, ${dayName.format(when)} ${date.format(when)} at ${clock.format(when)} (opens in a new tab)`);
    end.append(a);
    if(!full&&c.spots!=null&&c.spots<=5)end.append(el('span',{className:'few',textContent:c.spots===1?'1 spot left':c.spots+' spots left'}));
  }else end.append(el('span',{className:'state',textContent:c.spots===0?'Full':'Call to book'}));
  li.append(time,el('div',{},el('h3',{textContent:c.name}),c.teacher?who:null),end);
  if(c.about&&!c.cancelled&&!('brief' in box.dataset)){
    // the studio's own description. A line such as "Level 2: Level 2 classes assume…" keeps its label once, in bold
    // classes on the Classes page use the same text here, followed by the level notes from the schedule
    const lines=c.about.split('\n').filter(Boolean),text=INFO[c.name]?[INFO[c.name],...lines.filter(t=>/^(All )?Levels?( [\d/]+)?: /.test(t))]:lines;
    const info=el('div',{className:'info',id:'about-'+c.id,hidden:true},...text.map(t=>{
      const m=t.match(/^((?:All )?Levels?(?: [\d/]+)?): *(.+)$/);
      return m?el('p',{},el('strong',{textContent:m[1]}),m[2].startsWith(m[1])?m[2].slice(m[1].length):': '+m[2]):el('p',{textContent:t});
    }));
    const more=el('button',{className:'more',type:'button'},'About this class');
    more.insertAdjacentHTML('beforeend','<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg>');
    more.setAttribute('aria-expanded',false);more.setAttribute('aria-controls',info.id);
    more.setAttribute('aria-label',`About this class: ${c.name}, ${dayName.format(when)} at ${clock.format(when)}`);
    more.addEventListener('click',()=>{info.hidden=!info.hidden;more.setAttribute('aria-expanded',!info.hidden)});
    end.before(more);li.append(info);
  }
  return li;
}

// home page: the next time of each class on the intensity cards. Without a schedule the cards simply have no time
function soonest(ok,complete){
  document.querySelectorAll('.soon').forEach(row=>{
    const c=ok&&all.find(c=>c.name===row.dataset.class&&!c.cancelled);
    if(!c){if(ok&&complete)row.replaceChildren(el('p',{className:'none-soon',textContent:'Not on the schedule in the next four weeks.'}));else row.remove();return}
    const d=new Date(c.start),first=c.teacher.split(' ')[0],day=c.day===today?'Today':c.day===plus(today,1)?'Tomorrow':fmt({weekday:'short',month:'short',day:'numeric'}).format(d);
    const kids=[el('p',{},el('b',{textContent:`${day}, ${clock.format(d)}`}),el('small',{textContent:c.minutes+' min'+(first?' with '+first:'')}))];
    if(PHOTOS.includes(first.toLowerCase()))kids.unshift(el('img',{src:`assets/img/teacher-${first.toLowerCase()}.webp`,alt:'',width:44,height:44,loading:'lazy'}));
    const full=c.spots===0,a=c.book?el('a',{className:'btn',href:c.book,target:'_blank',rel:'noopener',textContent:full?'Waitlist':'Book'}):el('a',{className:'btn',href:'tel:+19156005965',textContent:'Call to book'});
    a.setAttribute('aria-label',`${c.book?(full?'Join the waitlist for':'Book'):'Call to book'} ${c.name}, ${dayName.format(d)} ${date.format(d)} at ${clock.format(d)}${c.book?' (opens in a new tab)':''}`);
    row.replaceChildren(...kids,a);
  });
}

let today=keyOf(new Date()),all=[],through=today,start=today;
const fail=()=>{
  say('The class times could not be loaded.');
  const p=el('p',{className:'lead',textContent:'We couldn’t load the class times just now. Please try again in a minute, or call the studio at '},el('a',{href:'tel:+19156005965',textContent:'915-600-5965'}),'.');
  const again=el('button',{className:'btn',type:'button',textContent:'Try again'});
  again.addEventListener('click',()=>{again.disabled=true;load()});
  const more=box.dataset.classic?el('a',{className:'btn ghost',href:box.dataset.classic,textContent:'See it on Mindbody'}):null;
  box.replaceChildren(el('div',{className:'none'},p,el('div',{className:'acts'},again,more)));
};

const wk=document.querySelector('.week'),picks=document.querySelector('.picks');
const byClass=document.querySelector('#by-class'),byTeacher=document.querySelector('#by-teacher');
const days=()=>Array.from({length:7},(_,i)=>plus(start,i)).filter(k=>k<=through);
const shown=()=>all.filter(c=>(!byClass.value||c.name===byClass.value)&&(!byTeacher.value||c.teacher===byTeacher.value));

let jumping=0;
const mark=k=>wk.querySelectorAll('.days button').forEach(b=>b.dataset.day===k?b.setAttribute('aria-current','date'):b.removeAttribute('aria-current'));
function follow(){
  if(Date.now()<jumping)return;
  const edge=wk.getBoundingClientRect().bottom+60;let k;
  box.querySelectorAll('.day').forEach(d=>{if(!k||d.getBoundingClientRect().top<=edge)k=d.dataset.day});
  if(k)mark(k);
}
function draw(){
  const list=shown(),ks=days(),groups=[];
  for(const k of ks){
    const cs=list.filter(c=>c.day===k);if(!cs.length)continue;
    const d=el('section',{className:'day'},el('h2',{textContent:k===today?'Today':dayName.format(noon(k))},el('span',{textContent:date.format(noon(k))})),el('ul',{className:'slots'},...cs.map(c=>slot(c))));
    d.dataset.day=k;groups.push(d);
  }
  if(!groups.length){
    const b=el('button',{className:'btn',type:'button',textContent:'Show all classes'});
    b.addEventListener('click',()=>{byClass.value=byTeacher.value='';draw()});
    const filtered=byClass.value||byTeacher.value;
    groups.push(el('div',{className:'none'},el('p',{className:'lead',textContent:filtered?'Nothing matches in these seven days. Try the next week, or show every class.':'No classes are listed for these seven days.'}),filtered?b:null));
  }
  box.replaceChildren(...groups);
  const count=list.filter(c=>ks.includes(c.day)).length;
  say(`${count} ${count===1?'class':'classes'} shown, ${date.format(noon(ks[0]))} to ${date.format(noon(ks.at(-1)))}`);
  wk.querySelector('.days').replaceChildren(...ks.map(k=>{
    const b=el('button',{type:'button',disabled:!list.some(c=>c.day===k)},short.format(noon(k))+' ',el('b',{textContent:num.format(noon(k))}));
    b.dataset.day=k;b.setAttribute('aria-label',`${short.format(noon(k))} ${num.format(noon(k))}, ${month.format(noon(k))}`);
    b.addEventListener('click',()=>{jumping=Date.now()+900;mark(k);box.querySelector(`[data-day="${k}"]`).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
    return b;
  }));
  const [back,on]=wk.querySelectorAll('.step');
  back.disabled=start<=today;on.disabled=plus(start,7)>through;
  jumping=0;follow();
}
function options(sel,label,values){
  const had=sel.value;
  sel.replaceChildren(el('option',{value:'',textContent:label}),...[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(v=>el('option',{value:v,textContent:v})));
  if(values.includes(had))sel.value=had;
}
if(wk){
  wk.querySelectorAll('.step').forEach(b=>b.addEventListener('click',()=>{
    start=plus(start,7*b.dataset.step);if(start<today)start=today;draw();
    const y=wk.offsetTop-77;if(scrollY>y)scrollTo({top:document.querySelector('.plan').offsetTop-wk.offsetHeight-77,behavior:'instant'});
  }));
  [byClass,byTeacher].forEach(s=>s.addEventListener('change',draw));
  addEventListener('scroll',follow,{passive:true});
}

async function load(){
  let complete;
  try{
    const r=await fetch('/api/surya-schedule',{signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error(r.status);
    const data=await r.json();complete=data.complete;
    today=start=keyOf(new Date());through=data.through;
    all=data.classes.filter(c=>new Date(c.start)>Date.now()).map(c=>({...c,day:keyOf(new Date(c.start))}));
    // If only the first days could be read, don't offer weeks that would look empty.
    if(!data.complete&&all.length)through=all.at(-1).day;
  }catch(err){console.error(err);soonest(false);fail();return}
  soonest(true,complete);
  if(box.dataset.next){
    const soon=all.filter(c=>!c.cancelled).slice(0,+box.dataset.next),now=document.querySelector('.now a');
    // home page: the very next class, said at the top of the page
    if(now&&soon.length){const c=soon[0],d=new Date(c.start);now.textContent=`Next class: ${c.day===today?'today':c.day===plus(today,1)?'tomorrow':dayName.format(d)} at ${clock.format(d)}, ${c.name}`}
    soon.length?box.replaceChildren(el('ul',{className:'slots'},...soon.map(c=>slot(c,true)))):fail();
    return;
  }
  options(byClass,'All classes',all.map(c=>c.name));options(byTeacher,'All teachers',all.map(c=>c.teacher));
  byClass.disabled=byTeacher.disabled=false;draw();
}
// The day strip is there from the start, so nothing jumps when the classes arrive.
if(wk)wk.querySelector('.days').replaceChildren(...Array.from({length:7},(_,i)=>plus(today,i)).map(k=>el('button',{type:'button',disabled:true},short.format(noon(k))+' ',el('b',{textContent:num.format(noon(k))}))));
load();
})();

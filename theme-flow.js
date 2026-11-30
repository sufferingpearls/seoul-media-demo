'use strict';
// 메뉴별 색상 컨셉 · 상단 업무 흐름 · 전체 현황 인포그래픽 (관리자 화면 전용, 기존 함수를 감싸기만 함)
(()=>{if(typeof fieldMode!=='undefined'&&fieldMode)return;
const fmt=n=>Number(n||0).toLocaleString('ko-KR');
const groupOf=v=>['planner','commands'].includes(v)?'planner':['orders','routes'].includes(v)?'orders':'home';
const TYPE_COLORS=['#0b7f8f','#2f8fd8','#5146d8','#c2417a','#d9730d','#7a8b2c'];

function flowHtml(){
  const total=state.jobs.length,done=state.jobs.filter(j=>j.status==='완료').length,pending=total-done;
  const surfaces=allSurfaces().length,plans=(state.plans||[]).length,vendors=new Set(state.jobs.map(j=>j.vendor)).size;
  const steps=[
    ['home','home','현황 확인',`매체 <b>${fmt(surfaces)}</b>면`],
    ['planner','plan','배정 계획',`계획 <b>${fmt(plans)}</b>건`],
    ['commands','cmd','탈부착 명령',`미완료 <b>${fmt(pending)}</b>건`],
    ['orders','field','업체 오더·현장',`업체 <b>${fmt(vendors)}</b>곳`],
    ['orders','done','완료 보고',`<b>${fmt(done)}</b> / ${fmt(total)}면`]];
  const order=['home','planner','commands','orders'],cur=view==='routes'?'orders':view,curIdx=order.indexOf(cur);
  return steps.map(([goto,g,label,meta],i)=>{const isCur=i<4&&goto===cur,passed=i<curIdx;
    return `<button data-goto="${goto}" data-g="${g}" class="${isCur?'current':''}${passed?' passed':''}" aria-current="${isCur?'step':'false'}"><i>${passed?'✓':i+1}</i><span><strong>${label}</strong><small>${meta}</small></span></button>`}).join('');
}
function renderFlow(){
  document.body.dataset.group=groupOf(view);
  let el=document.getElementById('work-flow');
  if(!el){el=document.createElement('nav');el.id='work-flow';el.setAttribute('aria-label','업무 흐름')}
  el.innerHTML=flowHtml();
  const anchor=document.getElementById('simple-subnav')||document.querySelector('.page-heading');
  if(anchor&&anchor.nextElementSibling!==el)anchor.after(el);
}

function decorateHome(){
  const cards=document.querySelectorAll('#onepage-dashboard .onepage-card');if(cards.length<3)return;
  // 01: 매체 구성 비율 막대 + 유형별 색
  const tiles=[...cards[0].querySelectorAll('.onepage-types>button')];
  const counts=tiles.map(t=>Number((t.querySelector('b')?.firstChild?.textContent||'0').replace(/[^\d]/g,'')));
  const sum=counts.reduce((a,b)=>a+b,0)||1;
  tiles.forEach((t,i)=>t.style.setProperty('--tc',TYPE_COLORS[i%TYPE_COLORS.length]));
  if(!cards[0].querySelector('.tf-mix')){
    const mix=document.createElement('div');mix.className='tf-mix';
    mix.innerHTML=`<div class="bar" role="img" aria-label="매체 유형별 구성">${tiles.map((t,i)=>`<i style="flex:${counts[i]};background:${TYPE_COLORS[i%TYPE_COLORS.length]}" title="${t.querySelector('span')?.textContent} ${fmt(counts[i])}면 (${Math.round(counts[i]/sum*100)}%)"></i>`).join('')}</div><small>유형별 구성 · 총 ${fmt(sum)}면</small>`;
    cards[0].querySelector('.onepage-types').before(mix);
  }
  // 02: 단계 화살표 사이의 "→" 글자 제거 (모양으로 표시)
  const pipe=cards[1].querySelector('.onepage-pipeline');
  if(pipe)[...pipe.childNodes].forEach(n=>{if(n.nodeType===3)n.remove()});
  // 03: 완료율 도넛
  const total=state.jobs.length,done=state.jobs.filter(j=>j.status==='완료').length,p=total?Math.round(done/total*1000)/10:0;
  const stat=cards[2].querySelector('.onepage-stat');
  if(stat&&!stat.querySelector('.tf-ring')){const r=document.createElement('div');r.className='tf-ring';stat.prepend(r)}
  const ring=stat?.querySelector('.tf-ring');if(ring){ring.style.setProperty('--p',Math.max(p,total&&done?2:0));ring.dataset.label=p+'%';ring.setAttribute('role','img');ring.setAttribute('aria-label',`작업 완료율 ${p}%`)}
}
function decorateVolume(){
  const box=document.querySelector('.official-volume');if(!box||box.querySelector('.tf-split'))return;
  const s=document.createElement('div');s.className='tf-split';
  s.innerHTML='<div class="bar" role="img" aria-label="인쇄매체 약 43,000면, 영상매체 약 14,000면"><i style="flex:43;background:linear-gradient(90deg,#0b7f8f,#38b2bf)"></i><i style="flex:14;background:linear-gradient(90deg,#5146d8,#8b83f0)"></i></div><div class="legend"><span style="--dot:#0b7f8f">인쇄 약 75%</span><span style="--dot:#5146d8">영상 약 25%</span></div>';
  box.append(s);
}

function decorateVendors(){
  document.querySelectorAll('#vendor-cards .vendor-tile').forEach(t=>{
    const m=(t.querySelector('p')?.textContent||'').match(/전체\s*([\d,]+)건.*완료\s*([\d,]+)건/);if(!m)return;
    const total=Number(m[1].replace(/,/g,'')),done=Number(m[2].replace(/,/g,'')),p=total?done/total*100:0;
    let bar=t.querySelector('.tf-vbar');if(!bar){bar=document.createElement('span');bar.className='tf-vbar';t.append(bar)}
    bar.innerHTML=`<i style="width:${p}%"></i>`;bar.title=`완료율 ${Math.round(p)}%`;
  });
}
const prevNavigate=navigate;navigate=function(v){prevNavigate(v);renderFlow();decorateVendors()};
if(typeof renderOrders==='function'){const prevOrders=renderOrders;renderOrders=function(...a){const r=prevOrders(...a);decorateVendors();return r}}
const prevOnepage=renderOnepage;renderOnepage=function(){prevOnepage();decorateHome();decorateVolume();if(document.getElementById('work-flow'))renderFlow()};
const prevCommit=typeof commit==='function'?commit:null;
if(prevCommit)commit=function(next){const r=prevCommit(next);try{renderFlow()}catch{}return r};
renderFlow();decorateHome();decorateVolume();
// 메뉴 바로가기 주소: ?view=planner | commands | orders | routes
const qv=new URLSearchParams(location.search).get('view');
if(['home','planner','commands','orders','routes'].includes(qv))navigate(qv);
})();

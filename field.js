'use strict';
let mobileTab='open';
function mobileTasks(jobs,vendor,tab,query=''){
 const q=query.trim().toLowerCase();
 return jobs.filter(j=>j.vendor===vendor&&(tab==='done'?j.status==='완료':j.status!=='완료')&&[loc(j.loc)?.name,loc(j.loc)?.id,loc(j.loc)?.detail,j.slot,camp(j.campaign)?.title,j.type].join(' ').toLowerCase().includes(q)).sort((a,b)=>tab==='done'?(b.completed||'').localeCompare(a.completed||''):a.due.localeCompare(b.due)||a.loc.localeCompare(b.loc));
}
function renderMobileTasks(){
 const vendor=$('#vendor-filter').value,now=dateLocal(new Date()),query=$('#mobile-search').value;
 const open=mobileTasks(state.jobs,vendor,'open'),done=mobileTasks(state.jobs,vendor,'done');
 $('#mobile-open-count').textContent=open.length;$('#mobile-done-count').textContent=done.length;
 $('#mobile-summary').innerHTML=`<div><strong>${open.length}</strong><span>남은 작업</span></div><div><strong>${open.filter(j=>j.due===now).length}</strong><span>오늘 예정</span></div><div><strong>${open.filter(j=>j.due<now).length}</strong><span>일정 경과</span></div>`;
 $$('.mobile-bottom button').forEach(b=>{const active=b.dataset.mobileTab===mobileTab;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 const jobs=mobileTasks(state.jobs,vendor,mobileTab,query);
 $('#mobile-list-title').textContent=mobileTab==='done'?'완료 기록':'배정된 작업';
 $('#field-jobs').innerHTML=jobs.slice(0,30).map(j=>{const l=loc(j.loc);return `<article class="field-card"><div class="loc-row">${badge(j.status)}<span class="mobile-due ${j.status!=='완료'&&j.due<now?'overdue':''}">${j.status==='완료'?'완료 '+dateLocal(new Date(j.completed)):j.due===now?'오늘 예정':j.due+' 예정'}</span></div><h4>${esc(l.name)} <span>· ${esc(j.slot)}</span></h4><div class="mobile-task-kind">${j.type} · ${esc(camp(j.campaign)?.title)}</div><p class="mobile-location">${esc(l.address)}<br>${esc(l.detail)}<br><span>${l.id} · ${l.type} · 예시 위치</span></p><div class="mobile-card-actions"><a class="ghost" href="${directions(l)}" target="_blank" rel="noopener" aria-label="${esc(l.name)} 길 안내">⌖ 길 안내</a><button class="primary" data-job="${j.id}">${j.status==='완료'?'증빙 사진 보기':j.status==='진행 중'?'사진 등록 · 완료':'위치 확인 · 작업 시작'}</button></div></article>`}).join('')||`<div class="empty">${query?'검색 조건에 맞는 작업이 없습니다.':mobileTab==='done'?'완료한 작업이 없습니다.':'선택한 업체에 배정된 작업이 없습니다.'}</div>`;
}
function setupFieldEntry(){
 const fieldUrl=new URL(location.href);fieldUrl.search='?mode=field';fieldUrl.hash='';
 if(!window.IS_CREW&&new URLSearchParams(location.search).get('mode')!=='field'){
  $('.header-right').insertAdjacentHTML('afterbegin',`<a class="field-launch" href="${esc(fieldUrl.href)}" target="_blank" rel="noopener">⌖ 업체 스마트폰 앱 ↗</a>`);
  $('.field-intro').insertAdjacentHTML('beforeend',`<div class="field-handoff"><b>스마트폰 전용 진입 화면</b><p>아래 주소를 스마트폰에서 열면 업체 작업 화면으로 바로 접속합니다.</p><a class="primary" href="${esc(fieldUrl.href)}" target="_blank" rel="noopener">업체 모바일 앱 열기 ↗</a><p class="muted">시제품은 브라우저별 저장 방식입니다. 실제 업체 로그인과 기기 간 작업 동기화는 연동 전입니다.</p></div>`);
  return;
 }
 document.title='서울 공공매체 · 업체 현장 작업';navigate('field');
 $('header').innerHTML='<div class="mobile-brand">S<span>•</span> <b>서울 공공매체<small>업체 현장 작업</small></b></div><span class="demo-pill">현장 앱 시제품</span>';
 $('.demo-note').textContent='예시 데이터 · 업체 선택은 시연용이며, 업체별 로그인과 기기 간 동기화는 연동 전입니다.';
 $('.phone-top').innerHTML=`<span>${new Date().toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'long'})}</span><b>탈부착 작업</b>`;
 $('.phone-body h3').innerHTML='현장까지 안내하고,<br>완료까지 기록합니다.';
 const vendorSelect=$('#vendor-filter');
 const vendors=[...new Set(['한빛미디어 (예시)','도시애드 (예시)',...state.jobs.map(j=>j.vendor)])];
 vendorSelect.innerHTML=vendors.map(v=>`<option>${esc(v)}</option>`).join('');
 vendorSelect.value=state.jobs.find(j=>j.status!=='완료')?.vendor||vendors[0];
 vendorSelect.parentElement.firstChild.textContent='작업 업체 선택 (시연)';
 $('#field-jobs').insertAdjacentHTML('beforebegin','<div id="mobile-summary" class="mobile-summary"></div><input id="mobile-search" placeholder="위치·매체번호·홍보물 검색" aria-label="내 작업 검색"><div class="mobile-list-head"><h3 id="mobile-list-title">배정된 작업</h3><span>예정일 순</span></div>');
 $('body').insertAdjacentHTML('beforeend','<nav class="mobile-bottom" aria-label="현장 작업 메뉴"><button data-mobile-tab="open" class="active" aria-pressed="true">☑ <span>할 일 <b id="mobile-open-count">0</b></span></button><button data-mobile-tab="done" aria-pressed="false">▣ <span>완료 기록 <b id="mobile-done-count">0</b></span></button></nav>');
 const originalJobsRenderer=renderJobs;
 renderJobs=function(){originalJobsRenderer();renderMobileTasks()};
 vendorSelect.onchange=renderMobileTasks;$('#mobile-search').addEventListener('input',renderMobileTasks);
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.dataset.mobileTab){mobileTab=b.dataset.mobileTab;renderMobileTasks();window.scrollTo({top:0,behavior:'smooth'})}});
 renderMobileTasks();
}
setupFieldEntry();

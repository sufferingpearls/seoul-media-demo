'use strict';
if(window.cityDataset&&!fieldMode){
 const fmt=n=>n.toLocaleString('ko-KR');
 const originalOverview=renderOverview;
 renderOverview=function(){originalOverview();const d=$('#home-date').value||today,ps=allSurfaces().map(s=>current(s.loc,s.slot,d)).filter(Boolean),pending=state.jobs.filter(j=>j.status!=='완료');
  $('#overview-metrics').innerHTML=[['등록 홍보물 · 시연',state.campaigns.length,'종'],['게시 중 · 시연',ps.length,'면'],['종료 임박 · 경과 · 시연',ps.filter(p=>status(p,d)!=='게시 중').length,'면'],['업체 오더 · 시연',pending.length,'건']].map(a=>`<div><span>${a[0]}</span><strong>${fmt(a[1])}<small>${a[2]}</small></strong></div>`).join('');
  const groups=[['지하철 역사',['지하철'],'와이드칼라 · 승강장 벽면 · 게시판'],['호선별 전동차',['전동차'],'1~9호선 가상 편성 · 차량 · 모서리 · 액자'],['가로판매대',['가판대'],'권역별 게시면 · 운영자 협의'],['구두수선대',['구두수선소'],'권역별 정면 · 측면 게시면'],['영상 · 디지털',['영상매체'],'시민게시판 · DID · 지하철 · 버스 · 전광판'],['버스 · 공공시설',['시내버스','버스정류소','공공시설'],'내외부 · 정류소 · 청사 · 외벽 등']];
  $('#overview-types').innerHTML=groups.map(([name,types,desc])=>{const ss=allSurfaces().filter(s=>types.includes(s.type)),used=ss.filter(s=>current(s.loc,s.slot,d)).length;return `<button class="type-tile" data-overview-type="${types.join('|')}"><span>${name}</span><strong>${fmt(ss.length)}<small>면</small></strong><p>게시 ${fmt(used)} · 미부착 ${fmt(ss.length-used)}</p><small>${desc} · 세부 물량은 시연 가정</small></button>`}).join('');
  $('#home-data-label').textContent='25개 자치구 · 57,000면 합성 대장 · 실제 배정내역 아님';
 };
 const legacyMarkers=renderMarkers;renderMarkers=function(ls){if(!map)return;if(ls.length<60){legacyMarkers(ls);return}markers.forEach(m=>m.remove());const groups=new Map();ls.forEach(l=>{const key=l.district||l.address.split(' ')[0];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(l)});markers=[...groups].map(([district,items])=>{const anchor=items.find(l=>l.approx)||items[0],count=items.reduce((s,l)=>s+l.slots.length,0),icon=L.divIcon({className:'',html:`<span class="district-pin">${esc(district)}<b>${fmt(count)}면</b></span>`,iconSize:[80,43],iconAnchor:[40,22]});return L.marker([anchor.lat,anchor.lng],{icon,title:district+' 시연 대표점'}).addTo(map).on('click',()=>{$('#search').value=district;selected=items[0].id;renderLocations()})})};
 $('.demo-note').innerHTML='공식 집계와 합성 시연을 구분합니다. 게시물·배정·업체·세부 물량·지도 좌표는 시연 데이터이며 현장 설치정보가 아닙니다.';
 $('#view-home').insertAdjacentHTML('afterbegin',`<div class="official-volume"><div><label>공식자료 활용 규모</label><strong>약 57,000<small>면</small></strong><span>시 보유 + 민간·유관기관 협력매체</span></div><div><label>인쇄매체</label><strong>약 43,000<small>면</small></strong><span>지하철 · 버스 · 보도상 시설물 등</span></div><div><label>영상매체</label><strong>약 14,000<small>면</small></strong><span>시민게시판 · 미디어보드 · 전광판 등</span></div><button class="text-button" id="city-sources">출처 · 시연 기준 확인 ↗</button></div>`);
 $('#city-sources').onclick=()=>modal('공식 집계와 시연 데이터 구분',`<p><b>공식 공개자료</b><br>서울시 홍보기획관 제328회 업무보고(2025년): 인쇄 약 43,000면, 영상 약 14,000면. 시 보유와 협력매체를 포함합니다.</p><p><a target="_blank" rel="noopener" href="${window.cityDataset.sourceUrl}">서울시의회 업무보고 원문 ↗</a><br><a target="_blank" rel="noopener" href="https://data.seoul.go.kr/dataList/OA-17392/A/1/datasetView.do">서울시 가판 시설 운영정보 ↗</a></p><p><b>합성 시연 대장</b><br>57,000면을 25개 자치구와 매체 유형에 배분했습니다. 세부 수량, 편성번호, 부서·업체·게시물·일정은 시연용 가정입니다. 지도는 자치구 대표점이며 실제 게시면 위치가 아닙니다.</p>`);
 ['#type-filter','#inventory-type'].forEach(id=>{const el=$(id);if(el){const value=el.value;el.innerHTML='<option value="">전체 매체 유형</option>'+mediaTypes.map(t=>`<option>${t}</option>`).join('')+'<option value="시내버스|버스정류소|공공시설">버스 · 공공시설</option>';el.value=value}});
 if(map)map.setView([37.56,126.99],11);
 $$('.route-map-note').forEach(el=>el.textContent='지도 좌표는 합성 대장의 자치구 대표점입니다. 점선은 방문 순서 개념선이며 실제 현장 위치·보행 경로가 아닙니다.');
 $('#visible-count').title='표시는 처음 50개 대장 단위입니다. 검색으로 범위를 좁히세요.';
 renderOverview();renderLocations();
}

'use strict';
const mediaTypes=['지하철','전동차','시내버스','버스정류소','가판대','구두수선소','공공시설','영상매체'];
let surfaceCache;const allSurfaces=()=>surfaceCache||(surfaceCache=locations.flatMap(l=>l.slots.map(slot=>({loc:l.id,slot,key:l.id+'|'+slot,type:l.type}))));
const addDays=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return dateLocal(d)};
const overlaps=(a,b,c,d)=>a<=d&&c<=b;
function capacityFor(surface,start,end,cid){
 const c=camp(cid),l=loc(surface.loc);
 if(!start||!end||start>end)return {code:'invalid',label:'기간 확인',reason:'시작·종료일 확인'};
 if(!c||((l.type==='영상매체')!==(c.kind==='영상')))return {code:'incompatible',label:'유형 불일치',reason:'홍보물 종류와 매체가 다름'};
 const allocations=allocationsFor(surface.loc,surface.slot).filter(a=>!a.done);
 const reserved=allocations.find(a=>overlaps(a.start,a.end,start,end));
 if(reserved)return {code:'reserved',label:'확정 배정',reason:`${camp(reserved.campaign)?.title} · ${reserved.start} ~ ${reserved.end}`};
 const placements=placementsFor(surface.loc,surface.slot);
 const occupied=placements.find(p=>{const actualEnd=p.removed?addDays(p.removed,-1):p.end;return p.installed<=actualEnd&&overlaps(p.installed,actualEnd,start,end)});
 if(occupied)return {code:'occupied',label:'게시 기간 겹침',reason:`${camp(occupied.campaign)?.title} · ${occupied.start} ~ ${occupied.end}`};
 const pending=placements.find(p=>!p.removed&&p.installed<=end);
 if(pending)return {code:'conditional',label:'철거 후 가능',reason:`기존 게시 종료 ${pending.end} · 철거·교체 확인 필요`};
 return {code:'available',label:'배정 가능',reason:'선택한 전체 기간에 일정 충돌 없음'};
}
function evaluatePlan(plan,final=true){
 const now=dateLocal(new Date());
 if(!camp(plan.campaign))return '홍보물을 선택하세요.';
 if(!plan.start||!plan.end||plan.start<now||plan.start>plan.end)return '오늘 이후의 올바른 게시 기간을 지정하세요.';
 if(!Number.isInteger(plan.lead)||plan.lead<0||plan.lead>60)return '제작 준비일은 0~60일 사이의 정수로 입력하세요.';
 if(final&&addDays(plan.start,-plan.lead)<now)return '제작·접수 마감일이 지났습니다. 시작일을 늦추거나 준비일을 조정하세요.';
 if(!Number.isInteger(plan.quantity)||plan.quantity<1)return '목표 물량을 1면 이상 입력하세요.';
 if(final&&(!plan.targets.length||plan.targets.length!==plan.quantity))return '선택한 게시면 수를 목표 물량과 맞춰주세요.';
 const surfaces=allSurfaces();
 if(new Set(plan.targets).size!==plan.targets.length)return '같은 게시면이 중복 선택되었습니다.';
 for(const key of plan.targets){const s=surfaces.find(s=>s.key===key);if(!s)return '유효하지 않은 게시면이 있습니다.';const v=capacityFor(s,plan.start,plan.end,plan.campaign);if(!['available','conditional'].includes(v.code))return `${loc(s.loc).name} ${s.slot}: ${v.label}. 가용 물량을 다시 확인하세요.`}
 return '';
}
function confirmPlan(plan){
 if((state.plans||[]).some(p=>p.id===plan.id&&p.status==='확정'))return {error:'이미 확정한 계획입니다.'};
 const error=evaluatePlan(plan);if(error)return {error};
 const next=structuredClone(state),surfaces=allSurfaces(),newIds=[];
 for(const key of plan.targets){const s=surfaces.find(s=>s.key===key),a={id:uid('a'),loc:s.loc,slot:s.slot,campaign:plan.campaign,start:plan.start,end:plan.end,vendor:plan.vendor,note:plan.note||'',done:false};
 const previous=current(s.loc,s.slot,dateLocal(new Date()));next.allocations.push(a);newIds.push(a.id);next.jobs.push({id:uid('j'),allocation:a.id,type:previous?'교체':'부착',loc:s.loc,slot:s.slot,campaign:plan.campaign,due:plan.start,vendor:plan.vendor,status:'대기',issuedAt:new Date().toISOString(),beforePlacementId:previous?.id||'',note:`계획 배정 · 제작·접수 마감 ${addDays(plan.start,-plan.lead)}. ${plan.note||''}`});}
 next.plans=next.plans||[];
 const record={...plan,id:plan.id||uid('plan'),status:'확정',allocationIds:newIds,updatedAt:new Date().toISOString()};
 const i=next.plans.findIndex(p=>p.id===record.id);if(i<0)next.plans.push(record);else next.plans[i]=record;
 return commit(next)?{record}:{error:'저장하지 못했습니다. 입력 내용을 유지했습니다.'};
}
let planSelection=new Set(),editingPlan='',plannerReady=false;
function plannerValues(){return {id:editingPlan,campaign:$('#plan-campaign').value,start:$('#plan-start').value,end:$('#plan-end').value,lead:Number($('#plan-lead').value),quantity:Number($('#plan-quantity').value),vendor:$('#plan-vendor').value,note:$('#plan-note').value.trim(),targets:[...planSelection]}}
function campaignDistribution(){
 const date=$('#report-date').value,cid=$('#report-campaign').value;
 const cs=state.campaigns.filter(c=>!cid||c.id===cid);
 $('#distribution-summary').innerHTML=cs.map(c=>{const installed=state.placements.filter(p=>p.campaign===c.id&&p.installed<=date&&(!p.removed||p.removed>date));const future=state.allocations.filter(a=>a.campaign===c.id&&!a.done&&a.end>=date);const drafts=(state.plans||[]).filter(p=>p.campaign===c.id&&p.status==='초안');return `<button class="distribution-card" data-report-campaign="${c.id}">${poster(c)}<div><b>${esc(c.title)}</b><small>${esc(c.dept)}</small><div class="distribution-counts"><span><strong>${installed.length}</strong>부착 확인</span><span><strong>${installed.filter(p=>p.end<date).length}</strong>기간 경과</span><span><strong>${future.length}</strong>미완료 배정</span><span><strong>${drafts.length}</strong>계획 초안</span></div></div></button>`}).join('');
 const rows=[];for(const c of cs){for(const p of state.placements.filter(p=>p.campaign===c.id&&p.installed<=date&&(!p.removed||p.removed>date)))rows.push([esc(c.title),esc(loc(p.loc).type),`<button class="text-button" data-open-location="${p.loc}">${esc(loc(p.loc).name)} · ${esc(p.slot)} ↗</button>`,`${p.start} ~ ${p.end}`,badge(status(p,date)),esc(p.vendor)]);for(const a of state.allocations.filter(a=>a.campaign===c.id&&!a.done&&a.end>=date))rows.push([esc(c.title),esc(loc(a.loc).type),`${esc(loc(a.loc).name)} · ${esc(a.slot)}`,`${a.start} ~ ${a.end}`,'<span class="badge gray">예정 배정 · 부착 미확인</span>',esc(a.vendor)])}
 $('#distribution-table').innerHTML=table(['홍보물','매체 유형','위치 · 게시면','게시 계획 기간','현장 · 계획 구분','담당 업체'],rows,'이 기준일에 표시할 배치가 없습니다.');
}
function renderInventory(){
 const d=$('#inventory-date').value,t=$('#inventory-type').value,q=$('#inventory-search').value.trim().toLowerCase();
 const ls=locations.filter(l=>(!t||typeMatches(t,l.type))&&[l.id,l.name,l.address,l.detail].join(' ').toLowerCase().includes(q));
 $('#inventory-summary').innerHTML=table(['매체 유형','위치 수','전체 게시면','부착 확인','기간 경과','빈 게시면'],mediaTypes.filter(x=>typeMatches(t,x)).map(type=>{const found=ls.filter(l=>l.type===type),ss=found.flatMap(l=>l.slots.map(s=>current(l.id,s,d)));return [type,found.length,ss.length,ss.filter(Boolean).length,ss.filter(p=>p&&p.end<d).length,ss.filter(p=>!p).length]}),'표시할 매체가 없습니다.');
 $('#inventory-table').innerHTML=table(['위치 · 게시면','매체 유형','세부 위치','현재 홍보물','현장 상태','다음 확정 배정'],ls.flatMap(l=>l.slots.map(s=>{const p=current(l.id,s,d),next=allocationsFor(l.id,s).filter(a=>!a.done&&a.end>=d).sort((a,b)=>a.start.localeCompare(b.start))[0];return [`<button class="text-button" data-open-location="${l.id}">${esc(l.name)} · ${esc(s)} ↗</button><small>${l.id}</small>`,l.type,esc(l.detail),esc(camp(p?.campaign)?.title||'없음'),badge(status(p,d)),next?`${esc(camp(next.campaign)?.title)}<small>${next.start} ~ ${next.end}</small>`:'—']})),'조건에 맞는 위치가 없습니다.');
}
function renderCapacity(){
 const p=plannerValues(),surfaces=allSurfaces(),rows=surfaces.map(s=>({...s,...capacityFor(s,p.start,p.end,p.campaign)}));
 const eligible=rows.filter(r=>['available','conditional'].includes(r.code));
 const eligibleKeys=new Set(eligible.map(r=>r.key));planSelection=new Set([...planSelection].filter(k=>eligibleKeys.has(k)));
 const cutoff=p.start&&Number.isInteger(p.lead)&&p.lead>=0&&p.lead<=60?addDays(p.start,-p.lead):'';
 $('#plan-deadline').textContent=cutoff?`${cutoff}까지 접수·제작 준비 시작 · 부착 작업 마감 ${p.start}`:'기간과 준비일을 입력하세요.';
 $('#plan-deadline').classList.toggle('deadline-late',!!cutoff&&cutoff<dateLocal(new Date()));
 $('#capacity-summary').innerHTML=table(['매체 유형','전체 면','배정 가능','철거 후 가능','일정 충돌','유형 불일치'],mediaTypes.map(t=>{const a=rows.filter(r=>r.type===t);return [t,a.length,a.filter(r=>r.code==='available').length,a.filter(r=>r.code==='conditional').length,a.filter(r=>['occupied','reserved'].includes(r.code)).length,a.filter(r=>r.code==='incompatible').length]}),'');
 $('#plan-selection-count').textContent=`선택 ${planSelection.size} / 목표 ${p.quantity||0}면 · 기간 내 가용 ${eligible.length}면 (철거 조건 포함) · 부족 ${Math.max(0,(p.quantity||0)-eligible.length)}면`;
 $('#capacity-targets').innerHTML=table(['선택','매체 · 위치','게시면','가용 판정','일정 · 선행 조건'],rows.slice(0,100).map(r=>[`<input type="checkbox" aria-label="${esc(loc(r.loc).name+' '+r.slot)} 선택" data-plan-target="${esc(r.key)}" ${planSelection.has(r.key)?'checked':''} ${!['available','conditional'].includes(r.code)?'disabled':''}>`,`${esc(loc(r.loc).name)}<small>${r.type} · ${r.loc}</small>`,esc(r.slot),`<span class="badge ${r.code==='available'?'green':r.code==='conditional'?'amber':'gray'}">${r.label}</span>`,esc(r.reason)]),'등록된 게시면이 없습니다.');
 const weeks=[0,1,2,3].map(i=>({start:p.start?addDays(p.start,i*7):'',end:p.start?addDays(p.start,i*7+6):''}));
 $('#weekly-capacity').innerHTML=table(['매체 유형',...weeks.map(w=>w.start?`${w.start.slice(5)} ~ ${w.end.slice(5)}`:'기간 선택')],mediaTypes.map(t=>[t,...weeks.map(w=>{const results=surfaces.filter(s=>s.type===t).map(s=>capacityFor(s,w.start,w.end,p.campaign));const free=results.filter(r=>r.code==='available').length,conditional=results.filter(r=>r.code==='conditional').length;return `<strong>${free+conditional}면</strong><small>철거 조건 ${conditional}면 포함</small>`})]),'');
 $('#saved-plans').innerHTML=table(['홍보물 · 목표 물량','게시 계획','제작·접수 마감','상태','계획 관리'],(state.plans||[]).map(a=>[`${esc(camp(a.campaign)?.title)} · ${a.quantity}면`,`${a.start} ~ ${a.end}`,addDays(a.start,-a.lead),`<span class="badge ${a.status==='확정'?'green':'gray'}">${a.status}</span>`,a.status==='초안'?`<button class="text-button" data-edit-plan="${a.id}">계획 열기 →</button> <button class="text-button" data-delete-plan="${a.id}">초안 삭제</button>`:`배정 ${a.allocationIds?.length||0}건 · 작업 생성 완료`]),'저장한 계획이 없습니다. 초안은 가용 물량을 예약하지 않습니다.');
 $('#editing-plan-label').textContent=editingPlan?'저장한 초안 수정 중':'새 배정 계획';
}
function renderPlanning(){
 if(!plannerReady)return;
 for(const selector of ['#report-campaign','#plan-campaign']){const el=$(selector),value=el.value;el.innerHTML=(selector==='#report-campaign'?'<option value="">전체 홍보물</option>':'')+state.campaigns.map(c=>`<option value="${c.id}">${esc(c.title)} · ${esc(c.kind)}</option>`).join('');if(state.campaigns.some(c=>c.id===value)||!value&&selector==='#report-campaign')el.value=value;}
 campaignDistribution();renderInventory();renderCapacity();
}
function setupPlanning(){
 $('nav').insertAdjacentHTML('beforeend','<button data-view="report">▥ <span>홍보물별 배치</span></button><button data-view="inventory">▦ <span>유형 · 위치 현황</span></button><button data-view="planner">▧ <span>물량 · 배정 계획</span></button>');
 $('footer').insertAdjacentHTML('beforebegin',`<section id="view-report" hidden><div class="filters"><label>배치 기준일 <input id="report-date" type="date" value="${today}"></label><select id="report-campaign" aria-label="홍보물 선택"></select></div><div id="distribution-summary" class="distribution-grid"></div><div class="section-bar"><h2>위치별 배치 상세</h2><span class="muted">현장 부착 확인과 미완료 배정은 별도 행으로 표시합니다.</span></div><div id="distribution-table"></div></section>
 <section id="view-inventory" hidden><div class="filters"><label>게시 기준일 <input id="inventory-date" type="date" value="${today}"></label><select id="inventory-type" aria-label="현황 매체 유형"><option value="">전체 유형</option>${mediaTypes.map(t=>`<option>${t}</option>`).join('')}</select><input id="inventory-search" aria-label="위치 현황 검색" placeholder="위치명·매체번호·주소 검색"></div><div id="inventory-summary"></div><div class="section-bar"><h2>위치 · 게시면 현황</h2><span class="muted">위치 수와 게시면 수를 구분합니다.</span></div><div class="form-note" style="margin-bottom:15px">지하철 예시 데이터는 역사 게시면만 포함합니다. 호선·편성·차량별 전동차 매체는 실제 대장 확보 후 별도 등록해야 합니다.</div><div id="inventory-table"></div></section>
 <section id="view-planner" hidden><div class="planner-box"><div class="section-bar"><h2 id="editing-plan-label">새 배정 계획</h2><button class="text-button" id="clear-plan">새 계획 작성 ↗</button></div><div class="planner-inputs"><label>배정할 홍보물<select id="plan-campaign"></select></label><label>게시 시작일<input id="plan-start" type="date" value="${shift(3)}" min="${today}"></label><label>게시 종료일<input id="plan-end" type="date" value="${shift(30)}" min="${today}"></label><label>제작 준비일 (달력일)<input id="plan-lead" type="number" min="0" max="60" value="2"></label><label>목표 물량 (면)<input id="plan-quantity" type="number" min="1" max="10000" value="2"></label><label>작업 업체<select id="plan-vendor"><option>한빛미디어 (예시)</option><option>도시애드 (예시)</option></select></label></div><p id="plan-deadline" class="deadline"></p><label class="muted">현장 전달 사항<textarea id="plan-note" rows="2" maxlength="500" placeholder="규격·작업 순서·현장 유의사항"></textarea></label></div><div class="section-bar"><h2>선택 기간의 배정 가능 물량</h2><span class="muted">게시 종료일 다음 날부터 다음 배정 가능</span></div><div id="capacity-summary"></div><div class="section-bar"><h2>시기별 가용 물량 전망</h2><span class="muted">게시 시작일부터 4주 · 해당 주 전체가 비는 면 기준</span></div><div id="weekly-capacity"></div><div class="section-bar"><h2>배정할 위치 선택</h2><button class="ghost" id="auto-select">목표 물량 자동 선택</button></div><p id="plan-selection-count" class="selection-count" aria-live="polite"></p><div id="capacity-targets"></div><div class="form-note" style="margin-top:15px">‘철거 후 가능’은 기존 게시 기간은 끝나지만 철거·교체 확인이 필요한 물량입니다. 초안은 물량을 예약하지 않으며 확정 시 일정 충돌과 마감을 다시 검사합니다. 영상은 화면 전체 기간 단위의 시제품이며 시간대별 송출 슬롯은 포함하지 않습니다.</div><div class="plan-actions"><button class="ghost" id="save-plan">계획 초안 저장</button><button class="primary" id="confirm-plan">배정 검토 · 확정</button></div><div id="plan-error" class="form-error" role="alert"></div><div class="section-bar"><h2>저장된 배정 계획</h2></div><div id="saved-plans"></div></section>`);
 plannerReady=true;renderPlanning();
 ['#report-date','#report-campaign'].forEach(s=>$(s).addEventListener('input',campaignDistribution));
 ['#inventory-date','#inventory-type','#inventory-search'].forEach(s=>$(s).addEventListener('input',renderInventory));
 ['#plan-campaign','#plan-start','#plan-end','#plan-lead','#plan-quantity'].forEach(s=>$(s).addEventListener('input',()=>{$('#plan-error').textContent='';renderCapacity()}));
 $('#clear-plan').onclick=()=>{editingPlan='';planSelection.clear();$('#plan-note').value='';renderCapacity()};
 $('#auto-select').onclick=()=>{const p=plannerValues();if(!Number.isInteger(p.quantity)||p.quantity<1){toast('목표 물량을 입력하세요.');return}const rows=allSurfaces().map(s=>({...s,...capacityFor(s,p.start,p.end,p.campaign)})).filter(s=>['available','conditional'].includes(s.code)).sort((a,b)=>(a.code==='conditional')-(b.code==='conditional'));planSelection=new Set(rows.slice(0,p.quantity).map(s=>s.key));renderCapacity();if(rows.length<p.quantity)toast(`가용 물량이 ${p.quantity-rows.length}면 부족합니다. 기간이나 목표 물량을 조정하세요.`)};
 $('#save-plan').onclick=()=>{const p=plannerValues();const error=evaluatePlan(p,false);if(error){$('#plan-error').textContent=error;return}const next=structuredClone(state);next.plans=next.plans||[];const record={...p,id:p.id||uid('plan'),status:'초안',updatedAt:new Date().toISOString()},i=next.plans.findIndex(a=>a.id===record.id);if(i<0)next.plans.push(record);else next.plans[i]=record;if(commit(next)){editingPlan=record.id;renderPlanning();toast('계획 초안을 저장했습니다. 물량은 아직 예약되지 않았습니다.')}};
 $('#confirm-plan').onclick=()=>{const p=plannerValues(),error=evaluatePlan(p);if(error){$('#plan-error').textContent=error;return}const conditions=p.targets.filter(k=>capacityFor(allSurfaces().find(s=>s.key===k),p.start,p.end,p.campaign).code==='conditional').length;modal('배정 계획 검토',`<div class="form-note"><b>${esc(camp(p.campaign).title)} · ${p.targets.length}면</b><br>게시 ${p.start} ~ ${p.end}<br>제작·접수 마감 ${addDays(p.start,-p.lead)}<br>업체 ${esc(p.vendor)}<br>철거·교체 선행 확인 필요 ${conditions}면</div><p style="margin:15px 0">${p.targets.map(k=>{const s=allSurfaces().find(s=>s.key===k);return esc(loc(s.loc).name+' · '+s.slot)}).join('<br>')}</p><div class="form-error" id="confirm-plan-error" role="alert"></div><button class="primary" id="commit-plan">${p.targets.length}면 배정 확정 · 작업 생성</button>`);$('#commit-plan').onclick=()=>{const result=confirmPlan(p);if(result.error){$('#confirm-plan-error').textContent=result.error;return}editingPlan='';planSelection.clear();$('#modal').close();render();toast(`${p.targets.length}면 배정을 확정하고 작업을 생성했습니다.`)}};
 document.addEventListener('change',e=>{if(e.target.dataset.planTarget){if(e.target.checked)planSelection.add(e.target.dataset.planTarget);else planSelection.delete(e.target.dataset.planTarget);renderCapacity()}});
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.openLocation){$('#asof').value=view==='report'?$('#report-date').value:$('#inventory-date').value;$('#search').value='';$('#type-filter').value='';$('#status-filter').value='';navigate('map');selectLocation(b.dataset.openLocation)}if(b.dataset.reportCampaign){$('#report-campaign').value=b.dataset.reportCampaign;campaignDistribution()}if(b.dataset.editPlan){const p=(state.plans||[]).find(p=>p.id===b.dataset.editPlan);if(!p)return;editingPlan=p.id;planSelection=new Set(p.targets);for(const [id,k] of [['campaign','campaign'],['start','start'],['end','end'],['lead','lead'],['quantity','quantity'],['vendor','vendor'],['note','note']])$('#plan-'+id).value=p[k]||'';renderCapacity();$('#view-planner').scrollIntoView({behavior:'smooth'})}if(b.dataset.deletePlan){const id=b.dataset.deletePlan;modal('계획 초안 삭제','<p>이 초안을 삭제합니다. 확정 배정과 현장 작업에는 영향이 없습니다.</p><button class="primary" id="delete-plan-confirm" style="margin-top:15px">초안 삭제</button>');$('#delete-plan-confirm').onclick=()=>{if(commit({...state,plans:(state.plans||[]).filter(p=>p.id!==id)})){if(editingPlan===id){editingPlan='';planSelection.clear()}$('#modal').close();renderPlanning();toast('초안을 삭제했습니다.')}}}});
}
setupPlanning();

/* Independent product analysis. Never changes report.json sales totals. */
(()=>{
  let data,root,activeChannel='all',activePeriod='total',activeProduct='isotonic-gel',productPicked=false,ready=false,mode='flow',flowTimer=null,flowTick=0;
  const fmt=n=>n==null?'':Number(n).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
  const share=(v,total)=>total>0&&v!=null?`${(v/total*100).toFixed(2)}%`:'';
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const nsum=values=>values.some(v=>v!=null)?Math.round(values.reduce((a,b)=>a+(b||0),0)*1000)/1000:null;
  const currentPeriod=()=>data.periods.find(p=>p.id===activePeriod);
  const value=r=>activePeriod==='total'?r.total:r.weeks[currentPeriod().index];
  const channelName=id=>id==='all'?'全渠道':data.channels.find(c=>c.id===id)?.name||id;
  function entries(channel=activeChannel){return data.products.map(p=>({...p,value:nsum(data.rows.filter(r=>(channel==='all'||r.channel===channel)&&r.product===p.id).map(value))}));}
  const ordered=items=>[...items].sort((a,b)=>(b.value??-1)-(a.value??-1));
  function init(){
    root=document.querySelector('#products');if(ready||!root)return;
    ready=true;boot.disconnect();
    root.innerHTML='<div class="pd-loading" role="status">正在加载产品销售结构…</div>';
    load();
  }
  async function load(){
    try{const res=await fetch('product-structure.json?v=20261130');if(!res.ok)throw new Error('Product data unavailable');data=await res.json();mount();}
    catch(error){root.innerHTML='<div class="pd-loading" role="status">产品结构暂未加载成功。<button type="button" class="pd-retry">重新加载</button></div>';root.querySelector('button').onclick=load;console.error(error);}
  }
  function mount(){
    root.innerHTML=`<div class="section-head pd-heading"><div><div class="label">PRODUCT / CHANNEL / FLOW</div><h2>产品销售结构</h2><p>点渠道，看产品；点产品，追踪销售从哪里来。</p></div><div class="pd-period" aria-label="产品结构统计期间">${data.periods.map(p=>`<button type="button" data-pd-period="${p.id}" aria-pressed="${p.id===activePeriod}">${safe(p.label)}</button>`).join('')}</div></div><div class="pd-shell"><div class="pd-topline"><div><h3 id="pd-view-title">全渠道 · 产品占比</h3><p id="pd-period-label"></p></div><div class="mix-view-switch"><button data-mix-view="flow" aria-pressed="true">销售流向</button><button data-mix-view="donut" aria-pressed="false">占比环</button><button data-flow-play aria-pressed="false">演示渠道 ▷</button></div></div><div class="pd-channel-list" aria-label="选择产品分析渠道"><button data-pd-channel="all" aria-pressed="true">全渠道</button>${data.channels.map(c=>`<button data-pd-channel="${c.id}" aria-pressed="false">${safe(c.name)}</button>`).join('')}</div><div id="pd-analysis" aria-live="polite" aria-atomic="false"></div><div id="pd-focus"></div></div><div class="pd-overview"><div class="pd-overview-title"><div><h3>各渠道的产品结构</h3><p>点击彩色区段，同时选中渠道与产品；色块宽度代表销售占比。</p></div><button type="button" id="pd-export">导出明细 ↓</button></div><div id="pd-composition" class="pd-composition"></div><div class="pd-stack-key">${data.products.map(p=>`<span><i style="background:${p.color}"></i>${safe(p.name)}</span>`).join('')}</div></div><p class="pd-note">产品支付：累计11.01—29日／本周11.20—27日 · 旺店通系统拆品，11月抖音应用物料归回；包装、跑鞋及物料不计入营养产品占比分母。<a href="${safe(data.meta.sourceUrl)}" target="_blank" rel="noopener">查看数据驾驶舱 ↗</a></p><details class="pd-details"><summary>渠道 × 产品 · 完整金额与占比 ＋</summary><div id="pd-matrix" class="tablewrap"></div><p>分公司没有拆品数据；京东自营、视频号在当前网店销售口径下无付费产品记录。此处产品支付与上方金山动销分别统计。</p></details>`;
    root.addEventListener('click',onClick);
    root.addEventListener('keydown',e=>{if(e.target.matches('.pd-arc,.mix-node,.mix-route')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
    root.addEventListener('pointermove',hoverRoute,{passive:true});
    root.addEventListener('pointerout',e=>{if(!e.relatedTarget?.closest?.('.mix-canvas')){root.querySelector('.mix-canvas')?.classList.remove('is-hovering');root.querySelector('#mix-tooltip')?.classList.remove('visible');}});
    root.querySelector('#pd-export').onclick=exportCsv;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlow();});
    document.addEventListener('report-motion',e=>{if(!e.detail.live)stopFlow();});
    document.addEventListener('report-product-filter',e=>{stopFlow();activeChannel=data.channels.some(c=>c.id===e.detail.channel)?e.detail.channel:'all';activePeriod=e.detail.period==='week'?'week':'total';productPicked=false;mode='flow';render();});
    render();
  }
  function stopFlow(){if(flowTimer){clearInterval(flowTimer);flowTimer=null;}root?.querySelector('[data-flow-play]')?.setAttribute('aria-pressed','false');const b=root?.querySelector('[data-flow-play]');if(b)b.textContent='演示渠道 ▷';}
  function onClick(e){
    const play=e.target.closest('[data-flow-play]');if(play){if(flowTimer){stopFlow();return;}if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const all=data.channels.filter(c=>nsum(entries(c.id).map(p=>p.value))>0);const step=()=>{if(document.hidden){stopFlow();return;}activeChannel=all[flowTick++%all.length]?.id||'all';productPicked=false;render();};if(!all.length)return;step();flowTimer=setInterval(step,2000);play.textContent='暂停演示 Ⅱ';play.setAttribute('aria-pressed','true');return;}
    const view=e.target.closest('[data-mix-view]');if(view){mode=view.dataset.mixView;render();return;}
    const pair=e.target.closest('[data-flow-channel][data-flow-product]');if(pair){stopFlow();activeChannel=pair.dataset.flowChannel;activeProduct=pair.dataset.flowProduct;productPicked=true;render();return;}
    const period=e.target.closest('[data-pd-period]');if(period){stopFlow();activePeriod=period.dataset.pdPeriod;productPicked=false;render();return;}
    const channel=e.target.closest('[data-pd-channel]');if(channel){stopFlow();activeChannel=channel.dataset.pdChannel;productPicked=false;render();return;}
    const product=e.target.closest('[data-pd-product]');if(product){stopFlow();chooseProduct(product.dataset.pdProduct);}
  }
  function chooseProduct(id){activeProduct=id;productPicked=true;render();}
  function hoverRoute(e){const graph=e.target.closest('.mix-canvas');if(!graph)return;const target=e.target.closest('[data-flow-label],.mix-node');const c=target?.dataset.flowChannel||target?.dataset.pdChannel,p=target?.dataset.flowProduct||target?.dataset.pdProduct;graph.classList.toggle('is-hovering',!!target);graph.querySelectorAll('.mix-route').forEach(r=>r.classList.toggle('is-hovered',!!target&&(!c||c===r.dataset.flowChannel)&&(!p||p===r.dataset.flowProduct)));const tip=root.querySelector('#mix-tooltip');if(target?.dataset.flowLabel){const rect=graph.getBoundingClientRect();tip.textContent=target.dataset.flowLabel;tip.style.left=Math.min(e.clientX-rect.left+12,rect.width-245)+'px';tip.style.top=Math.max(5,e.clientY-rect.top-45)+'px';tip.classList.add('visible');}else tip.classList.remove('visible');}
  function flowDiagram(items,total){
    const all=ordered(entries('all')),allTotal=nsum(all.map(p=>p.value))||0,cs=data.channels.map(c=>({...c,value:nsum(entries(c.id).map(p=>p.value))||0})).sort((a,b)=>b.value-a.value),ps=all.map(p=>({...p,value:items.find(x=>x.id===p.id)?.value||0})),H=450,cY=i=>38+i*374/Math.max(cs.length-1,1),pY=i=>38+i*374/Math.max(ps.length-1,1);let edges='';
    cs.forEach((c,ci)=>ps.forEach((p,pi)=>{const v=entries(c.id).find(x=>x.id===p.id)?.value||0;if(v<=0)return;const dim=(activeChannel!=='all'&&activeChannel!==c.id)||(productPicked&&activeProduct!==p.id),path=`M178 ${cY(ci)} C340 ${cY(ci)},455 ${pY(pi)},610 ${pY(pi)}`,label=`${c.name} → ${p.name} · ¥${fmt(v)} · 占本渠道 ${share(v,c.value)}`;edges+=`<g class="mix-route ${dim?'is-dim':''}" role="button" tabindex="0" data-flow-channel="${c.id}" data-flow-product="${p.id}" data-flow-label="${safe(label)}" aria-label="${safe(label)}"><path class="mix-ribbon" d="${path}" stroke="${p.color}" stroke-width="${Math.max(1.3,v/Math.max(allTotal,1)*135)}"/><path class="mix-current" d="${path}" stroke="${p.color}" style="--phase:${(ci+pi)*-.37}s"/><title>${safe(label)}</title></g>`;}));
    return `<div class="mix-canvas"><div class="mix-flow-key"><span>渠道 / 产品支付</span><span>${channelName(activeChannel)} / 产品占比</span></div><svg class="mix-graph" viewBox="0 0 850 ${H}" aria-label="渠道到每款产品的销售流向">${edges}${cs.map((c,i)=>`<g class="mix-node mix-channel-node ${activeChannel===c.id?'is-selected':''} ${c.value===0?'is-empty':''}" role="button" tabindex="0" data-pd-channel="${c.id}" aria-label="流向图选择${c.name}渠道"><rect x="0" y="${cY(i)-17}" width="178" height="34" rx="10"/><circle cx="13" cy="${cY(i)}" r="3"/><text class="mix-node-name" x="25" y="${cY(i)-2}">${safe(c.name)}</text><text class="mix-node-value" x="25" y="${cY(i)+12}">¥${fmt(c.value)}</text><text class="mix-node-pct" x="167" y="${cY(i)+3}" text-anchor="end">${share(c.value,allTotal)}</text></g>`).join('')}${ps.map((p,i)=>`<g class="mix-node mix-product-node ${productPicked&&activeProduct===p.id?'is-selected':''}" role="button" tabindex="0" data-pd-product="${p.id}" aria-label="流向图选择${safe(p.name)}产品"><rect x="610" y="${pY(i)-17}" width="240" height="34" rx="10"/><image href="${safe(p.image)}" x="616" y="${pY(i)-14}" width="27" height="29" preserveAspectRatio="xMidYMid meet"/><text class="mix-node-name" x="649" y="${pY(i)-2}">${safe(p.name)}</text><text class="mix-node-value" x="649" y="${pY(i)+12}">¥${fmt(p.value)}</text><text class="mix-node-pct" x="839" y="${pY(i)+4}" text-anchor="end" fill="${p.color}">${share(p.value,total)||'0.00%'}</text></g>`).join('')}</svg><div class="mix-flow-foot"><span><i></i>线宽映射产品销售贡献</span><span>悬停看路径 · 点击联动</span></div><div id="mix-tooltip" role="status"></div></div>`;
  }
  function donut(items,total){
    const circumference=2*Math.PI*119;let start=0;const arcs=[];const selected=items.find(p=>p.id===activeProduct);
    for(const p of items){if(!(p.value>0)||!total)continue;const fraction=p.value/total;const gap=Math.min(2.4,fraction*circumference*.12);const length=fraction*circumference-gap;
      arcs.push(`<circle class="pd-arc ${p.id===activeProduct?'is-selected':''}" role="button" tabindex="0" data-pd-product="${p.id}" aria-label="${safe(p.name)}，${fmt(p.value)}元，占比${share(p.value,total)}" aria-pressed="${p.id===activeProduct}" cx="160" cy="160" r="119" fill="none" stroke="${p.color}" stroke-width="40" stroke-dasharray="${length} ${circumference-length}" stroke-dashoffset="${-start*circumference}" transform="rotate(-90 160 160)"><title>${safe(p.name)} · ${share(p.value,total)} · ¥${fmt(p.value)}</title></circle>`);start+=fraction;
    }
    return `<svg class="pd-donut" viewBox="0 0 320 320" aria-label="${safe(channelName(activeChannel))}产品销售占比环形图"><circle class="pd-donut-base" cx="160" cy="160" r="119" fill="none" stroke-width="40"/>${arcs.join('')}<g class="pd-donut-center"><text class="pd-center-label" x="160" y="143" text-anchor="middle">${productPicked?safe(selected.name):(activeChannel==='all'?'已报产品合计':safe(channelName(activeChannel)))}</text><text class="pd-center-value" x="160" y="177" text-anchor="middle">${fmt(productPicked?selected.value:total)}</text><text class="pd-center-unit" x="160" y="201" text-anchor="middle">${productPicked?'占比 '+share(selected.value,total):'销售金额 / 元'}</text></g></svg>`;
  }
  function render(){
    const previousGraphScroll=root.querySelector('.mix-stage-graph')?.scrollLeft||0;
    const focused=document.activeElement;let focusSelector=null;
    if(focused?.matches?.('.mix-route'))focusSelector=`.mix-route[data-flow-channel="${CSS.escape(focused.dataset.flowChannel)}"][data-flow-product="${CSS.escape(focused.dataset.flowProduct)}"]`;
    else if(focused?.dataset?.pdProduct){const kind=['mix-product-card','mix-leader','mix-product-node','pd-arc'].find(c=>focused.classList.contains(c));if(kind)focusSelector=`.${kind}[data-pd-product="${CSS.escape(focused.dataset.pdProduct)}"]`;}
    else if(focused?.matches?.('.mix-channel-node'))focusSelector=`.mix-channel-node[data-pd-channel="${CSS.escape(focused.dataset.pdChannel)}"]`;
    const items=entries(),total=nsum(items.map(p=>p.value))||0,sorted=ordered(items),period=currentPeriod();
    if(!productPicked)activeProduct=sorted.find(p=>p.value>0)?.id||data.products[0].id;
    root.querySelector('#pd-view-title').innerHTML=`${safe(channelName(activeChannel))}<span>营养产品销售额</span><strong>¥${fmt(total)}</strong>`;
    root.querySelector('#pd-period-label').textContent=(activePeriod==='total'?'11.01—11.29':period.range)+' · 单品支付 / 套餐已拆分';
    root.querySelectorAll('[data-pd-period]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pdPeriod===activePeriod));
    root.querySelectorAll('[data-pd-channel]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pdChannel===activeChannel));
    root.querySelectorAll('[data-mix-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mixView===mode));
    const play=root.querySelector('[data-flow-play]');play.textContent=flowTimer?'暂停演示 Ⅱ':'演示渠道 ▷';play.setAttribute('aria-pressed',String(!!flowTimer));
    const leaders=sorted.filter(p=>p.value>0).slice(0,3);
    root.querySelector('#pd-analysis').innerHTML=`<div class="mix-stage"><div class="mix-stage-graph">${mode==='flow'?flowDiagram(items,total):`<div class="mix-donut-view">${donut(items,total)}<div><b>${items.filter(p=>p.value>0).length}款有动销</b><p>点击色环查看产品去向</p></div></div>`}</div><aside class="mix-leaders"><h4>当前筛选 TOP3 <small>销售占比</small></h4>${leaders.length?leaders.map((p,i)=>`<button class="mix-leader" data-pd-product="${p.id}" aria-pressed="${p.id===activeProduct}" style="--p:${p.color}"><span class="mix-rank">0${i+1}</span><img src="${p.image}" alt="${safe(p.name)}"><div><b>${safe(p.name)}</b><strong>${share(p.value,total)}</strong><small>¥${fmt(p.value)}</small></div><span class="mix-leader-arrow">↗</span></button>`).join(''):'<div class="mix-empty">当前筛选暂无网店支付产品记录</div>'}</aside></div><div class="mix-products-title"><h4>每一款产品的销售占比</h4><span>点击产品，联动路径与渠道贡献</span></div><div class="mix-product-grid">${sorted.map(p=>`<button class="mix-product-card" data-pd-product="${p.id}" aria-pressed="${p.id===activeProduct}" style="--p:${p.color}"><img src="${p.image}" alt="${safe(p.name)}" loading="eager"><b>${safe(p.name)}</b><strong>${share(p.value,total)||'0.00%'}</strong><span>¥${fmt(p.value||0)}</span><i><em style="width:${total?p.value/total*100:0}%"></em></i></button>`).join('')}</div>`;
    renderFocus(items,total);renderComposition();renderMatrix();
    const graph=root.querySelector('.mix-stage-graph');if(graph)graph.scrollLeft=previousGraphScroll;
    if(focusSelector)root.querySelector(focusSelector)?.focus({preventScroll:true});
    animate();
  }
  function renderFocus(items,total){
    const p=items.find(p=>p.id===activeProduct),dest=data.channels.map(c=>({...c,value:entries(c.id).find(x=>x.id===p.id).value}));
    const productTotal=nsum(dest.map(x=>x.value)),max=Math.max(productTotal||0,1);
    root.querySelector('#pd-focus').innerHTML=`<div class="pd-focus" style="--product-color:${p.color}"><div class="pd-focus-product"><img src="${p.image}" alt="${safe(p.name)}透明产品图"><div><span class="label">SELECTED PRODUCT / ${safe(channelName(activeChannel))}</span><h4>${safe(p.name)}</h4><div class="pd-focus-numbers"><span>销售额 / 元<strong>${fmt(p.value)||'—'}</strong></span><span>${activeChannel==='all'?'全渠道产品占比':'本渠道产品占比'}<strong>${share(p.value,total)||'—'}</strong></span></div><p>${activeChannel==='all'?`下方查看这款产品分别在哪些渠道销售。`:productTotal>0&&p.value!=null?`本渠道贡献了这款产品全渠道销售额的 ${share(p.value,productTotal)}。`:'当前筛选无单品支付金额，不用出库成本替代销售。'}</p></div></div><div class="pd-destination"><h4>这款产品，流向哪些渠道</h4><div class="pd-destination-list">${ordered(dest).map(c=>`<button type="button" data-pd-channel="${c.id}" aria-label="查看${safe(c.name)}产品结构"><span>${safe(c.name)}</span><i><em style="width:${c.value==null?0:c.value/max*100}%"></em></i><b>${share(c.value,productTotal)||'0.00%'}<small>¥${fmt(c.value||0)}</small></b></button>`).join('')}</div><small>金额 / 元 · 点击渠道联动上方结构</small></div></div>`;
  }
  function renderComposition(){
    const allTotal=nsum(entries('all').map(p=>p.value))||0;
    root.querySelector('#pd-composition').innerHTML=data.channels.map(c=>{const items=ordered(entries(c.id)),total=nsum(items.map(x=>x.value))||0;return `<div class="pd-composition-row ${c.id===activeChannel?'is-selected':''}"><button class="mix-composition-name" data-pd-channel="${c.id}" aria-pressed="${c.id===activeChannel}"><b>${safe(c.name)} ↗</b><small>产品支付贡献 ${share(total,allTotal)||'0.00%'}</small></button><div class="pd-stack" aria-label="${safe(c.name)}产品销售构成">${items.filter(p=>p.value>0).map(p=>`<button class="mix-stack-part" data-flow-channel="${c.id}" data-flow-product="${p.id}" style="width:${p.value/total*100}%;--p:${p.color}" title="${safe(c.name)} / ${safe(p.name)} ${share(p.value,total)} · ¥${fmt(p.value)}" aria-label="${safe(c.name)}的${safe(p.name)}，占比${share(p.value,total)}"><span>${p.value/total>.12?share(p.value,total):''}</span></button>`).join('')}${total===0?'<span class="mix-zero">暂无付费产品</span>':''}</div><b>¥${fmt(total)}</b></div>`}).join('');
  }
  function renderMatrix(){
    root.querySelector('#pd-matrix').innerHTML=`<table><thead><tr><th>${safe(currentPeriod().label)}<br>渠道 / 产品</th>${data.products.map(p=>`<th>${safe(p.name)}</th>`).join('')}<th>产品合计</th></tr></thead><tbody>${[{id:'all',name:'全渠道已报'},...data.channels].map(c=>{const items=entries(c.id),total=nsum(items.map(p=>p.value));return `<tr><td>${safe(c.name)}</td>${items.map(p=>`<td>${fmt(p.value)}${p.value!=null&&total>0?`<br><small>${share(p.value,total)}</small>`:''}</td>`).join('')}<td><b>${fmt(total)}</b></td></tr>`}).join('')}</tbody></table>`;
  }
  function animate(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('page-motion-paused'))return;
    root.querySelectorAll('.pd-donut,.pd-focus-product').forEach(el=>el.animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'}));
  }
  function exportCsv(){
    const rows=[['期间','渠道','产品','销售额（元）','本渠道产品占比'],...[{id:'all',name:'全渠道已报'},...data.channels].flatMap(c=>{const items=entries(c.id),total=nsum(items.map(x=>x.value));return items.map(p=>[currentPeriod().label,c.name,p.name,p.value??'',share(p.value,total)]);})];
    const quote=v=>'"'+String(v).replace(/"/g,'""')+'"';
    const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`动力之巅_产品结构_${activePeriod}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const boot=new MutationObserver(init);boot.observe(document.querySelector('#app'),{childList:true});init();
})();

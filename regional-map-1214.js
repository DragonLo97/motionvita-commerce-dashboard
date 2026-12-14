(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const amount = cents => (cents / 100).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const number = value => value.toLocaleString('zh-CN');
  const share = (part, total) => total ? (100 * part / total).toFixed(1) + '%' : '—';
  const escape = str => String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  const short = name => name.replace(/(维吾尔自治区|壮族自治区|回族自治区|自治区|特别行政区|省|市)$/, '');
  const fresh = () => ({orders: 0, paid: 0});
  const bump = (obj, count, cents) => { obj.orders += count; obj.paid += cents; };
  function add(map, id, count, cents) {
    if (!map.has(id)) map.set(id, fresh());
    bump(map.get(id), count, cents);
  }
  function ranked(map, metric) {
    return [...map.entries()].sort((a,b) => b[1][metric] - a[1][metric] || b[1].orders - a[1].orders || a[0].localeCompare(b[0]));
  }
  function allDays(from, to) {
    const days = [];
    for (let t=Date.parse(from+'T00:00:00Z'), end=Date.parse(to+'T00:00:00Z'); t<=end; t+=86400000)
      days.push(new Date(t).toISOString().slice(0,10));
    return days;
  }
  let dataset={}, serial = 0;
  const load = gel => dataset[gel] ||= Promise.all(['assets/commerce-atlas.json',gel?'assets/gel-1118.json':'assets/regions-1214.json'].map(async name => {
    const r = await fetch(new URL(name,base));
    if (!r.ok) throw new Error('region data');
    return r.json();
  })).catch(error => { dataset[gel] = null; throw error; });

  function steps(max) {
    // One legend and the same numeric thresholds apply to every province in this view.
    return [.08,.24,.53,1].map((v,i,a) => Math.max(i+1,Math.ceil(max*v)));
  }
  const ink = ['#23424c','#34636a','#3e8585','#56a99b','#82d1b7'];
  const mark = '#ffba87';

  class RegionMap extends HTMLElement {
    constructor() {
      super();
      this.uid = 'region-' + (++serial);
      this.scope = {from:'2026-12-01',to:'2026-12-14',channel:'all',store:'all',type:'网店销售'};
      this.province = ''; this.city = ''; this.metric = 'paid'; this.tab = 'province';
      this.day = ''; this.query = ''; this.limit = 7;
    }
    connectedCallback() {
      this.abort = new AbortController();
      const opt = {signal:this.abort.signal};
      this.innerHTML = '<p class="rg-loading" role="status">正在读取省市成交汇总…</p>';
      this.addEventListener('click', e => this.clickControl(e),opt);
      this.addEventListener('keydown', e => {
        const region = e.target.closest('svg [role="button"]');
        if (region && (e.key==='Enter' || e.key===' ')) { e.preventDefault(); this.activate(region); }
      },opt);
      this.addEventListener('input', e => {
        if (e.target.matches('[data-rg-search]')) {
          this.query=e.target.value.trim(); this.limit=7; this.updateRanking();
        }
        if (e.target.matches('[data-rg-slider]')) {
          this.stop(); this.day=this.days[+e.target.value] || ''; this.update();
        }
      },opt);
      this.addEventListener('change', e => {
        if (e.target.matches('[data-rg-channel]')) this.setScope({...this.scope,channel:e.target.value});
      },opt);
      this.addEventListener('pointerover', e => this.tip(e),opt);
      this.addEventListener('focusin', e => this.tip(e),opt);
      const clearTip = e => {
        if (!e.relatedTarget?.closest?.('svg [data-rg-place]')) this.hideTip();
      };
      this.addEventListener('pointerout',clearTip,opt); this.addEventListener('focusout',clearTip,opt);
      document.addEventListener('visibilitychange', () => {if (document.hidden) this.stopAndSync();},opt);
      this.motionState = new MutationObserver(() => {
        if (this.timer && this.isStill()) this.stopAndSync();
        else if(this.days && this.$('[data-rg-play]')) this.syncTime();
      });
      this.motionState.observe(document.body,{attributes:true,attributeFilter:['class','data-studio-motion','data-motion']});
      matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
        if (this.isStill()) this.stop();
        if (this.days && this.$('[data-rg-play]')) this.syncTime();
      },opt);
      const signal=this.abort.signal;
      const gel=this.hasAttribute('gel');if(gel)Object.assign(this.scope,{from:'2026-11-18',to:'2026-11-30',channel:'天猫'});else if(this.hasAttribute('report'))Object.assign(this.scope,{from:'2026-12-07',to:'2026-12-12'});load(gel).then(([atlas,data]) => {
        if (signal.aborted) return;
        this.data=data; this.atlas=atlas;
        this.provs=new Map(atlas.provinces.map(p=>[p.id,p]));
        this.cities=new Map(atlas.cities.map(([id,pid,name,x,y])=>[id,{id,pid,name,x,y}]));
        this.build(); this.filter();
      }).catch(() => {
        if (!signal.aborted) this.innerHTML='<p class="rg-loading" role="alert">地图数据未加载。<button type="button" data-rg-retry>重新加载</button></p>';
      });
    }
    disconnectedCallback() { this.stop(); this.abort?.abort(); this.motionState?.disconnect(); }
    $(s) { return this.querySelector(s); }
    isStill() { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.matches('.report-still,.paused,[data-motion="still"]'); }
    hasPaymentGap() {
      const date=this.day || (this.scope.from===this.scope.to ? this.scope.from : '');
      return this.data.paymentGaps.includes(date);
    }
    setScope(scope) {
      const normalized = {from:scope.from,to:scope.to,channel:scope.channel??'all',store:String(scope.store??'all'),type:scope.type??'网店销售'};
      if (Object.keys(normalized).every(k=>this.scope[k]===normalized[k])) return;
      this.scope=normalized; this.day=''; this.province=''; this.city=''; this.query=''; this.tab='province'; this.limit=7;
      this.stop(); if (this.data) this.filter();
    }
    build() {
      const ch = [...new Set([...this.data.stores.map(s=>s.channel).filter(c=>c!=='线下'),'视频号','线上跑团'])];
      this.innerHTML = `<div class="rg-shell">
        <div class="rg-header"><div><h2>${this.hasAttribute('gel')?'能量胶收货分布':'全国成交分布'}</h2><p data-rg-context></p></div>
          <div class="rg-switches">${this.hasAttribute('report')?`<select aria-label="地图渠道" data-rg-channel><option value="all">全部渠道</option>${ch.map(c=>`<option>${escape(c)}</option>`).join('')}</select>`:''}
          <div class="rg-segment" role="group" aria-label="地图着色指标"><button data-rg-metric="paid">支付金额</button><button data-rg-metric="orders">成交单数</button></div></div></div>
        <div class="rg-layout">
          <aside class="rg-reading" aria-label="地域成交指标"><div data-rg-readout></div><div class="rg-trend" data-rg-trend></div></aside>
          <div class="rg-map-col"><div class="rg-map-top"><div class="rg-breadcrumb" data-rg-crumb></div><span>收货地</span></div>
          <div class="rg-map" data-rg-map></div><div class="rg-tooltip" role="status" hidden></div>
          <div class="rg-map-key" data-rg-key></div></div>
          <aside class="rg-ranking"><div class="rg-ranking-top"><h3>成交排行</h3><div class="rg-segment" aria-label="排行维度" role="group"><button data-rg-tab="province">省份</button><button data-rg-tab="city">城市</button></div></div>
          <label class="rg-search"><span aria-hidden="true">⌕</span><input data-rg-search type="search" aria-label="搜索地区" placeholder="搜索省份或城市" autocomplete="off"></label><div class="rg-ranks" data-rg-ranks></div></aside>
        </div>
        <div class="rg-time"><div class="rg-time-actions"><button data-rg-full>整段汇总</button><button data-rg-play>▷ 逐日播放</button></div><input type="range" data-rg-slider min="0" step="1" aria-label="选择付款日期"><output data-rg-time></output></div>
        <p class="rg-foot" data-rg-foot></p></div>`;
    }
    filter() {
      const {data,scope:s}=this;
      this.days=allDays(s.from,s.to);
      this.filtered=data.rows.filter(([di,si,ti]) => data.days[di]>=s.from && data.days[di]<=s.to &&
        (s.type==='all'||s.type===data.types[ti]) && (s.store==='all'||String(si)===s.store) &&
        (s.channel==='all'||data.stores[si].channel===s.channel));
      const channel=this.$('[data-rg-channel]'); if(channel)channel.value=s.channel;
      this.$('[data-rg-search]').value=this.query;
      this.$('[data-rg-context]').textContent=[s.from.slice(5).replace('-','.')+' — '+s.to.slice(5).replace('-','.'),
        s.channel==='all'?'全部渠道':s.channel,s.store==='all'?'':data.stores[+s.store]?.name,
        s.type==='all'?'全部出库业务':s.type].filter(Boolean).join('  /  ');
      this.update();
    }
    aggregate() {
      const provinces=new Map(),cities=new Map(),trend=new Map(),channels=new Map(),total=fresh(),selected=fresh();
      for(const [di,si,,ri,orders,paid] of this.filtered){
        const [pid,cid]=this.data.regions[ri],date=this.data.days[di];
        const inPlace=(!this.province||pid===this.province) && (!this.city||cid===this.city);
        if(inPlace) add(trend,date,orders,paid);
        if(this.day && date!==this.day)continue;
        bump(total,orders,paid); add(provinces,pid,orders,paid);
        if(!this.province || this.province===pid) add(cities,cid,orders,paid);
        if(inPlace){bump(selected,orders,paid);add(channels,this.data.stores[si].channel,orders,paid);}
      }
      return {total,provinces,cities,trend,selected,channels};
    }
    update() {
      this.stats=this.aggregate();
      this.hideTip();
      const missing=this.hasPaymentGap();
      const unavailable=this.hasAttribute('report') && this.scope.channel!=='all' && !this.filtered.length;
      const {total,provinces,cities,selected,channels}=this.stats;
      const label=this.city?this.cities.get(this.city)?.name:this.province?this.provs.get(this.province)?.name:'全国';
      const display=(v,formatter)=>missing||unavailable?'—':formatter(v);
      const leaders=ranked(channels,'paid');
      const reading=this.$('[data-rg-readout]');
      reading.innerHTML=`<h3>${escape(label||'地区待识别')}<small>${this.day?this.day.slice(5).replace('-','.'):'所选期间'}</small></h3>
        <div class="rg-money"><span>支付金额</span><strong><small>¥</small>${display(selected.paid,amount)}</strong></div>
        <dl><div><dt>成交订单</dt><dd>${display(selected.orders,number)}<small>单</small></dd></div>
        <div><dt>${this.province?'占全国支付':'成交省级地区'}</dt><dd>${this.province?(missing?'—':share(selected.paid,total.paid)):display([...provinces.keys()].filter(Boolean).length,number)}</dd></div>
        <div><dt>${this.city?'支付客单价':'成交城市'}</dt><dd>${this.city?(selected.orders?'¥'+amount(Math.round(selected.paid/selected.orders)):'—'):display([...cities.keys()].filter(Boolean).length,number)}</dd></div></dl>
        ${leaders.length?`<p class="rg-leader"><span>支付额最高渠道</span><strong>${escape(leaders[0][0])}</strong> · ${share(leaders[0][1].paid,selected.paid)}</p>`:''}`;
      this.$('[data-rg-crumb]').innerHTML=`<button data-rg-home ${!this.province?'aria-current="location"':''}>全国</button>${this.province?`<span>›</span><button data-rg-up>${escape(short(this.provs.get(this.province).name))}</button>`:''}${this.city?`<span>›</span><b>${escape(this.cities.get(this.city).name)}</b>`:''}`;
      for (const b of this.querySelectorAll('[data-rg-metric]')) b.setAttribute('aria-pressed',String(b.dataset.rgMetric===this.metric));
      for (const b of this.querySelectorAll('[data-rg-tab]')) b.setAttribute('aria-pressed',String(b.dataset.rgTab===this.tab));
      this.drawMap(missing); this.drawTrend(); this.updateRanking(); this.syncTime();
      const gaps=this.data.paymentGaps.filter(d=>d>=this.scope.from&&d<=this.scope.to).map(d=>d.slice(5).replace('-','.'));
      this.$('[data-rg-foot]').textContent=(this.hasAttribute('gel')?'按天猫买家实付汇总，数量为去重订单数。':'已出库且支付金额大于0的订单，按订单编号去重。')+(gaps.length?` ${gaps.join('、')} 付款明细待补。`:'')+(unavailable?' 所选渠道本期网店付款明细待补。':'')+' 流线从渠道订单指向收货城市，展示当前前六名。圆点为城市代表位置。底图：DataV.GeoAtlas。';
    }
    drawMap(missing) {
      const {cities,provinces}=this.stats, metric=this.metric;
      const top=ranked(cities,metric).filter(([id])=>this.cities.get(id)?.x!=null);
      const ml=ranked(provinces,metric)[0]?.[1][metric]||0, levels=steps(ml);
      const prov=this.provs.get(this.province);
      let zoom=1, dx=0, dy=0;
      if(prov){const [x,y,r,b]=prov.box; zoom=Math.min(493/Math.max(6,r-x),380/Math.max(6,b-y),27);
        dx=292-zoom*(x+r)/2; dy=239-zoom*(y+b)/2;}
      const mmax=top[0]?.[1][metric]||1;
      const shapes=(prov?[prov]:this.atlas.provinces).map(p=>{
        const v=provinces.get(p.id)?.[metric]||0, bin=v?1+levels.findIndex(t=>v<=t):0;
        const fill=ink[bin<0?4:bin];
        return `<path class="rg-province" fill="${fill}" d="${p.d}" fill-rule="evenodd" stroke-linejoin="round" vector-effect="non-scaling-stroke" data-rg-place="p:${p.id}" role="button" tabindex="0" aria-label="${escape(p.name)}，查看城市"/>`;
      }).join('');
      const dots=top.slice().reverse().map(([id,v],i)=>{
        const c=this.cities.get(id),rank=top.length-1-i,r=(2+Math.sqrt(v[metric]/mmax)*7.4)/zoom;
        const active=id===this.city, hot=active||rank<3;
        return `<g transform="translate(${c.x} ${c.y})" data-rg-place="c:${id}" class="rg-city ${hot?'rg-hot':''}" role="button" tabindex="${hot?'0':'-1'}" aria-label="${escape(c.name)}，${v.orders}单，${amount(v.paid)}元">
          <circle r="${Math.max(4.5/zoom,r)}" fill="transparent"/>${hot?`<circle class="rg-pulse" r="${r*1.12}" style="animation-delay:${-rank%3}s"/>`:''}
          <circle class="rg-point" r="${r}" fill="${hot?mark:'#c7f3df'}" fill-opacity="${hot ? .94 : .72}" vector-effect="non-scaling-stroke"/>${active?`<circle r="${r+3/zoom}" fill="none" stroke="#fff4dd" vector-effect="non-scaling-stroke"/>`:''}</g>`;
      }).join('');
      // Place labels in screen space after projection; nearby leaders never share a label box.
      const labels=[], boxes=[];
      const labelIds=[...(this.city?[this.city]:[]),...top.slice(0,20).map(row=>row[0])];
      for(const id of new Set(labelIds)){
        const c=this.cities.get(id);if(!c||c.x==null||(!cities.has(id)&&id!==this.city))continue;
        const x=c.x*zoom+dx,y=c.y*zoom+dy,w=Math.max(38,short(c.name).length*12+12);
        for(const [ox,oy] of [[11,-13],[11,11],[-w-10,-13],[-w-10,11]]){
          const a=x+ox,b=y+oy;
          if(a<4||a+w>584||b<8||b+18>470||(!prov&&a+w>501&&b+18>366))continue;
          if(boxes.some(q=>a<q[2]+4&&a+w>q[0]-4&&b<q[3]+4&&b+18>q[1]-4))continue;
          boxes.push([a,b,a+w,b+18]);labels.push(`<g class="rg-place-label" transform="translate(${a} ${b})"><rect width="${w}" height="18" rx="4"/><text x="${w/2}" y="12.5" text-anchor="middle">${escape(short(c.name))}</text></g>`);break;
        }
        if(labels.length===(prov?5:3))break;
      }
      // The entry is a channel node outside the geography, not an assumed warehouse.
      const routes=(this.city?top.filter(([id])=>id===this.city):top.slice(0,6)).map(([id,v],i)=>{
        const c=this.cities.get(id), x=c.x*zoom+dx, y=c.y*zoom+dy;
        const path='M55 380 Q'+(95+x*.22)+' '+Math.min(350,y-42)+' '+x+' '+y;
        return '<g class="rg-route"><path d="'+path+'" stroke-width="'+(1+2*v[metric]/mmax)+'"/><path class="rg-flight" d="'+path+'" pathLength="100" style="animation-delay:-'+i*.49+'s"/></g>';
      }).join('');
      const origin=routes?'<g class="rg-origin"><rect x="8" y="369" width="88" height="22" rx="10"/><text x="52" y="384" text-anchor="middle">'+escape(this.scope.channel==='all'?'渠道订单':this.scope.channel+'订单')+'</text></g>':'';
      const inset=!prov?`<g class="rg-inset" transform="translate(500 355)" aria-hidden="true"><rect width="81" height="115" rx="5"/><svg x="3" y="2" width="75" height="93" viewBox="0 0 78 100" preserveAspectRatio="xMidYMid meet"><path d="${this.atlas.south}"/></svg><text x="40.5" y="106" text-anchor="middle">南海诸岛</text></g>`:'';
      this.$('[data-rg-map]').innerHTML=`<svg viewBox="0 0 590 485" aria-label="${prov?escape(prov.name):'全国'}成交分布图" role="group"><g transform="translate(${dx} ${dy}) scale(${zoom})">${shapes}</g>${routes}<g transform="translate(${dx} ${dy}) scale(${zoom})">${dots}</g>${origin}${labels.join('')}${inset}</svg>`;
      const unit=metric==='paid'?'元':'单', fmtBound=v=>metric==='paid'?number(Math.ceil(v/100)):number(v);
      this.$('[data-rg-key]').innerHTML=`<span class="rg-scale"><i></i>${metric==='paid'?'支付金额':'成交单数'}</span>
      <span class="rg-hot-key">城市前三${this.city?' / 已选城市':''}</span>
      <span>${missing?'当日付款待补':prov?'圆点越大，数值越高':ml?`0 至 ${fmtBound(ml)}${unit}`:'当前无成交'}</span>`;
    }
    drawTrend() {
      const {trend}=this.stats, metric=this.metric,gaps=this.data.paymentGaps,days=this.days;
      const vals=days.map(d=>gaps.includes(d)?null:(trend.get(d)?.[metric]||0)), hi=Math.max(1,...vals.map(v=>v||0));
      const x=i=>4+i*164/Math.max(1,vals.length-1), y=v=>48-40*v/hi;
      let path='',body='';let segment=[];
      const finish=()=>{
        if(!segment.length)return;
        const s='M'+segment.map(p=>p.join(',')).join('L'); path+=s; body+=s+'L'+segment.at(-1)[0]+',51L'+segment[0][0]+',51Z';segment=[];
      };
      vals.forEach((v,i)=>{if(v===null) finish();else segment.push([x(i).toFixed(1),y(v).toFixed(1)]);});finish();
      const i=days.indexOf(this.day), current=i>=0&&vals[i]!=null?`<circle cx="${x(i)}" cy="${y(vals[i])}" r="3" fill="#d28054"/>`:'';
      this.$('[data-rg-trend]').innerHTML=`<div><span>${metric==='paid'?'每日支付':'每日单量'}</span><small>${days.length?days[0].slice(5).replace('-','.')+' — '+days.at(-1).slice(5).replace('-','.'):'—'}</small></div>
       <svg viewBox="0 0 172 55" aria-hidden="true"><defs><linearGradient id="${this.uid}-fade" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#55bda9" stop-opacity=".48"/><stop offset="1" stop-color="#55bda9" stop-opacity="0"/></linearGradient></defs><path d="${body}" fill="url(#${this.uid}-fade)"/><path d="${path}" class="rg-spark-line"/>${current}</svg>`;
    }
    updateRanking() {
      const province=this.tab==='province', map=province?this.stats.provinces:this.stats.cities;
      const names=province?this.provs:this.cities, metric=this.metric;
      const rank=ranked(map,metric).filter(([id])=>id&&names.has(id));
      const match=rank.map(([id,v],i)=>({id,v,i,name:names.get(id).name})).filter(x=>!this.query||x.name.includes(this.query));
      const max=rank[0]?.[1][metric]||1, missing=this.hasPaymentGap();
      const rows=match.slice(0,this.limit).map(({id,v,i,name})=>`<button class="rg-rank" data-rg-place="${province?'p':'c'}:${id}" aria-pressed="${id===(province?this.province:this.city)}">
       <span class="rg-n">${String(i+1).padStart(2,'0')}</span><span class="rg-rank-name">${escape(name)}</span>
       <strong>${metric==='paid'?'¥'+amount(v.paid):number(v.orders)+' 单'}</strong><span class="rg-bar"><i style="width:${Math.max(1,100*v[metric]/max)}%"></i></span>
       <small>${metric==='paid'?number(v.orders)+' 单':'¥'+amount(v.paid)}</small></button>`).join('');
      this.$('[data-rg-ranks]').innerHTML=rows||`<p class="rg-empty">${missing?'当天付款记录待补。':this.query?'没有匹配地区。':'此筛选下暂无已支付成交。'}</p>`;
      if(match.length>this.limit) this.$('[data-rg-ranks]').insertAdjacentHTML('beforeend',`<button class="rg-more" data-rg-more>查看更多 · 共 ${match.length} 个${province?'地区':'城市'} ↓</button>`);
      const missingCity=this.stats.cities.get('');
      if(!province&&missingCity) this.$('[data-rg-ranks]').insertAdjacentHTML('beforeend',`<p class="rg-empty">城市待识别 · ${missingCity.orders}单 / ¥${amount(missingCity.paid)}</p>`);
    }
    resetRank() { this.query='';this.limit=7;this.$('[data-rg-search]').value='';this.$('[data-rg-ranks]').scrollTop=0; }
    activate(el) {
      const [kind,id]=el.dataset.rgPlace.split(':');
      this.stop();
      if(kind==='p'){this.province=id;this.city='';}
      else {const c=this.cities.get(id);if(!c)return;this.province=c.pid;this.city=id;}
      this.tab='city';this.resetRank();this.update();
      this.$('[data-rg-up]')?.focus({preventScroll:true});
    }
    tip(e) {
      const el=e.target.closest('svg [data-rg-place]');if(!el||!this.stats)return;
      const [k,id]=el.dataset.rgPlace.split(':'), p=k==='p', row=(p?this.stats.provinces:this.stats.cities).get(id)||fresh();
      const city=(p?this.provs:this.cities).get(id),tip=this.$('.rg-tooltip');
      if(!tip||!city)return;
      tip.textContent=this.hasPaymentGap()?city.name+' · 付款待补':city.name+' · '+number(row.orders)+' 单 · ¥'+amount(row.paid); tip.hidden=false;
    }
    hideTip() { const el=this.$('.rg-tooltip');if(el)el.hidden=true; }
    syncTime() {
      const slider=this.$('[data-rg-slider]'),play=this.$('[data-rg-play]');
      const gaps=this.data.paymentGaps;
      slider.max=Math.max(0,this.days.length-1);slider.value=Math.max(0,this.days.indexOf(this.day));slider.disabled=!this.days.length;
      slider.setAttribute('aria-valuetext',this.day||'整段汇总');
      const full=this.$('[data-rg-full]');full.setAttribute('aria-pressed',String(!this.day));
      play.textContent=this.timer?'Ⅱ 暂停播放':this.isStill()?'下一日 →':'▷ 逐日播放';play.setAttribute('aria-pressed',String(!!this.timer));play.disabled=this.days.length<2;
      this.$('[data-rg-time]').textContent=this.day?this.day.slice(5).replace('-','.')+(gaps.includes(this.day)?' · 付款待补':' · 单日'):'整段汇总';
    }
    stop() { if(this.timer)clearInterval(this.timer);this.timer=null; }
    stopAndSync() { this.stop();if(this.$('[data-rg-play]'))this.syncTime(); }
    clickControl(e) {
      const b=e.target.closest('button,[data-rg-place]'); if(!b)return;
      if(b.hasAttribute('data-rg-retry')){this.disconnectedCallback();this.connectedCallback();return;}
      if(!this.data)return;
      if(b.hasAttribute('data-rg-place')){this.activate(b);return;}
      if(b.hasAttribute('data-rg-metric')){this.metric=b.dataset.rgMetric;this.update();return;}
      if(b.hasAttribute('data-rg-tab')){this.tab=b.dataset.rgTab;this.resetRank();this.update();return;}
      if(b.hasAttribute('data-rg-more')){this.limit+=20;this.updateRanking();this.$('[data-rg-ranks] .rg-rank:nth-child('+Math.max(1,this.limit-19)+')')?.focus({preventScroll:true});return;}
      if(b.hasAttribute('data-rg-home')){this.province='';this.city='';this.tab='province';this.resetRank();this.update();return;}
      if(b.hasAttribute('data-rg-up')){this.city='';this.tab='city';this.resetRank();this.update();return;}
      if(b.hasAttribute('data-rg-full')){this.stop();this.day='';this.update();return;}
      if(b.hasAttribute('data-rg-play')){
        if(this.timer){this.stopAndSync();return;}
        let i=this.days.indexOf(this.day);if(i>=this.days.length-1)i=-1;
        const next=()=>{i++;this.day=this.days[i];if(i===this.days.length-1)this.stop();this.update();};
        // With reduced motion, each press advances one real payment date.
        if(!this.isStill())this.timer=setInterval(next,1250);
        next();
      }
    }
  }
  customElements.define('commerce-region-map', RegionMap);
})();

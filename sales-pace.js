customElements.define('sales-pace',class extends HTMLElement{
 constructor(){super();this.box=this.attachShadow({mode:'open'});this.i=0}
 connectedCallback(){this.pull();this.timer=setInterval(()=>{if(!document.hidden)this.pull()},60000)}
 disconnectedCallback(){clearInterval(this.timer)}
 async pull(){
 if(this.busy)return
 this.busy=true
 try{
 const res=await fetch(this.hasAttribute('weekly')?'../sales-progress.json':'sales-progress.json',{cache:'no-store'})
 if(!res.ok)throw Error()
 const d=await res.json()
 if(!/^\d{4}-\d\d-\d\d$/.test(d.through)||d.rows.length!==11||!d.rows.every(r=>r[1]>0&&r.slice(1).every(Number.isFinite)))throw Error()
 if(this.err||JSON.stringify(d)!==JSON.stringify(this.d)){const jump=!this.d&&this.hasAttribute("weekly")&&location.hash==="#pace";this.d=d;this.err=false;this.draw();if(jump)requestAnimationFrame(()=>this.parentElement.scrollIntoView({behavior:"instant"}))}
 }catch{this.err=true;if(this.d)this.draw();else{this.box.innerHTML='<button>销售进度暂未加载，点此重试</button>';this.box.querySelector('button').onclick=()=>this.pull()}}
 finally{this.busy=false}}
 draw(){
 const {through,rows,other}=this.d,[y,m,day]=through.split('-').map(Number),days=new Date(y,m,0).getDate(),time=100*day/days
 const fmt=v=>Math.round(v).toLocaleString('zh-CN'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
 const [name,target,sales,pct]=rows[this.i],delta=pct-time,gap=target-sales,remain=days-day
 const bar=p=>`<div class="bar"><div style="width:${Math.min(100,p)}%"></div><i style="left:${time}%"></i></div>`
 const row=(r,j)=>`<button data-i="${j}" aria-pressed="${this.i===j}"><span>${esc(r[0])}</span><span>¥${fmt(r[2])} <small>/ ${fmt(r[1])}</small></span>${bar(r[3])}<b>${r[3].toFixed(2)}%</b></button>`
 const diff=rows[1][2]+rows[2][2]-rows[0][2]
 this.box.innerHTML=`<style>
 :host{display:block;container-type:inline-size;margin:0 0 24px;font:14px/1.55 system-ui;color:#173748;font-variant-numeric:tabular-nums}
 *{box-sizing:border-box}section{background:radial-gradient(ellipse at 10% 10%,#d8f2f3,transparent 55%),linear-gradient(126deg,#f7fbfc,#fff7f5);border:1px solid #ffffffa8;border-radius:23px;padding:clamp(16px,2.2cqw,34px)}
 header,nav,footer,aside{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
 h2{margin:0;font-size:23px}small,footer{font-size:12px;color:#4a6373}main{display:grid;grid-template-columns:39% 1fr;gap:4%;align-items:center;margin:18px 0}
 strong{font-size:clamp(32px,4cqw,60px);letter-spacing:-.045em;line-height:1.35}p{margin:6px 0}em{font-style:normal;color:#9a4733}b{color:#146a73}
 button{font:inherit;color:inherit;border:none;background:transparent;cursor:pointer;border-radius:10px;padding:7px 10px}
 button:hover,button[aria-pressed=true]{background:#fff;box-shadow:0 2px 12px #10495810}
 nav{justify-content:flex-start;font-size:13px;gap:4px;margin-bottom:6px}
 .bar{position:relative;height:8px;background:#dce7eb;border-radius:8px}
 .bar div{background:linear-gradient(90deg,#227d86,#57b8b4);height:100%;border-radius:inherit}
 i{position:absolute;top:-4px;bottom:-4px;width:2px;background:#c44c32;box-shadow:0 0 0 1px #fff}
 article .bar{height:15px;margin:15px 0}article aside{margin-top:12px;border-top:1px solid #b9d5dc;padding-top:12px}
 aside b{display:block;font-size:18px}
 #rows button{width:100%;display:grid;grid-template-columns:1fr 1.45fr 1.3fr 64px;gap:10px;align-items:center;text-align:right;border-bottom:1px solid #24455414}
 #rows span:first-child{text-align:left}footer{border-top:1px solid #24455422;padding-top:10px}footer button{border:1px solid #c7d7dd}
 @container(max-width:900px){main{display:block}article{margin-bottom:18px}#rows button{grid-template-columns:1fr auto 61px;gap:6px;padding:9px 2px;font-size:13px}#rows .bar{grid-row:2;grid-column:1/-1;height:5px}nav button{padding:7px}h2{font-size:20px}}
 </style><section><header><h2>${m} 月销售进度</h2><small>金山日报 · ${m} 月 1—${day} 日　｜　${this.hasAttribute('weekly')?'月度累计，未另加分公司实报':'独立于下方旺店通筛选'}</small></header>
 <main><article><div>${esc(name)} · 累计销售额</div><strong>¥${fmt(sales)}</strong><p>月目标 ¥${fmt(target)}　<b>已完成 ${pct.toFixed(2)}%</b></p>
 ${bar(pct)}<p>时间进度 ${day}/${days} 天　<em>${time.toFixed(2)}%</em></p>
 <p>${delta>=0?'领先':'落后'}时间进度 <b>${Math.abs(delta).toFixed(2)} 个百分点</b></p>
 <aside><div>${gap>=0?'距目标':'已超目标'}<b>¥${fmt(Math.abs(gap))}</b></div><div>${remain?'剩余 '+remain+' 天日均需':'本月结束'}<b>${remain?'¥'+fmt(Math.ceil(Math.max(0,gap)/remain)):'—'}</b></div></aside></article>
 <div><nav>${['总览','线上渠道','线下跑团'].map((n,j)=>`<button data-g="${j}" aria-pressed="${(this.g||0)===j}">${n}</button>`).join('')}</nav>
 <small>点击行查看目标差额　·　红线为同期时间进度</small><div id="rows">${(this.g===1?[1,3,4,5,6,7,8]:this.g===2?[2,9,10]:[0,1,2]).map(j=>row(rows[j],j)).join('')}</div>
 ${this.g===1?'<small>'+other.map(([n,v])=>esc(n)+' ¥'+fmt(v)).join('　')+'。小红书未列单独进度。</small>':''}</div></main>
 <footer><span>${this.err?'刷新失败，保留上次数据。':''}按原表显示值。存在分项差异时以合计为准。${diff?'线上与线下之和较合计'+(diff>0?'多':'少')+Math.abs(diff)+'元。':''}</span><button id="sync">刷新已发布数据 ↻</button></footer></section>`
 this.box.querySelectorAll('[data-g],[data-i]').forEach(b=>b.onclick=()=>{if(b.dataset.g!=null){this.g=+b.dataset.g;this.i=this.g}else this.i=+b.dataset.i;this.draw()})
 this.box.querySelector('#sync').onclick=async e=>{e.target.textContent='检查中…';await this.pull();e.target.textContent='已检查 ↻'}
 }
})

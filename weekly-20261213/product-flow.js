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
    try{const res=await fetch('product-structure.json?v=1214r6');if(!res.ok)throw new Error('Product data unavailable');data=await res.json();mount();channelStage();}
    catch(error){root.innerHTML='<div class="pd-loading" role="status">产品结构暂未加载成功。<button type="button" class="pd-retry">重新加载</button></div>';root.querySelector('button').onclick=load;console.error(error);}
  }
  const selling={
   'segment-gel':['茉莉花味 · 60 g 旋盖装','35 g 碳水','142 kcal','长距离训练中分几次吃，拧回盖子就能收进腰包。'],
   'isotonic-gel':['草莓 / 樱桃 · 45 g 等渗口感','22.9 g 碳水','≥300 mg 电解质','一袋同时补碳水和电解质。跑动中撕开就能吃，两种果味交替带。'],
   electrolyte:['多维电解质能量粉','6 种电解质','10 种维生素','钠、钾、镁、钙、锌、磷。长时间训练前先冲进水壶，途中分次喝。'],
   'red-bottle':['训练前 · 小瓶直饮','50 ml / 瓶','红参＋黄精','节奏跑和间歇训练前，随身带一瓶，开盖即饮。'],
   gold:['赛道速耐饮 · 独立条装','50+ mg 咖啡因 / 袋','含牛磺酸','条包装进跑步腰带。搭配其他含咖啡因补给时留意摄入总量。'],
   protein:['草莓 / 百香果 · 蛋清蛋白','20.5 g 蛋白质 / 瓶','0 乳糖','训练结束直接喝，省去带粉、找水和清洗摇摇杯的步骤。'],
   beet:['天山雪莲甜菜根液 · 每瓶','500 mg 硝酸盐','20 mg 天山雪莲','跑前补给，小瓶定量，训练日不用自己榨汁。'],
   ultra:['耐力运动营养片','肌肽配方','片剂便携','适合节奏跑、爬坡和间歇训练。按包装建议备好片数，随身携带。'],
   strength:['速度力量营养粉','一水肌酸','西瓜粉','适合力量训练、短距离冲刺和高强度间歇训练，按包装说明冲调。'],
   endurance:['耐力营养粉','三类快慢糖','碳水补给','长距离跑和骑行时，可提前冲好装进水壶，沿途分次补充。']
  };
  const actions={'抖音':'恢复 29.9 元入口，分开看单支与组合装的转化、退款。','天猫':'主测半马套餐，分开看搜索和视频推广的成交。','拼多多':'保留能量胶成交款，按冬训和越野距离测试组合装。'};
  const paused=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('page-motion-paused');
  function wheel(parent,product,select){
    const host=document.createElement('div');host.style.cssText='display:block;margin:16px 0;min-width:0;isolation:isolate';
    parent.after(host);
    const sh=host.attachShadow({mode:'open'});
    sh.innerHTML=`<style>
    *{box-sizing:border-box}article{--accent:#146481;color:#183247;font:14px/1.55 system-ui;background:radial-gradient(ellipse at 22% 0%,white,transparent 74%),linear-gradient(125deg,color-mix(in srgb,var(--accent) 22%,white),#fff8f4);border:1px solid #fff9;border-radius:24px;padding:clamp(13px,2vw,28px);transition:background .5s}
    .top,.controls,.split,.stats{display:flex;align-items:center;justify-content:space-between;gap:8px}.top{flex-wrap:wrap}.area{width:57%;position:relative;height:320px;touch-action:pan-y;user-select:none;isolation:isolate}.area:before{content:'';position:absolute;inset:29% 9% 9%;border-radius:50%;border:1px solid white;box-shadow:inset 0 -18px 36px #fff8,0 9px 24px #35537813}
    button{cursor:pointer;border-radius:30px;color:inherit;font:inherit;background:#ffffffa1;border:1px solid #19324726;padding:6px 12px;font-size:12px}button:hover,button[aria-pressed=true]{background:#163950;color:white}
    h3{font-size:18px;margin:0}small{font-size:12px;color:#4b6372}.item{position:absolute;top:0;left:0;padding:0;width:94px;height:122px;transform-origin:50% 100%;will-change:transform;touch-action:pan-y;display:flex;flex-direction:column;align-items:center;justify-content:end}
    .item,.item:hover,.item[aria-pressed]{background:none;border:0;color:#152f44}.item img{width:92px;height:96px;object-fit:contain;filter:drop-shadow(2px 6px 5px #19363325);pointer-events:none}.item b{font:600 12px/21px system-ui;background:#fffc;padding:0 7px;border-radius:12px;white-space:nowrap}.item[aria-pressed=true] b{background:#18374c;color:white}
    .appbadge{display:grid;justify-items:center;font:bold 14px/24px system-ui}.appbadge svg{filter:drop-shadow(0 6px 7px #12253520)}.orb{width:85px;height:85px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 30% 16%,#fff9,transparent 51%),linear-gradient(150deg,var(--h),#17364e);color:white;text-shadow:0 1px 4px #17294175;font-size:16px;font-weight:bold;box-shadow:inset 0 -5px 10px #16365722,0 8px 14px #16365722;margin-bottom:5px}
    aside{width:43%;padding:12px}h2{font-size:clamp(20px,2vw,30px);line-height:1.3;margin:4px 0}strong{font:600 clamp(31px,3.7vw,52px)/1.25 system-ui;letter-spacing:-.04em;color:var(--accent)}.stats{justify-content:start;gap:17px;flex-wrap:wrap}.stats span{font-size:18px;font-weight:600}p{margin:8px 0;font-size:13px}.facts{font-weight:650;border-top:1px solid #14394b22;padding-top:10px}.bottom{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.bottom button{padding:4px 10px}.bottom small{margin-right:auto}
    @media(max-width:850px){.split{display:block}.area,aside{width:100%}.area{height:260px}aside{padding:8px 0 12px}.controls{gap:4px}.controls button{padding:6px 10px}.bottom small{width:100%}}
    @media print{.controls,.bottom{display:none}article{break-inside:avoid}}
    </style><article><div class="top"><div><h3>${product?'产品销售占比':'渠道动销占比'}</h3><small class="scope"></small></div><div class="controls"><button class="back" aria-label="上一项">←</button><button class="auto">逐项展示 ▷</button><button class="next" aria-label="下一项">→</button></div></div><div class="split"><div class="area"></div><aside aria-live="polite"></aside></div><div class="bottom"></div></article>`;
    const q=s=>sh.querySelector(s),area=q('.area'),aside=q('aside');
    let list=[],nodes=[],pos=0,goal=0,frame=0,time=0,drag=null,moved=false,timer,idx=0,overview=true,zoom=0;
    const wrap=i=>(i%list.length+list.length)%list.length;
    function draw(t){
      frame=0;let f=paused()?1:1-Math.exp(-Math.min(55,t-time)/(drag?42:145));time=t;
      pos+=(goal-pos)*f;zoom+=(Number(!overview)-zoom)*f;
      if(Math.abs(goal-pos)<.001)pos=goal;
      const w=area.clientWidth,h=area.clientHeight;
      nodes.forEach((node,i)=>{
        const a=(i-pos)*Math.PI*2/nodes.length,c=Math.cos(a),depth=(1+c)/2,front=depth**19;
        const scale=Math.min(1,w/500)*(.68+.29*depth)+zoom*(front*(w<400?.58:.77)-.1);
        node.style.transform='translate3d('+(w*(.5+.406*Math.sin(a))-47)+'px,'+(h*(.60+.31*c)-122)+'px,0) scale('+scale+')';
        node.style.zIndex=1+Math.round(depth*80);node.style.opacity=1-zoom*(1-front)*(.36+.63*(1-depth)**5);
      });
      if(pos!==goal||Math.abs(zoom-Number(!overview))>.002)start()
    }
    function start(){if(!frame)frame=requestAnimationFrame(draw)}
    function stop(){clearInterval(timer);timer=null;q('.auto').textContent='逐项展示 ▷'}
    function pick(i){overview=false;select(list[wrap(i)].id);start()}
    function manual(i){stop();pick(i)}
    q('.back').onclick=()=>manual(idx-1);q('.next').onclick=()=>manual(idx+1);
    q('.auto').onclick=()=>{if(timer)return stop();if(product)stopFlow();if(paused())return manual(idx+1);pick(overview?idx:idx+1);timer=setInterval(()=>{if(paused()||document.hidden)return stop();pick(idx+1)},5200);q('.auto').textContent='暂停 Ⅱ'};
    new IntersectionObserver(([e])=>{if(!e.isIntersecting)stop()}).observe(host);
    new ResizeObserver(start).observe(area);
    document.addEventListener('report-motion',e=>{if(!e.detail.live)stop()});
    area.onpointerdown=e=>{stop();drag=[e.clientX,pos];moved=false;e.target.setPointerCapture(e.pointerId)};
    area.onpointermove=e=>{if(!drag)return;let dx=drag[0]-e.clientX;if(Math.abs(dx)<6&&!moved)return;moved=true;goal=drag[1]+dx/Math.min(140,area.clientWidth*.25);start()};
    area.onpointercancel=()=>{drag=null;goal=Math.round(pos)+(idx-wrap(Math.round(pos)));start()};
    area.onpointerup=()=>{drag=null;if(moved)manual(Math.round(goal))};
    return {stop,focus:()=>{overview=false},show(rows,id,scope,total,detail,link){
      list=rows;idx=Math.max(0,list.findIndex(x=>x.id===id));const row=list[idx];
      goal=pos+wrap(idx-pos+list.length/2)-list.length/2;
      q('.scope').textContent=scope;q('article').style.setProperty('--accent',row.color);
      if(!nodes.length)nodes=list.map((r,i)=>{const b=document.createElement('button');b.className='item';b.onclick=e=>{if(!e.detail||!moved)manual(i)};area.append(b);return b});
      nodes.forEach((b,i)=>{let r=list[i],pct=share(r.value,total)||'—';b.setAttribute('aria-label',r.name+' '+pct);b.setAttribute('aria-pressed',i===idx);b.title=r.name+' '+pct;
        if(!b.firstChild)b.innerHTML=(product?'<img draggable="false" alt="" src="'+safe(r.image)+'">':'<div class="appbadge">'+appMark(r.name,66)+'<span>'+safe(r.name)+'</span></div>')+'<b></b>';
        b.lastChild.textContent=pct});
      const rank=1+list.filter(r=>r.value>row.value).length;
      aside.innerHTML='<small>'+(row.value>0?'销售排名 '+String(rank).padStart(2,'0')+' / '+list.length:row.value==null?'未单列':'本期无销售额')+'</small><h2>'+safe(row.name)+'</h2><div class="stats"><strong>'+(share(row.value,total)||'—')+'</strong><span>'+(row.value==null?'未单列':'¥'+fmt(row.value))+'</span></div>'+detail(row);
      if(!paused())aside.animate([{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:340});
      q('.bottom').innerHTML='<small>点选或左右滑动 · '+(product?'产品实付合计':'公司已报动销')+' ¥'+fmt(total)+'</small><button class="reset">全景</button>'+link;
      q('.reset').onclick=()=>{stop();overview=true;start()};start();return sh
    }}
  }
  let productsWheel,channelWheel;
  function productStage(items,total){
    if(!productsWheel)productsWheel=wheel(root.querySelector('.pd-channel-list'),true,id=>{stopFlow();chooseProduct(id)});
    const sh=productsWheel.show(items,activeProduct,currentPeriod().range+' · '+channelName(activeChannel)+' · 套餐已拆分',total,r=>{
      const [label,a,b,note]=selling[r.id];
      const best=ordered(data.channels.map(c=>({...c,value:entries(c.id).find(p=>p.id===r.id).value}))).filter(c=>c.value>0);
      const sum=entries('all').find(p=>p.id===r.id).value;
      let origin=activeChannel==='all'?best.slice(0,2).map(c=>c.name+' '+share(c.value,sum)).join('　'):share(r.value,sum);
      return '<p>'+label+'</p><p class="facts">'+a+'　·　'+b+'</p><p>'+note+'</p><small>'+(origin?(activeChannel==='all'?'主要来源　':'该渠道占此产品全渠道实付 ')+origin:'本期暂无可计算的来源占比')+'</small>'
    },'<button class="graph">查看销售流向 ↓</button>');
    sh.querySelector('.graph').onclick=()=>{productsWheel.stop();mode='flow';render();root.querySelector('#pd-analysis').scrollIntoView({block:'center'})};
  }
  function appMark(name,size=22){
    const text=(v,y,n,c='white')=>'<text x="50" y="'+y+'" text-anchor="middle" font-family="PingFang SC,Microsoft YaHei,Arial,sans-serif" font-size="'+n+'" font-weight="900" fill="'+c+'">'+v+'</text>';
    const music='<path d="M52 16h12q2 16 18 18v13q-11 0-18-6v23a22 22 0 1 1-26-22v14a9 9 0 1 0 14 8Z"/>';
    const loop='<path d="M50 51C36 25 15 23 15 44c0 19 16 29 30 14l11-14c13-17 29-9 29 11 0 21-20 21-35-4Z" fill="none" stroke="white" stroke-width="9" stroke-linecap="round"/>';
    const marks={
     '抖音':['#121219','<g fill="#23f5ed" transform="translate(-3 -2)">'+music+'</g><g fill="#fe2054" transform="translate(3 3)">'+music+'</g><g fill="white">'+music+'</g>'],
     '天猫':['#ff0036','<path fill="#111" d="M9 22 31 32Q50 28 69 32L91 22V70Q50 96 9 70Z"/><path fill="white" d="M13 50Q30 39 48 50H52Q70 39 87 50V63Q70 74 52 63H48Q30 74 13 63Z"/><g fill="#161619"><circle cx="33" cy="56" r="8"/><circle cx="67" cy="56" r="8"/></g><path d="m45 70h10l-5 5" fill="#ff0036"/>'],
     '拼多多':['#e82827','<path fill="white" d="M50 86 15 51C-3 24 29 8 50 27 71 8 103 24 85 51Z"/><g fill="#e82827">'+Array.from({length:5},(_,i)=>Array.from({length:[6,7,5,3,1][i]},(_,j)=>'<rect x="'+(46+11*(j-([6,7,5,3,1][i]-1)/2))+'" y="'+(28+i*10)+'" width="8" height="8" rx="'+((i+j)%3+1)+'" transform="rotate('+((i+j)%2?10:-8)+' '+(46+11*(j-([6,7,5,3,1][i]-1)/2))+' '+(28+i*10)+')"/>').join('')).join('')+'</g>'],
     '京东':['#e92322','<path fill="white" d="M17 34Q14 21 36 21L45 12 56 19Q73 15 78 31L75 46 59 56Q26 59 17 34Z"/><path fill="#26242a" d="M11 27Q20 21 27 30L24 38Q11 38 11 27M57 25Q81 10 86 27L75 48Q62 43 57 25"/><circle cx="44" cy="30" r="3" fill="#26242a"/>'+text('京东',86,30)],
     '快手':['#ff5316','<g fill="none" stroke="white" stroke-width="6"><circle cx="34" cy="26" r="10"/><circle cx="62" cy="25" r="12"/><rect x="18" y="42" width="64" height="42" rx="12"/><circle cx="50" cy="63" r="11"/></g>'],
     '小红书':['#ff2442',text('小红书',60,29)],
     '得物':['#06c7c6','<path fill="#fff" d="M49 9 85 23V50L51 37 16 52 39 22Z"/><path fill="#0b2329" d="M16 52 51 37 85 50 52 65Z"/>'+text('得物',90,24)],
     '视频号':['#fa941d',loop],
     '跑团':['#187669','<circle cx="62" cy="20" r="8" fill="white"/><path d="M23 45 36 32 54 36 68 49 84 41M54 36 41 56 63 65 59 85M41 56 32 72 13 72" stroke="white" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>']
    };
    const [bg,art]=marks[name.startsWith('京东')?'京东':name]||['#526884',text(name.slice(0,2),62,35)];
    return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" style="display:inline-block;vertical-align:middle;flex:none;max-width:none"><rect width="100" height="100" rx="23" fill="'+bg+'"/>'+art+'</svg>'
  }
  function overview(el,choose,switchPeriod){
    const box=document.createElement('div');el.before(box);const shadow=box.attachShadow({mode:'open'});
    shadow.innerHTML=`<style>
    *{box-sizing:border-box}section{background:linear-gradient(115deg,#e0f1f5,#fffaf7 52%,#fae5eb);border-radius:24px;color:#193949;padding:clamp(13px,2vw,26px);font:14px/1.45 system-ui;margin:16px 0}
    header,footer,.summary,.title,.store,nav{display:flex;align-items:center;gap:8px}header,.summary{justify-content:space-between;flex-wrap:wrap}h2{margin:0;font-size:22px}small,footer{font-size:12px;color:#4d6675}button{font:inherit;color:inherit;cursor:pointer;background:#ffffffba;border:1px solid transparent;border-radius:15px}nav button{padding:6px 14px;font-size:13px;border-radius:24px}nav [aria-pressed=true]{background:#193e51;color:white}
    .summary{margin:14px 0 8px}strong{font:650 21px system-ui;font-variant-numeric:tabular-nums;letter-spacing:-.04em}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.store{padding:12px;position:relative;text-align:left;overflow:hidden;min-width:0;gap:12px}.store:hover,.store[aria-pressed=true]{border-color:#42748a;background:white;box-shadow:0 4px 14px #15405512}.store b,.store span{display:block}.store span{font-size:13px;font-variant-numeric:tabular-nums}.store strong{margin-left:auto;font-size:clamp(16px,1.6vw,25px)}.bar{position:absolute;height:3px;bottom:0;left:0;width:var(--p);background:#288391}.off{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px}.off>*{display:flex;align-items:center;gap:7px;background:#fff8;padding:9px;border-radius:13px;font-size:12px}.off b{margin-left:auto;font-size:13px}footer{margin-top:12px;flex-wrap:wrap}
    @media(max-width:920px){.store{padding:8px;gap:6px}.store svg{width:28px;height:28px}.off{grid-template-columns:repeat(2,1fr)}}
    @media(max-width:720px){.grid{gap:5px}.store{flex-direction:column;justify-content:center;gap:2px;text-align:center;padding:9px 1px}.store span{font-size:10px}.store b{font-size:12px}.store strong{margin:0;font-size:16px}.summary strong{font-size:17px}h2{font-size:18px}nav button{padding:5px 9px}.off>*{padding:6px;gap:4px;font-size:11px}.off b{font-size:11px}.off svg{width:19px;height:19px}small,footer{font-size:11px}}
    </style><section><header><h2>全渠道总览</h2><nav><button data-time="0">本周</button><button data-time="1">12月累计</button></nav></header><div id="grid"></div></section>`;
    shadow.querySelector('section').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.time!=null)switchPeriod(+b.dataset.time);else choose(b.dataset.name)};
    let current='';
    return (list,id,m,total,sale,branches)=>{
      const scope=m?'12月1—13日':'12月7—13日';
      shadow.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===Number(m)));
      if(current!==scope){
        current=scope;
        const rows=ordered(list.filter(r=>r.name!=='跑团'));
        shadow.querySelector('#grid').innerHTML=`<div class="summary"><div><small>${scope} · 公司已报动销</small> <strong>¥${fmt(total)}</strong></div><small>线上 ¥${fmt(sale.online)} · ${share(sale.online,total)}</small></div>
        <div class="grid">${rows.map(r=>`<button class="store" data-name="${r.name}">${appMark(r.name,39)}<div><b>${r.name}</b><span>${r.value==null?'未报':'¥'+fmt(r.value)}</span></div><strong>${share(r.value,total)||'—'}</strong><i class="bar" style="--p:${share(r.value,total)||'0%'}"></i></button>`).join('')}</div>
        <div class="summary"><b>线下动销</b><small>线下 ¥${fmt(total-sale.online)} · ${share(total-sale.online,total)}</small></div>
        <div class="off"><button data-name="跑团">${appMark('跑团',24)}跑团<b>¥${fmt(sale.offline)}</b></button>${['济南','广州','内蒙'].map((n,i)=>'<div>'+n+'分公司<b>¥'+fmt(branches[i])+'</b></div>').join('')}</div>
        <footer>占比按公司已报动销计算，含分公司。12月13日抖音未报。点选渠道查看产品与销售重点 ↓</footer>`;
      }
      shadow.querySelectorAll('[data-name]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.name===id))
    }
  }
  function channelStage(retries=100){
    const el=document.querySelector('sales-summary'),s=el?.shadowRoot;
    if(!s?.querySelector('button.row')){if(retries>0)setTimeout(()=>channelStage(retries-1),300);return}
    let id='抖音',key='',last='';
    const buttons=()=>Array.from(s.querySelectorAll('button.row'));
    const name=b=>b?.querySelector('span')?.textContent;
    const iconStyle=document.createElement('style');s.append(iconStyle);
    iconStyle.textContent=buttons().map(b=>{const v=name(b);b.setAttribute('data-brand',v);return 'button.row[data-brand="'+v+'"] span:before{content:"";display:inline-block;vertical-align:middle;width:17px;height:17px;margin-right:4px;background:center/contain no-repeat url("data:image/svg+xml,'+encodeURIComponent(appMark(v,24).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))+'")}'}).join('');
    const view=()=>s.querySelector('section>div:first-child button[aria-pressed=true]')?.textContent.includes('累计')?'month':'week';
    const colors=['#207486','#ad3971','#81499a','#a85325','#2167ab','#2a7260','#954b3b','#596e24','#536984','#795988'];
    channelWheel=wheel(el,false,v=>{id=v;buttons().find(b=>name(b)===v)?.click();update()});
    const summary=overview(el,v=>{
      channelWheel.stop();channelWheel.focus();id=v;buttons().find(b=>name(b)===v)?.click();update();
      el.nextElementSibling.scrollIntoView({block:'center',behavior:paused()?'instant':'smooth'})
    },i=>{channelWheel.stop();s.querySelectorAll('section>div:first-child button')[i]?.click()});
    function update(){
      const period=view(),m=period==='month',sale=window.salesData[period],total=sale.total+window.salesData.branches[+m].reduce((a,b)=>a+b,0);
      const list=[...data.channels.map(c=>[c.name,sale.channels[c.name]]),['跑团',sale.offline]].map(([name,value],i)=>({name,value,id:name,color:colors[i]}));
      summary(list,id,m,total,sale,window.salesData.branches[+m]);const channel=id!=='跑团';
      const sh=channelWheel.show(list,id,(m?'12.01—12.13':'12.07—12.13')+' · 占公司已报动销（含分公司）',total,r=>{
        const pi=data.periods.find(p=>p.id===(m?'total':'week'));
        const mix=ordered(data.products.map(p=>({...p,value:nsum(data.rows.filter(x=>x.channel===id&&x.product===p.id).map(x=>m?x.total:x.weeks[pi.index]))})));
        const sum=nsum(mix.map(p=>p.value));
        const top=mix.filter(p=>p.value>0).slice(0,2).map(p=>p.name+' '+share(p.value,sum)).join('　');
        return '<p>'+(channel?'占线上动销 '+(share(r.value,sale.online)||'—'):'线下跑团 · 已从线上店铺扣除')+'</p>'+(channel?'<p class="facts">'+(top?'渠道内产品实付占比<br>'+top:'本期暂无可计算的产品占比')+'</p>':'')+(actions[id]?'<p>'+actions[id]+'</p>':'')+(id==='抖音'?'<small>12 月 13 日抖音未报</small>':'')
      },channel?'<button class="jump">查看'+id+'产品结构 ↓</button>':'');
      if(channel)sh.querySelector('.jump').onclick=()=>{channelWheel.stop();productsWheel?.stop();activePeriod=m?'total':'week';activeChannel=id;productPicked=false;stopFlow();productsWheel?.focus();render();root.scrollIntoView({block:'start'})}
    }
    function sync(){
      const pressed=name(buttons().find(b=>b.getAttribute('aria-pressed')==='true'));
      if(key===view()&&last===pressed)return;
      key=view();last=pressed;if(pressed)id=pressed;update()
    }
    s.addEventListener('click',e=>{if(e.target.closest('button')){channelWheel.stop();channelWheel.focus()}});
    new MutationObserver(sync).observe(s,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});sync()
  }
  function mount(){
    root.innerHTML=`<div class="section-head pd-heading"><div><div class="label">PRODUCT / CHANNEL / FLOW</div><h2>产品销售结构</h2><p>点渠道，看产品；点产品，追踪销售从哪里来。</p></div><div class="pd-period" aria-label="产品结构统计期间">${data.periods.map(p=>`<button type="button" data-pd-period="${p.id}" aria-pressed="${p.id===activePeriod}">${safe(p.label)}</button>`).join('')}</div></div><div class="pd-shell"><div class="pd-topline"><div><h3 id="pd-view-title">全渠道 · 产品占比</h3><p id="pd-period-label"></p></div><div class="mix-view-switch"><button data-mix-view="flow" aria-pressed="true">销售流向</button><button data-mix-view="donut" aria-pressed="false">占比环</button><button data-flow-play aria-pressed="false">演示渠道 ▷</button></div></div><div class="pd-channel-list" aria-label="选择产品分析渠道"><button data-pd-channel="all" aria-pressed="true">全渠道</button>${data.channels.map(c=>`<button data-pd-channel="${c.id}" aria-pressed="false">${appMark(c.name,17)} ${safe(c.name)}</button>`).join('')}</div><div id="pd-analysis" aria-live="polite" aria-atomic="false"></div><div id="pd-focus"></div></div><div class="pd-overview"><div class="pd-overview-title"><div><h3>各渠道的产品结构</h3><p>点击彩色区段，同时选中渠道与产品；色块宽度代表销售占比。</p></div><button type="button" id="pd-export">导出明细 ↓</button></div><div id="pd-composition" class="pd-composition"></div><div class="pd-stack-key">${data.products.map(p=>`<span><i style="background:${p.color}"></i>${safe(p.name)}</span>`).join('')}</div></div><p class="pd-note">产品支付：12.01—12.13，按付款日期统计 · 套餐按系统单品拆分，包装、跑鞋及物料不计入营养产品占比分母。<a href="${safe(data.meta.sourceUrl)}" target="_blank" rel="noopener">查看数据驾驶舱 ↗</a></p><details class="pd-details"><summary>渠道 × 产品 · 完整金额与占比 ＋</summary><div id="pd-matrix" class="tablewrap"></div><p>分公司拆品数据待补。按所选期间查看各渠道实付；0元表示此文件内未分摊营养产品支付。单品支付与订单支付差5.19元，保留源分摊，不凑平。</p></details>`;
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
    if(e.target.closest("button,[role=button]")){productsWheel?.stop();productsWheel?.focus()}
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
    root.querySelector('#pd-period-label').textContent=period.range+' · 单品支付 / 套餐已拆分';
    root.querySelectorAll('[data-pd-period]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pdPeriod===activePeriod));
    root.querySelectorAll('[data-pd-channel]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pdChannel===activeChannel));
    root.querySelectorAll('[data-mix-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mixView===mode));
    const play=root.querySelector('[data-flow-play]');play.textContent=flowTimer?'暂停演示 Ⅱ':'演示渠道 ▷';play.setAttribute('aria-pressed',String(!!flowTimer));
    const leaders=sorted.filter(p=>p.value>0).slice(0,3);
    root.querySelector('#pd-analysis').innerHTML=`<div class="mix-stage"><div class="mix-stage-graph">${mode==='flow'?flowDiagram(items,total):`<div class="mix-donut-view">${donut(items,total)}<div><b>${items.filter(p=>p.value>0).length}款有动销</b><p>点击色环查看产品去向</p></div></div>`}</div><aside class="mix-leaders"><h4>当前筛选 TOP3 <small>销售占比</small></h4>${leaders.length?leaders.map((p,i)=>`<button class="mix-leader" data-pd-product="${p.id}" aria-pressed="${p.id===activeProduct}" style="--p:${p.color}"><span class="mix-rank">0${i+1}</span><img src="${p.image}" alt="${safe(p.name)}"><div><b>${safe(p.name)}</b><strong>${share(p.value,total)}</strong><small>¥${fmt(p.value)}</small></div><span class="mix-leader-arrow">↗</span></button>`).join(''):'<div class="mix-empty">当前筛选暂无网店支付产品记录</div>'}</aside></div><div class="mix-products-title"><h4>每一款产品的销售占比</h4><span>点击产品，联动路径与渠道贡献</span></div><div class="mix-product-grid">${sorted.map(p=>`<button class="mix-product-card" data-pd-product="${p.id}" aria-pressed="${p.id===activeProduct}" style="--p:${p.color}"><img src="${p.image}" alt="${safe(p.name)}" loading="eager"><b>${safe(p.name)}</b><strong>${share(p.value,total)||'0.00%'}</strong><span>¥${fmt(p.value||0)}</span><i><em style="width:${total?p.value/total*100:0}%"></em></i></button>`).join('')}</div>`;
    productStage(items,total);renderFocus(items,total);renderComposition();renderMatrix();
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
    root.querySelector('#pd-composition').innerHTML=data.channels.map(c=>{const items=ordered(entries(c.id)),total=nsum(items.map(x=>x.value))||0;return `<div class="pd-composition-row ${c.id===activeChannel?'is-selected':''}"><button class="mix-composition-name" data-pd-channel="${c.id}" aria-pressed="${c.id===activeChannel}"><b>${appMark(c.name,17)} ${safe(c.name)} ↗</b><small>产品支付贡献 ${share(total,allTotal)||'0.00%'}</small></button><div class="pd-stack" aria-label="${safe(c.name)}产品销售构成">${items.filter(p=>p.value>0).map(p=>`<button class="mix-stack-part" data-flow-channel="${c.id}" data-flow-product="${p.id}" style="width:${p.value/total*100}%;--p:${p.color}" title="${safe(c.name)} / ${safe(p.name)} ${share(p.value,total)} · ¥${fmt(p.value)}" aria-label="${safe(c.name)}的${safe(p.name)}，占比${share(p.value,total)}"><span>${p.value/total>.12?share(p.value,total):''}</span></button>`).join('')}${total===0?'<span class="mix-zero">暂无付费产品</span>':''}</div><b>¥${fmt(total)}</b></div>`}).join('');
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

customElements.define('weekly-focus',class extends HTMLElement{
 connectedCallback(){
 if(this.shadowRoot)return
 const root=this.attachShadow({mode:'open'})
 const titles=['月卡 · 城市跑步','月卡 · 百香果','月卡 · 草莓','季卡 · 百香果','季卡 · 草莓','季卡 · 双口味','年卡 · 常规购买条件','年卡 · 网球','年卡 · 篮球','冬训营原有权益｜拟增第 4 项：12 月限 100 位队员免消费门槛，另付 1,440 元购年卡','朋友圈 · 口味反馈','私聊 · 产品实拍','私聊 · 饮用频次','私聊 · 预计用完时间','黄精 · 天猫搜索','红参 · 天猫搜索','枸杞 · 天猫搜索','黄精类目提示 · 仅供核查，以上架时平台审核为准']
 const src=i=>'topics/'+i+(i>=11&&i<=14?'.png':'.webp')
 const pic=i=>`<button data-i="${i}" aria-label="放大查看${titles[i-1]}"><img loading="lazy" src="${src(i)}" alt="${titles[i-1]}"></button>`
 const photos=(a,b)=>Array.from({length:b-a+1},(_,j)=>pic(a+j)).join('')
 root.innerHTML=`<style>
 :host{display:block;color:#173849;font:16px/1.75 system-ui,"PingFang SC",sans-serif;font-variant-numeric:tabular-nums}
 *{box-sizing:border-box}article{display:grid;grid-template-columns:1.16fr 1fr;gap:4%;align-items:center;background:linear-gradient(115deg,#fff,#eef8f8);border:1px solid #fff;border-radius:26px;padding:clamp(18px,3vw,48px);margin-bottom:20px}
 article:nth-child(2){background:linear-gradient(115deg,#fff,#fdf2ec)}article:nth-child(3){background:linear-gradient(115deg,#fff,#eff3ff)}
 h3{font-size:clamp(21px,2vw,34px);line-height:1.35;letter-spacing:-.03em;margin:8px 0 16px}
 b,small{color:#196979}small{font-weight:650;letter-spacing:.07em}p{margin:10px 0}aside{padding:13px 17px;background:#dff2ef;border-radius:14px;margin:14px 0}em{color:#9c3849;font-style:normal;font-weight:700}
 button{cursor:zoom-in;font:inherit;border:0;padding:0;color:inherit;background:transparent;transition:transform .2s}button:hover{transform:translateY(-2px)}img{display:block;width:100%;border-radius:10px}
 .gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.gallery img{aspect-ratio:3/4;object-fit:contain}.gallery button:last-child{grid-column:1/-1;overflow:hidden;border-radius:10px}.gallery button:last-child img{aspect-ratio:auto;width:100%}
 .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:20px 0}.cards div{border-top:2px solid #77b7b7;padding:10px 0;font-size:14px}.cards strong{display:block;font-size:clamp(18px,1.55vw,26px)}
 .case{display:grid;grid-template-columns:28% 1fr;gap:12px;align-items:center}.case button:first-child{grid-row:span 3}.case img{max-width:100%;width:auto;margin:auto}.case button{min-width:0}
 .search{display:grid;grid-template-columns:1fr 1fr;gap:12px}.search button{font-size:14px;color:#315676}.search img{object-fit:contain;aspect-ratio:2;background:white}
 table{width:100%;font-size:clamp(12px,1.1vw,16px);border-collapse:collapse}th,td{text-align:left;border-bottom:1px solid #d6e6ed;padding:8px 0}td:last-child{color:#106679;font-weight:700}
 footer{font-size:13px;color:#476574;margin-top:10px}dialog{color:white;background:#132936;border:none;border-radius:18px;padding:14px;max-width:95vw;max-height:94vh}dialog::backdrop{background:#0a2434d9}dialog img{width:auto;max-width:88vw;max-height:73vh;object-fit:contain;margin:auto}nav{display:flex;justify-content:center;gap:12px;align-items:center;margin-top:8px}nav button{cursor:pointer;padding:6px 10px;background:#315364;border-radius:10px}dialog p{max-width:80vw;text-align:center;font-size:14px}
 @media(max-width:900px){article{grid-template-columns:100%;gap:16px}.gallery{grid-template-columns:repeat(3,1fr)}:host{font-size:15px}.cards div{font-size:12px}}
 @media(min-width:901px){.gallery{grid-template-columns:repeat(6,1fr)}.gallery button:nth-child(n+7){grid-column:span 2}.gallery button:last-child{grid-column:1/-1;overflow:hidden;border-radius:10px}.gallery button:last-child img{max-height:170px;width:auto;max-width:100%;margin:auto}}
 </style>
 <article><div><small>01　会员权益</small><h3>蛋白饮月卡、季卡、年卡与冬训营联动</h3>
 <aside><b>建议新增第 4 项权益</b><br>12 月参加冬训营的队员无需累计消费满 2,000 元，即可另付 <em>1,440 元</em>购买蛋白饮年卡。<em>限 100 位</em>。</aside>
 <div class="cards">${[['月卡','202.8','24','8.45'],['季卡','504','72','7'],['年卡','1,440','288','5']].map(([n,v,q,u])=>`<div>${n} · ${q} 瓶<strong>¥${v}</strong>${u} 元 / 瓶</div>`).join('')}</div>
 <p><b>常规购卡条件</b>　买过动力之巅产品即可购月卡。累计消费超过 500 元可购季卡，限 300 位。满 2,000 元可购年卡。季卡和年卡每月寄 24 瓶，分别寄 3 个月和 12 个月。</p>
 <p><b>冬训营月训会员卡 · 199 元/人</b>　保留跑友训练包与 RQ 白金季卡、跑团赞助产品五选一、训练课与连麦答疑三项权益。建议在报名页和会员卡上同步标明年卡购买资格。</p></div>
 <div><div class="gallery">${photos(1,10)}</div><footer>月卡、季卡、年卡及冬训营原海报 · 点图放大</footer></div></article>
 <article><div><small>02　赛事客户复购追踪</small><h3>从一句“挺好喝”，找到下一次回访时间</h3>
 <p><b>赛后建档</b>　把现场成交并加好友的跑友按赛事、购买日期、产品和数量分类，估算第一轮使用周期。</p>
 <p><b>朋友圈互动 → 一对一沟通</b>　从口味反馈聊起，了解实际使用频率、场景和余量，修正预计用完日期。</p>
 <p><b>持续跟进</b>　征得同意后，在预计用完前问一句“上次的甜菜根还剩多少？下次训练前需要补货吗？”记录回复和实际复购日期。</p></div>
 <div><div class="case">${pic(12)+pic(11)+pic(13)+pic(14)}</div><p><b>甜菜根回访案例</b>　跑友自述早餐每天喝 1 瓶，5 箱约喝两个半月。可在购买满两个月时询问余量。</p><footer>朋友圈与私聊节选 · 目前已确认使用习惯，尚未确认复购</footer></div></article>
 <article><div><small>03　产品命名与渠道搜索</small><h3>保留原品名，各渠道分别测试搜索词</h3>
 <p>建议沿用原品名，延续已有 <em>150 万销量</em>积累和老客认知。各渠道从自己的搜索数据中筛选与实际配料和商品类目相符的词，分批测试标题，比较点击率和支付转化率。</p>
 <table><tr><th>天猫搜索词</th><th>搜索人气</th><th>点击率</th><th>支付转化率</th></tr><tr><td>黄精</td><td>30万–60万</td><td>80%</td><td>15%–20%</td></tr><tr><td>红参</td><td>4万–8万</td><td>83%</td><td>10%–15%</td></tr><tr><td>枸杞</td><td>30万–60万</td><td>88%</td><td>35%–40%</td></tr></table>
 <footer>天猫生意参谋 · 2026.11.15—12.14 · 市场词数据，非本店成交表现</footer></div>
 <div><div class="search">${['黄精','红参','枸杞','抖店类目提示'].map((n,j)=>pic(j+15).replace('</button>',n+' ↗</button>')).join('')}</div>
 <p><b>放量前先核查</b>　以黄精为例，先确认商品形态、配料、类目准入和店铺资质，再决定是否使用该词，降低热销后被下架的风险。截图仅供核查，以平台实际审核为准。</p></div></article>
 <dialog aria-label="重点事项配图"><img><p></p><nav><button>上一张</button><span></span><button>下一张</button><button>关闭 ×</button></nav></dialog>`
 const d=root.querySelector('dialog')
 let k
 function show(i){k=(i+17)%18+1;const img=d.querySelector('img');img.src=src(k);img.alt=d.querySelector('p').textContent=titles[k-1];d.querySelector('span').textContent=k+' / 18';if(!d.open)d.showModal()}
 root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>show(+b.dataset.i))
 d.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>i===2?d.close():show(k+(i?1:-1)))
 d.onkeydown=e=>{if(e.key==='ArrowRight')show(k+1);if(e.key==='ArrowLeft')show(k-1)}
 }
})

import React,{useState,useLayoutEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {gsap} from 'gsap'
import Card from './SpotlightCard'
import base from './SpotlightCard.css'
import style from './view.css'
const fmt=n=>n==null?'未单列':n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const media=matchMedia('(prefers-reduced-motion:reduce)')
const active=()=>!document.hidden&&!media.matches&&!document.body.matches('.page-motion-paused,.report-still')
function Report({data,host}){
 const [key,select]=useState('抖音'),[enabled,set]=useState(false),ref=useRef(),wrap=useRef()
 const [month,choose]=useState(0),source=window.salesData,branches=source.branches[month],branch=branches.reduce((a,b)=>a+b,0)
 const p=month?source.month:source.week,sum=p.total+branch,online=p.online,ratio=online/sum*100
 const rows=Object.entries(p.channels).filter(e=>e[1]!=null).sort((a,b)=>b[1]-a[1])
 const values=[source.first,source.second].map(d=>key==='跑团'?d.offline:key==='线上'?d.online:d.channels[key])
 const last=values[1],prev=values[0],diff=last-prev
 useLayoutEffect(()=>{
 let visible=false,played=false
 function sync(){
 const on=visible&&active();set(on)
 if(on&&!played){played=true;gsap.from(wrap.current.querySelectorAll('i'),{scaleX:0,transformOrigin:'left',duration:.7,stagger:.035,ease:'power3.out'})}
 if(!on)gsap.getTweensOf(wrap.current.querySelectorAll('i')).forEach(t=>t.progress(1))
 }
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});io.observe(host)
 const mo=new MutationObserver(sync);mo.observe(document.body,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',sync);media.addEventListener('change',sync)
 return ()=>{io.disconnect();mo.disconnect();document.removeEventListener('visibilitychange',sync);media.removeEventListener('change',sync)}
 },[])
 useLayoutEffect(()=>{if(enabled){const ctx=gsap.context(()=>gsap.from(ref.current.querySelectorAll('em'),{scaleY:0,transformOrigin:'bottom',duration:.45,stagger:.045,ease:'power3.out'}));return ()=>ctx.revert()}},[key,enabled])
 function jump(){
 const el=document.querySelector('sales-period'),r=el.shadowRoot
 r.querySelector('[data-scope="合计"]').click()
 if(key==='线上')r.querySelector('[data-scope="线上"]').click()
 else Array.from(r.querySelectorAll('.legend button')).find(b=>b.dataset.key===(key==='跑团'?'线下跑团':key))?.click()
 el.scrollIntoView({behavior:enabled?'smooth':'instant',block:'center'})
 }
 return <section ref={wrap}>
 <div style={{display:'flex',gap:20,marginBottom:14}}>{['本周','12月累计'].map((x,i)=><button key={i} onClick={()=>choose(i)} aria-pressed={month===i} style={{padding:'6px 18px',borderRadius:22,background:i===month?'#205d70':'#ffffffa0',color:i===month?'white':'#16475a'}}>{x}</button>)}</div><header><div>公司已报动销 · {month?"12月1—13日":"12月7—13日"}<strong>¥{fmt(sum)}</strong></div>
 <div className="mix"><div className="split"><button onClick={()=>select('线上')}>线上 {ratio.toFixed(1)}%<b>¥{fmt(online)}</b></button><div>线下 {(100-ratio).toFixed(1)}%<b>¥{fmt(sum-online)}</b></div></div><div className="track"><i style={{width:ratio+'%'}}/></div></div></header>
 <small>13日仅部分渠道填报，已计入609.10元。跑团已从线上店铺扣除，计入线下。</small><main><div><h3>渠道动销 <small>占公司总额</small></h3>
 {[['跑团',p.offline],...rows].map(([k,v])=><button className="row" key={k} aria-pressed={k===key} onClick={()=>select(k)}><span>{k}</span><div className="track"><i style={{width:100*v/Math.max(p.offline,rows[0][1])+'%',background:k==='跑团'?'#db8964':undefined}}/></div><b>{fmt(v)}</b><small>{(100*v/sum).toFixed(1)}%</small></button>)}</div>
 <Card theme="light" enabled={enabled} spotlightColor="#69cadd" spotlightSize={390} proximity={0} flare={false} intensity={.65}>
 <div ref={ref} aria-live="polite"><h3>{key}<small>12月同天数对比 · 元</small></h3><strong>{fmt(last)}</strong>
 <div className="delta">{prev==null?'上期未单列':prev===0?last?'本月新增':'上期同期无动销':(diff>=0?'↑ ':'↓ ')+Math.abs(diff/prev*100).toFixed(1)+'%　较1—6日'+(diff>=0?'增加':'减少')+fmt(Math.abs(diff))+' 元'}</div>
 <div className="cols">{values.map((v,j)=><div key={j}><small>{fmt(v)}</small><em style={{height:(v||0)/Math.max(1,...values)*104}}/>{j?'7—12日':'1—6日'}</div>)}</div>
 <button className="jump" onClick={jump}>查看{key}各月1—6日流向　↘</button></div></Card></main>
 <footer><b>分公司合计　¥{fmt(branch)}</b><span>济南　{branches[0]}</span><span>广州　{branches[1]}</span><span>内蒙　{branches[2]}</span><small>线下含跑团及分公司</small></footer>
 </section>
}
function mount(){
 const host=document.querySelector('sales-summary')
 if(!host?.shadowRoot||!host.salesPeriods)return
 watch.disconnect()
 const el=document.createElement('div')
 host.shadowRoot.append(el)
 createRoot(el).render(<><style>{base+style+".cols>div{width:50%}.cols em{max-width:72px}"}</style><Report data={host.salesPeriods} host={host}/></>)
 const ready=new MutationObserver(()=>{if(el.querySelector('section')){host.shadowRoot.querySelector('.sheet')?.remove();ready.disconnect()}})
 ready.observe(el,{childList:true})
}
const watch=new MutationObserver(mount)
watch.observe(document.body,{childList:true,subtree:true})
customElements.whenDefined('sales-summary').then(mount)

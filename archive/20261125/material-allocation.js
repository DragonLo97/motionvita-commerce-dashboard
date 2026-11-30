'use strict';
async function loadMaterialAllocation(d,sourceText){
 d.originalLines=d.lines;d.adjustedLines=d.lines;d.materialAllocation=null;d.allocationEnabled=false;
 try{const response=await fetch('material-allocation.json?v=20261129');if(!response.ok)return d;const a=await response.json();const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sourceText)),hash=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sourceSha256){console.warn('物料归回配置与当前数据不匹配，保留原始金额');return d;}
 const deltas=new Map();for(const t of a.transfers){let balance=0;for(const c of t.changes){if(!d.lines[c.lineIndex]||d.lines[c.lineIndex][0]!==t.orderIndex||!Number.isInteger(c.deltaCents))throw Error('Invalid allocation');balance+=c.deltaCents;deltas.set(c.lineIndex,(deltas.get(c.lineIndex)||0)+c.deltaCents);}if(balance!==0)throw Error('Unbalanced allocation');}
 d.adjustedLines=d.lines.map((line,i)=>{if(!deltas.has(i))return line;const copy=[...line];copy[3]=(Math.round(line[3]*100)+deltas.get(i))/100;if(copy[3]<0)throw Error('Negative allocation');return copy;});d.materialAllocation=a;d.allocationEnabled=true;d.lines=d.adjustedLines;
 }catch(error){d.lines=d.originalLines;d.adjustedLines=d.originalLines;d.allocationEnabled=false;console.warn('物料归回未加载，保留原始金额',error);}return d;
}

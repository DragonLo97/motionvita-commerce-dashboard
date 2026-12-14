'use strict';
async function loadCurrentCommerce(text){
 const d=await loadMaterialAllocation(JSON.parse(text),text);
 const response=await fetch('december-20261214.json?v=1214');if(!response.ok)throw Error('December data unavailable');const n=await response.json();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));const hash=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(n.baseSha256!==hash||n.baseOrderCount!==d.orders.length||n.baseSkuCount!==d.skus.length)throw Error('December source mismatch');
 if(n.orders.some(o=>!/^2026-12-/.test(o[0]))||n.lines.some(l=>l[0]<n.baseOrderCount||l[0]>=n.baseOrderCount+n.orders.length))throw Error('Invalid December rows');
 d.stores=d.stores.concat(n.newStores);d.orders=d.orders.concat(n.orders);d.skus=d.skus.concat(n.skus);d.originalLines=d.originalLines.concat(n.lines);d.adjustedLines=d.adjustedLines.concat(n.lines);d.lines=d.allocationEnabled?d.adjustedLines:d.originalLines;
 d.meta={...d.meta,maxDate:n.meta.reportThrough,exportDate:n.meta.exportDate,rowCount:d.lines.length,orderCount:d.orders.length,december:n.meta,missingPaymentDates:n.meta.missingPaymentDates};return d;
}

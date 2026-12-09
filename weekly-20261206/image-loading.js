/* Keep report images visible and recoverable, including hidden channel panels. */
(()=>{
 const seen=new WeakSet();
 function prepare(img){
  if(seen.has(img)||!img.getAttribute('src'))return;
  seen.add(img);img.loading=img.closest('#report-hero,header,dialog[open]')?'eager':'lazy';img.decoding='async';
  const host=img.closest('.picture,.decision-proof,.gallery-stage,.matrix-grid article');
  if(!host)return;
  const note=document.createElement('span');note.className='image-load-note';note.setAttribute('role','status');note.textContent='图片加载中…';
  host.append(note);
  const ready=()=>{if(img.naturalWidth>0){note.remove();host.classList.remove('image-load-failed');}};
  const failed=()=>{
   host.classList.add('image-load-failed');note.textContent='图片暂未加载，请重试 ';
   const retry=document.createElement('button');retry.type='button';retry.textContent='重新加载';
   retry.onclick=e=>{e.preventDefault();e.stopPropagation();note.textContent='正在重新加载…';const url=new URL(img.getAttribute('src'),location.href);url.searchParams.set('retry',Date.now());img.src=url.href;};
   note.append(retry);
  };
  img.addEventListener('load',ready);img.addEventListener('error',failed);
  if(img.complete){if(img.naturalWidth)ready();else failed();}
 }
 const scan=node=>{if(node.nodeType!==1)return;if(node.matches('img[src]'))prepare(node);node.querySelectorAll('img[src]').forEach(prepare);};
 new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(scan))).observe(document.documentElement,{childList:true,subtree:true});scan(document.documentElement);
})();

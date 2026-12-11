/* 確認用（ページには入れない）。javascript_tool から fetch して eval する */
window.settle=function(){ let n=0; for(let k=0;k<3;k++){ document.getAnimations().forEach(a=>{ try{ const t=a.effect.getTiming(); if(t.iterations===Infinity){ a.currentTime=5000; } else { a.finish(); n++; } }catch(e){} }); } return n; };
window.go=function(y){ window.scrollTo(0,y); dispatchEvent(new Event('resize')); document.documentElement.getBoundingClientRect(); return settle(); };
window.pinY=function(p){ const pin=document.querySelector('.pin'); const top=pin.getBoundingClientRect().top+scrollY; return Math.round(top+(pin.offsetHeight-innerHeight)*p); };
window.topOf=function(sel){ return Math.round(document.querySelector(sel).getBoundingClientRect().top+scrollY); };
window.dec=function(){ document.querySelectorAll('img').forEach(i=>{ i.loading='eager'; i.decode().catch(()=>{}); }); return [...document.querySelectorAll('img')].map(i=>i.complete&&i.naturalWidth>0?1:0).join(''); };
/* 全体：横はみ出し・空の文言・画像切れ・並びの指紋 */
window.chk=function(){
  const de=document.documentElement, cw=de.clientWidth; let maxSw=0, over=[], wide=new Set();
  document.querySelectorAll('img').forEach(i=>i.loading='eager');
  const H=de.scrollHeight;
  for(let y=0;y<H;y+=Math.round(innerHeight*.5)){ scrollTo(0,y); dispatchEvent(new Event('resize')); const sw=de.scrollWidth; if(sw>cw+1) over.push(y); maxSw=Math.max(maxSw,sw);
    document.querySelectorAll('main *,footer *,header *').forEach(n=>{ if(n.closest('.flow')) return; const r=n.getBoundingClientRect(); if(r.width&&(r.right>cw+1||r.left<-1)) wide.add(n.tagName+'.'+n.className); }); }
  scrollTo(0,0); dispatchEvent(new Event('resize'));
  const empty=[...document.querySelectorAll('[data-k],[data-kh]')].filter(n=>!n.textContent.trim()).map(n=>n.dataset.k||n.dataset.kh);
  const imgs=[...document.querySelectorAll('img')];
  const broken=imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src.split('/').pop());
  const vis=[...document.querySelectorAll('main [data-k],main [data-kh],main img,.map,.btn,.no,.p,.hd,footer [data-k],header [data-k]')].filter(n=>n.getClientRects().length && !n.closest('.proc,.flow,.prog'));
  const sig=vis.map(n=>{ const r=n.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height)].join(','); }).join(';');
  let h=0; for(let i=0;i<sig.length;i++){ h=(h*31+sig.charCodeAt(i))|0; }
  /* 文字が箱からはみ出していないか（1行に収める指定のもの、工程の線、流れる列の名前） */
  const clip=[];
  document.querySelectorAll('.proc li > *,.flow figcaption,.item .row,.item .spec,.item > p,.hd,.rows dd,.rows dt,.pay li,.logo b,.lang').forEach(n=>{ if(!n.getClientRects().length) return; if(n.scrollWidth>n.clientWidth+1) clip.push((n.className||n.tagName)+':'+n.scrollWidth+'>'+n.clientWidth); });
  return JSON.stringify({lang:de.lang,mode:de.className,iw:innerWidth,ih:innerHeight,cw,maxSw,over:over.slice(0,4),wide:[...wide].slice(0,5),empty,broken,imgs:imgs.length,pending:imgs.filter(i=>!i.complete).length,clip:clip.slice(0,6),H,n:vis.length,sig:h,
    secs:[...document.querySelectorAll('main > *, footer')].filter(n=>n.getClientRects().length).map(n=>Math.round(n.getBoundingClientRect().top+scrollY)+':'+Math.round(n.getBoundingClientRect().height)).join(' ')});
};
/* 留める節：進み具合ごとに、留まっているか・見えている文字の組が1つ以下か・写真と文字が枠に収まるか */
window.pinChk=function(){
  const st=document.querySelector('.stage'), ul=document.querySelector('.items'), pr=document.querySelector('.prog'), hd=document.querySelector('.head'); const out=[];
  for(const p of [0,.1,.2,.235,.3,.5,.72,.75,.9,1]){ go(pinY(p));
    const its=[...document.querySelectorAll('.item')];
    const op=its.map(n=>+(+getComputedStyle(n.querySelector('.no')).opacity).toFixed(2));
    const cl=its.map(n=>{ const m=/inset\(([\d.]+)%/.exec(getComputedStyle(n.querySelector('.ph')).clipPath); return m?Math.round(+m[1]):-1; });
    const act=its[op.indexOf(Math.max(...op))]; const kids=[...act.children];
    const top=Math.min(...kids.map(k=>k.getBoundingClientRect().top)), bot=Math.max(...kids.map(k=>k.getBoundingClientRect().bottom));
    const reel=getComputedStyle(document.querySelector('.reel b')).translate;
    out.push({p,pinned:Math.round(st.getBoundingClientRect().top),op:op.join('/'),clip:cl.join('/'),shown:op.filter(v=>v>.05).length,top:Math.round(top),bot:Math.round(bot),head:Math.round(hd.getBoundingClientRect().bottom),prog:Math.round(pr.getBoundingClientRect().top)+'-'+Math.round(pr.getBoundingClientRect().bottom),reel,ok:(top>=hd.getBoundingClientRect().bottom-1&&bot<=pr.getBoundingClientRect().top+1&&pr.getBoundingClientRect().bottom<=innerHeight-48)});
  }
  return JSON.stringify(out);
};
'chk loaded';

/* 確認用（ページには入れない）。ブラウザのタブで読み込んで chkAll() を呼ぶ。 */
(function(){
const de=document.documentElement;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function finish(){ document.getAnimations().forEach(a=>{ try{ a.finish(); }catch(e){} }); }
function trect(n){ const rg=document.createRange(); let l=1e9,t=1e9,r=-1e9,b=-1e9,ok=false;
  for(const c of n.childNodes){ if(c.nodeType!==3||!c.textContent.trim()) continue; rg.selectNodeContents(c);
    for(const q of rg.getClientRects()){ if(!q.width||!q.height) continue; ok=true; l=Math.min(l,q.left); t=Math.min(t,q.top); r=Math.max(r,q.right); b=Math.max(b,q.bottom); } }
  if(!ok) return null;
  if(getComputedStyle(n).display!=="inline"&&/Yuji/.test(getComputedStyle(n).fontFamily)){ const q=n.getBoundingClientRect(); l=Math.max(l,q.left); t=Math.max(t,q.top); r=Math.min(r,q.right); b=Math.min(b,q.bottom); }
  return {l,t,r,b}; }
function vis(n){ let o=1; for(let e=n;e&&e.nodeType===1;e=e.parentElement){ const cs=getComputedStyle(e); if(cs.display==="none"||cs.visibility==="hidden") return 0; o*=parseFloat(cs.opacity); } return o; }
const nm=n=>(n.dataset&&(n.dataset.k||n.dataset.kh))||((n.className&&n.className.baseVal!==undefined?n.className.baseVal:n.className)||n.tagName).toString().slice(0,24);
const hit=(a,b,p=1)=>a.l<b.r-p&&b.l<a.r-p&&a.t<b.b-p&&b.t<a.b-p;
window.chk=async function(){
  const out={lang:de.lang,cls:de.className.replace("js","").trim(),iw:innerWidth};
  document.querySelectorAll("img").forEach(i=>i.loading="eager");
  if(!document.getElementById("chk-st")){ const st=document.createElement("style"); st.id="chk-st"; st.textContent="*,*::before,*::after{transition:none!important}"; document.head.appendChild(st); }
  const PW=document.querySelector(".pinwrap");
  out.pin=PW.classList.contains("nopin")?"nopin":getComputedStyle(PW.querySelector(".pin")).position;
  /* 横スクロール：上から下まで動かして、はみ出しの最大値を取る */
  let over=0,at=-1; const H=de.scrollHeight; out.sh=H;
  for(let y=0;y<=H;y+=240){ scrollTo({top:y,behavior:"instant"}); dispatchEvent(new Event("resize")); const d=de.scrollWidth-de.clientWidth; if(d>over){over=d;at=y;} }
  out.over=over; if(over) out.overAt=at;
  finish();
  const imgs=[...document.images]; await Promise.all(imgs.map(i=>i.complete?0:new Promise(r=>{ i.addEventListener("load",r); i.addEventListener("error",r); setTimeout(r,5000); })));
  out.imgs=imgs.length; out.broken=imgs.filter(i=>!i.naturalWidth).map(i=>i.getAttribute("src"));
  out.empty=[...document.querySelectorAll("[data-k],[data-kh]")].filter(n=>!n.textContent.trim()).map(nm);
  out.nowT=[...document.querySelectorAll(".now-t")].map(n=>n.textContent)[0];
  /* 留める章：各分類が画面に収まるか */
  if(out.pin==="sticky"){ PW.classList.add("measure"); const h=PW.querySelector(".cats").clientHeight; out.cats=h+":"+[...PW.querySelectorAll(".cat")].map(c=>c.offsetHeight).join("/"); PW.classList.remove("measure");
    const r=PW.getBoundingClientRect(), top=scrollY+r.top, span=r.height-innerHeight, seen=[];
    for(let i=0;i<4;i++){ scrollTo({top:top+span*((i+.5)/4),behavior:"instant"}); dispatchEvent(new Event("resize")); finish();
      const on=[...PW.querySelectorAll(".cat")].map((c,j)=>c.classList.contains("on")?j:-1).filter(j=>j>=0).join(""); const pt=Math.round(PW.querySelector(".pin").getBoundingClientRect().top);
      const c=PW.querySelector(".cat.on"); const bad=[...c.querySelectorAll(".cc")].filter(x=>x.scrollHeight>x.clientHeight+1).length; const lastLi=c.querySelector(".pl li:last-child").getBoundingClientRect().bottom;
      seen.push(on+"@"+pt+(bad?"!ov"+bad:"")+(lastLi>innerHeight-56?"!low"+Math.round(lastLi):"")+(vis(c.querySelector(".pl li:last-child"))<.99?"!hid":"")); }
    out.pinSteps=seen.join(" "); }
  /* 見えないままの文字（動きなしで隠れたままになっていないか） */
  scrollTo({top:H,behavior:"instant"}); dispatchEvent(new Event("resize")); finish();
  const okHidden=".tabs,.rep,.mq-set+.mq-set,.band .set+.set,.steam,.addr,.vt,.c-kake,.sc,.info-r .logo,.cat:not(.on)";
  out.hidden=[...document.querySelectorAll("[data-k],[data-kh],.now-t,.lab,.no,.n,.pl i,.bars li,.nm,.logo,.mv-en,.v,.ch,.art b,.slip,.burst span,.arc text")].filter(n=>vis(n)<.9&&!n.closest(okHidden)).map(nm);
  out.hiddenOk=[...new Set([...document.querySelectorAll("[data-k],[data-kh],.v,.logo")].filter(n=>vis(n)<.99&&n.closest(okHidden)).map(n=>{ const c=n.closest(okHidden); return nm(c); }))].join(",");
  /* 文字のはみ出し・切れ・重なり（章ごとに、その章を画面に入れてから測る） */
  const cw=de.clientWidth, probs=[];
  const secs=[".hd",".mv",".about",".osh-hd",".alg",".how",".sold",".info",".end"];
  const skip=".mq,.bigmq,.band,.pat,.ring,.tabs";
  for(const s of secs){ const S=document.querySelector(s); if(!S) continue;
    const r0=S.getBoundingClientRect(); scrollTo({top:scrollY+r0.top-90,behavior:"instant"}); dispatchEvent(new Event("resize")); finish();
    const T=[];
    for(const n of S.querySelectorAll("*")){ if(n.closest(skip)||n.closest("svg")&&!n.closest(".arc")) continue; if(vis(n)<.5) continue;
      const r=n.tagName==="text"?(()=>{const q=n.getBoundingClientRect();return {l:q.left,t:q.top,r:q.right,b:q.bottom};})():trect(n); if(!r) continue; T.push([n,r]);
      if(r.l<-1||r.r>cw+1) probs.push(s+" out:"+nm(n)+" "+Math.round(r.l)+"~"+Math.round(r.r));
      const cs=getComputedStyle(n);
      if(cs.display!=="inline"&&n.tagName!=="text"){ const b=n.getBoundingClientRect(); if(r.l<b.left-2||r.r>b.right+2) probs.push(s+" spill:"+nm(n)+" "+Math.round(r.r-r.l)+">"+Math.round(b.width)); }
      for(let e=n.parentElement;e&&e!==S.parentElement;e=e.parentElement){ const c=getComputedStyle(e); if(/hidden|clip/.test(c.overflowX+c.overflowY)){ const b=e.getBoundingClientRect(); if(r.l<b.left-1||r.r>b.right+1||r.t<b.top-3||r.b>b.bottom+3) probs.push(s+" cut:"+nm(n)+" by "+nm(e)); break; } }
    }
    for(let i=0;i<T.length;i++) for(let j=i+1;j<T.length;j++){ const [a,ra]=T[i],[b,rb]=T[j]; if(a.contains(b)||b.contains(a)) continue; if(a.parentElement.closest("dd,li,h1")&&a.parentElement.closest("dd,li,h1")===b.parentElement.closest("dd,li,h1")&&(a.closest(".now")||b.closest(".now"))) continue; if(hit(ra,rb,2)) probs.push(s+" overlap:"+nm(a)+" x "+nm(b)); }
    /* 写真や飾りが文字にかぶっていないか */
    const B=[...S.querySelectorAll(".cut img,.burst,.sc,.oval,.arch,.busy,.pill,.dishbox,.map,.badges li")].concat([...document.querySelectorAll(".nv,.yxy-sw")]).filter(n=>vis(n)>.5);
    for(const bl of B){ const q=bl.getBoundingClientRect(); const rb={l:q.left,t:q.top,r:q.right,b:q.bottom}; const fixed=bl.matches(".nv,.yxy-sw");
      for(const [a,ra] of T){ if(bl.contains(a)||a.contains(bl)) continue; if(fixed) continue; if(bl.matches(".arch")&&a.closest(".arc,.oval")) continue; if(hit(ra,rb,2)) probs.push(s+" cover:"+nm(bl)+" x "+nm(a)); } }
  }
  /* 固定の枠の中身がはみ出していないか */
  const nv=document.querySelector(".nv-m"); if(nv.scrollWidth>nv.clientWidth+1) probs.push("nv overflow "+nv.scrollWidth+">"+nv.clientWidth);
  const kids=[...nv.children].map(c=>c.getBoundingClientRect()); for(let i=0;i<kids.length-1;i++) if(kids[i].right>kids[i+1].left+1) probs.push("nv items touch "+i);
  const sw=document.querySelector(".yxy-sw"); if(sw){ const q=sw.getBoundingClientRect(); out.sw=Math.round(q.left)+","+Math.round(innerHeight-q.bottom)+" "+Math.round(q.width)+"x"+Math.round(q.height); }
  out.probs=probs;
  scrollTo({top:0,behavior:"instant"}); dispatchEvent(new Event("resize"));
  return out;
};
window.chkAll=async function(langs){
  const res=[];
  for(const l of (langs||["ja","en","zh-Hant","zh-Hans","ko"])){ apply(l); await sleep(350); dispatchEvent(new Event("resize")); await sleep(250); res.push(await chk()); }
  return JSON.stringify(res);
};
})();

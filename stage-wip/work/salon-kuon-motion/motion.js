
/* 動き（あり）：髪の長さの場面、進み具合の線、流れる帯の幅。「動きを減らす」設定では何もしない */
(function(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root=document.documentElement, w=document.querySelector(".w"), mq=document.querySelector(".mq");
  const len=document.querySelector(".len"), hair=document.getElementById("lenHair"), line=document.getElementById("lenLine"), cut=document.getElementById("lenCut"), cnt=document.getElementById("lenN");
  const secs=[...document.querySelectorAll(".sec")], links=[...document.querySelectorAll(".rail nav a")];
  const ss=(a,b,x)=>{ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); };
  /* 髪の下端の高さ y（あご70・肩94・胸112）から、髪の形を作る。元の4つの図と同じ形になる */
  function hairD(y){
    const k = y<=70 ? 1/30 : y<=94 ? 1/30+(y-70)/24*(4/54-1/30) : 4/54+(y-94)/18*(6/72-4/54), dx=(y-40)*k;
    return "M27 40 Q29 14 50 14 Q71 14 73 40 L"+(73+dx).toFixed(2)+" "+y.toFixed(2)+" L"+(27-dx).toFixed(2)+" "+y.toFixed(2)+"Z";
  }
  window.__measure=function(){
    const r=w.getBoundingClientRect(), cw=root.clientWidth;
    mq.style.setProperty("--bl",Math.max(0,r.left).toFixed(1)); mq.style.setProperty("--br",Math.max(0,cw-r.right).toFixed(1));
  };
  window.__extraTick=function(){
    const p=parseFloat(len.style.getPropertyValue("--p"))||0;
    const a=ss(.1,.3,p), b=ss(.42,.6,p), c=ss(.72,.88,p), y=70+24*a+18*b-8*c;
    hair.setAttribute("d",hairD(y)); hair.style.opacity=(1-.65*c).toFixed(3);
    line.setAttribute("y1",y.toFixed(2)); line.setAttribute("y2",y.toFixed(2)); line.style.opacity=(1-c).toFixed(3);
    cut.style.strokeDashoffset=(1-c).toFixed(3);
    const k = p<.2 ? 0 : p<.51 ? 1 : p<.8 ? 2 : 3;
    if(len.dataset.step!==String(k)){ len.dataset.step=k; cnt.textContent="0"+(k+1); }
    root.style.setProperty("--pg",Math.min(1,scrollY/Math.max(1,root.scrollHeight-innerHeight)).toFixed(4));
    let cur=-1; secs.forEach((s,i)=>{ if(s.getBoundingClientRect().top<innerHeight*.5) cur=i; });
    links.forEach((l,i)=>l.classList.toggle("on",i===cur));
  };
})();

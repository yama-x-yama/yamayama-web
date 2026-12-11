
/* ── 動きの層（「動きを減らす」設定では何もしない） ── */
if(!matchMedia("(prefers-reduced-motion: reduce)").matches){ (function(){
  const root=document.documentElement; root.classList.add("mo");
  const TOPH=48, pin=document.querySelector(".mpin"), stage=pin.querySelector(".mstage"), view=pin.querySelector(".mview"),
        num=pin.querySelector(".mprog b"), ghost=pin.querySelector(".mghost");
  const pad=n=>String(n).padStart(2,"0"), cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  function replay(n,c){ n.classList.remove(c); void n.offsetWidth; n.classList.add(c); }

  /* 品書き：留まったまま分類が切り替わる。品数の多い分類ほど長くとる。一覧が入りきらないときは、その分類の間に上へ送る */
  const W=cats.map(c=>4+c.querySelectorAll("li").length*.5), WS=W.reduce((a,b)=>a+b,0), B=[0]; W.forEach(w=>B.push(B[B.length-1]+w/WS));
  const OV=[]; let cur=0;
  pin.querySelector(".mprog span").textContent=pad(cats.length);
  function setCat(i){
    cur=i; showCat(cats[i].dataset.cat);
    num.textContent=pad(i+1); replay(num,"fl"); ghost.textContent=pad(i+1); replay(ghost,"fl");
    const b=tabs.children[i]; if(b) tabs.scrollTo({left:tabs.scrollLeft+b.getBoundingClientRect().left-tabs.getBoundingClientRect().left-20,behavior:"smooth"});
  }
  function menuTick(){
    const r=pin.getBoundingClientRect(), range=Math.max(1,r.height-stage.offsetHeight), p=cl((TOPH-r.top)/range,0,1);
    let i=0; while(i<cats.length-1 && p>=B[i+1]) i++;
    if(i!==cur) setCat(i);
    const q=(p-B[i])/(B[i+1]-B[i]);
    cats[i].style.setProperty("--shift",((OV[i]||0)*cl((q-.3)/.5,0,1)).toFixed(1)+"px");
  }
  tabs.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    const i=cats.findIndex(c=>c.dataset.cat===b.dataset.cat), r=pin.getBoundingClientRect(), range=r.height-stage.offsetHeight;
    if(i!==cur) setCat(i);
    scrollTo(0,Math.round(scrollY+r.top-TOPH+(B[i]+(B[i+1]-B[i])*.12)*range));
  });

  /* PCの左右：いまの節に合わせて、左の写真と英字、右の印を替える */
  const phs=[...document.querySelectorAll(".sl-ph img")], lab=document.querySelector(".sl-lab span"), nav=[...document.querySelectorAll(".side-r ul a")];
  const en=s=>{ const n=document.querySelector(s); return n?n.textContent:""; };
  const SEC=[["toku","gindara","#toku .hd .en"],["inside","counter","#inside .hd .en"],["menu","","#menu .menuhd small"],["party","table","#party .box .en"],["access","hero","#access .en"],["faq","counter","#faq .hd .en"]]
    .map(a=>({id:a[0],el:document.getElementById(a[0]),ph:a[1],lab:en(a[2])}));
  const CATPH={c1:"sashimi",c2:"yakitori",c3:"table",c4:"table",c5:"table",c6:"sake"};
  let secNow=null, phNow="hero";
  function spy(){
    const line=innerHeight*.5; let s=null;
    for(const x of SEC){ if(x.el.getBoundingClientRect().top<=line) s=x; }
    const id=s?s.id:"";
    if(id!==secNow){ secNow=id; nav.forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+id)); if(lab){ lab.textContent=s?s.lab:""; replay(lab,"fl"); } }
    const ph=!s ? "hero" : (s.id==="menu" ? CATPH[cats[cur].dataset.cat] : s.ph);
    if(ph!==phNow){ phNow=ph; phs.forEach(i=>i.classList.toggle("on",i.dataset.ph===ph)); }
  }

  /* 宴会コースが順に出て、値段が数え上がる（.box の中では .rv を使わない。.rv に付く .in が、.box .in の余白の指定に当たるため） */
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add("on");
    const tn=e.target.querySelector(".y").firstChild, full=tn.nodeValue, v=+full.replace(/\D/g,""), from=Math.max(1000,Math.round(v*.3/100)*100), t0=performance.now();
    const id=setInterval(()=>{ const k=Math.min(1,(performance.now()-t0)/900), ez=1-Math.pow(1-k,3);
      tn.nodeValue = k<1 ? "¥"+(Math.round((from+(v-from)*ez)/10)*10).toLocaleString("en-US") : full; if(k>=1) clearInterval(id); },40);
  }),{rootMargin:"0px 0px -10% 0px"});
  document.querySelectorAll(".course li").forEach(n=>io.observe(n));

  /* スクロールの速さで提灯がゆれる（--gust）。ページ全体の進み具合（--pg） */
  let lastY=scrollY, gt=0;
  window.__extraTick=function(){
    const y=scrollY, dy=y-lastY; lastY=y;
    root.style.setProperty("--pg",cl(y/Math.max(1,root.scrollHeight-innerHeight),0,1).toFixed(4));
    if(dy){ root.style.setProperty("--gust",cl(dy*.45,-16,16).toFixed(1)); clearTimeout(gt); gt=setTimeout(()=>root.style.setProperty("--gust","0"),150); }
    menuTick(); spy();
  };
  window.__measure=function(){
    const avail=view.clientHeight;
    cats.forEach((c,i)=>{ const was=c.hidden; c.hidden=false; OV[i]=Math.max(0,c.offsetHeight-avail); c.hidden=was; });
  };
  const again=()=>dispatchEvent(new Event("resize"));
  document.querySelectorAll(".lang button").forEach(b=>b.addEventListener("click",again));
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(again);
})(); }

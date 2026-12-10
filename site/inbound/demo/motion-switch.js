/* 見本ページ共通：「動き あり／なし」の切り替え。
   - 各ページは、動きのCSSを @media (prefers-reduced-motion:no-preference) の中に、
     動きのJSを matchMedia("(prefers-reduced-motion: reduce)") の判定の後ろに書いている。
   - ここでは、見る人が選んだほう（?motion=on / off、なければ端末の設定）に合わせて、
     その2つの判定を差し替える。ページ側の書き換えは要らない。
   - <body> の直後で読み込むこと（ページのスクリプトより先に動く必要がある）。 */
(function(){
  "use strict";
  var KEY="yxy-motion", forced=null, q=null;
  try{ q=new URLSearchParams(location.search).get("motion"); }catch(e){}
  if(q==="on"||q==="off"){ forced=q; try{ sessionStorage.setItem(KEY,q); }catch(e){} }
  else{ try{ var s=sessionStorage.getItem(KEY); if(s==="on"||s==="off") forced=s; }catch(e){} }
  var mm=window.matchMedia ? window.matchMedia.bind(window) : null;
  var still = forced ? forced==="off" : !!(mm && mm("(prefers-reduced-motion: reduce)").matches);

  /* 「動きを減らす」の条件を、選ばれたほうに合わせて常に真／常に偽の条件へ置き換える */
  var RE=/\(\s*prefers-reduced-motion\s*:\s*(no-preference|reduce)\s*\)/gi;
  function rw(t){ return String(t).replace(RE,function(_,v){ return ((v.toLowerCase()==="reduce")===still) ? "(min-width:0px)" : "(max-width:0px)"; }); }
  if(mm){ window.matchMedia=function(t){ return mm(rw(t)); }; }
  function fix(rules){
    for(var i=0;i<rules.length;i++){ var r=rules[i];
      try{ if(r.media && RE.test(r.media.mediaText)){ RE.lastIndex=0; r.media.mediaText=rw(r.media.mediaText); } RE.lastIndex=0; if(r.cssRules) fix(r.cssRules); }catch(e){}
    }
  }
  function fixAll(){ for(var i=0;i<document.styleSheets.length;i++){ try{ fix(document.styleSheets[i].cssRules); }catch(e){} } }
  fixAll();
  var root=document.documentElement;
  root.classList.add(still ? "yxy-still" : "yxy-motion");

  var css=""
   +"html.yxy-still *,html.yxy-still *::before,html.yxy-still *::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}"
   +".yxy-sw{position:fixed;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(18,18,18,.9);color:#fff;font:500 12px/1 system-ui,-apple-system,'Hiragino Sans','Yu Gothic UI','Noto Sans JP',sans-serif;letter-spacing:.02em;box-shadow:0 4px 18px rgba(0,0,0,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:bottom .2s ease!important}"
   +".yxy-sw *{box-sizing:border-box;font:inherit;letter-spacing:inherit;writing-mode:horizontal-tb}"
   +".yxy-sw span{padding:0 6px 0 10px;color:#cfcfcf;white-space:nowrap}"
   +".yxy-sw button{margin:0;min-width:44px;height:30px;padding:0 12px;border:0;border-radius:999px;background:transparent;color:#fff;cursor:pointer;white-space:nowrap}"
   +".yxy-sw button[aria-pressed=true]{background:#fff;color:#111;font-weight:700}"
   +".yxy-sw button:focus-visible,.yxy-sw a:focus-visible{outline:2px solid #fff;outline-offset:2px}"
   +".yxy-sw a{display:flex;align-items:center;height:30px;margin-left:2px;padding:0 12px 0 10px;border-left:1px solid rgba(255,255,255,.25);color:#cfcfcf;text-decoration:none;white-space:nowrap}"
   +".yxy-sw a:hover{color:#fff}"
   +"@media print{.yxy-sw{display:none}}";
  var st=document.createElement("style"); st.textContent=css; (document.head||root).appendChild(st);

  var L={
    ja:["動き","あり","なし","見本一覧","見本の動きを切り替える"],
    en:["Motion","On","Off","All samples","Switch motion for this sample"],
    "zh-Hant":["動態效果","開","關","所有範例","切換範例的動態效果"],
    "zh-Hans":["动态效果","开","关","所有示例","切换示例的动态效果"],
    ko:["모션","켜기","끄기","견본 목록","견본의 모션 전환"]
  };
  function go(mode){
    if((mode==="off")===still) return;
    var u; try{ u=new URL(location.href); u.searchParams.set("motion",mode); u.hash=""; location.assign(u.toString()); }
    catch(e){ location.search="?motion="+mode; }
  }
  function build(){
    fixAll();
    if(document.querySelector(".yxy-sw")) return;
    var box=document.createElement("div"); box.className="yxy-sw"; box.setAttribute("role","group");
    var lab=document.createElement("span"), on=document.createElement("button"), off=document.createElement("button"), all=document.createElement("a");
    on.type=off.type="button"; all.href="../";
    on.setAttribute("aria-pressed",String(!still)); off.setAttribute("aria-pressed",String(still));
    on.addEventListener("click",function(){ go("on"); }); off.addEventListener("click",function(){ go("off"); });
    box.appendChild(lab); box.appendChild(on); box.appendChild(off); box.appendChild(all); document.body.appendChild(box);
    function label(){
      var t=L[root.lang]||L[(root.lang||"").split("-")[0]]||L.en;
      lab.textContent=t[0]; on.textContent=t[1]; off.textContent=t[2]; all.textContent=t[3]; box.setAttribute("aria-label",t[4]);
      place();
    }
    /* 画面下に固定された店のボタン類（予約の帯など）と重なるときは、その上へ逃がす */
    var fixedEls=null;
    function place(){
      if(!fixedEls){ fixedEls=[]; var all=document.body.getElementsByTagName("*");
        for(var i=0;i<all.length;i++){ var n=all[i]; if(n===box||box.contains(n)) continue; if(getComputedStyle(n).position==="fixed") fixedEls.push(n); } }
      /* いまの位置ではなく、もとの位置（下から10px）で重なりを見る。動いている途中の値で判定すると行ったり来たりする */
      var b=box.getBoundingClientRect(), up=0, vh=window.innerHeight, top0=vh-10-b.height;
      for(var j=0;j<fixedEls.length;j++){ var r=fixedEls[j].getBoundingClientRect();
        if(r.width<2||r.height<2||r.height>vh*.5) continue;
        var cs=getComputedStyle(fixedEls[j]); if(cs.visibility==="hidden"||cs.display==="none"||+cs.opacity===0) continue;
        if(r.left<b.right+6 && r.right>b.left-6 && r.bottom>top0-6 && r.top<vh){ up=Math.max(up,vh-r.top+8); } }
      box.style.bottom = up>0 ? Math.round(up)+"px" : "";
    }
    label();
    try{ new MutationObserver(label).observe(root,{attributes:true,attributeFilter:["lang"]}); }catch(e){}
    var t=0; function later(){ clearTimeout(t); t=setTimeout(place,120); }
    window.addEventListener("resize",function(){ fixedEls=null; later(); });
    window.addEventListener("scroll",later,{passive:true});
    document.addEventListener("transitionend",later,true);
    window.addEventListener("load",function(){ fixedEls=null; place(); });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",build); else build();
})();

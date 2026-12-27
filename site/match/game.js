/* マッチしました の動き。文章は story.js。外部には何も送らない（保存はこの端末の localStorage だけ） */
const $=s=>document.querySelector(s), app=$('#ph'), v=$('#v');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const LS='matakondone.v1', copy=o=>JSON.parse(JSON.stringify(o));
let DB={ends:[],snap:{},mute:0,sp:1};
try{const o=localStorage.getItem(LS);if(o)Object.assign(DB,JSON.parse(o));else{const e=JSON.parse(localStorage.getItem('kyori12m.v1'))?.ends;if(e)DB.ends=e} /* 旧題のときの結末を引き継ぐ */}catch{}
const store=()=>{try{localStorage.setItem(LS,JSON.stringify(DB))}catch{}};
const init=()=>({ch:1,scr:'card',w:{},seg:{},th:{},un:{},hd:{},deck:[...DECK],dw:{},hit:[],del:[],no:[],gone:[],rd:{},lie:[],mp:[],al:0,d:'3.1km',night:0,num:'',q:0,qa:[],goal:''});
let S=init(), view='title', timers={}, t0=0, gen=0, drag=null, fly=0, freeVal='', hintN=0;
const later=(f,ms)=>{const g=gen;setTimeout(()=>g===gen&&f(),ms)};
const wait=ms=>ms/DB.sp;
const save=()=>{if(S.ch&&view==='game'){DB.S=copy(S);store()}};
const alert_=n=>{S.al+=n};
let mute=DB.mute;
const svgI=(p,c='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${c} aria-hidden="true">${p}</svg>`;
const img=(id,av)=>id==='miura'&&av?`<svg viewBox="78 118 144 144" aria-hidden="true"><rect width="300" height="400" fill="#e0355f"/><path d="M150 138l44 17v32q0 38-44 56-44-18-44-56v-32z" fill="#fff"/><path d="M130 190l15 15 27-30" stroke="#e0355f" stroke-width="9" fill="none"/></svg>`:`<img src="img/${P[id]?.im||id}${av?'-av':''}.webp" alt="" draggable="false" decoding="sync">`;
const LOGO='<span class="logo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 30C9 23 4 18 4 11.500a7 7 0 0 1 12-4.900 7 7 0 0 1 12 4.900C28 18 23 23 16 30z" fill="url(#lg)"/><circle cx="16" cy="13" r="3.600" fill="#fff"/><defs><linearGradient id="lg" x2="1" y2="1"><stop stop-color="#f0417a"/><stop offset="1" stop-color="#ff8a4c"/></linearGradient></defs></svg>チカコイ</span>';
const OKM='<svg class="vf" viewBox="0 0 24 24" role="img" aria-label="本人確認済み"><path d="M12 1l3 2.600 4-.300.700 3.900L23 10l-2 3.500.600 4-3.900 1L15 22l-3-1.300L9 22l-2.700-3.500-3.900-1 .600-4L1 10l3.300-2.800L5 3.300l4 .300z" fill="#4aa8ff"/><path d="M7.500 12l3 3 6-6.500" stroke="#fff" stroke-width="2.200" fill="none"/></svg>';
const TAG={dog:['犬','散歩','在宅ワーク'],cur:['カレー','料理','キャンプ'],haruto:['カメラ','海','ドライブ'],jun:['登山','温泉','カップ麺'],takumi:['真剣'],riku:['喫茶店','プリン','純文学'],aoi:['読書','古本','コーヒー']};
const tags=id=>TAG[id]||[topLike(),'電車','夜ふかし'];
const bdg=n=>n?`<u class="bd" aria-label="未読${n}件">${n>9?'9+':n}</u>`:'';
const unr=k=>k.reduce((a,p)=>a+(S.gone.includes(p)?0:S.un[p]||0),0);
const CHI=['ren','haruto','riku','takumi','dog','miura','misaki'];
const KEEP=[];const pre=a=>a.forEach(k=>{const i=new Image();i.src=`img/${k}.webp`;KEEP.push(i)});
let ac,out;const AU={
 B:{},on(){if(ac){ac.resume();return}try{ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=mute?0:.8;out.connect(ac.destination);for(const n of ['step1','step2','step3','step4','step5','step6','handle','door-open','door-close','cloth','night','crossing','crossing-far'])fetch(`audio/${n}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((y,x)=>ac.decodeAudioData(b,y,x))).then(b=>{this.B[n]=b;if(n==='night'&&this.h&&!this.n)this.bugs()}).catch(()=>{})}catch{}},
 /* 録音素材を鳴らす。まだ読めていなければ false を返し、合成音で代える */
 smp(n,g,lp=9000,pan=0,at=0,rate=1){const b=this.B[n];if(!b)return false;const s=ac.createBufferSource(),a=ac.createGain();s.buffer=b;s.playbackRate.value=rate;a.gain.value=g;s.connect(a).connect(this.ch(pan,lp));s.start(ac.currentTime+at);return s},
 bugs(){const b=this.B.night;if(!b)return;const s=ac.createBufferSource(),a=ac.createGain(),t=ac.currentTime;s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.16,t+5);s.connect(a).connect(this.ch(-.25,2600));s.start();this.n=[s,a]},
 ch(pan,lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;const p=ac.createStereoPanner?.();if(p){p.pan.value=pan;f.connect(p).connect(out)}else f.connect(out);return f},
 tone(f,t,d,g,to,ty='sine'){const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(to);o.start(t);o.stop(t+d+.02)},
 noise(t,d,g,to){const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,2);const n=ac.createBufferSource(),a=ac.createGain();a.gain.value=g;n.buffer=b;n.connect(a).connect(to);n.start(t)},
 note(){const c=this.ch(0,6000),t=ac.currentTime;this.tone(880,t,.25,.16,c);this.tone(1318,t+.11,.4,.14,c)},
 send(){this.tone(620,ac.currentTime,.09,.09,this.ch(0,4000))},
 swipe(){this.noise(ac.currentTime,.18,.12,this.ch(0,1800))},
 bell(g=.12,lp=2200,n=14,pan=.5){if(this.vs)try{this.vs.stop()}catch{}if(this.vs=this.smp('crossing',1,6000,pan*.5))return;const c=this.ch(pan,lp),t=ac.currentTime+.1;for(let i=0;i<n;i++){const f=i%2?660:740;this.tone(f,t+i*.42,.4,g,c,'triangle');this.tone(f*2.76,t+i*.42,.2,g*.35,c)}this.noise(t+n*.21,n*.24,g*.9,this.ch(pan,240))},
 steps(n,g,lp,pan){if(this.B.step6){let u=.2;for(let i=0;i<n;i++){const f=i/n;this.smp('step'+(1+(i*5+(Math.random()*2|0))%6),Math.min(1.1,(g*2.4+.09)*(1+f*.5))*(i%2?.86:1),lp*(1+f*.5),pan*(1-f*.5),u,.92+Math.random()*.1);u+=.6+Math.random()*.1}return}const t=ac.currentTime+.2;for(let i=0;i<n;i++){const c=this.ch(pan*(1-i/n*.5),lp),k=t+i*.68;this.noise(k,.1,g,c);this.tone(74,k,.12,g*.9,c)}},
 hum(){if(this.h)return;this.bugs();const c=this.ch(0,160),a=ac.createGain();a.gain.value=0;a.gain.linearRampToValueAtTime(.05,ac.currentTime+6);a.connect(c);[50,50.6,100.3].forEach(f=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(a);o.start()});this.h=a},
 quiet(){if(this.n){const[s,a]=this.n,t=ac.currentTime;this.n=0;a.gain.cancelScheduledValues(t);a.gain.setValueAtTime(a.gain.value,t);a.gain.linearRampToValueAtTime(0,t+.12);s.stop(t+.2)}if(this.h){const a=this.h;this.h=0;a.gain.cancelScheduledValues(ac.currentTime);a.gain.setValueAtTime(0,ac.currentTime);setTimeout(()=>a.disconnect(),200)}}};
const snd=(k,...a)=>{if(ac&&!mute)try{AU[k](...a)}catch{}};
Object.assign(AU,{
 win(){if(this.smp('handle',.5,1500,-.4)){this.smp('door-open',.9,1700,-.4,1.7);this.smp('door-close',.75,1400,-.35,4.1);return}const c=this.ch(-.5,900),t=ac.currentTime;this.noise(t,.12,.5,c);this.noise(t+.5,1.5,.18,this.ch(-.4,500));this.noise(t+2.1,.1,.3,c)},
 ring(){const t=ac.currentTime,c=this.ch(0,3000);for(let i=0;i<4;i++)for(let k=0;k<5;k++)this.tone(k%2?988:784,t+i*1.6+k*.11,.14,.1,c)},
 chime(){const t=ac.currentTime,c=this.ch(0,5000);this.tone(659,t,1.1,.2,c);this.tone(523,t+.55,1.4,.2,c)},
 far(){this.smp('crossing-far',.5,1900,.25,.4)},
 open(){this.smp('door-open',1,8000,0)},
 cloth(){if(this.smp('cloth',.8,3500,0)){this.smp('cloth',.5,2600,.2,2.3,.85);return}this.noise(ac.currentTime,.7,.16,this.ch(0,1300))}});

/* ---------- 会話の進行 ---------- */
const th=id=>S.th[id]??={log:[],n:0,i:0,cur:null,done:0,dr:null};
const cur=p=>S.seg[p]?.at(-1);
const logOf=p=>(S.seg[p]||[]).flatMap(id=>th(id).log);
const HITO=['m','mom','tk'];
function start(id,p,head){if(S.w[id])return;S.w[id]=p;(S.seg[p]??=[]).push(id);if(head)th(id).log.push(...head);pump(id)}
const chs=id=>{const c=T[id][th(id).n].ch;return typeof c==='function'?c():c};
const viewing=p=>view==='game'&&S.scr==='chat'&&S.p===p;
function deliver(id,m){const t=th(id),p=S.w[id];
 t.log.push(m.vo?[3,'ボイスメッセージ']:m.ph?[5,m.ph]:[0,m]);
 if(id==='misaki'){if(t.i===t.cur.length){if(S.d==='800m')snd('steps',5,.05,300,-.9);if(S.d==='90m')snd('steps',8,.12,500,-.8);if(S.d==='12m')snd('steps',6,.32,1100,-.6)}}
 if(viewing(p))snd('tone',700,ac?.currentTime,.07,.05,out);
 else{S.un[p]=(S.un[p]||0)+1;if(id!=='old')toast(P[p].n,m.vo?'ボイスメッセージ':m.ph?'写真が届きました':m,()=>open(p))}}
function pump(id){
 if(timers[id]||S.gone.includes(S.w[id]))return;const t=th(id);if(t.done)return;const N=T[id][t.n];
 if(!t.cur){t.cur=typeof N.in==='function'?N.in():N.in;t.i=0;if(N.d)S.d=N.d}
 if(t.i>=t.cur.length){if(!N.free&&!chs(id)){t.done=1;finish(id)}else nag(id);return}
 const m=t.cur[t.i],w=wait(m.ty||(t.log.length?700+Math.min(m.length*38||600,1300):500));t.ty=1;
 const f=()=>{timers[id]=0;t.i++;t.ty=0;
  if(m.ty){draw();timers[id]={h:setTimeout(()=>{timers[id]=0;pump(id);draw()},wait(800))};return}
  deliver(id,m);pump(id);draw()};
 timers[id]={h:setTimeout(f,w),f}}
const hurry=id=>{const x=timers[id];if(x?.f){clearTimeout(x.h);x.f()}};
const ready=id=>{const t=id&&th(id);return t&&!t.done&&t.cur&&t.i>=t.cur.length&&!S.gone.includes(S.w[id])};
function step(id,n){const t=th(id);t.dr=null;t.n=n;t.cur=null;pump(id);draw()}
function send(id){const t=th(id),i=t.dr,x=chs(id)[i][0],N=T[id][t.n];t.log.push([1,x]);t.last=i;N.set?.(x,i);snd('send');step(id,N.nx?.(i)??t.n+1)}
function erase(id){const t=th(id),i=t.dr,x=chs(id)[i][0],N=T[id][t.n];S.del.push(x);t.dr=null;const n=N.er?.(i);if(n!=null){step(id,n)}else draw()}
function sendFree(x){const id=cur('m'),t=th(id);x=x.trim();if(!x)return;freeVal='';t.log.push([1,x]);snd('send');step(id,/(今度|無理|むり|あとで|後で|明日|忙し|また)/.test(x)?2:/(行く|いく|行き|いき|向か|むか|会い|あい|着く)/.test(x)?1:3)}

/* 会話が終わったあと。hd は「処理済み」。途中で閉じても、開いたときにやり直す */
const DONE={
 old:[2200,()=>card('gap')],
 misaki:[9000,()=>{S.sc=1;S.goal='c1b';lateMsgs();start('fin',S.hit.includes('ren')?'ren':'miura',[[2,'0:31']])},()=>AU.quiet()],
 fin:[4200,()=>{AU.quiet();go('rep')},()=>snd('steps',7,.1,420,.8)],
 mom:[900,()=>{S.goal='login';for(const k of ['riku','dog','haruto'])if(S.hit.includes(k)&&!S.gone.includes(k))start(k+'2',k,[[2,'10月22日']]);if(S.hit.includes('ren'))start('ren2','ren',[[2,'10月22日']])}],
 ren2:[2600,()=>{if(th('ren2').n===3)ending('next')}],
 ren3:[2600,()=>{S.show=1;card('morn')}],
 ren3b:[600,()=>{S.goal='map'}],
 ren4:[3000,()=>{const b=S.bait;if(b==='late'||S.al>=3){S.gox='late';ring('late')}else if(b==='escape')ring('esc');else card('bed')}],
 tk5:[1200,()=>{S.file=1;draw()}],
 tk6:[2600,()=>{S.goal='m6';start('m6','m',[[2,'1月25日']])}],
 m5:[2800,()=>S.read?ending('read'):card('m3')],
 m6:[1800,()=>go('walk')]};
for(const k of KEY.concat('dog','riku'))DONE[k]=[0,()=>checkNight()];
function finish(id){const d=DONE[id];if(!d||S.hd[id])return;d[2]?.();later(()=>{if(S.hd[id])return;S.hd[id]=1;d[1]();save()},wait(d[0])||1)}

/* ---------- 第1章の夜 ---------- */
/* 事件のあとに連絡してくるのは、一人だけではない */
function lateMsgs(){let f;for(const[k,h,A,B]of LATE)if(S.hit.includes(k)&&!S.gone.includes(k)&&S.w[k]&&th(k).log.length){const L=th(k).done?A:B;th(k).log.push([2,h],...L.map(x=>[0,x]));S.un[k]=(S.un[k]||0)+L.length;f??=[k,L[0]]}
 if(f)toast(P[f[0]].n,f[1],()=>open(f[0]))}
/* 昼に返事を待たせたとき */
function nag(id){if(S.ch!==1||S.night||!NAG[id]||S.ng?.[id])return;later(()=>{if(S.ch!==1||S.night||S.ng?.[id]||!ready(id)||viewing(id)||!canLeave()||S.mt)return;(S.ng??={})[id]=1;th(id).log.push([0,NAG[id]]);S.un[id]=(S.un[id]||0)+1;toast(P[id].n,NAG[id],()=>open(id));draw()},wait(38000))}
function checkNight(){if(S.ch!==1||S.night)return;if(KEY.every(k=>S.hit.includes(k))&&!S.deck.length&&S.hit.every(k=>S.gone.includes(k)||th(k).done)){S.night=1;later(startNight,wait(3500))}}
function startNight(){if(S.night===2)return;if(!S.nr){S.nr=1;toast('チカコイ','あなたに「いいね」した人が、近くにいます');later(startNight,wait(5000));return}S.night=2;S.goal='c1b';snd('hum');start('misaki','misaki',[[4,''],[2,'0:12　この方とはマッチしていません。あなたの表示対象にも含まれていません。']]);toast('美咲','メッセージが届いています',()=>open('misaki'));draw()}

/* ---------- 章 ---------- */
const FLOW={gap:()=>{S.reg=1;go('quiz')},c2:()=>{S.goal='mom';go('home');later(()=>{start('mom','mom',[[2,'10月22日']]);draw()},wait(1500))},
 c3:()=>{S.goal='lie';go('home')},
 morn:()=>{S.goal='map';start('ren3b','ren',[[2,'10月24日']]);go('list')},
 c4:()=>{go('home');later(()=>ring('c4'),wait(1800))},
 bed:()=>go('bed'),
 c5:()=>{S.goal='tk';S.nokb=1;go('home');later(()=>{start('tk5','tk',[[2,'10月28日']]);draw()},wait(1500))},
 m3:()=>{S.goal='tk';go('home');later(()=>{start('tk6','tk',[[2,'1月25日']]);draw()},wait(1500))}};
function chapter(n){S.wt=0;S.wr=0;S.ch=n;S.un={};S.scr='card';S.card='c'+n;S.night=0;S.dk=n===4;
 if(n===2){for(const k of ['takumi'])if(S.hit.includes(k)&&!S.gone.includes(k))S.gone.push(k);S.deck=[];S.d='非表示';S.sc=0}
 if(n===3)S.mp=[];
 DB.snap[n]=copy(S);S.goal='';draw()}
function card(c){S.card=c;go('card')}
function ending(id){if(!DB.ends.includes(id))DB.ends.push(id);S.end=id;AU.quiet();go('end')}
function load(o){Object.values(timers).forEach(x=>x&&clearTimeout(x.h));timers={};gen++;AU.quiet();S=Object.assign(init(),copy(o));view='game';t0=Date.now();
 if(S.scr==='bed')S.scr='card',S.card='bed';if(S.scr==='walk'||S.scr==='door'){S.scr='walk';later(walk,600)};if(S.gl===1)S.gl=2;
 for(const id of Object.keys(S.w)){const t=th(id);if(!T[id][t.n])t.done=1;if(t.done){finish(id)}else pump(id)}
 if(S.night===1)later(startNight,1500);
 if(S.ch===1)for(const k of S.hit)start(k,k);if(S.goal==='exp'&&!S.w.ren3)start('ren3','ren',S.w.w1==='ren'?null:[[2,'10月23日']]);if(S.goal==='m5'&&!S.w.m5)start('m5','m',[[2,'11月2日']]);
 if(S.scr==='home'){const f={c2:!S.w.mom,c4:!S.did?.c4,c5:!S.w.tk5,m3:!S.w.tk6}[S.card];if(f)FLOW[S.card]()}
 if(S.scr==='call')callPump();
 const ol=S.th.old?.log,k=ol?.findIndex(x=>x[1]==='10月9日');if(k>0&&!ol.some(x=>x[1]==='jelly'))S.th.old.log=[...copy(SEED),...ol.slice(k+1)]; /* 前の版の記録に、増えたトークを足す */
 if(S.ch===3){watch();if(S.album&&!S.rd.har)arm('w2',6000);else if(S.scr==='draft')arm('w1',9000)}draw()}

/* ---------- 第3章：返事をするまで、近づいてくる ---------- */
const WT=[[24000,'2km以内'],[20000,'500m以内'],[20000,'100m以内'],[18000]];
const armed={};
function arm(id,ms){if(armed[id]===gen||S.w[id])return;armed[id]=gen;later(()=>{if(S.ch!==3||S.w[id]||S.w.ren3||['ring','call','card'].includes(S.scr))return;if(S.wt)drop();
 const p=S.hit.includes('ren')?'ren':'miura';S.wt={id,p,s:0};start(id,p,S.w.w1===p?null:[[2,'10月23日']]);watch();draw()},ms)}
function watch(){const w=S.wt;if(!w)return;later(()=>{if(S.wt!==w)return;if(document.hidden)return watch();w.s++;
 if(w.s<4){toast('チカコイ',`距離を非表示にしている人が、${WT[w.s-1][1]}にいます`,()=>open(w.p));snd('steps',...[[3,.03,260,-.9],[5,.06,340,-.9],[8,.14,520,-.7]][w.s-1]);draw();return watch()}
 S.wx=1;drop();const L=w.p==='ren'?['電気、ついてますね','……また連絡します']:['お返事がないため、確認を終了します','お部屋の電気は、ついているようなので'];L.forEach(x=>th(w.id).log.push([0,x]));
 if(!viewing(w.p))S.un[w.p]=(S.un[w.p]||0)+2;toast(P[w.p].n,L[0]==='電気、ついてますね'?L[0]:L[1],()=>open(w.p));draw()},WT[w.s][0])}
function drop(){const w=S.wt;if(!w)return;S.wt=0;alert_(1);const t=th(w.id),x=timers[w.id];if(x)clearTimeout(x.h);timers[w.id]=0;t.done=1;t.ty=0;t.dr=null}
function calm(){const w=S.wt;if(!w)return;S.wt=0;if(w.s)later(()=>toast('チカコイ','近くにいた人が、離れていきました'),wait(4500))}
const wbar=s=>{const w=S.wt;return w&&view==='game'&&['acc','ml','near','draft','album','list','hito','me','home','chat'].includes(s)&&!viewing(w.p)?`<button class="wbar" data-o="${w.p}"><b>${w.p==='ren'?'レン':'三浦'}が返事を待っています</b><span>${w.s?WT[w.s-1][1]:'返信する'}</span></button>`:''};

/* ---------- 画面を閉じて、戻ってきたとき ---------- */
function back(ms){DB.t=0;if(view!=='game'||ms<10000)return;S.aw=(S.aw||0)+1;const id=cur('ren'),m=Math.floor(ms/60000);
 if(![2,3].includes(S.ch)||S.bk||!id||!th(id).log.length)return;S.bk=1;
 later(()=>{const L=th(id).log;L.push([0,'おかえりなさい']);if(m)L.push([0,m<180?`${m}分ぶりですね`:'ずいぶん、ひさしぶりですね']);if(viewing('ren'))snd('note');else{S.un.ren=(S.un.ren||0)+1;toast('レン','おかえりなさい',()=>open('ren'))}draw()},wait(2500))}

/* ---------- 電話 ---------- */
function ring(id){drop();S.rg=id;S.scr='ring';snd('ring');navigator.vibrate?.([300,200,300]);draw();save()}
function call(id){S.cl={id,i:0,log:[],sel:null};S.scr='call';if(['c4b','late','esc'].includes(id))snd('far');draw();callPump()}
function callPump(){const c=S.cl,L=CALLS[c.id].l(),x=L[c.i];if(timers.call||!x||x.ch)return draw();
 const f=()=>{timers.call=0;if(S.scr!=='call'||S.cl!==c)return;c.log.push([0,x]);c.i++;draw();callPump()};timers.call={h:setTimeout(f,wait(c.log.length?900+x.length*55:900)),f}}
const HANG={secret:()=>go('home'),
 c3b:()=>{if(S.hit.includes('ren')){S.goal='exp';S.old3=1;start('ren3','ren',S.w.w1==='ren'||S.w.w2==='ren'?null:[[2,'10月23日']]);go('list')}else{S.goal='like';S.deck=['ren'];go('deck')}},
 c3c:()=>chapter(4),c4:()=>{S.goal='out';if(!S.w.ren4)start('ren4','ren',[[2,'10月25日']]);go('list')},c4b:()=>chapter(5),late:()=>ending('late'),esc:()=>ending('esc')};

/* ---------- ベッドの上のスマホ ---------- */
let bedOff=0,touch=0;
function bed(){touch=0;bedOff=0;const el=$('.bedv'),d=el.querySelector('small'),pic=el.querySelector('img'),t=el.querySelector('.t');const at=(s,f)=>later(()=>{if(!bedOff&&S.scr==='bed')f()},s*1000);
 snd('hum');[[0,'3.1km'],[5,'2.2km'],[8,'1.4km'],[11,'600m'],[15,'90m'],[21,'12m'],[31,'3m'],[36,'0m']].forEach(([s,x])=>at(s,()=>{d.textContent='レン　'+x;el.dataset.m=x;app.setAttribute('aria-label','レンとの距離 '+x)}));
 at(13,()=>snd('steps',9,.08,380,-.9));at(20,()=>snd('steps',7,.24,800,-.7));at(28,()=>snd('win'));at(33,()=>snd('steps',4,.36,700,-.3));at(38,()=>{AU.quiet();snd('cloth')});
 at(40,()=>{el.querySelector('.c').style.opacity=0;pic.classList.add('on')});
 const type=(s,x)=>[...x].forEach((_,i)=>at(s+i*.16,()=>t.textContent=x.slice(0,i+1))),del=(s,x)=>[...x].forEach((_,i)=>at(s+i*.09,()=>t.textContent=x.slice(0,x.length-1-i)));
 /* この人が実際に書いて消した言葉を、本人のスマホで読む */
 const L=[...new Set(S.del)].slice(-5),e=47+L.length*2.7,show=(lab,x)=>{t.dataset.l=lab;t.textContent=x;t.classList.add('on')};
 L.forEach((x,i)=>at(46+i*2.7,()=>{show(`消した言葉　${i+1} / ${L.length}`,x);snd('tone',420,ac?.currentTime,.05,.04,out)}));
 at(e,()=>show('入力中','消した言葉なら、信じると思った'));at(e+5.5,()=>show('入力中',''));
 type(e+8,'どうして');del(e+11,'どうして');type(e+13,'さみしかった');del(e+17,'さみしかった');
 at(e+20,()=>{el.classList.add('fl');pic.style.transition='none';pic.style.opacity=0;t.style.opacity=0;t.style.transition='none';snd('noise',ac?.currentTime,.4,.4,out)});at(e+22.5,()=>ring('c4b'))}
function bedTouch(){if(bedOff)return;const el=$('.bedv'),m=el.dataset.m;if(el.classList.contains('fl')||el.querySelector('img').classList.contains('on'))return;
 touch++;el.classList.add('lit');navigator.vibrate?.(80);
 if(touch>1||['90m','12m','3m','0m'].includes(m)){bedOff=1;const d=el.querySelector('small');d.textContent='レン　'+m;later(()=>{el.classList.remove('lit');d.textContent='レン　800m'},1500);later(()=>d.textContent='レン　非表示',3500);later(()=>{AU.quiet();ring('esc')},6000)}
 else{const c=el.querySelector('.w');c.hidden=false;later(()=>{el.classList.remove('lit');c.hidden=true},1600)}}
function walk(){const b=$('.walk b');if(!b)return;['3.1km','800m','90m','12m'].forEach((x,i)=>later(()=>{const e=$('.walk b');if(e)e.textContent=x;if(i)snd('steps',3,.08,900,0)},i*2300));later(()=>snd('chime'),9600);later(()=>go('door'),11500)}

/* ---------- 表示の部品 ---------- */
let tt;function toast(a,b,f){snd('note');navigator.vibrate?.(60);const e=$('#toast');e.innerHTML=`<b>${esc(a)}</b><span>${esc(b)}</span>`;e.onclick=()=>{e.classList.remove('on');f?.()};e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3800)}
const first=x=>{if(S.sc===1){S.sc=2;S.f1=x}};
const canLeave=()=>!['bed','ring','call','card','rep','end','walk','door','file'].includes(S.scr);
const hasApp=k=>k!=='chi'||(S.reg&&S.ch<5);
function open(p){if(!canLeave())return;dwell();first(P[p].n+(['ren','miura'].includes(p)?'　※順調':'　※要対応'));if(S.wt?.p===p&&['acc','ml','near','draft','album'].includes(S.scr))S.wr=S.scr;S.p=p;S.scr='chat';S.un[p]=0;$('#toast').classList.remove('on');if(cur(p))pump(cur(p));draw()}
function go(s){if(s==='deck'&&S.q<Q.length+1)s='quiz';if(s==='home'&&S.reg)first('アプリの外　※行き先不明');dwell();if(s===S.wr)S.wr=0;if(s==='draft'&&S.ch===3&&!S.album)arm('w1',9000);S.scr=s;hintN=s==='home'?hintN:0;draw();if(s==='bed')bed();if(s==='walk')walk();if(s==='door')snd('open');if(s==='door')later(()=>ending('go'),10000)}
function dwell(){if(S.mt)return;if(t0&&S.scr==='deck'&&S.deck[0]&&S.ch===1){const k=S.deck[0];S.dw[k]=(S.dw[k]||0)+Math.min(Date.now()-t0,60000)}t0=Date.now()}
const topLike=()=>{const e=Object.entries(S.dw).filter(([k])=>P[k].like).sort((a,b)=>b[1]-a[1])[0];return e?P[e[0]].like:'犬'};
const bio=id=>id!=='ren'?P[id].bio:`線路沿いのアパート暮らし。電車の音にも慣れました。休みの日は、${HOB[topLike()]}終わります。`;
const dist=k=>k==='misaki'?S.d:k==='riku'&&(S.ch>1||S.night>1)?'非表示':k==='ren'?(S.ch>1?(S.show?'3.1km':'非表示'):S.w.fin==='ren'?'非表示':S.d):S.ch===1&&S.night>1&&{haruto:'1.1km',takumi:'900m',dog:'1.7km'}[k]||P[k]?.d||'';
const clock=()=>view!=='game'?'':S.ch===1?(!S.reg?'23:46':S.night>1?(S.w.fin?'0:31':'0:12'):'21:12'):S.scr==='bed'?'':{2:'19:58',3:S.show?'8:10':'18:32',4:'21:34',5:S.card==='m3'?'15:20':'12:05'}[S.ch];
const tabs=o=>`<nav class="tab">${[['deck','さがす','<rect x="7" y="4" width="13" height="16" rx="3"/><path d="M4 7v10"/>'],['list','トーク','<path d="M4 5h16v11H10l-5 4v-4H4z"/>'],['me','マイページ','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>']].map((x,i)=>`<button data-go="${x[0]}" class="${o===i?'on':''}"><span>${svgI(x[2])}${i===1?bdg(unr(CHI)):''}</span>${x[1]}</button>`).join('')}</nav>`;
const head=(t,b,x='')=>`<div class="hd">${b?`<button data-go="${b}">戻る</button>`:''}<div><b>${t}</b></div>${x}</div>`;
const bub=([a,b],o={})=>a===5?`<button class="pf ${b==='beach'?'big':''}" style="align-self:flex-start" data-ph="${b}" aria-label="写真を拡大">${img(b)}</button>`:a===4?`<div class="pf">${img('misaki')}<div><b>美咲 24</b><br>最終ログイン：たった今</div></div>`:a===3?`<div class="m"><button class="vo" data-a="vo" aria-label="ボイスメッセージを再生"><i><svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z" fill="#fff"/></svg></i><span></span>0:09</button></div>`:`<p class="m ${['','me','sys'][a]} ${o.same?.has(b)&&a===0?'same':''}">${esc(b)}</p>${o.rd&&a===1?'<span class="rd">既読</span>':''}`;
const TYD='<p class="m ty" aria-label="入力中"><i></i><i></i><i></i></p>';
const pad=(w,h)=>`<div class="pad ${w}">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}<button data-a="bs" style="font-size:16px">消す</button><button data-k="0">0</button>${h}</div>`;
const near=(r)=>`<div class="lk" style="color:inherit"><span>${r[0]}<br><small style="font-weight:400;color:var(--sub)">${r[1]}</small></span><b style="font-size:24px;color:var(--k)">12m</b></div>`;

/* ---------- 画面 ---------- */
const V={
 title(){const c=DB.S&&DB.S.scr!=='end';return `<div class="full">${img('cover').replace('<img','<img class="sc top"')}<div class="sh"></div><h1 class="t7">マッチしました</h1><p style="margin:10px 0 auto;max-width:16em">親友が消えた。最後に会っていた誰かを、同じアプリで探す。</p><div class="menu">${c?`<button class="btn" data-a="cont">つづきから（第${DB.S.ch}章）</button>`:''}<button class="btn ${c?'d':''}" data-a="new">はじめから</button>${Object.keys(DB.snap).length||DB.ends.length?'<button class="btn d" data-v="arch">章と結末</button>':''}</div><p style="font-size:13px;margin-top:12px;opacity:.85">全5章、30分ほど。イヤホン推奨。つきまとい、監視、監禁を扱います。大きな音で驚かせる演出はありません。</p><p style="font-size:13px;opacity:.7;margin-top:4px">登場する人物とアプリはすべてフィクションです。<a href="/games/#match" style="color:inherit">ほかのゲーム</a></p></div>`},
 arch:()=>`<div class="scrl"><div style="padding:6px 0 10px"><button data-v="title" style="font-weight:700">戻る</button></div><h2>章</h2><div class="menu"><button class="btn d" data-a="new">第1章　12m</button>${[2,3,4,5].map(n=>`<button class="btn d" data-c="${n}" ${DB.snap[n]?'':'disabled'}>第${n}章　${DB.snap[n]?CARDS['c'+n].t:'？？？'}</button>`).join('')}</div><h2 style="margin-top:28px">結末 ${DB.ends.length} / 5</h2><ul class="ends">${ORDER.map(k=>DB.ends.includes(k)?`<li><b>${ENDS[k].n}</b><small>${ENDS[k].h}</small></li>`:'<li><b>？？？</b><small>まだ見ていない</small></li>').join('')}</ul>${DB.ends.some(x=>x!=='next')?`<details style="margin-top:22px"><summary style="min-height:44px;cursor:pointer;font-weight:700">見落とした伏線（ネタバレ）</summary><ul style="padding-left:20px">${CLUES.map(x=>`<li>${x}</li>`).join('')}</ul></details>`:''}<p style="margin-top:24px"><button data-a="wipe" style="font-size:14px;text-decoration:underline">${S.wipe?'本当に消す。もう一度押す':'記録をすべて消す'}</button></p></div>`,
 card(){const c=CARDS[S.card];return `<div class="cardv">${c.c?`<p>${c.c}</p>`:''}<h1>${c.t}</h1>${c.p.map(x=>`<p>${typeof x==='function'?x():x}</p>`).join('')}<button class="btn" data-a="card">${c.b}</button></div>`},
 quiz(){const i=S.q,q=Q[i];return `<div class="hd" style="border:0"><div>${LOGO}</div></div>`+(q?`<div class="qz"><div class="pg" role="img" aria-label="5問中${i+1}問目">${Q.map((_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div><p style="color:var(--sub);font-size:14px">30秒の相性診断。直感でどうぞ</p><h2>${q[0]}</h2><button data-q="0">${q[1]}</button><button data-q="1">${q[2]}</button></div>`:`<div class="qz" style="justify-content:center"><h2>診断ができました</h2><p>あなたは「距離をゆっくり縮めるタイプ」です。</p><p style="color:var(--sub);font-size:15px">答えは、お相手には公開されません。相手との距離は端末から自動で計算され、運営でも変更できません。</p><p style="color:var(--sub);font-size:15px">返信に迷わないよう「チカコイキーボード」をオンにしました。すべてのアプリで、候補から選ぶだけで返信できます。</p><div><button class="btn" data-a="qend">相手をさがす</button></div></div>`)},
 deck(){const m=S.show&&S.goal==='map';if(m)return V.map();
  return `<div class="hd" style="border:0;padding-bottom:0"><div>${LOGO}</div>${S.ch===1?`<button class="mmo" data-a="memo" aria-expanded="${!S.mo}">メモ</button>`:'<span class="nr">近い順</span>'}</div>${S.ch===1?S.mo?'':`<button class="memo pop" data-a="memo">美咲がマッチしていた3人<br>「写真がうまい人と、なんか怖い人と、あと普通にいい人」<small>閉じる</small></button>`:S.deck.length?'<p class="memo">あなたに「いいね」しています</p>':''}
  ${S.deck.length?`<div id="deck">${S.deck[1]?cardEl(S.deck[1],1):''}${cardEl(S.deck[0])}</div><div class="sw"><button class="rb n" data-a="no"><i>${svgI('<path d="M6 6l12 12M18 6L6 18"/>')}</i>ちがう</button><button class="rb y" data-a="yes"><i>${svgI('<path d="M12 20.500C6.500 15.500 3.500 12.500 3.500 8.800a4.600 4.600 0 0 1 8.500-2.500 4.600 4.600 0 0 1 8.500 2.500c0 3.700-3 6.700-8.500 11.700z" fill="currentColor"/>')}</i>この人かも</button></div>`:`<div style="flex:1;display:grid;place-content:center;padding:30px;gap:12px"><p style="text-align:center">今日のおすすめは、以上です。</p>${S.ch===1&&!S.night&&S.no.length?'<button class="btn g" data-a="redo">左にした人をもう一度見る</button>':''}<button class="btn ${S.ch===1&&!S.night?'g':''}" data-go="list">トークを見る</button>${S.ch===1&&!S.night?'<button class="btn" data-a="sleep">今日はもう寝る</button>':''}</div>`}${tabs(0)}${S.mt?`<div class="mt" role="dialog" aria-label="マッチしました"><p>おめでとうございます</p><h2>マッチしました！</h2><div class="mp"><span class="av">${svgI('<circle cx="12" cy="9" r="4"/><path d="M4 22c1-6 4-8 8-8s7 2 8 8"/>')}</span><span class="av">${img(S.mt,1)}</span></div><p>${P[S.mt].n}さんも、あなたに「いいね」しています</p><button class="btn w" data-a="mtgo">メッセージを見る</button><button class="btn d" data-a="mtx">さがすを続ける</button></div>`:''}`},
 me:()=>`<div class="hd"><div><b style="font-size:22px">マイページ</b></div></div><div class="list"><div style="text-align:center;padding:22px"><span class="av" style="display:inline-block;width:92px;height:92px;color:var(--sub)">${svgI('<circle cx="12" cy="9" r="4"/><path d="M4 22c1-6 4-8 8-8s7 2 8 8"/>')}</span><br><b style="font-size:20px">あなた ${OKM}</b><p style="font-size:14px;color:var(--sub)">距離をゆっくり縮めるタイプ</p></div>${[['もらった「いいね」',S.ch>1?'14':'3'],['マッチ',S.hit.length],['距離の表示','オン（変更できません）'],['チカコイキーボード',S.nokb?'削除済み':'オン'],['安心サポート','24時間、人の目で見守り中']].map(x=>`<div class="mi"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>${tabs(2)}`,
 list(){const ids=['misaki','haruto','riku','ren','takumi','dog','miura'].filter(k=>S.seg[k]||(S.hit.includes(k)));
  return `<div class="hd"><div><b style="font-size:22px">トーク</b></div></div><div class="list">${ids.map(k=>{const g=S.gone.includes(k)||(k==='misaki'&&S.ch>1),l=logOf(k).at(-1);return `<button class="row" data-o="${k}"><span class="av">${g?'':img(k,1)}</span><span><b>${g?'退会したユーザー':P[k].n}</b><em>${g?'メッセージは表示できません':esc(l?l[1]:'マッチしました')}</em></span><span class="d">${g?'':dist(k)}${g?'':bdg(S.un[k])}</span></button>`}).join('')}${S.ch>1&&S.ch<5?`<button class="lk" data-a="acc"><span>${S.acc?'美咲のアカウントを開く':'アカウントを切り替える'}</span>${S.goal==='har'&&!S.rd.har?'<u style="width:10px;height:10px;border-radius:50%;background:var(--k)"></u>':''}</button>`:''}</div>${S.deck.length||S.night||S.ch>1?'':'<div style="padding:12px 16px"><button class="btn" data-a="sleep">今日はもう寝る</button></div>'}${tabs(1)}`},
 hito:()=>`<div class="hd"><div><b style="font-size:20px">ひとこと</b></div></div><div class="list">${['tk','mom','m'].filter(p=>S.seg[p]).map(p=>{const l=logOf(p).at(-1);return `<button class="row" data-o="${p}"><span class="av">${img(p,1)}</span><span><b>${P[p].n}</b><em>${esc(l[1])}</em></span>${S.un[p]?`<span class="d">${bdg(S.un[p])}</span>`:''}</button>`}).join('')}</div>`,
 chat(){const p=S.p,id=cur(p),t=id&&th(id),h=HITO.includes(p),g=S.gone.includes(p)||(p==='misaki'&&S.ch>1);let c='';
  if(ready(id)){const N=T[id][t.n],L=chs(id),lab=!S.reg||S.nokb?'返信':'チカコイキーボード　返信の候補',hint=typeof N.hint==='function'?N.hint():N.hint;
   if(N.free)c=`<form class="cmp" data-f="1"><div class="free"><input id="fr" autocomplete="off" maxlength="60" aria-label="返信を入力" value="${esc(freeVal)}"><button class="btn">送信</button></div></form>`;
   else if(L){if(!S.gl&&KEY.includes(id)&&t.n===1&&t.dr==null){S.gl=1;later(()=>{S.gl=2;draw()},750)}const gx=S.gl===1&&(S.qa[0]?'今日は家に誰もいません':'今日は一人です');
    c=t.dr!=null?`<div class="cmp"><div class="dr">${L[t.dr][0]}</div><div class="two"><button class="btn g" data-a="erase">消す</button><button class="btn" data-a="send">送信</button></div></div>`:`<div class="cmp">${hint?`<p style="font-size:15px;font-weight:700">${hint}</p>`:''}<small>${lab}</small>${L.map((x,i)=>`<button class="o" data-d="${i}">${gx&&i===L.length-1?gx:x[0]}</button>`).join('')}</div>`}}
  else if(S.wr&&!S.wt&&['ren','miura'].includes(p)&&t?.done)c=`<div class="cmp"><button class="btn g" data-go="${S.wr}">さっきの画面に戻る</button></div>`;
  else if(p==='tk'&&S.file)c=`<div class="cmp"><button class="btn" data-go="file">記録を確認する</button></div>`;
  const rep=S.ch===1&&ALL.includes(p)&&!g&&id!=='fin',ds=dist(p);
  return `<div class="hd"><button data-go="${h?'hito':'list'}">戻る</button><span class="av">${g?'':img(p,1)}</span><div><b>${g?'退会したユーザー':P[p].n}</b><small>${h?'ひとこと':g?'':ds==='非表示'?'距離は非表示です':ds?'現在地から '+ds:'運営スタッフ'}</small></div>${rep?'<button data-a="ask">通報</button>':''}${p==='m'&&S.ch===3?'<button data-go="album">アルバム</button>':''}</div>
  <div class="log" aria-live="polite">${g?'<p class="m sys">退会処理が行われました。過去のメッセージは表示できません。</p>':(p==='m'?`${(S.pg||0)<PAST.length?'<button class="more" data-a="more">もっと前のトークを見る</button>':''}${PAST.slice(0,S.pg||0).reverse().flat().map(x=>bub(x,{rd:h})).join('')}`:'')+logOf(p).map(x=>bub(x,{rd:h})).join('')}${t?.ty&&!g?TYD:''}</div>${g?'':c}
  ${S.ask?`<div class="sheet"><div><b>${P[p].n}さんを通報しますか？</b><p>担当の三浦が確認します。取り消せません。</p><button class="btn" data-a="report">通報する</button><button class="btn g" data-a="noask">やめる</button></div></div>`:''}`},
 acc(){if(!S.acc)return head('アカウントを切り替える','list')+`<p style="text-align:center;margin-top:24px">misaki_24</p><div class="dots">${[0,1,2,3].map(i=>`<i class="${i<S.num.length?'on':''}"></i>`).join('')}</div><p style="text-align:center;font-size:14px;color:var(--sub)">${S.miss?'暗証番号がちがいます':'4けたの暗証番号'}</p>${pad('w','<span></span>')}`;
  const dr=S.ch>2||(S.rd.ren&&S.rd.near);return head('美咲のアカウント','list')+`<div class="list">${['ren','haruto'].map(k=>`<button class="row" data-ml="${k}"><span class="av">${img(k,1)}</span><span><b>${P[k].n}</b><em>${esc(ML[k]().at(-1)[1])}</em></span>${(k==='haruto'&&S.album&&!S.rd.har)||(S.ch===2&&k==='ren'&&!S.rd.ren)?'<span class="d"><u></u></span>':''}</button>`).join('')}<div class="row"><span class="av"></span><span><b>退会したユーザー</b><em>メッセージは表示できません</em></span></div><button class="lk" data-go="near"><span>すれちがい記録</span></button>${dr?`<button class="lk" data-go="draft"><span>下書き　${DR.length}件${S.ch===2?'<br><small style="font-weight:400">たった今、保存されました</small>':''}</span></button>`:''}</div>`},
 ml(){const k=S.mk,same=new Set(k==='ren'?[...logOf('ren'),...logOf('miura')].filter(x=>x[0]===0).map(x=>x[1]):[]);return head(P[k].n,'acc')+`<div class="log top">${ML[k]().map(x=>bub(x,{same})).join('')}<div class="note"><button class="btn g" data-a="mlnote">${MLNOTE[k]()}</button></div></div>`},
 near:()=>head('すれちがい記録','acc')+`<div class="list"><p style="padding:12px 18px;font-size:14px;color:var(--sub)">100m以内に近づいた相手を、端末が自動で記録します。運営でも変更できません。</p><h3 style="margin:8px 18px 0;font-size:16px">美咲</h3>${near(['レン','10月8日 0:14　自宅付近'])}<h3 style="margin:22px 18px 0;font-size:16px">あなた</h3>${near(['美咲の端末','10月22日 0:14　自宅付近'])}${near(['レン','10月22日 0:14　自宅付近'])}${S.wx?near(['レン','10月23日 18:36　自宅付近']):''}<div style="padding:18px"><button class="btn g" style="line-height:1.5" data-a="nearok">あの夜、窓の外にいたのは、レンだ。</button></div></div>`,
 draft:()=>head('下書き','acc')+`<div class="list" style="padding:14px 16px"><p style="font-size:14px;color:var(--sub);margin-bottom:12px">送信されていない文章です。自動で保存されます。${S.ch===3?'文を押すと、印を付けられます。':''}</p>${S.ch===3?'<p style="margin-bottom:12px;font-weight:700">弟？　美咲は、一人っ子だ。</p>':''}${DR.map((x,i)=>`<button class="dr1 ${S.lie.includes(i)?'on':''}" data-l="${i}" aria-pressed="${S.lie.includes(i)}"><small>${x[0]}${S.lie.includes(i)?'　うそ':''}</small>${x[1]}</button>`).join('')}${S.ch===2?'<button class="btn" data-a="ch3" style="line-height:1.5">今日の日付だ。美咲は、生きている。</button>':'<button class="btn g" data-a="toalb">緑のアプリのアルバムを開く</button>'}</div>`,
 album:()=>S.album?`${head('アルバム','hito')}<div class="alb">${ALB.map(x=>x[0]==='h'?`<h2>${x[1]}</h2>`:x[0]==='s'?`<small>${x[1]}</small>`:x[0]==='p'?`<p>${x[1]}</p>`:x[0]==='n'?`<div class="nt"><small>${x[1]}</small><b>${x[2]}</b><span>${x[3]}</span><span>${x[4]}</span></div>`:x[0]==='e'?`<div class="e"><small>${x[1]}</small>${x[2]}</div>`:`<figure>${img(x[1])}<figcaption>${x[2]}</figcaption></figure>`).join('')}<button class="btn" data-a="albok">${S.rd.har?'閉じる':'レンは、三浦だった。'}</button></div>`:head('アルバム「ないしょ」','hito')+`<div class="dots ${S.miss?'bad':''}">${[0,1,2,3].map(i=>`<i class="${i<S.num.length?'on':''}"></i>`).join('')}</div><p style="text-align:center;font-size:14px;color:var(--sub)">${S.miss?'暗証番号がちがいます':'10月9日 23:52 作成　4けたの暗証番号'}</p>${pad('w','<span></span>')}`,
 map(){const D=HOUSE[0],r=o=>Math.hypot(o.x-D.x,o.y-D.y),km=o=>(r(o)/60).toFixed(1)+'km',pts=[HOME,...S.mp.map(i=>SPOT[i])],last=S.mp.at(-1),all=S.mp.length===3;
  return head('地点を変えてさがす','list')+`<div class="mapv"><svg viewBox="0 0 360 400" role="img" aria-label="地図。${pts.map(o=>o.n+'からレンまで'+km(o)).join('、')}"><path d="M0 352q90-22 180 6t180-12v54H0z" fill="#a9cfe0"/><path d="M-5 100L365 168M30-5L96 405M150-5L176 360M280-5L262 350M-5 268L365 300M90 60L340 20" stroke="#fff" stroke-width="9" fill="none"/><path d="M365 118Q250 214 222 250T120 405" stroke="#5a5f66" stroke-width="5" fill="none"/><path d="M365 118Q250 214 222 250T120 405" stroke="#fff" stroke-width="3" stroke-dasharray="8 8" fill="none"/>${pts.map((o,i)=>`<circle cx="${o.x}" cy="${o.y}" r="${r(o).toFixed(1)}" fill="none" stroke="#e5533b" stroke-width="${i===pts.length-1?4:2.5}" opacity="${i===pts.length-1?1:.55}"/>`).join('')}<g stroke="#d79b00" stroke-width="5"><path d="M218 248l16 16M234 248l-16 16"/></g>
  ${HOUSE.map((o,i)=>`<g data-hs="${i}"><rect x="${o.x-40}" y="${o.y-22}" width="80" height="44" fill="transparent"/><rect x="${o.x-9}" y="${o.y-9}" width="18" height="18" rx="3" fill="${all?'#23201f':'#8b9490'}"/><text x="${o.x+(i===1?-13:13)}" y="${o.y-7}" text-anchor="${i===1?'end':'start'}" font-size="13" font-weight="700" fill="#23201f" stroke="#e9efe9" stroke-width="3" paint-order="stroke">${o.n}</text></g>`).join('')}
  ${pts.map(o=>`<circle cx="${o.x}" cy="${o.y}" r="7" fill="#e5533b" stroke="#fff" stroke-width="2"/><text x="${Math.min(Math.max(o.x,34),326)}" y="${o.y-13}" text-anchor="middle" font-size="13" font-weight="700" fill="#a32d1a" stroke="#fff" stroke-width="3" paint-order="stroke">${o.n} ${km(o)}</text>`).join('')}</svg>
  <p>${all?'円が交わる場所にいる。<b>建物を選ぶ。</b>':`レンまで <b>${km(last==null?HOME:SPOT[last])}</b>。デートの場所を探すふりをして、地点を変える。`}</p><div class="chips">${all?HOUSE.map((o,i)=>`<button data-hs="${i}">${o.n}</button>`).join(''):SPOT.map((o,i)=>`<button data-sp="${i}" class="${S.mp.includes(i)?'on':''}">${o.n}</button>`).join('')}</div>${S.wrong?`<p style="color:var(--k);font-weight:700">${S.wrong}</p>`:''}</div>${tabs(0)}`},
 home(){const ic=(a,c,n,p,b)=>`<button ${a}><span style="background:${c}">${svgI(p)}${bdg(b)}</span>${n}</button>`,G=GOAL[S.goal];
  return `${img('wall').replace('<img','<img class="wp"')}${G?`<div class="goal"><b>いまやること</b>${G[0]}${hintN?`<ul>${G[1].slice(0,hintN).map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${hintN<G[1].length?`<div><button data-a="hint">${hintN?'もう少しヒント':'ヒント'}</button></div>`:''}</div>`:''}<div class="apps">${hasApp('chi')?ic('data-a="chika"','linear-gradient(135deg,#f0417a,#ff8a4c)','チカコイ','<path d="M12 21.500C6.500 16 3 12.800 3 8.500a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4.300-3.500 7.500-9 13z" fill="#fff" stroke="none"/><circle cx="12" cy="10" r="2.600" fill="#ef5a68" stroke="none"/>',unr(CHI)||(S.goal==='har'?1:0)):''}${ic('data-go="hito"','#2c8a53','ひとこと','<path d="M4 5h16v11H10l-5 4v-4H4z"/>',unr(HITO))}${ic('data-go="tel"','#3b6ea5','電話','<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4c0 1-1 2-2 2C10 21 3 13 3 6c0-1 1-2 2-2z"/>')}${ic('data-go="set"','#6b6470','設定','<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>')}</div>`},
 set:()=>`<div class="scrl"><h2 style="margin-top:16px">設定</h2><div class="menu"><button class="btn d" data-a="mute">音　${mute?'なし':'あり'}</button><button class="btn d" data-a="speed">文字の速さ　${DB.sp===1?'ふつう':'はやい'}</button><button class="btn d" data-v="title">タイトルへ戻る</button></div><p style="margin-top:18px;font-size:14px;opacity:.8">進み具合は、この端末に自動で保存されます。会話の画面を押すと、次の文がすぐに出ます。</p></div>`,
 tel:()=>`<div class="num" aria-live="polite">${S.num||'<span style="font-size:16px;opacity:.7">番号を入力</span>'}</div>${pad('','<button data-a="dial" style="background:#2f9e5b;font-size:16px">発信</button>')}`,
 nocall:()=>`<div class="call"><h2>${S.nc[0]}</h2><p>${S.nc[1]}</p><button class="btn" data-go="tel">戻る</button></div>`,
 ring(){const c=CALLS[S.rg];return `<div class="ringv"><div style="text-align:center"><span class="av">${img('tk',1)}</span><b>${c.n}</b><p>着信中</p></div><button class="btn" style="background:#2f9e5b" data-a="pick">出る</button></div>`},
 call(){const c=S.cl,C=CALLS[c.id],L=C.l(),x=L[c.i];return `<div class="callv"><header><b>${C.n}</b><span>通話中</span></header><div class="log" aria-live="polite">${c.log.map(m=>bub(m)).join('')}${x&&!x.ch?TYD:''}</div>${x?.ch?`<div class="cmp" style="border:0">${x.ch.map((o,i)=>`<button class="btn d" style="text-align:left" data-cc="${i}">${o[0]}</button>`).join('')}</div>`:x?'':'<div class="cmp" style="border:0"><button class="btn" data-a="hang">切る</button></div>'}</div>`},
 rep(){const e=Object.entries(S.dw).sort((a,b)=>b[1]-a[1])[0];return `<div class="rep"><p>${S.end1===2?'あなたは、気づかないふりをした。':'足音は、いつの間にか消えていた。'}</p><h2 style="margin-top:22px">利用者の記録</h2><p style="font-size:14px;color:#b7aca6">閲覧中：1名</p><dl>
  <dt>一番長く見ていた相手</dt><dd>${e?`${P[e[0]].n}（${(e[1]/1000).toFixed(1)}秒）`:'なし'}</dd><dt>書いて、送らなかった言葉</dt><dd>${S.del.length?[...new Set(S.del)].map(x=>`「${esc(x)}」`).join('<br>'):'なし'}</dd>
  <dt>相性診断からの推定</dt><dd>${S.qa.map((x,i)=>`${Q[i][3]}「${Q[i][1+x]}」→ ${Q[i][4+x]}`).filter((_,i)=>i!==1).join('<br>')}</dd><dt>怖くなったあと、最初に頼った相手</dt><dd>${S.f1||'なし'}</dd><dt>画面を閉じていた回数</dt><dd>${S.aw||0}回</dd><dt>返信候補の誤表示</dt><dd>${S.gl?'1件（修正済み）':'なし'}</dd><dt>通報した相手</dt><dd>${S.rep?P[S.rep].n:S.tried?'レン（対応なし）':'なし'}</dd></dl><p>第1章 終わり</p><p style="margin:14px 0"><button class="btn" data-c2="1">第2章へ</button></p></div>`},
 bed:()=>`<div class="bedv" data-a="bed" data-m="3.1km">${img('dark')}<div class="c">23:40<small>レン　3.1km</small><small class="w" hidden>画面が光った。もう、触らないで。</small></div><div class="t" role="status"></div></div>`,
 file:()=>`<div class="rec"><h2>押収データの確認</h2><p style="font-size:15px;color:var(--sub)">宛先があなたのため、内容の確認をお願いしています。確認は任意です。</p><dl><dt>入力日時</dt><dd>10月9日 23:46</dd><dt>入力したアプリ</dt><dd>ひとこと</dd><dt>宛先</dt><dd>あなた</dd><dt>状態</dt><dd>消去（未送信）</dd><dt>内容</dt><dd>${S.read?'こわい。ひとりで調べるんじゃなかった。今から来てくれない？':'<span class="bk">こわい。██████████████、███████████？</span>'}</dd></dl>${S.read?'<button class="btn" data-a="fileok">閉じる</button>':'<div class="menu"><button class="btn" data-a="read">読む</button><button class="btn g" data-a="fileok">読まない</button></div>'}</div>`,
 door:()=>`<div class="full" role="img" aria-label="ドアを開けて、美咲がほほえんでいる">${img('door').replace('<img','<img class="sc fade"')}</div>`,
 walk:()=>`<div class="walk"><p>美咲まで</p><b>3.1km</b></div>`,
 end(){const e=ENDS[S.end];if(S.end==='next'&&!S.mir)return `<div class="hd"><span class="av"></span><div><b>あなた</b><small>現在地から 12m</small></div></div><div class="log"><p class="m sys">0:12　この方とはマッチしていません。</p><p class="m">ひさしぶり</p><p class="m">心配かけてごめんね</p></div><div class="cmp"><button class="btn" data-a="mir">……</button></div>`;
  return `<div class="endv">${img(e.im)}<div><p>結末 ${DB.ends.length} / 5</p><h1>${e.n}</h1>${e.p.map(x=>`<p>${x}</p>`).join('')}${S.end==='go'?'<p style="border-top:1px solid #ffffff33;padding-top:12px">利用者の記録<br>該当するデータはありません。</p>':''}<button class="btn" data-v="arch">章と結末を見る</button><button class="btn d" data-a="share">シェア</button><p id="shs" role="status" style="font-size:14px"></p><button class="btn d" data-v="title">タイトルへ</button></div></div>`},
 photo:()=>`<div class="full" style="padding:0">${img(S.ph).replace('style','x').replace('<img','<img class="sc"')}<div style="padding:20px"><button class="btn" data-a="phx">閉じる</button></div></div>`};
/* カードの写真。左右を押すと切りかわる（1〜3枚目） */
let pf={id:0,n:1};
const pn=id=>pf.id===id?pf.n:1;
function flip(x){const id=S.deck[0],c=$('#top');if(!c||fly)return;const o=pn(id),n=Math.max(1,Math.min(3,o+x));pf={id,n};
 if(n===o){c.animate?.([{transform:'none'},{transform:`rotate(${x}deg) translateX(${x*5}px)`},{transform:'none'}],160);return}
 c.querySelectorAll('.p').forEach((e,i)=>e.classList.toggle('on',i===n-1));c.querySelectorAll('.bars i').forEach((e,i)=>e.classList.toggle('on',i===n-1))}
function cardEl(id,b){return `<article class="card ${b?'back':''}" ${b?'aria-hidden="true"':'id="top"'}>${b?img(id):[1,2,3].map(n=>img(id).replace('.webp',(n>1?n:'')+'.webp').replace('<img',`<img class="p${n===pn(id)?' on':''}"`)).join('')}<div class="bars">${[1,2,3].map(n=>`<i class="${n===(b?1:pn(id))?'on':''}"></i>`).join('')}</div>${b?'':`<button class="pv" data-pv="-1" aria-label="前の写真"></button><button class="pv r" data-pv="1" aria-label="次の写真"></button>`}<span class="st y">いいね</span><span class="st n">ちがう</span><div class="info"><h2>${P[id].n} ${P[id].a} ${id==='takumi'?'':OKM}</h2><p class="d"><i class="${id==='takumi'?'off':''}"></i>${id==='takumi'?'3時間前':'オンライン'}　現在地から ${S.ch>1?'非表示':dist(id)}</p><p class="tg">${tags(id).map(x=>`<span>${x}</span>`).join('')}</p><p>${bio(id)}</p></div></article>`}
const DARK=['card','home','set','tel','nocall','ring','call','rep','bed','walk','door','end','photo'];
let lastKey='';
function draw(){const s=view==='game'?S.scr:view;if(s==='deck'&&drag)return;if(s==='bed'&&$('.bedv'))return;
 const l0=v.querySelector('.log,.list,.alb,.mapv,.scrl'),top=l0?.scrollTop,up=l0&&l0.scrollHeight-l0.scrollTop-l0.clientHeight>90,key=s+S.p+S.mk+(S.cl?.id||''),ae=document.activeElement,fk=ae?.dataset&&Object.keys(ae.dataset).length?JSON.stringify(ae.dataset):'';
 const mir=s==='end'&&S.end==='next'&&!S.mir,dk=view!=='game'||(DARK.includes(s)&&!mir),gr=view==='game'&&(s==='hito'||s==='album'||s==='file'||(s==='chat'&&HITO.includes(S.p)));
 app.className=(dk?'dark ':'')+(gr?'msg ':'')+(view==='game'&&(S.night>1||S.dk||mir)?'night':'');$('#bar').className=dk?'lt':'';$('#clk').textContent=clock();
 $('#home').style.visibility=view==='game'&&canLeave()?'visible':'hidden';
 v.innerHTML=wbar(s)+V[s]();const l=v.querySelector('.log,.list,.alb,.mapv,.scrl');
 if(l){const isLog=l.classList.contains('log')&&!l.classList.contains('top');l.scrollTop=key===lastKey&&(up||!isLog)?top:isLog?l.scrollHeight:0}
 if(fk&&key===lastKey)for(const b of v.querySelectorAll('button,input'))if(JSON.stringify(b.dataset)===fk){b.focus({preventScroll:true});break}
 lastKey=key;if(s==='deck'&&S.deck.length)bind();save()}

/* ---------- スワイプ ---------- */
function bind(){const c=$('#top');if(!c)return;
 const mv=x=>{c.style.transform=`translateX(${x}px) rotate(${x/18}deg)`;c.querySelector('.y').style.opacity=Math.max(0,Math.min(1,x/80));c.querySelector('.n').style.opacity=Math.max(0,Math.min(1,-x/80))};
 c.onpointerdown=e=>{if(fly)return;drag={x:e.clientX,dx:0};c.setPointerCapture(e.pointerId);c.style.transition='none'};
 c.onpointermove=e=>{if(drag){drag.dx=e.clientX-drag.x;mv(drag.dx)}};
 c.onpointerup=c.onpointercancel=e=>{if(!drag)return;const d=drag.dx;drag=null;if(e.type==='pointerup'&&Math.abs(d)>80)swipe(d>0);else{c.style.transition='transform .2s';mv(0);if(e.type==='pointerup'&&Math.abs(d)<8){const r=c.getBoundingClientRect();flip(e.clientX<r.left+r.width/2?-1:1)}}};
 /* 指とマウスは上で扱う。ここはキーボードと読み上げ用 */
 c.querySelectorAll('.pv').forEach(b=>b.onclick=e=>{e.stopPropagation();if(!e.detail)flip(+b.dataset.pv)})}
function swipe(yes){const c=$('#top');if(!c||fly||S.mt)return;fly=1;dwell();const id=S.deck[0],g=gen;c.style.transition='transform .28s ease-in';c.style.transform=`translateX(${yes?130:-130}%) rotate(${yes?22:-22}deg)`;c.querySelector(yes?'.y':'.n').style.opacity=1;
 snd('swipe');setTimeout(()=>{fly=0;if(g!==gen)return;S.deck.shift();pf={id:0,n:1};
  if(S.ch===3){if(yes){S.hit.push('ren');S.goal='exp';S.mt='ren';later(()=>{start('ren3','ren',[[2,'10月23日']]);draw()},wait(1500))}else{S.deck=['ren'];toast('メモ','レンとつながらないと、居場所がわからない')}}
  else if(!yes)S.no.push(id);
  else if(ALL.includes(id)){S.hit.push(id);S.mt=id;snd('note');later(()=>{start(id,id);draw()},wait(1800))}
  else toast('チカコイ',P[id].n+'さんに「いいね」を送りました');
  if(S.ch===1)S.mo=1;t0=Date.now();checkNight();draw()},280)}

/* ---------- 操作 ---------- */
function pin(){if(S.num.length<4)return;const w=S.scr==='acc'?'acc':'album';if(S.num===PIN[w]){S.miss=0;S.num='';snd('note');if(w==='acc'){S.acc=1;S.goal='mlog'}else{S.album=1;if(S.ch===3)arm('w2',7000)}}else{S.miss=1;S.num=''}}
const A={mtgo(){const id=S.mt;S.mt=0;t0=Date.now();if(S.ch===1)start(id,id);open(id)},mtx(){S.mt=0;t0=Date.now();draw()},cont(){load(DB.S);if(DB.t)back(Date.now()-DB.t)},new(){gen++;Object.values(timers).forEach(x=>x&&clearTimeout(x.h));timers={};S=init();view='game';S.scr='chat';S.p='m';start('old','m',copy(SEED));draw()},
 wipe(){if(S.wipe){DB={ends:[],snap:{},mute:DB.mute,sp:DB.sp};store();S=init();view='title'}else S.wipe=1;draw()},
 card(){const c=S.card;FLOW[c]()},qend(){S.q++;S.goal='c1a';t0=Date.now();go('deck');later(()=>{start('miura','miura');draw()},wait(2500))},
 no:()=>swipe(false),yes:()=>swipe(true),redo(){S.deck=S.no;S.no=[];t0=Date.now();draw()},sleep(){if(S.night)return;S.night=1;go('list');later(startNight,wait(2500))},
 send:()=>send(cur(S.p)),erase:()=>erase(cur(S.p)),ask(){S.ask=1;draw()},noask(){S.ask=0;draw()},
 report(){S.ask=0;const p=S.p,ren=p==='ren';if(ren||S.rep)S.tried=ren?1:S.tried;else{S.rep=p;S.gone.push(p);const x=timers[p];if(x){clearTimeout(x.h);timers[p]=0}}
  if(!S.seg.miura)start('miura','miura');const m=!ren&&S.rep===p?`${P[p].n}さんのアカウントを削除しました。もう連絡は来ません。よく知らせてくれましたね。`:`${P[p].n}さんを確認しました。問題のない方でしたので、どうぞ安心してお話しください。`;th('miura').log.push([0,m]);S.un.miura=1;toast(P.miura.n,m,()=>open('miura'));checkNight();draw()},
 more(){const l=$('.log'),h=l.scrollHeight,y=l.scrollTop;S.pg=(S.pg||0)+1;draw();const n=$('.log');n.scrollTop=n.scrollHeight-h+y},
 memo(){S.mo=S.mo?0:1;draw()},
 vo(){snd('bell',.13,1500,14,.3)},hint(){hintN++;draw()},chika(){go(S.goal==='map'||S.goal==='like'?'deck':S.ch===1&&!S.night&&S.deck.length?'deck':'list')},
 acc(){S.num='';S.miss=0;go('acc')},mlnote(){S.rd[S.mk]=1;if(S.mk==='haruto'&&S.album&&!S.rd.har){S.rd.har=1;return ring('c3b')}go('acc');mdr()},nearok(){S.rd.near=1;go('acc');mdr()},
 ch3(){chapter(3)},toalb(){S.num='';S.miss=0;go('album')},albok(){if(S.rd.har)return go('hito');S.goal='har';go('home');later(()=>toast('美咲のアカウント','ハルトさんから新着メッセージ',()=>{S.mk='haruto';go('ml')}),wait(900))},
 bs(){S.num=S.num.slice(0,-1);draw()},
 dial(){const n=S.num;S.num='';if(n==='5550142'&&S.ch===1&&S.reg){S.called=1;return call('secret')}if(!n)return;S.nc=n==='110'?['警察',S.reg&&S.ch<4?'「美咲さんの件ですね。成人の方ですので、届けは受理しています」　それ以上の返事はなかった。':'「担当の者から連絡します」']:n==='5550142'?['発信中','電波の届かない場所にあるか、電源が入っていないため、かかりません。']:['発信できません','おかけになった番号は、現在使われておりません。'];go('nocall')},
 pick(){(S.did??={})[S.rg]=1;call(S.rg)},hang(){HANG[S.cl.id]()},bed:bedTouch,
 read(){S.read=1;draw()},fileok(){S.file=0;S.goal='m5';go('home');later(()=>{start('m5','m',[[2,'11月2日']]);draw()},wait(1500))},mir(){S.mir=1;draw()},
 phx(){S.scr=S.pb;draw()},mute(){mute=DB.mute=mute?0:1;if(out)out.gain.value=mute?0:.8;draw();store()},speed(){DB.sp=DB.sp===1?2.2:1;store();draw()},
 async share(){const t='「マッチしました」で結末「'+ENDS[S.end].n+'」を見た。',url='https://yamaxyama.com/match/';try{if(navigator.share)await navigator.share({title:'マッチしました',text:t,url});else{await navigator.clipboard.writeText(t+' '+url);$('#shs').textContent='コピーしました'}}catch(e){if(e.name!=='AbortError')$('#shs').textContent=t+' '+url}}};
function mdr(){if(S.ch===2&&S.rd.ren&&S.rd.near&&S.goal!=='mdr'){S.goal='mdr';toast('美咲のアカウント','下書きが保存されました',()=>go('draft'));draw()}}
app.addEventListener('click',e=>{AU.on();const b=e.target.closest('button,[data-hs],[data-a="bed"]');
 if(!b){if(e.target.closest('.log')){if(S.scr==='chat'&&cur(S.p))hurry(cur(S.p));if(S.scr==='call'&&timers.call){clearTimeout(timers.call.h);timers.call.f()}}return}
 const d=b.dataset;
 if(b.id==='home')go('home');else if(d.v){view=d.v;S.wipe=0;Object.values(timers).forEach(x=>x&&clearTimeout(x.h));timers={};gen++;AU.quiet();draw()}else if(d.go){S.num='';S.miss=0;go(d.go)}else if(d.o)open(d.o);else if(d.q){S.qa[S.q]=+d.q;S.q++;snd('send');draw()}
 else if(d.d){th(cur(S.p)).dr=+d.d;draw()}else if(d.k){if(S.num.length<11)S.num+=d.k;S.miss=0;if(S.scr!=='tel')pin();draw()}
 else if(d.c){const o=copy(DB.snap[d.c]);load(o)}else if(d.c2)chapter(2);else if(d.ml){S.mk=d.ml;go('ml')}
 else if(d.l){if(S.ch===3){const i=+d.l;S.lie=S.lie.includes(i)?S.lie.filter(x=>x!==i):[...S.lie,i];draw()}}
 else if(d.sp){const i=+d.sp;if(!S.mp.includes(i))S.mp.push(i);snd('send');draw()}
 else if(d.hs){if(S.mp.length<3)return;if(+d.hs===0){S.wrong='';call('c3c')}else{alert_(1);S.wrong='ちがう。円から外れている。窓から踏切が見える建物のはずだ。';draw()}}
 else if(d.cc){const c=S.cl,x=CALLS[c.id].l()[c.i].ch[d.cc];c.log.push([1,x[0]]);c.i++;draw();later(()=>{if(S.cl===c&&S.scr==='call'){c.log.push([0,x[1]]);draw();callPump()}},wait(900))}
 else if(d.ph){S.ph=d.ph;S.pb=S.scr;S.scr='photo';draw()}
 else if(d.a)A[d.a]()});
app.addEventListener('submit',e=>{e.preventDefault();sendFree($('#fr').value)});
app.addEventListener('input',e=>{if(e.target.id==='fr')freeVal=e.target.value});
addEventListener('keydown',e=>{if(view==='game'&&S.scr==='deck'){if(e.key==='ArrowLeft')swipe(false);if(e.key==='ArrowRight')swipe(true)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){ac?.suspend();if(view==='game'){DB.t=Date.now();store()}}else{ac?.resume();if(DB.t)back(Date.now()-DB.t)}});
pre(['cover']);draw();setTimeout(()=>pre(['wall',...DECK,'misaki','dark','beach','miura','door','empty','mold','jelly','moon','choco','queue','nabe2',...DECK.flatMap(k=>[k+2,k+3])]),800);

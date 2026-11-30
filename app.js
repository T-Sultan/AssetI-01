const $=s=>document.querySelector(s),R=Math.random,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const G=()=>{let u=0;for(let i=0;i<4;i++)u+=R();return(u-2)*1.73};
const N=90;
const A=[
{id:"P-101",name:"Export pump",type:"Centrifugal pump",s:[
 {k:"vib",n:"Vibration",u:"mm/s",b:2.1,s:.12,w:4.5,d:2},{k:"brg",n:"Bearing temp",u:"°C",b:62,s:.6,w:80,d:1},
 {k:"dp",n:"Discharge pressure",u:"bar",b:18.5,s:.2,w:15,d:1},{k:"cur",n:"Motor current",u:"A",b:118,s:1.5,w:96,d:0}],
 m:{"Bearing wear":{vib:1,brg:.8},"Cavitation":{vib:.7,dp:1,cur:.6}},
 chk:{"Bearing wear":"Vibration spectrum and oil analysis","Cavitation":"Suction pressure check, NPSH review"}},
{id:"K-201",name:"Gas compressor",type:"Reciprocating compressor",s:[
 {k:"vib",n:"Frame vibration",u:"mm/s",b:3.2,s:.15,w:6,d:2},{k:"dt",n:"Discharge temp",u:"°C",b:98,s:1,w:130,d:0},
 {k:"oil",n:"Oil pressure",u:"bar",b:4.2,s:.05,w:3.2,d:2},{k:"leak",n:"Rod packing leak",u:"ppm",b:6,s:1.2,w:40,d:0}],
 m:{"Valve fouling":{dt:1,vib:.5},"Packing seal leak":{leak:1,oil:.6}},
 chk:{"Valve fouling":"Valve inspection at next stop","Packing seal leak":"Gas detector walk-down, packing check"}},
{id:"E-301",name:"Heat exchanger",type:"Shell and tube",s:[
 {k:"dp",n:"Differential pressure",u:"bar",b:.6,s:.02,w:1.4,d:2},{k:"to",n:"Outlet temp",u:"°C",b:72,s:.5,w:90,d:1},
 {k:"fl",n:"Flow rate",u:"m³/h",b:240,s:2,w:190,d:0},{k:"ht",n:"Heat duty",u:"MW",b:3.4,s:.05,w:2.4,d:2}],
 m:{"Tube fouling":{dp:1,to:.7,ht:.8,fl:.4}},chk:{"Tube fouling":"Bundle inspection, cleaning trial"}},
{id:"PL-03",name:"Export pipeline",type:"6 km pipeline segment",s:[
 {k:"p",n:"Line pressure",u:"bar",b:42,s:.3,w:36,d:1},{k:"fl",n:"Flow imbalance",u:"%",b:.4,s:.15,w:3,d:2},
 {k:"wt",n:"Wall thickness (UT)",u:"mm",b:11.2,s:.03,w:10.2,d:2},{k:"ac",n:"Acoustic noise",u:"dB",b:48,s:1,w:62,d:0}],
 m:{"Internal corrosion":{wt:1,ac:.3},"Leak onset":{p:.8,fl:1,ac:.9}},
 chk:{"Internal corrosion":"UT crawler or inline inspection","Leak onset":"Walk-down, tracer or pressure test"}}];
A.forEach(a=>{a.sel=0;a.fault=null;a.shift=null;a.cool=0;a.dev=0;a.hist=[];a.s.forEach(x=>{x.h=Array(N).fill(x.b);x.e=0;x.v=x.b;x.last=x.b});});
const S={t:0,pause:0,spd:1,auto:0,alerts:[],log:[],ok:1,tot:1,found:0,fal:0,resp:[],down:0,cost:0,sel:0,id:0,demo:true,report:null};
const RATE={Critical:18,Warning:8,Advisory:3},LOSS=2800,SAVE=22000;
const clock=()=>{const m=S.t*2+360;return "Day "+(1+Math.floor(m/1440))+" "+String(Math.floor(m%1440/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const log=m=>{S.log.unshift(clock()+"  "+m);S.log.length=40};
const sevOf=d=>d>.9?"Critical":d>.65?"Warning":"Advisory";
const cos=(a,b)=>{let d=0,x=0,y=0;for(const k in a){d+=a[k]*(b[k]||0);x+=a[k]**2}for(const k in b)y+=b[k]**2;return x&&y?d/Math.sqrt(x*y):0};
function tick(){
 S.t++;
 A.forEach(a=>{
  if(a.fault)a.fault.sev=Math.min(1,a.fault.sev+.011);
  if(a.shift){a.shift.t--;if(a.shift.t<=0)a.shift=null}
  if(!S.demo&&!a.fault&&!a.shift&&R()<.0012)a.shift={t:26,k:a.s[Math.floor(R()*a.s.length)].k};
  let max=0;const vec={};
  a.s.forEach(x=>{
   const span=x.w-x.b;let off=0;
   if(a.fault){const e=a.fault.m[x.k]||0;off+=span*e*a.fault.sev*1.25}
   if(a.shift&&a.shift.k===x.k)off+=span*.45;
   const drop=R()<.004;S.tot=S.tot*.998+1;
   if(!drop){S.ok=S.ok*.998+1;x.v=x.b+off+x.s*G()+x.s*.8*Math.sin(S.t/37)}
   x.h.push(x.v);x.h.shift();
   const dv=(x.v-x.b)/span;x.e=.85*x.e+.15*dv;vec[x.k]=Math.max(0,x.e);max=Math.max(max,x.e)});
  a.dev=max;a.vec=vec;a.dh=(a.dh||Array(20).fill(0));a.dh.push(max);a.dh.shift();
  a.risk={};for(const m in a.m){let w=0,t=0;for(const k in a.m[m]){w+=a.m[m][k]*(vec[k]||0);t+=a.m[m][k]}a.risk[m]=cl(w/t,0,1)}
  if(a.cool>0)a.cool--;
  const open=S.alerts.find(l=>l.a===a.id&&l.st==="open");
  if(open){open.dev=max;open.sev=sevOf(max)}
  else if(max>.3&&a.cool===0){
   let best="",bs=-1;for(const m in a.m){const c=cos(a.m[m],vec);if(c>bs){bs=c;best=m}}
   const al={id:++S.id,a:a.id,mode:best,conf:Math.round(cl(bs,.4,.99)*100),dev:max,sev:sevOf(max),st:"open",t:S.t,truth:!!a.fault,out:""};
   S.alerts.unshift(al);log("Advisory: "+a.id+" "+best+" ("+al.conf+"% match). Awaiting staff verification.");
   if(S.auto)al.auto=S.t+4+Math.floor(R()*6);
  }
 });
 S.alerts.forEach(l=>{if(l.st==="open"&&S.auto&&l.auto&&S.t>=l.auto)resolve(l.id,l.truth,true)});
 if(!S.demo&&S.t===6){const a=A[0];a.fault={mode:"Bearing wear",m:a.m["Bearing wear"],sev:0};log("Scenario: bearing degradation begins on P-101 (injected).")}
}
function resolve(id,confirm,byAuto){
 const l=S.alerts.find(x=>x.id===id);if(!l||l.st!=="open")return;
 const a=A.find(x=>x.id===l.a);
 l.rt=(S.t-l.t)*2;S.resp.push(l.rt);
 if(confirm){l.st="confirmed";S.found++;const h=RATE[l.sev];S.down+=h;S.cost+=h*LOSS+SAVE;a.fault=null;a.shift=null;l.out="Confirmed, work order raised";log("Staff confirmed "+l.a+" finding. Work order raised, fault cleared.")}
 else{l.st="false";S.fal++;a.shift=null;a.cool=25;l.out="False alert";log("Staff marked "+l.a+" alert as false. Cooldown 25 min×2.")}
}
const col=d=>d>.9?"var(--cr)":d>.65?"var(--wr)":d>.3?"var(--am)":"var(--ok)";
function rul(a){const h=a.dh,s=(h[19]-h[9])/10;if(s<=.0008||a.dev<.2)return "No trend";const t=(1-a.dev)/s*2/60;return t>720?">30 d":t<1?"<1 h":t<48?Math.round(t)+" h":Math.round(t/24)+" d"}

function draw(c,x){
 const dpr=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;c.width=W*dpr;c.height=H*dpr;
 const g=c.getContext("2d");g.scale(dpr,dpr);const cs=getComputedStyle(document.documentElement);
 const lo=Math.min(x.b,x.w,...x.h),hi=Math.max(x.b,x.w,...x.h),p=(hi-lo)*.12,y=v=>H-4-(v-(lo-p))/(hi-lo+2*p)*(H-8);
 g.fillStyle=cs.getPropertyValue("--grid");g.fillRect(0,y(x.b+3*x.s),W,y(x.b-3*x.s)-y(x.b+3*x.s));
 g.setLineDash([4,4]);g.strokeStyle=cs.getPropertyValue("--cr");g.beginPath();g.moveTo(0,y(x.w));g.lineTo(W,y(x.w));g.stroke();g.setLineDash([]);
 g.strokeStyle=cs.getPropertyValue("--ac");g.lineWidth=1.6;g.beginPath();x.h.forEach((v,i)=>{i?g.lineTo(i/(N-1)*W,y(v)):g.moveTo(0,y(v))});g.stroke();
 const dev=Math.abs((x.v-x.b)/(x.w-x.b));g.fillStyle=dev>.65?cs.getPropertyValue("--cr"):dev>.3?cs.getPropertyValue("--am"):cs.getPropertyValue("--ac");
 g.beginPath();g.arc(W-3,y(x.h[N-1]),3.5,0,7);g.fill();
}
const f=(x,v)=>v.toFixed(x.d);
function render(){
 const a=A[S.sel],open=S.alerts.filter(l=>l.st==="open").length,fleet=Math.round(A.reduce((s,x)=>s+100-85*cl(x.dev,0,1),0)/A.length),dq=100*S.ok/S.tot;
 const report=S.report;$("#sessionReport").className="session-report "+(report?.kind||"");$("#sessionReport").innerHTML=report?`<div class="report-mark" aria-hidden="true">${report.kind==="critical"?"!":"✓"}</div><div><div class="report-tag">${report.kind==="critical"?"Priority advisory · possible downtime":"Fleet health report · normal operation"}</div><h2>${report.title}</h2><p>${report.detail}</p></div>`:"";
 $("#clock").textContent=clock();
 const med=S.resp.length?[...S.resp].sort((x,y)=>x-y)[Math.floor(S.resp.length/2)]:null;
 $("#kpis").innerHTML=[["Fleet health",fleet+"%"],["Open alerts",open],["Data quality",dq.toFixed(1)+"%"],["Confirmed findings",S.found],["Median response",med==null?"–":med+" min"],["Downtime avoided",S.down+" h"],["Cost avoided","$"+Math.round(S.cost/1000)+"k"]].map(k=>`<div class="k"><div class="num">${k[1]}</div><span>${k[0]}</span></div>`).join("");
 $("#assets").innerHTML=A.map((x,i)=>{const h=Math.round(100-85*cl(x.dev,0,1)),sv=x.dev>.9?"Critical":x.dev>.65?"Warning":x.dev>.3?"Advisory":"Normal";
  return `<button class="ac ${i===S.sel?"sel":""}" data-i="${i}"><div class="ring" style="--v:${h};--c:${col(x.dev)}"><b>${h}</b></div><div><b>${x.id}</b> ${x.name}<br><span class="st" style="color:${col(x.dev)}">${sv}</span> <span class="mu">· time to limit: ${rul(x)}</span></div></button>`}).join("");
 $("#dTitle").textContent=a.id+" · "+a.name;$("#dMeta").textContent=a.type+(a.fault?" · fault developing (hidden from operators)":"");
 if(!$("#charts").children.length||$("#charts").dataset.a!==a.id){
  $("#charts").dataset.a=a.id;$("#charts").innerHTML=a.s.map((x,i)=>`<div class="ch"><div><span>${x.n}</span><b class="num" id="v${i}"></b></div><canvas id="c${i}"></canvas></div>`).join("");
  $("#inj").innerHTML=Object.keys(a.m).map(m=>`<button data-f="${m}">Inject: ${m}</button>`).join("")+`<button data-f="_shift">Operating-point shift (benign)</button><button data-f="_clr">Clear</button>`}
 a.s.forEach((x,i)=>{$("#v"+i).textContent=f(x,x.v)+" "+x.u;$("#v"+i).style.color=col(Math.abs((x.e)));draw($("#c"+i),x)});
 $("#risks").innerHTML=Object.entries(a.risk||{}).map(([m,r])=>`<div class="row"><span>${m}</span><div class="bar"><i style="width:${r*100}%;background:${col(r)}"></i></div><b class="num">${Math.round(r*100)}%</b></div>`).join("");
 $("#alerts").innerHTML=S.alerts.slice(0,7).map(l=>`<div class="al ${l.sev==="Critical"?"critical":""} ${l.st==="healthy"?"healthy":""} ${l.st!=="open"&&l.st!=="healthy"?"closed":""}"><b>${l.a}</b> · ${l.mode}<br><span class="mu"><span class="status-pill">${l.sev==="Healthy"?"HEALTHY REPORT":l.sev.toUpperCase()}</span> · ${l.conf}% confidence · raised ${l.t*2} min</span>${l.st==="open"?`<div class="b"><button data-c="${l.id}">Confirm finding</button><button data-x="${l.id}">False alert</button></div><div class="mu" style="margin-top:4px">Verify: ${A.find(x=>x.id===l.a)?.chk[l.mode]||"Field check"}</div>`:`<div style="margin-top:4px">${l.out}</div>`}</div>`).join("")||`<p class="mu">No alerts. Equipment is operating within the simulated baseline.</p>`;
 $("#log").innerHTML=S.log.map(x=>`<div>${x}</div>`).join("");
 evidence(dq,med);
}
function evidence(dq,med){
 const tot=S.found+S.fal,fr=tot?S.fal/tot*100:0;
 const m=[["Data quality",dq.toFixed(1)+"%","target ≥ 95%",dq>=95],["Confirmed findings",S.found,"verified by staff",true],["False alerts",S.fal+(tot?" ("+fr.toFixed(0)+"%)":""),"target ≤ 25%",fr<=25],["Median response",med==null?"–":med+" min","target ≤ 30 min",med!=null&&med<=30],["Downtime avoided",S.down+" h","estimate, $"+LOSS+"/h",true],["Maintenance cost avoided","$"+Math.round(S.cost).toLocaleString(),"planned vs emergency repair",true]];
 $("#ev").innerHTML=m.map(x=>`<div class="k"><div class="num">${x[1]}</div><span>${x[0]}</span><br><span class="${x[3]?"pass":"fail"}">${x[2]}</span></div>`).join("");
 $("#ledger").innerHTML=S.alerts.map(l=>`<tr><td>${l.t*2} min</td><td>${l.a}</td><td>${l.mode}</td><td>${l.sev}</td><td>${l.conf}%</td><td>${l.st==="open"?"Pending":l.out}</td><td>${l.rt!=null?l.rt+" min":"–"}</td></tr>`).join("")||`<tr><td colspan="7" class="mu">No alerts yet.</td></tr>`;
}
function static_(){
 $("#reg").innerHTML=A.flatMap(a=>Object.keys(a.m).map(m=>`<tr><td>${a.id}</td><td>${m}</td><td>${Object.keys(a.m[m]).map(k=>a.s.find(s=>s.k===k).n).join(", ")}</td><td>${a.chk[m]}</td></tr>`)).join("");
 const F=[["Sensors and edge hardware",18],["Software engineering",32],["Reliability and inspection specialists",17],["Cybersecurity and OT integration",13],["Validation and pilot operations",12],["Contingency",8]];
 $("#fund").innerHTML=F.map(x=>`<div class="row" style="grid-template-columns:1fr 90px 52px"><span>${x[0]}</span><div class="bar"><i style="width:${x[1]}%"></i></div><b class="num">$${x[1]}k</b></div>`).join("");
 const roi=()=>{const s=+$("#sites").value;$("#sv").textContent=s;const y=s*4*210000;$("#roi").innerHTML=`<div class="k" style="margin-top:8px"><div class="num">$${(y/1e6).toFixed(1)}M / year</div><span>illustrative avoided cost across ${s*4} assets at an assumed $210k per asset</span></div><div class="k" style="margin-top:8px"><div class="num">${(100000/y*12).toFixed(1)} months</div><span>illustrative simple payback on the $100k pilot, if results hold</span></div>`};
 $("#sites").oninput=roi;roi();
}
document.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t)return;
 if(t.dataset.i!=null){S.sel=+t.dataset.i;$("#charts").dataset.a="";render()}
 else if(t.dataset.c)resolve(+t.dataset.c,true);else if(t.dataset.x)resolve(+t.dataset.x,false);
 else if(t.dataset.f){const a=A[S.sel],k=t.dataset.f;
  if(k==="_clr"){a.fault=null;a.shift=null;log("Cleared test conditions on "+a.id)}
  else if(k==="_shift"){a.shift={t:30,k:a.s[0].k};log("Test: benign operating shift on "+a.id)}
  else{a.fault={mode:k,m:a.m[k],sev:0};log("Test: injected "+k+" on "+a.id)}render()}
 else if(t.dataset.t){document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b===t));["mon","evi","plan"].forEach(x=>$("#t-"+x).classList.toggle("hid",x!==t.dataset.t));render()}
});
$("#auto").onclick=e=>{S.auto^=1;e.target.classList.toggle("on",!!S.auto);e.target.textContent="Staff verify: "+(S.auto?"auto":"manual")};
$("#theme").onclick=()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==="light"?"dark":"light";render()};
const MODE_NAMES={advisory:"ADVISORY · READ-ONLY",monitoring:"MONITORING ONLY · READ-ONLY",maintenance:"MAINTENANCE PLANNING · READ-ONLY",inspection:"INSPECTION READINESS · READ-ONLY",management:"MANAGEMENT SUMMARY · READ-ONLY"};
$("#operatingMode").onchange=e=>{const mode=e.target.value;$("#modeBadge").textContent=MODE_NAMES[mode];const tab=mode==="management"?"evi":mode==="maintenance"||mode==="inspection"?"plan":"mon";document.querySelector(`.tabs button[data-t="${tab}"]`).click();say("Mode changed to "+e.target.options[e.target.selectedIndex].text+". The pilot remains read-only.")};

/* ---------- Login (front-end demo gate; see README) ---------- */
const USERS={
 "abodunde tobi":{password:"12345",name:"Abodunde Tobi · Software Engineer",scenario:"healthy"},
 "mr tonte":{password:"1234",name:"Mr Tonte · Project Manager",scenario:"healthy"},
 "engr hamza":{password:"01234",name:"Engr Hamza · Managing Director",scenario:"critical"},
 "engr isreal jonnes":{password:"0000",name:"Engr Isreal Jonnes · Chief Financial Officer",scenario:"critical"}
};
const store={get(){try{return sessionStorage.getItem("aiq")}catch(e){return null}},set(v){try{v?sessionStorage.setItem("aiq",v):sessionStorage.removeItem("aiq")}catch(e){}}};
let who=null,fails=0,lockTill=0;
function resetScenario(){
 S.t=0;S.auto=0;S.alerts=[];S.log=[];S.ok=1;S.tot=1;S.found=0;S.fal=0;S.resp=[];S.down=0;S.cost=0;S.sel=0;S.id=0;S.report=null;S.demo=true;
 A.forEach(a=>{a.fault=null;a.shift=null;a.cool=0;a.dev=0;a.dh=Array(20).fill(0);a.risk={};a.s.forEach(x=>{x.h=Array(N).fill(x.b);x.e=0;x.v=x.b})});
}
function applyScenario(user){
 resetScenario();who=user.name;S.report=user.scenario==="critical"?{kind:"critical",title:"Gas compressor K-201 needs urgent inspection",detail:"Simulated advisory: a valve-fouling signature may present an unplanned-downtime risk. Verify discharge temperature and frame vibration, then have qualified staff inspect the compressor.",asset:"K-201"}:{kind:"healthy",title:"Monitored equipment is operating normally",detail:"Pump P-101, compressor K-201, heat exchanger E-301 and export pipeline PL-03 are within their simulated operating baselines. Continue routine monitoring and scheduled inspections."};
 if(user.scenario==="critical"){
  const a=A.find(x=>x.id==="K-201");a.fault={mode:"Valve fouling",m:a.m["Valve fouling"],sev:.82};a.dev=.92;a.risk["Valve fouling"]=.92;
  const al={id:++S.id,a:a.id,mode:"Valve fouling",conf:96,dev:.92,sev:"Critical",st:"open",t:0,truth:true,out:""};S.alerts.unshift(al);
  log("Critical advisory: K-201 gas compressor shows a valve-fouling signature. Possible unplanned downtime; staff verification required.");
 }else{
  const detail="Simulated healthy fleet report: all four monitored assets are within their operating baselines.";
  S.alerts.unshift({id:++S.id,a:"Shell Flow Station 1",mode:"Fleet health check",conf:99,dev:0,sev:"Healthy",st:"healthy",t:0,truth:false,out:detail});
  log("Healthy fleet report: all four monitored assets are within simulated operating baselines.");
 }
 log("Pilot session started for "+user.name+" in "+$("#operatingMode").selectedOptions[0].text+" mode (read-only).");render();
}
function gate(u){const user=USERS[(u||"").toLowerCase()];who=user?.name||null;$("#login").classList.toggle("hid",!!who);$("#who").textContent=who?"Signed in: "+who:"";
 $("#out").classList.toggle("hid",!who);$("#pdf").classList.toggle("hid",!who);
 document.querySelector("header").inert=!who;document.querySelector("main").inert=!who;if(!who)$("#lu").focus();return user}
$("#lf").onsubmit=e=>{e.preventDefault();const now=Date.now();
 if(now<lockTill){$("#le").textContent="Too many attempts. Wait "+Math.ceil((lockTill-now)/1000)+" s.";return}
 const key=$("#lu").value.trim().toLowerCase(),user=USERS[key];
 if(user&&$("#lp").value===user.password){fails=0;$("#le").textContent="";store.set(key);$("#lp").value="";gate(key);applyScenario(user);loop()}
 else{if(++fails>=5){lockTill=now+30000;fails=0}$("#le").textContent="Username or password is incorrect.";$("#lp").value="";$("#lp").focus()}};
$("#sh").onchange=e=>{$("#lp").type=e.target.checked?"text":"password"};
$("#out").onclick=()=>{store.set(null);resetScenario();who=null;gate(null);render()};
const say=m=>{const el=$("#msg");el.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>el.textContent="",4000)};

/* ---------- PDF simulation report ---------- */
const san=t=>String(t).replace(/≥/g,">=").replace(/≤/g,"<=").replace(/[’‘]/g,"'").replace(/[–—]/g,"-").replace(/·/g,"|");
function buildReport(){
 const {jsPDF}=window.jspdf||{};if(!jsPDF)return null;
 const d=new jsPDF({unit:"pt",format:"a4"}),W=595,M=40,CW=W-2*M;let y=0;
 const need=h=>{if(y+h>800){d.addPage();y=M}};
 const H=t=>{need(40);y+=14;d.setFont("helvetica","bold");d.setFontSize(13);d.setTextColor(27,105,158);d.text(san(t),M,y+=14);d.setDrawColor(150,180,205);d.line(M,y+4,W-M,y+4);y+=6;d.setTextColor(22,42,60)};
 const T=(t,sz=9.5,b=0)=>{d.setFont("helvetica",b?"bold":"normal");d.setFontSize(sz);splitLines(t).forEach(l=>{need(12);d.text(l,M,y+=12)})};
 const splitLines=t=>d.splitTextToSize(san(t),CW);
 const tbl=(cols,rows,ws)=>{const row=(r,hd)=>{d.setFont("helvetica",hd?"bold":"normal");d.setFontSize(8.5);
   const cells=r.map((c,i)=>d.splitTextToSize(san(c),ws[i]*CW-8)),n=Math.max(...cells.map(c=>c.length)),hh=n*10+6;need(hh);
   if(hd){d.setFillColor(221,235,246);d.rect(M,y,CW,hh,"F")}
   let x=M;cells.forEach((c,i)=>{c.forEach((l,j)=>d.text(l,x+4,y+11+j*10));x+=ws[i]*CW});
   d.setDrawColor(215);d.line(M,y+hh,W-M,y+hh);y+=hh};
  row(cols,1);rows.forEach(r=>row(r,0))};
 // title band
 d.setFillColor(12,30,50);d.rect(0,0,W,86,"F");d.setTextColor(255);d.setFont("helvetica","bold");d.setFontSize(22);d.text("AssetIQ Energies",M,40);
 d.setFontSize(12);d.setFont("helvetica","normal");d.text("Pilot Simulation Report | "+$("#operatingMode").selectedOptions[0].text+" | Shell Flow Station 1 - Porthhacourt",M,60);
 d.setTextColor(22,42,60);y=86;
 T("Generated: "+new Date().toLocaleString()+"   |   Simulation clock: "+clock()+"   |   Prepared by: "+(who||"n/a"),9);
 T("All values come from a browser simulation, not from live plant data.",9,1);
 // stats
 const fleet=Math.round(A.reduce((s,x)=>s+100-85*cl(x.dev,0,1),0)/A.length),dq=100*S.ok/S.tot,tot=S.found+S.fal,fr=tot?S.fal/tot*100:0,
  med=S.resp.length?[...S.resp].sort((a,b)=>a-b)[Math.floor(S.resp.length/2)]:null,open=S.alerts.filter(l=>l.st==="open").length;
 H("1. Executive summary");
 T("Scope: 1 site, "+A.length+" assets ("+A.map(a=>a.id).join(", ")+"). Simulated fleet health "+fleet+"%. "+S.alerts.length+" session report(s)/alerts raised. Session: "+(S.report?.title||"n/a")+". "+open+" still open, "+S.found+" confirmed by staff, "+S.fal+" marked false. Estimated downtime avoided "+S.down+" h and maintenance cost avoided US$"+Math.round(S.cost).toLocaleString()+".");
 H("2. Pilot evidence against targets");
 const ok=v=>v?"Met":"Not met";
 tbl(["Measure","Result","Target","Status"],[
  ["Data quality",dq.toFixed(1)+"%",">= 95%",ok(dq>=95)],["Confirmed findings",S.found,"Verified by qualified staff","-"],
  ["False alert rate",tot?fr.toFixed(0)+"% ("+S.fal+" of "+tot+")":"n/a","<= 25%",tot?ok(fr<=25):"n/a"],
  ["Median response time",med==null?"n/a":med+" min","<= 30 min",med==null?"n/a":ok(med<=30)],
  ["Downtime avoided",S.down+" h","Estimate at US$"+LOSS+"/h","-"],["Maintenance cost avoided","US$"+Math.round(S.cost).toLocaleString(),"Planned vs emergency repair","-"]],[.3,.25,.3,.15]);
 H("3. Asset status");
 tbl(["Asset","Health","Status","Time to limit","Highest-risk failure mode"],A.map(a=>{const top=Object.entries(a.risk||{}).sort((x,y)=>y[1]-x[1])[0]||["-",0];
  return [a.id+" "+a.name,Math.round(100-85*cl(a.dev,0,1))+"%",a.dev>.9?"Critical":a.dev>.65?"Warning":a.dev>.3?"Advisory":"Normal",rul(a),top[0]+" ("+Math.round(top[1]*100)+"%)"]}),[.26,.12,.14,.16,.32]);
 H("4. Sensor snapshot");
 tbl(["Asset","Sensor","Current","Baseline","Warning limit"],A.flatMap(a=>a.s.map(x=>[a.id,x.n,f(x,x.v)+" "+x.u,f(x,x.b)+" "+x.u,f(x,x.w)+" "+x.u])),[.14,.32,.18,.18,.18]);
 H("5. Recent trends (last 90 samples; dashed = warning limit)");
 A.forEach(a=>{need(70);T(a.id+" "+a.name,9,1);y+=4;const w=CW/4-6;
  a.s.forEach((x,i)=>{const x0=M+i*(w+8),lo=Math.min(x.b,x.w,...x.h),hi=Math.max(x.b,x.w,...x.h),yy=v=>y+36-(v-lo)/(hi-lo||1)*36;
   d.setDrawColor(215);d.rect(x0,y,w,36);d.setLineDashPattern([2,2],0);d.setDrawColor(100,100,100);d.line(x0,yy(x.w),x0+w,yy(x.w));d.setLineDashPattern([],0);
   d.setDrawColor(48,125,180);d.setLineWidth(.8);x.h.forEach((v,j)=>{if(j){const p=x.h[j-1];d.line(x0+(j-1)/(N-1)*w,yy(p),x0+j/(N-1)*w,yy(v))}});d.setLineWidth(.2);
   d.setFontSize(7);d.setTextColor(90);d.text(san(x.n),x0,y+45);d.setTextColor(22,42,60)});y+=52});
 H("6. Alert ledger");
 S.alerts.length?tbl(["Time","Asset","Failure mode","Severity","Match","Outcome","Response"],S.alerts.slice(0,40).map(l=>[l.t*2+" min",l.a,l.mode,l.sev,l.conf+"%",l.st==="open"?"Pending":l.out,l.rt!=null?l.rt+" min":"-"]),[.1,.09,.2,.11,.09,.28,.13]):T("No alerts raised in this run.");
 H("7. Failure-mode register");
 tbl(["Asset","Failure mode","Signals watched","Verification"],A.flatMap(a=>Object.keys(a.m).map(m=>[a.id,m,Object.keys(a.m[m]).map(k=>a.s.find(s=>s.k===k).n).join(", "),a.chk[m]])),[.1,.2,.38,.32]);
 H("8. Pilot funding request (US$100,000)");
 tbl(["Item","Amount (US$k)"],[["Sensors and edge hardware",18],["Software engineering",32],["Reliability and inspection specialists",17],["Cybersecurity and OT integration",13],["Validation and pilot operations",12],["Contingency",8],["Total",100]],[.7,.3]);
 H("9. Assumptions and limits");
 ["Data is simulated. Real sensors, thresholds, communications and inspection methods depend on each asset and site.",
  "The US$100,000 budget split, downtime value (US$"+LOSS+"/h) and maintenance saving (US$"+SAVE.toLocaleString()+" per confirmed finding) are planning assumptions until pilot evidence replaces them.",
  "The system advises only. Qualified staff verify every alert; there is no control write-back. The data connection is designed with the operator's controls and cybersecurity teams."].forEach(t=>T("- "+t));
 const n=d.getNumberOfPages();for(let i=1;i<=n;i++){d.setPage(i);d.setFontSize(8);d.setTextColor(120);d.text("AssetIQ Energies | simulated data | page "+i+" of "+n,M,820)}
 return d.output("arraybuffer");
}
async function saveFile(name,buf){
 try{const dl=window.claude?await claude.use("downloads"):null;
  if(dl){await dl.save({filename:name,data:buf});return "Report saved."}}
 catch(e){if(e&&e.code==="declined")return "Download cancelled.";if(e&&e.code&&e.code!=="unavailable")return "Could not save the report: "+(e.message||e.code)}
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([buf],{type:"application/pdf"}));a.download=name;document.body.appendChild(a);a.click();a.remove();return "Report downloaded."}
$("#pdf").onclick=async()=>{let b;try{b=buildReport()}catch(e){console.error(e);say("The report could not be built. Try again.");return}
 if(!b){say("PDF library did not load. Check your connection and reload.");return}
 say(await saveFile("AssetIQ-Simulation-Report-"+new Date().toISOString().slice(0,10)+".pdf",b))};
let iv;function loop(){clearInterval(iv);iv=setInterval(()=>{tick();render()},1000)}
static_();for(let i=0;i<40;i++)tick();resetScenario();
const restored=gate(store.get());if(restored)applyScenario(restored);else{log("Sign in to view the simulated pilot session.");render()}loop();
addEventListener("resize",render);






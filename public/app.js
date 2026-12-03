
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0"),dk=d=>{d=new Date(d);return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const fmtD=k=>new Date(k+"T12:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const fmtT=t=>new Date(t).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
const R=n=>Math.round(n);
let sb,session=null,txt="",loadErr="",profile=null,meals=[],view="home",selDay=dk(Date.now()),calM=new Date(),range=30,draft=null,busy=false,err="",ready=false;
const NAV=[["home","⌂","Home"],["add","＋","Add Meal"],["history","▦","History"],["stats","∿","Statistics"],["profile","◉","Profile"]];
function nav(){$("#nav").innerHTML=NAV.map(([k,i,l])=>`<button class="${view===k?"on":""}" onclick="go('${k}')"><b>${i}</b>${l}</button>`).join("");$("#nav").style.display=session&&profile?"flex":"none"}
function go(v){view=v;err="";render();scrollTo(0,0)}
async function init(){
 try{const r=await fetch("/api/config");const c=await r.json();if(!r.ok||!c.url||!c.anon)throw new Error(c.error||"Server is missing SUPABASE_URL / SUPABASE_ANON_KEY.");
 sb=supabase.createClient(c.url,c.anon);
 session=(await sb.auth.getSession()).data.session;
 sb.auth.onAuthStateChange((_e,s)=>{const was=session?.user.id;session=s;if(s?.user.id!==was){profile=null;meals=[];if(s)load();else render()}});
 if(session)await load();ready=true;render()
 }catch(e){$("#app").innerHTML='<div class="err">Startup failed: '+esc(e.message)+'</div>'}}
async function load(){
 const [p,m]=await Promise.all([sb.from("profiles").select("*").maybeSingle(),sb.from("meals").select("*").order("ts",{ascending:false})]);
 loadErr=(p.error||m.error)?"Could not load your data: "+(p.error||m.error).message:"";
 profile=p.data?{age:p.data.age,weight:Number(p.data.weight),unit:p.data.unit}:null;
 meals=(m.data||[]).map(r=>({id:r.id,ts:Date.parse(r.ts),title:r.title,items:r.items||[],total:Number(r.total),note:r.note||"",uncertainty:r.uncertainty||"",source:r.source}));
 ready=true;if(!profile)view="profile";render()}
function vAuth(a){a.innerHTML=`<h1>Protein Log</h1><div class="card"><input id="em" type="email" placeholder="Email" autocomplete="email"><input id="pw" type="password" placeholder="Password (8+ characters)" autocomplete="current-password">${err?`<div class="err">${esc(err)}</div>`:""}<button class="btn" onclick="auth(false)">Sign in</button><button class="btn s" onclick="auth(true)">Create account</button></div>`}
async function auth(up){const email=$("#em").value.trim(),password=$("#pw").value;err="";
 const r=up?await sb.auth.signUp({email,password}):await sb.auth.signInWithPassword({email,password});
 if(r.error)err=r.error.message;else if(up&&!r.data.session)err="Check your email to confirm your account, then sign in.";
 if(err)render()}
const byDay=()=>{const m={};meals.forEach(x=>{(m[dk(x.ts)]??=[]).push(x)});return m};
const tot=a=>a.reduce((s,x)=>s+(x.total||0),0);
function render(){if(!ready)return;nav();const a=$("#app");if(!session)return vAuth(a);({home:vHome,add:vAdd,history:vHist,stats:vStats,profile:vProf})[view](a);if(loadErr)a.insertAdjacentHTML("afterbegin",'<div class="err">'+esc(loadErr)+'</div>')}
function mealRow(m,time){return `<div class="meal" onclick="openMeal('${m.id}')"><div><b>${esc(m.title||"Meal")}</b><div class="mu">${fmtT(m.ts)}${m.source==="ai"?" · AI estimate":""}</div></div><div class="pill">~${R(m.total)} g</div></div>`}
function ref(){if(!profile||profile.age<18||!profile.weight)return null;const kg=profile.unit==="lbs"?profile.weight*.4536:profile.weight;return R(kg*.75)}
function vHome(a){const k=dk(Date.now()),ms=(byDay()[k]||[]).sort((x,y)=>x.ts-y.ts),t=tot(ms),r=ref();
 const ring=r?(()=>{const p=Math.min(1,t/r),c=2*Math.PI*52;return `<svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--ln)" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--g)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c*p} ${c}" transform="rotate(-90 60 60)" style="transition:stroke-dasharray .6s"/></svg>`})():"";
 a.innerHTML=`<div class="mu">${fmtD(k)}</div><h1>Today</h1><div class="card"><div class="row"><div><div class="mu">Estimated protein</div><div class="big">~${R(t)}<span class="mu"> g</span></div><div class="mu">${ms.length} meal${ms.length===1?"":"s"} logged</div></div>${ring?`<div class="fx">${ring}</div>`:""}</div>
 ${t?`<div class="bar">${ms.map(m=>`<i style="width:${m.total/t*100}%"></i>`).join("")}</div>`:`<div class="bar"></div>`}
 ${r?`<div class="mu">General reference for adults: about ${r} g/day (0.75 g per kg). This is general information, not personal medical advice.</div>`:`<div class="mu">Bars show each meal's share of today's total. All figures are estimates.</div>`}</div>
 <button class="btn" onclick="draft=null;go('add')">＋ Add a meal</button>
 <h2>Today's meals</h2><div class="card">${ms.length?ms.map(m=>mealRow(m)).join(""):'<div class="mu">Nothing logged yet today.</div>'}</div>
 <button class="btn s" onclick="go('history')">▦ View previous days</button>`}
function openMeal(id){const m=meals.find(x=>x.id===id);if(!m)return;draft=JSON.parse(JSON.stringify(m));draft.review=true;go("add")}
function vAdd(a){
 if(busy){a.innerHTML='<h1>Analysing…</h1><div class="card"><div class="spin"></div><div class="mu" style="text-align:center">Identifying foods and estimating protein</div></div>';return}
 if(draft)return vReview(a);
 a.innerHTML=`<h1>Add meal</h1><div class="card"><label class="mu">What did you eat?</label><textarea id="ds" rows="4" maxlength="500" placeholder="e.g. 2 chicken breasts with rice and broccoli">${esc(txt)}</textarea>
 ${err?`<div class="err">${esc(err)}</div>`:""}<button class="btn" onclick="analyse()">Analyse Meal</button><button class="btn s" onclick="manual()">Enter manually</button></div>
 <h2>Log a previous meal again</h2><div class="card">${meals.slice(0,5).map(m=>`<div class="meal"><div onclick="openMeal('${m.id}')"><b>${esc(m.title)}</b><div class="mu">~${R(m.total)} g</div></div><button class="btn sm s" onclick="dup('${m.id}')">Duplicate</button></div>`).join("")||'<div class="mu">No meals yet.</div>'}</div>`}
function manual(){draft={title:"",ts:Date.now(),items:[{name:"",portion:"",protein:0}],source:"manual",note:""};render()}
async function analyse(){const d=$("#ds").value.trim();txt=d;if(!d){err="Describe what you ate first.";return render()}
 busy=true;err="";render();
 try{const tok=(await sb.auth.getSession()).data.session?.access_token;
 const res=await fetch("/api/analyse",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify({text:d})});
 const r=await res.json().catch(()=>({}));if(!res.ok)throw new Error(r.error||"Request failed ("+res.status+")");
 draft={title:r.title||"Meal",ts:Date.now(),items:r.items,note:r.note||"",uncertainty:r.uncertainty||"",source:"ai"};txt=""}
 catch(e){err="Meal analysis failed: "+e.message+". You can try again or enter the meal manually."}
 busy=false;render()}
function sync(){if(!draft)return;draft.title=$("#tt")?.value??draft.title;draft.items.forEach((it,i)=>{it.name=$("#n"+i).value;it.portion=$("#p"+i).value;it.protein=Math.max(0,parseFloat($("#g"+i).value)||0)});draft.total=draft.items.reduce((s,i)=>s+i.protein,0);const t=$("#tl");if(t)t.textContent="~"+R(draft.total)+" g"}
function vReview(a){sync0();a.innerHTML=`<h1>${draft.review?"Meal details":"Review"}</h1><div class="mu">${draft.source==="ai"?"AI estimates, not exact measurements. Please correct anything that looks off.":"Edit and save."}</div>
 <div class="card"><input id="tt" value="${esc(draft.title)}" placeholder="Meal name" oninput="sync()">
 ${draft.items.map((it,i)=>`<div class="it"><input id="n${i}" value="${esc(it.name)}" placeholder="Food" oninput="sync()"><div class="row"><input id="p${i}" value="${esc(it.portion)}" placeholder="Portion" oninput="sync()"><input id="g${i}" type="number" min="0" step="1" value="${R(it.protein)}" oninput="sync()"><span class="fx mu">g</span><button class="btn sm d fx" onclick="sync();draft.items.splice(${i},1);render()">✕</button></div></div>`).join("")}
 <button class="btn s" onclick="sync();draft.items.push({name:'',portion:'',protein:0});render()">+ Add food</button>
 <div class="row" style="margin-top:12px"><b>Total (estimated)</b><b id="tl" style="text-align:right"></b></div></div>
 ${draft.note?`<div class="card mu"><b>How this was estimated:</b> ${esc(draft.note)}${draft.uncertainty?`<br><b>Uncertainty:</b> ${esc(draft.uncertainty)}`:""}</div>`:""}
 ${err?`<div class="err">${esc(err)}</div>`:""}
 <button class="btn" onclick="save()">${draft.review?"Save changes":"Confirm and save"}</button>
 ${draft.review?`<button class="btn s" onclick="dup('${draft.id}')">Duplicate to today</button><button class="btn d" onclick="del('${draft.id}')">Delete meal</button>`:""}
 <button class="btn s" onclick="draft=null;go('home')">Cancel</button>`;sync()}
function sync0(){draft.total=draft.items.reduce((s,i)=>s+(+i.protein||0),0)}
const row=m=>({ts:new Date(m.ts).toISOString(),title:m.title,items:m.items,total:m.total,note:m.note||"",uncertainty:m.uncertainty||"",source:m.source||"manual"});
async function save(){sync();draft.items=draft.items.filter(i=>i.name.trim());if(!draft.items.length){err="Add at least one food.";return render()}
 sync();const m={...draft};m.title=(m.title||"").trim()||"Meal";
 const {error}=await(draft.id?sb.from("meals").update(row(m)).eq("id",draft.id):sb.from("meals").insert(row(m)));
 if(error){err="Save failed: "+error.message;return render()}
 draft=null;err="";await load();go("home")}
async function del(id){if(!confirm("Delete this meal?"))return;const {error}=await sb.from("meals").delete().eq("id",id);if(error){err="Delete failed: "+error.message;return render()}draft=null;await load();go("home")}
async function dup(id){const m=meals.find(x=>x.id===id);const {error}=await sb.from("meals").insert(row({...m,ts:Date.now(),source:"manual"}));if(error){err="Duplicate failed: "+error.message;return render()}draft=null;await load();go("home")}
function vHist(a){const bd=byDay(),y=calM.getFullYear(),mo=calM.getMonth(),first=(new Date(y,mo,1).getDay()+6)%7,n=new Date(y,mo+1,0).getDate(),ms=(bd[selDay]||[]).sort((x,y)=>x.ts-y.ts);
 let cells="";for(let i=0;i<first;i++)cells+="<span></span>";for(let d=1;d<=n;d++){const k=y+"-"+pad(mo+1)+"-"+pad(d);cells+=`<button class="${bd[k]?"has ":""}${k===selDay?"sel":""}" onclick="selDay='${k}';render()">${d}</button>`}
 a.innerHTML=`<h1>History</h1><div class="card"><div class="row"><button class="btn sm s fx" onclick="calM=new Date(y0(-12));render()">«</button><button class="btn sm s fx" onclick="calM=new Date(y0(0,-1));render()">‹</button><b style="text-align:center">${calM.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</b><button class="btn sm s fx" onclick="calM=new Date(y0(0,1));render()">›</button><button class="btn sm s fx" onclick="calM=new Date(y0(12));render()">»</button></div>
 <div class="cal mu" style="margin:10px 0 4px">${"MTWTFSS".split("").map(c=>`<span>${c}</span>`).join("")}</div><div class="cal">${cells}</div></div>
 <div class="card"><b>${fmtD(selDay)}</b>${ms.length?`<div class="mu">${ms.length} meal${ms.length>1?"s":""} · ~${R(tot(ms))} g estimated total</div>${ms.map(m=>mealRow(m)).join("")}`:'<div class="mu">No meals recorded.</div>'}</div>`}
function y0(dm,mm=0){return new Date(calM.getFullYear(),calM.getMonth()+(mm||dm),1).getTime()}
function wk(k){const d=new Date(k+"T12:00");d.setDate(d.getDate()-((d.getDay()+6)%7));return dk(d)}
function avg(o){const r={};Object.entries(o).forEach(([k,v])=>r[k]=v.reduce((s,x)=>s+x,0)/v.length);return r}
function vStats(a){const bd=byDay(),days=Object.keys(bd).sort().map(k=>[k,tot(bd[k])]);
 if(days.length<2){a.innerHTML='<h1>Statistics</h1><div class="card"><b>Not enough data yet</b><div class="mu">Log meals on at least two different days to see trends. Everything here is calculated from your saved meals.</div></div>';return}
 const cut=range?dk(Date.now()-range*864e5):"",d=days.filter(x=>x[0]>=cut),W={},M={};days.forEach(([k,v])=>{(W[wk(k)]??=[]).push(v);(M[k.slice(0,7)]??=[]).push(v)});
 const wa=avg(W),ma=avg(M),sorted=[...days].sort((x,y)=>x[1]-y[1]),mt={};meals.forEach(m=>{const t=m.title||"Meal";(mt[t]??=[0,0]);mt[t][0]+=m.total;mt[t][1]++});
 const top=Object.entries(mt).sort((x,y)=>y[1][0]-x[1][0]).slice(0,6);
 a.innerHTML=`<h1>Statistics</h1><div class="tabs">${[[7,"7d"],[30,"30d"],[90,"90d"],[0,"All"]].map(([v,l])=>`<button class="${range===v?"on":""}" onclick="range=${v};render()">${l}</button>`).join("")}</div>
 <div class="card"><b>Daily estimated protein</b>${chart(d)}</div>
 <div class="card"><b>Weekly averages</b><div class="mu">Average per logged day, week starting Monday</div>${Object.entries(wa).sort().reverse().slice(0,8).map(([k,v])=>`<div class="row" style="padding:4px 0"><span>${new Date(k+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"})}</span><b style="text-align:right">~${R(v)} g</b></div>`).join("")}</div>
 <div class="card"><b>Monthly trend</b><div class="mu">Average per logged day</div>${Object.entries(ma).sort().reverse().map(([k,v])=>`<div class="row" style="padding:4px 0"><span>${new Date(k+"-01T12:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</span><b style="text-align:right">~${R(v)} g</b></div>`).join("")}</div>
 <div class="card"><b>Recorded highs and lows</b><div class="mu">Historical observations, not targets</div><div class="row" style="margin-top:6px"><span>Highest recorded: ${fmtD(sorted.at(-1)[0]).replace(/^\w+, /,"")}</span><b style="text-align:right">~${R(sorted.at(-1)[1])} g</b></div><div class="row"><span>Lowest recorded: ${fmtD(sorted[0][0]).replace(/^\w+, /,"")}</span><b style="text-align:right">~${R(sorted[0][1])} g</b></div></div>
 <div class="card"><b>Meals contributing most</b><div class="mu">Total estimated protein by meal name</div>${top.map(([k,v])=>`<div class="row" style="padding:4px 0"><span>${esc(k)} <span class="mu">×${v[1]}</span></span><b style="text-align:right">~${R(v[0])} g</b></div>`).join("")}</div>`}
function chart(d){if(!d.length)return'<div class="mu">No data in this range.</div>';const W=320,H=150,mx=Math.max(...d.map(x=>x[1]),10)*1.1,x=i=>d.length<2?W/2:30+i*(W-40)/(d.length-1),y=v=>H-20-v/mx*(H-30);
 return`<svg viewBox="0 0 ${W} ${H}" style="width:100%"><g>${[0,.5,1].map(f=>`<line x1="30" x2="${W-10}" y1="${y(mx*f)}" y2="${y(mx*f)}" stroke="var(--ln)"/><text x="2" y="${y(mx*f)+3}">${R(mx*f)}</text>`).join("")}</g><polyline fill="none" stroke="var(--g)" stroke-width="2.5" stroke-linejoin="round" points="${d.map((p,i)=>x(i)+","+y(p[1])).join(" ")}"/>${d.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p[1])}" r="4" fill="var(--g)" onclick="tip('${p[0]}',${R(p[1])})"/>`).join("")}</svg><div id="tp" class="mu">Tap a point for details.</div>`}
function tip(k,v){$("#tp").textContent=fmtD(k)+": ~"+v+" g (estimate)"}
function vProf(a){const p=profile||{age:"",weight:"",unit:"kg"},minor=p.age&&p.age<18;
 a.innerHTML=`<h1>${profile?"Profile":"Welcome"}</h1><div class="mu">${profile?"":"Tell us a little so we can show relevant general information."}</div><div class="card"><label class="mu">Age</label><input id="ag" type="number" min="1" max="120" value="${p.age}"><label class="mu">Bodyweight</label><div class="row"><input id="bw" type="number" min="1" step="0.1" value="${p.weight}"><select id="un" class="fx" style="width:90px"><option ${p.unit==="kg"?"selected":""}>kg</option><option ${p.unit==="lbs"?"selected":""}>lbs</option></select></div>${err?`<div class="err">${esc(err)}</div>`:""}<button class="btn" onclick="saveP()">Save</button></div>
 <div class="card mu"><b>About protein</b><br>${minor?"Children and teenagers need protein to grow, and needs vary with age and activity. Most get enough from a normal varied diet. This app doesn't set a target for under-18s. If you have questions about your diet, speak to a doctor, school nurse or dietitian.":"For most healthy adults, UK and many other health bodies give a reference intake of around 0.75 g of protein per kg of bodyweight per day. Needs differ with age, health and activity."}<br><br>This is general reference information, not personalised medical advice. Figures in this app are AI estimates and can be off. Meal descriptions you type are sent only to the AI provider configured by whoever runs this site.</div>
 <div class="card"><button class="btn s" onclick="csv()">Export meals as CSV</button><button class="btn s" onclick="sb.auth.signOut()">Sign out</button><button class="btn s" onclick="theme()">Toggle dark / light mode</button></div>`}
async function saveP(){const age=parseInt($("#ag").value),w=parseFloat($("#bw").value);if(!(age>0&&age<121)||!(w>0)){err="Enter a valid age and bodyweight.";return render()}err="";
 const {error}=await sb.from("profiles").upsert({user_id:session.user.id,age,weight:w,unit:$("#un").value,updated_at:new Date().toISOString()});
 if(error){err="Save failed: "+error.message;return render()}
 await load();view="home";render()}
function theme(){const r=document.documentElement,d=r.dataset.theme==="dark"||(!r.dataset.theme&&matchMedia("(prefers-color-scheme:dark)").matches);r.dataset.theme=d?"light":"dark"}
function csv(){const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},rows=[["date","time","meal","foods","estimated_protein_g"],...[...meals].sort((a,b)=>a.ts-b.ts).map(m=>[dk(m.ts),fmtT(m.ts),m.title,m.items.map(i=>i.name+" ("+i.portion+")").join("; "),R(m.total)])];
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.download="protein-log.csv";a.click()}
init();

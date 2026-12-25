/* Mirage Access core: utilities, defaults, GitHub access, state, preview, builders */

/* ================================================================
   Mirage Access: edits /content.json (and uploads to /assets/uploads)
   ================================================================ */
const $=s=>document.querySelector(s);
const FILE="content.json",UP="assets/uploads";
let S=null,ORIG="",SHA=null,TAB="dash",COMMITS=null;
let CFG={repo:"stickyfm-byte/mirage",branch:"main",token:""};

const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
function toast(m,bad){const t=$("#toast");t.textContent=m;t.className="toast show"+(bad?" bad":"");clearTimeout(toast.t);toast.t=setTimeout(()=>t.className="toast",bad?5500:2600)}
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const b64=s=>{let r="";(typeof s==="string"?new TextEncoder().encode(s):s).forEach(x=>r+=String.fromCharCode(x));return btoa(r)};
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,"")),c=>c.charCodeAt(0)));
const get=(o,p)=>p.split(".").reduce((x,k)=>x==null?x:x[k],o);
function set(o,p,v){const k=p.split(".");const l=k.pop();let x=o;k.forEach(a=>{if(typeof x[a]!=="object"||x[a]==null)x[a]={};x=x[a]});x[l]=v}
const ser=o=>JSON.stringify(o,null,2)+"\n";
const ago=d=>{const s=(Date.now()-new Date(d))/1000;if(s<60)return"just now";if(s<3600)return Math.floor(s/60)+" min ago";if(s<86400)return Math.floor(s/3600)+" h ago";if(s<2592000){const d=Math.floor(s/86400);return d+(d===1?" day ago":" days ago")};return new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})};

/* ---------------- defaults ---------------- */
const uid=()=>"q"+Math.random().toString(36).slice(2,10);
const CORE_DEFAULT=()=>[{key:"Minecraft Username",label:"Minecraft username",placeholder:"Your in-game name"},{key:"Email",label:"Email",placeholder:"you@example.com"},{key:"Discord",label:"Discord username",placeholder:"username"},{key:"Age",label:"Age",placeholder:"13 or older"}];
function normalise(c){
  c=c||{};
  c.site=Object.assign({serverIp:"mc.miragesmp.org",discordUrl:"https://discord.gg/mirageevents"},c.site);
  c.site.announcement=Object.assign({enabled:false,text:"",link:"",linkLabel:""},c.site.announcement);
  c.theme=Object.assign({preset:"default"},PRESETS.default,c.theme);delete c.theme.name;
  c.themeSchedule=Array.isArray(c.themeSchedule)?c.themeSchedule:[];
  c.events=Object.assign({title:"Events",text:"",items:[]},c.events);
  c.events.items=(Array.isArray(c.events.items)?c.events.items:[]).map(e=>Object.assign({id:"e"+Math.random().toString(36).slice(2,9),section:"future",startsAt:"",endsAt:"",cancelled:false,cancelNote:"",title:"",description:"",date:"",location:"",link:"",linkLabel:""},e));
  c.banners=(Array.isArray(c.banners)?c.banners:[]).map(b=>Object.assign({id:uid(),enabled:true,label:"",text:"",color:"#0b70a6",link:"",linkLabel:"",dismissible:true,start:"",end:""},b));
  if(!c.banners.length&&c.site.announcement.enabled&&c.site.announcement.text){c.banners.push({id:uid(),enabled:true,label:"",text:c.site.announcement.text,color:"#0b70a6",link:c.site.announcement.link||"",linkLabel:c.site.announcement.linkLabel||"",dismissible:false,start:"",end:""});c.site.announcement.enabled=false}
  c.messages=(Array.isArray(c.messages)?c.messages:[]).map(m=>Object.assign({id:uid(),enabled:true,title:"",text:"",icon:"",color:"#ffb92e",opacity:45,button:"",link:"",linkLabel:"",dismissible:true,show:"visit",lights:false,snow:false,start:"",end:""},m));
  c.hero=Object.assign({tag:"",titleLine1:"",titleLine2:"",text:"",buttonLabel:""},c.hero);
  c.sections=Object.assign({videosEyebrow:"",videosTitle:"",creatorsEyebrow:"",creatorsTitle:""},c.sections);
  c.videos=(c.videos||[]).map(v=>typeof v==="string"?{id:v,title:""}:Object.assign({id:v.id,title:v.title||""},v.hide?{hide:true}:{}));
  c.trailer=Object.assign({url:"",title:""},c.trailer);
  c.videoRail=Object.assign({speed:44},c.videoRail);
  c.creators=c.creators||[];
  c.status=Object.assign({homeTitle:"",pageTitle:"",pageText:"",items:[]},c.status);
  c.disclaimer=Object.assign({title:"",paragraphs:[]},c.disclaimer);
  c.eula=Object.assign({title:"",text:"",buttonLabel:"",url:""},c.eula);
  c.updates=Object.assign({title:"",text:"",items:[]},c.updates);
  c.footer=Object.assign({officialLinks:[],emails:[],copyright:""},c.footer);
  c.forms=Object.assign({title:"",text:"",rolesHeading:"",noticeTitle:"",noticeText:"",successTitle:"",successText:"",submitLabel:"Send application",privacyNote:"",minAge:13,roles:[]},c.forms);
  c.forms.core=Object.assign({legend:"About you",sub:"",fields:[]},c.forms.core);
  if(!c.forms.core.fields.length) c.forms.core.fields=CORE_DEFAULT();
  c.forms.roles=(c.forms.roles||[]).map(r=>Object.assign({name:"",blurb:"",minAge:0,open:true,note:"",closesOn:"",color:"#5865F2",legend:"Your application",sub:"",introTitle:"",introText:"",questions:[]},r));
  c.forms.roles.forEach(r=>{r.questions=(r.questions||[]).map(q=>Object.assign({id:uid(),label:"",type:"text",required:false,placeholder:"",help:"",width:"full",maxLength:200,options:[]},q));});
  c.site.showLabels=!!c.site.showLabels;
  c.support=Object.assign({eyebrow:"",title:"",text:"",cardEyebrow:"",cardTitle:"",cardText:"",securityTitle:"",securityNote:"",tipsTitle:"",tips:[],contactsTitle:"",discordLabel:"",buttonLabel:"",buttonUrl:""},c.support);
  c.legal=Object.assign({title:"",text:""},c.legal);
  if(typeof normaliseStudio==="function") normaliseStudio(c);
  return c;
}

/* ---------------- GitHub ---------------- */
async function gh(path,opt={}){
  const r=await fetch("https://api.github.com"+path,Object.assign({},opt,{headers:Object.assign({"Accept":"application/vnd.github+json","Authorization":"Bearer "+CFG.token,"X-GitHub-Api-Version":"2022-11-28"},opt.headers||{})}));
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){const e=new Error((j&&j.message)||("Error "+r.status));e.status=r.status;throw e}
  return j;
}
const R=p=>`/repos/${CFG.repo}/${p}`;
async function loadContent(){
  const repo=await gh("/repos/"+CFG.repo);
  if(!repo.permissions||!repo.permissions.push) throw new Error("no write");
  try{
    const f=await gh(R(`contents/${FILE}?ref=${encodeURIComponent(CFG.branch)}&t=${Date.now()}`));
    SHA=f.sha;return JSON.parse(unb64(f.content));
  }catch(e){
    if(e.status!==404) throw e;
    SHA=null;const r=await fetch("../"+FILE,{cache:"no-store"});return r.ok?r.json():{};
  }
}
/* ---------------- state ---------------- */
let pvTimer,PV_ROLE="";
function refreshState(){
  const dirty=ser(S)!==ORIG;
  const st=$("#state");st.textContent=dirty?"Unpublished changes":"Published";st.className="pill "+(dirty?"dirty":"clean");
  $("#publishBtn").disabled=!dirty;$("#discardBtn").disabled=!dirty;
  if(dirty){store.set("mirageDraft",ser(S));store.set("mirageDraftBase",SHA||"")}
  const c={videos:S.videos.length,creators:S.creators.length,updates:S.updates.items.length};
  Object.entries(c).forEach(([k,v])=>{const n=document.querySelector(`[data-tab="${k}"] .n`);if(n)n.textContent=v});
  clearTimeout(pvTimer);pvTimer=setTimeout(syncPreview,450);
  if(typeof onStateChange==="function") onStateChange(dirty);
}
window.addEventListener("beforeunload",e=>{if(S&&ser(S)!==ORIG){e.preventDefault();e.returnValue=""}});
const touch=()=>refreshState();

/* ---------------- preview ---------------- */
function syncPreview(){
  if($("#pv").hidden)return;
  store.set("mirage-preview",JSON.stringify(S));
  const f=$("#pvFrame"),page=$("#pvPage").value;
  f.src=page+(page.includes("?")?"&":"?")+"preview=1"+(page==="/forms/"&&PV_ROLE?"&role="+encodeURIComponent(PV_ROLE):"")+"&t="+Date.now();
}
$("#pvBtn").addEventListener("click",()=>{const p=$("#pv");p.hidden=!p.hidden;document.documentElement.style.setProperty("--pv",p.hidden?"0px":"minmax(380px,44vw)");$("#pvBtn").classList.toggle("on",!p.hidden);if(!p.hidden)syncPreview()});
$("#pvClose").addEventListener("click",()=>$("#pvBtn").click());
$("#pvReload").addEventListener("click",syncPreview);
$("#pvPage").addEventListener("change",()=>{PV_ROLE="";syncPreview()});
function previewRole(name){PV_ROLE=name;$("#pvPage").value="/forms/";if($("#pv").hidden)$("#pvBtn").click();else syncPreview()}
window.rr=()=>render(true);
$("#pvDevice").addEventListener("click",()=>{const b=$("#pvBody");b.classList.toggle("phone");$("#pvDevice").textContent=b.classList.contains("phone")?"Desktop":"Phone"});

/* ---------------- builders ---------------- */
function F(label,path,o={}){
  const v=get(S,path);const tag=o.area?"textarea":"input";
  return `<label class="f"><span>${esc(label)}</span><${tag} ${o.area?`rows="${o.rows||3}"`:`type="${o.type||"text"}" value="${esc(v)}"`} data-bind="${path}" ${o.ph?`placeholder="${esc(o.ph)}"`:""}>${o.area?esc(v)+"</textarea>":""}</label>`;
}
const SW=(label,path,sub)=>`<label class="sw"><input type="checkbox" data-bind="${path}" ${get(S,path)?"checked":""}><i></i><span>${esc(label)}${sub?` <small>${esc(sub)}</small>`:""}</span></label>`;
function bindAll(root){
  root.querySelectorAll("[data-bind]").forEach(n=>{
    const h=()=>{let v=n.type==="checkbox"?n.checked:n.value;if(n.type==="range"||n.type==="number")v=Number(v);set(S,n.dataset.bind,v);touch();if(n.dataset.after&&window[n.dataset.after])window[n.dataset.after]()};
    n.addEventListener(n.type==="checkbox"||n.tagName==="SELECT"?"change":"input",h);
  });
  root.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.goto)));
}
function listHTML(path,fn,label){
  return get(S,path).map((it,i)=>`<div class="item" data-list="${path}" data-i="${i}">
    <div class="item-head"><b>${esc(label)} ${i+1}</b><button class="ibtn" data-act="up" title="Move up" aria-label="Move up">↑</button><button class="ibtn" data-act="down" title="Move down" aria-label="Move down">↓</button><button class="ibtn x" data-act="del" title="Remove" aria-label="Remove">✕</button></div>
    ${fn(it,i,path+"."+i)}</div>`).join("");
}
function wireLists(root){
  root.querySelectorAll(".item[data-list] [data-act]").forEach(b=>b.addEventListener("click",async()=>{
    const it=b.closest(".item"),path=it.dataset.list,i=+it.dataset.i,arr=get(S,path);
    if(b.dataset.act==="del"){if(!await ask("Remove this item?","Remove",true))return;arr.splice(i,1)}
    if(b.dataset.act==="up"&&i>0)[arr[i-1],arr[i]]=[arr[i],arr[i-1]];
    if(b.dataset.act==="down"&&i<arr.length-1)[arr[i+1],arr[i]]=[arr[i],arr[i+1]];
    touch();render(true);
  }));
  root.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{
    if(!b.dataset.tpl||!Array.isArray(get(S,b.dataset.add)))return;
    get(S,b.dataset.add).push(JSON.parse(b.dataset.tpl));touch();render(true);
    const it=document.querySelectorAll("#panel .item");const l=it[it.length-1];if(l){l.scrollIntoView({block:"center"});const i=l.querySelector("input[type=text],textarea");i&&i.focus()}
  }));
}
const addBtn=(path,tpl,label)=>`<div class="addbar"><button class="btn" data-add="${path}" data-tpl='${esc(JSON.stringify(tpl))}'>＋ ${esc(label)}</button></div>`;
function ytId(s){
  s=String(s||"").trim();if(/^[\w-]{11}$/.test(s))return s;
  try{const u=new URL(s.startsWith("http")?s:"https://"+s);
    if(u.hostname.includes("youtu.be"))return u.pathname.slice(1).split("/")[0].slice(0,11)||null;
    if(u.searchParams.get("v"))return u.searchParams.get("v").slice(0,11);
    const m=u.pathname.match(/\/(?:shorts|embed|live|v)\/([\w-]{11})/);if(m)return m[1];
  }catch(e){}
  return null;
}


/* ---------------- icons & seasonal presets ---------------- */
const I={
dash:'<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
home:'<path d="M3 11l9-8 9 8M5 10v10h14V10"/>',
videos:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
creators:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-5-6"/>',
events:'<path d="M8 3v3M16 3v3M4 9h16"/><rect x="4" y="5" width="16" height="16" rx="2"/>',
updates:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1"/><circle cx="12" cy="12" r="3"/>',
forms:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8"/>',
support:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
legal:'<path d="M12 3v18M5 7h14M5 7l-3 8a3.5 3.5 0 0 0 6 0zM19 7l-3 8a3.5 3.5 0 0 0 6 0z"/>',
status:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
site:'<path d="M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>',
footer:'<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
alerts:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"/>',
theme:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z"/>',
media:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>'
};
const PRESETS={
 default:{name:"Default",from:"#061a2b",mid:"#0b2e4a",to:"#245f8b",angle:180,accent:"#65eaff",accent2:"#ffcf8a",fx:"none"},
 christmas:{name:"Christmas",from:"#0a1f14",mid:"#14402a",to:"#6a1620",angle:160,accent:"#ffd56b",accent2:"#ff6b6b",fx:"snow"},
 easter:{name:"Easter",from:"#2b2250",mid:"#6a4aa3",to:"#d98ab3",angle:160,accent:"#9cf2c9",accent2:"#ffe58a",fx:"petals"},
 halloween:{name:"Halloween",from:"#0b0612",mid:"#2a0f3d",to:"#7a2a0a",angle:170,accent:"#ff8a2b",accent2:"#b98cff",fx:"embers"}
};

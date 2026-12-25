/* Mirage Access studio core: data model, navigation, widgets, modals, undo, publishing pipeline */
const $$=s=>[...document.querySelectorAll(s)];
const del=(o,p)=>{const k=p.split(".");const l=k.pop();let x=o;for(const a of k){if(x==null)return;x=x[a]}if(x)delete x[l]};
const clone=o=>JSON.parse(JSON.stringify(o));
const sid=()=>"s"+Math.random().toString(36).slice(2,9);
const MS=()=>window.MirageStudio;
const fmtDate=d=>{if(!d)return"";const x=new Date(d);return isNaN(x)?String(d):x.toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})};
const stateOf=it=>MS().stateOf(it);
const STATE_LABEL={live:"Live",draft:"Draft",scheduled:"Scheduled",archived:"Archived",expired:"Expired"};
const chip=st=>`<span class="chip ${st}">${STATE_LABEL[st]||st}</span>`;

/* ---------------- data model ---------------- */
const BUILTIN_SECTIONS=[["hero","Hero","hero"],["event","Next event","event"],["videos","Videos","videos"],["join","Open roles","join"],["creators","Creators","creators"],["socials","Socials","socials"],["status","System status","status"],["info","Disclaimer & EULA","info"]];
const DEFAULT_NAV=()=>[["Home","/"],["About","/info/"],["Events","/events/"],["Forms","/forms/"],["Status","/status/"],["Updates","/updates/"],["Wiki","/wiki/"],["Support","/support/"],["Legal","/legal/"]].map(([label,url])=>({id:sid(),label,url,visible:true,newTab:false}));
const DEFAULT_FOOTER_LINKS=()=>[["Home","/"],["About","/info/"],["Events","/events/"],["Forms","/forms/"],["Status","/status/"],["Updates","/updates/"],["Wiki","/wiki/"],["Support","/support/"],["Legal & Policies","/legal/"]].map(([label,url])=>({label,url})).concat([{label:"Cookie settings",url:"/legal/#privacy",cookie:true}]);
const BUILTIN_PAGES=[["/","Home","home"],["/info/","About","info"],["/events/","Events","events"],["/forms/","Forms","forms"],["/status/","Status","status"],["/updates/","Updates","updates"],["/wiki/","Wiki","wiki"],["/support/","Support","support"],["/legal/","Legal","legal"]];
function normSection(s){
  s=Object.assign({id:sid(),type:"text",name:"",visible:true,props:{},style:{},anim:{},hide:[],hideOn:{},scroll:{}},s);
  ["props","style","anim","hideOn","scroll"].forEach(k=>{if(!s[k]||typeof s[k]!=="object")s[k]={}});if(!Array.isArray(s.hide))s.hide=[];return s;
}
function normItem(it,extra){return Object.assign({id:"i"+Math.random().toString(36).slice(2,9),status:"published",publishAt:"",unpublishAt:""},extra||{},it)}
function normaliseStudio(c){
  const d=c.design=c.design&&typeof c.design==="object"?c.design:{};
  ["type","layout","btn","card","nav","footer","fx","bg"].forEach(k=>{if(!d[k]||typeof d[k]!=="object")d[k]={}});
  c.animations=Object.assign({reduced:"respect",custom:[]},c.animations);if(!Array.isArray(c.animations.custom))c.animations.custom=[];
  c.presets=Object.assign({design:[],section:[]},c.presets);["design","section"].forEach(k=>{if(!Array.isArray(c.presets[k]))c.presets[k]=[]});
  ["backgrounds","components","media","generated"].forEach(k=>{if(!Array.isArray(c[k]))c[k]=[]});
  c.announcements=Object.assign({title:"Announcements",items:[]},c.announcements);
  c.announcements.items=(Array.isArray(c.announcements.items)?c.announcements.items:[]).map(i=>normItem(i,{title:"",body:"",date:"",tag:"",pinned:false,image:"",link:"",linkLabel:""}));
  c.updates.items=c.updates.items.map(i=>normItem(i,{image:"",link:"",linkLabel:""}));
  c.events.items=c.events.items.map(i=>normItem(i,{image:""}));
  c.creators=c.creators.map(x=>Object.assign({hide:false},x));
  c.navigation=Object.assign({brand:{line1:"Mirage",line2:"Productions"},cta:{show:true,label:"Discord ↗",url:""}},c.navigation);
  if(!Array.isArray(c.navigation.items)||!c.navigation.items.length)c.navigation.items=DEFAULT_NAV();
  c.navigation.items=c.navigation.items.map(i=>Object.assign({id:sid(),visible:true,newTab:false},i));
  if(!c.navigation.cta.url)c.navigation.cta.url=c.site.discordUrl;
  c.footer=Object.assign({tagline:"",showBrand:true,logo:"",align:"",columns:[]},c.footer);
  if(!Array.isArray(c.footer.links))c.footer.links=[]; /* empty = each page keeps its own built-in footer links */
  c.seo=Object.assign({siteName:"Mirage Productions",titleTemplate:"%s — Mirage Productions",description:"",image:"",twitterCard:"summary_large_image",canonicalBase:"https://miragesmp.org",sitemap:true,jsonLd:{name:"Mirage Productions",logo:"",sameAs:[]},pages:{}},c.seo);
  c.seo.jsonLd=Object.assign({name:"",logo:"",sameAs:[]},c.seo.jsonLd);if(!c.seo.pages||typeof c.seo.pages!=="object")c.seo.pages={};
  c.home=Object.assign({sections:[],bg:{type:"none"},updatedAt:""},c.home);
  if(!Array.isArray(c.home.sections)||!c.home.sections.length)c.home.sections=BUILTIN_SECTIONS.map(([ref,name])=>normSection({id:ref,type:"builtin",ref,name}));
  c.home.sections=c.home.sections.map(normSection);
  c.pages=(Array.isArray(c.pages)?c.pages:[]).map(p=>{p=Object.assign({id:sid(),title:"",slug:"",description:"",status:"draft",publishAt:"",unpublishAt:"",createdAt:"",updatedAt:"",nav:{show:false,label:""},seo:{},layout:{},sections:[]},p);p.nav=Object.assign({show:false,label:""},p.nav);p.seo=Object.assign({title:"",description:"",image:"",noindex:false,canonical:"",ogTitle:""},p.seo);p.layout=Object.assign({width:"",showNav:true,showFooter:true,bg:{type:"none"}},p.layout);p.sections=(p.sections||[]).map(normSection);return p});
}

/* ---------------- tabs ---------------- */
const NAV=[
 ["Overview",[["dash","Dashboard"]]],
 ["Design Studio",[["editor","Visual Editor"],["homebuilder","Homepage Builder"],["pages","Page Builder"],["components","Components"],["animations","Animations"],["styling","Global Styling"],["presets","Design Presets"]]],
 ["Content",[["videos","Videos"],["creators","Creators"],["events","Events"],["announce","Announcements"],["updates","Changelog"],["forms","Applications"],["support","Support"],["legal","Legal"]]],
 ["Website",[["nav","Navigation"],["footer","Footer"],["alerts","Banners"],["messages","Message"],["status","Server Status"],["seo","SEO"]]],
 ["Assets",[["media","Media Library"],["imgedit","Image Editor"],["bglib","Background Library"]]],
 ["Publishing",[["preview","Live Preview"],["schedule","Scheduled Publishing"],["history","Version History"],["backups","Backups"]]]
];
const WIDTH={editor:"full",homebuilder:"wide",pages:"wide",components:"wide",animations:"wide",styling:"wide",presets:"wide",media:"wide",bglib:"wide",imgedit:"wide",preview:"full",schedule:"wide",dash:"wide",history:"wide",backups:"wide",nav:"wide",seo:"wide",events:"wide",announce:"wide",updates:"wide"};
const TITLES={};NAV.forEach(g=>g[1].forEach(([k,l])=>TITLES[k]=l));
Object.assign(I,{
 editor:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
 homebuilder:'<path d="M3 11l9-8 9 8M5 10v10h14V10M9 20v-6h6v6"/>',
 pages:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',
 components:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>',
 animations:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
 styling:'<path d="M12 3a9 9 0 1 0 9 9c0-1.7-1.3-2.5-3-2.5h-1.5a2 2 0 0 1-1.4-3.4C15.7 5 14 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
 presets:'<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>',
 announce:'<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8"/>',
 messages:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 7 9-7"/>',
 nav:'<path d="M3 6h18M3 12h18M3 18h12"/>',seo:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
 imgedit:'<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',bglib:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15c4-5 8 3 18-3"/>',
 preview:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',schedule:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 backups:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'});
let SUBTAB={};
function drawNav(){
  const n=k=>({videos:S.videos.length,creators:S.creators.length,messages:S.messages.length,updates:S.updates.items.length,pages:S.pages.length,announce:S.announcements.items.length,events:S.events.items.length})[k];
  $("#nav").innerHTML=NAV.map(([g,items])=>`<div class="grp">${g}</div>`+items.map(([k,l])=>`<button class="nav ${k===TAB?"on":""}" data-tab="${k}"><svg viewBox="0 0 24 24">${I[k]||I.home}</svg>${l}${n(k)!=null?`<span class="n">${n(k)}</span>`:""}</button>`).join("")).join("");
  $("#nav").querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>go(b.dataset.tab)));
}
function go(t,opts){
  if(opts)Object.assign(SUBTAB,opts);
  if(TAB==="editor"&&t!=="editor"&&window.VE)VE.leave();
  TAB=t;render();window.scrollTo({top:0});if(t!=="dash")$("#nav .on")?.scrollIntoView({block:"nearest"});
  document.body.classList.remove("navopen");
}
function render(keep){
  const y=window.scrollY;drawNav();$("#title").textContent=TITLES[TAB]||"";
  const p=$("#panel");p.className="wrap"+(WIDTH[TAB]?" "+WIDTH[TAB]:"");
  window.STRUCT_HOOK=null;window.STRUCT_NAME=null;window.VE_changed=null;window.LIVE_HOOK=null;p.innerHTML=VIEWS[TAB]();bindAll(p);wireLists(p);wireWidgets(p);if(AFTER[TAB])AFTER[TAB](p);
  if(keep)window.scrollTo({top:y});refreshState();
}
const rerender=()=>render(true);
/* sub tab strip used inside views */
function subtabs(key,tabs,cur){return `<div class="seg">${tabs.map(([k,l])=>`<button class="segb ${k===cur?"on":""}" data-subtab="${key}:${k}">${l}</button>`).join("")}</div>`}
function wireSubtabs(p){p.querySelectorAll("[data-subtab]").forEach(b=>b.addEventListener("click",()=>{const[k,v]=b.dataset.subtab.split(":");SUBTAB[k]=v;render()}))}
const sub=(k,d)=>SUBTAB[k]||d;

/* ---------------- binding (extended) ---------------- */
function bindAll(root){
  root.querySelectorAll("[data-bind]").forEach(n=>{
    if(n._b)return;n._b=1;
    const h=()=>{
      const kind=n.dataset.kind;let v;
      if(n.type==="checkbox")v=n.checked;
      else if(kind==="dt")v=fromLocal(n.value);
      else if(kind==="numopt")v=n.value===""?undefined:Number(n.value);
      else if(kind==="lines")v=n.value.split("\n").map(x=>x.trim()).filter(Boolean);
      else if(n.type==="range"||n.type==="number")v=Number(n.value);
      else v=n.value;
      if(v===undefined)del(S,n.dataset.bind);else set(S,n.dataset.bind,v);
      if(n.dataset.out){const o=root.querySelector(n.dataset.out);if(o)o.textContent=n.value}
      touch();if(n.dataset.after&&window[n.dataset.after])window[n.dataset.after](n);
    };
    n.addEventListener(n.type==="checkbox"||n.tagName==="SELECT"?"change":"input",h);
  });
  root.querySelectorAll("[data-goto]").forEach(b=>{if(!b._g){b._g=1;b.addEventListener("click",()=>go(b.dataset.goto,b.dataset.sub?{[b.dataset.sub.split(":")[0]]:b.dataset.sub.split(":")[1]}:null))}});
}

/* ---------------- field builder (schema driven) ---------------- */
function FD(sp,base){
  const path=base?base+"."+sp.k:sp.k;let v=get(S,path);if(v===undefined)v=sp.def;
  const lab=sp.l?`<span>${esc(sp.l)}${sp.help?` <em class="fh">${esc(sp.help)}</em>`:""}</span>`:"";
  const attr=`data-bind="${esc(path)}"${sp.after?` data-after="${sp.after}"`:""}`;
  const t=sp.t||"text";
  if(t==="text"||t==="url")return `<label class="f">${lab}<input type="${t==="url"?"url":"text"}" ${attr} value="${esc(v)}" ${sp.ph?`placeholder="${esc(sp.ph)}"`:""}></label>`;
  if(t==="area")return `<label class="f">${lab}<textarea ${attr} rows="${sp.rows||3}" ${sp.ph?`placeholder="${esc(sp.ph)}"`:""}>${esc(v)}</textarea></label>`;
  if(t==="lines")return `<label class="f">${lab}<textarea ${attr} data-kind="lines" rows="${sp.rows||4}">${esc((v||[]).join("\n"))}</textarea></label>`;
  if(t==="num")return `<label class="f">${lab}<input type="number" ${attr} value="${esc(v)}" ${sp.min!=null?`min="${sp.min}"`:""} ${sp.max!=null?`max="${sp.max}"`:""} ${sp.step?`step="${sp.step}"`:""}></label>`;
  if(t==="numopt")return `<label class="f">${lab}<input type="number" data-kind="numopt" ${attr} value="${v==null?"":esc(v)}" placeholder="${sp.ph||"Default"}" ${sp.min!=null?`min="${sp.min}"`:""} ${sp.max!=null?`max="${sp.max}"`:""}></label>`;
  if(t==="range"){const cur=v==null?(sp.def??sp.min??0):v;return `<label class="f rng">${sp.l?`<span>${esc(sp.l)}: <b>${esc(cur)}</b>${sp.unit||""}</span>`:""}<input type="range" ${attr} value="${esc(cur)}" min="${sp.min??0}" max="${sp.max??100}" step="${sp.step||1}" oninput="this.previousElementSibling&&this.previousElementSibling.querySelector('b')&&(this.previousElementSibling.querySelector('b').textContent=this.value)"></label>`}
  if(t==="select")return `<label class="f">${lab}<select ${attr}>${sp.opts.map(o=>{const[val,name]=Array.isArray(o)?o:[o,o];return `<option value="${esc(val)}" ${String(v??"")===String(val)?"selected":""}>${esc(name)}</option>`}).join("")}</select></label>`;
  if(t==="toggle")return `<div class="f">${SW(sp.l,path,sp.sub).replace("<input ",`<input ${sp.after?`data-after="${sp.after}" `:""}`)}</div>`;
  if(t==="color")return `<label class="f">${lab}<input type="color" ${attr} value="${esc(v||sp.def||"#65eaff")}"></label>`;
  if(t==="date")return `<label class="f">${lab}<input type="date" ${attr} value="${esc(v||"")}"></label>`;
  if(t==="dt")return `<label class="f">${lab}<input type="datetime-local" data-kind="dt" ${attr} value="${toLocal(v)}"></label>`;
  return `<div class="f" data-w="${t}" data-path="${esc(path)}" data-spec="${esc(JSON.stringify(sp))}">${sp.l&&t!=="list"?lab:""}</div>`;
}
const FDS=(specs,base)=>specs.map(s=>FD(s,base)).join("");
function grid2(html){return `<div class="grid2">${html}</div>`}

/* ---------------- widgets ---------------- */
const WIDGETS={};
function wireWidgets(root){root.querySelectorAll("[data-w]").forEach(el=>{if(el._m)return;el._m=1;const f=WIDGETS[el.dataset.w];if(f){el._sp=JSON.parse(el.dataset.spec||"{}");f(el,el.dataset.path,el._sp)}})}
function remount(el){el._m=0;el.innerHTML="";wireWidgets(el.parentNode||el)}
function changed(el,sp){touch();const a=sp&&sp.after||el.dataset.after;if(a&&window[a])window[a]();if(window.VE_changed)VE_changed()}
const val=(p,d)=>{const v=get(S,p);return v===undefined?d:v};

/* modal */
function modal(o){
  const back=document.createElement("div");back.className="mback";
  back.innerHTML=`<div class="modal ${o.wide?"wide":""} ${o.cls||""}" role="dialog" aria-modal="true" aria-label="${esc(o.title||"")}"><div class="mhead"><h2>${esc(o.title||"")}</h2><button class="ibtn" data-x aria-label="Close">✕</button></div><div class="mbody"></div>${o.buttons?`<div class="mfoot"></div>`:""}</div>`;
  document.body.appendChild(back);const body=back.querySelector(".mbody");
  if(o.html)body.innerHTML=o.html;if(o.node)body.appendChild(o.node);
  const api={el:back,body,close(){back.remove();document.removeEventListener("keydown",esk);o.onClose&&o.onClose()}};
  const esk=e=>{if(e.key==="Escape"&&back===[...document.querySelectorAll(".mback")].pop())api.close()};document.addEventListener("keydown",esk);
  back.addEventListener("mousedown",e=>{if(e.target===back)api.close()});back.querySelector("[data-x]").onclick=api.close;
  if(o.buttons){const f=back.querySelector(".mfoot");o.buttons.forEach(b=>{const x=document.createElement("button");x.className="btn "+(b.cls||"");x.textContent=b.label;x.onclick=()=>b.fn(api);f.appendChild(x)})}
  bindAll(body);wireWidgets(body);o.onMount&&o.onMount(api);
  const first=body.querySelector("input,textarea,select");if(first&&!o.noFocus)first.focus();
  return api;
}
function ask(msg,okLabel,danger){return new Promise(res=>{const m=modal({title:"Please confirm",html:`<p class="hint" style="margin:0">${esc(msg)}</p>`,buttons:[{label:"Cancel",fn:a=>a.close()},{label:okLabel||"Confirm",cls:danger?"danger":"primary",fn:a=>{res(true);a.close()}}],onClose:()=>res(false),noFocus:true})})}
// Asks for a short text in the editor's own window. Resolves to null when cancelled.
function askText(title,value){return new Promise(res=>{
  const ok=a=>{res(a.body.querySelector("input").value);a.close()};
  modal({title,html:`<label class="f"><span>${esc(title)}</span><input type="text" value="${esc(value||"")}"></label>`,buttons:[{label:"Cancel",fn:a=>a.close()},{label:"OK",cls:"primary",fn:ok}],onClose:()=>res(null),
    onMount:a=>{const i=a.body.querySelector("input");i.select();i.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();ok(a)}})}});
})}

/* ---------------- media helpers ---------------- */
const MEDIA={list:null,loading:null};
const KIND_EXT={image:/\.(png|jpe?g|webp|gif|svg|avif)$/i,video:/\.(mp4|webm|mov)$/i,file:/\.(pdf|zip|mcpack|mcaddon|mcworld|mctemplate|txt|json|md|jar|7z)$/i};
const kindOf=n=>KIND_EXT.image.test(n)?"image":KIND_EXT.video.test(n)?"video":KIND_EXT.file.test(n)?"file":null;
async function mediaList(force){
  if(MEDIA.list&&!force)return MEDIA.list;
  if(CFG.offline&&!MEDIA.list){MEDIA.list=[];return MEDIA.list}
  try{
    const r=await gh(R(`contents/${UP}?ref=${encodeURIComponent(CFG.branch)}&t=${Date.now()}`));
    MEDIA.list=r.filter(f=>f.type==="file"&&kindOf(f.name)).map(f=>({name:f.name,path:f.path,sha:f.sha,size:f.size,kind:kindOf(f.name)}));
  }catch(e){if(e.status===404)MEDIA.list=[];else throw e}
  return MEDIA.list;
}
const metaOf=path=>S.media.find(m=>m.path===path)||null;
function setMeta(path,patch){let m=metaOf(path);if(!m){m={path,alt:"",tags:[],folder:"",uploadedAt:""};S.media.push(m)}Object.assign(m,patch);touch();return m}
const mediaUrl=p=>/^(https?:|data:|blob:)/.test(p||"")?p:"../"+String(p||"").replace(/^\//,"");
async function toB64(blob){const buf=new Uint8Array(await blob.arrayBuffer());let bin="";for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return btoa(bin)}
async function uploadAsset(file,opt={}){
  const k=kindOf(file.name||opt.name||"x.png")||(file.type.startsWith("image/")?"image":null);
  if(!k)throw new Error((file.name||"file")+" isn't a supported type");
  const max=k==="image"?8:25;if(file.size>max*1048576)throw new Error(file.name+" is over "+max+" MB");
  if(CFG.offline)throw new Error("Uploads need a GitHub token. Sign in with your token to upload.");
  const nm=opt.name||file.name||"image.png",dot=nm.lastIndexOf(".");const ext=(dot>0?nm.slice(dot):".png").toLowerCase().replace(/[^.\w]/g,"");
  const slug=(dot>0?nm.slice(0,dot):nm).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"file";
  const path=`${UP}/${slug}-${Date.now().toString(36)}${ext}`;
  const res=await gh(R(`contents/${path}`),{method:"PUT",body:JSON.stringify({message:"Upload "+k+" via Mirage Access",content:await toB64(file),branch:CFG.branch})});
  const m=setMeta(path,{uploadedAt:new Date().toISOString(),size:file.size,kind:k,alt:opt.alt||"",folder:opt.folder||""});
  if(MEDIA.list)MEDIA.list.unshift({name:path.split("/").pop(),path,sha:res.content.sha,size:file.size,kind:k});
  return path;
}
function usageOf(path){
  const hits=[];const walk=(o,trail)=>{if(o==null)return;if(typeof o==="string"){if(o===path||o.endsWith("/"+path))hits.push(trail)}else if(Array.isArray(o))o.forEach((x,i)=>walk(x,trail+"."+i));else if(typeof o==="object")Object.keys(o).forEach(k=>{if(k!=="media"&&k!=="generated")walk(o[k],trail?trail+"."+k:k)})};
  walk(S,"");return hits;
}
/* media picker modal */
function pickMedia(cb,opt={}){
  const kind=opt.kind||"image";let q="";
  const m=modal({title:"Choose from the media library",wide:true,html:`<div class="row" style="margin-bottom:14px"><input type="text" id="mpq" placeholder="Search files…"><label class="btn primary" style="cursor:pointer">Upload<input type="file" id="mpu" hidden multiple accept="${kind==="image"?"image/*":kind==="video"?"video/*":"*"}"></label></div><div class="mgrid mpick" id="mpg"><p class="hint">Loading…</p></div>`,
  onMount:async api=>{
    const g=api.body.querySelector("#mpg");
    const draw=async()=>{try{const l=(await mediaList()).filter(f=>(kind==="any"||f.kind===kind)&&f.name.toLowerCase().includes(q));
      g.innerHTML=l.length?l.map(f=>`<button class="mc pick" data-p="${esc(f.path)}"><div class="im">${f.kind==="image"?`<img src="${esc(mediaUrl(f.path))}" alt="" loading="lazy">`:`<span class="ftype">${f.kind==="video"?"▶":"📄"}</span>`}</div><div class="cap">${esc(f.name)}</div></button>`).join(""):`<div class="empty" style="grid-column:1/-1">${CFG.offline?"Media library needs a GitHub token. You can still paste a path or link into the field.":"Nothing here yet. Upload something."}</div>`;
      g.querySelectorAll(".pick").forEach(b=>b.onclick=()=>{api.close();cb(b.dataset.p)})}catch(e){g.innerHTML=`<p class="hint">Couldn't load the library: ${esc(e.message)}</p>`}};
    api.body.querySelector("#mpq").oninput=e=>{q=e.target.value.toLowerCase();draw()};
    api.body.querySelector("#mpu").onchange=async e=>{for(const f of e.target.files){try{toast("Uploading "+f.name+"…");const p=await uploadAsset(f);api.close();cb(p);return}catch(x){toast(x.message,true)}}};
    draw();
  }});
}

/* ---------------- undo / redo ---------------- */
const HIST={stack:[],i:-1,t:0,skip:false};
function snapNow(){const j=ser(S);if(j===HIST.stack[HIST.i])return;HIST.stack.splice(HIST.i+1);HIST.stack.push(j);if(HIST.stack.length>80)HIST.stack.shift();HIST.i=HIST.stack.length-1;undoState()}
function onStateChange(){if(window.LIVE_HOOK)LIVE_HOOK();if(HIST.skip)return;clearTimeout(HIST.t);HIST.t=setTimeout(snapNow,380)}
function undoState(){const u=$("#undoBtn"),r=$("#redoBtn");if(u)u.disabled=HIST.i<=0;if(r)r.disabled=HIST.i>=HIST.stack.length-1}
function stepHist(d){clearTimeout(HIST.t);snapNow();const j=HIST.i+d;if(j<0||j>=HIST.stack.length)return;HIST.i=j;HIST.skip=true;S=normalise(JSON.parse(HIST.stack[j]));HIST.skip=false;undoState();if(window.VE&&TAB==="editor")VE.afterRestore();else render(true);refreshState();toast(d<0?"Undone":"Redone")}

/* ---------------- command palette ---------------- */
function palette(){
  const items=[];NAV.forEach(([g,l])=>l.forEach(([k,n])=>items.push({n:"Go to "+n,g,fn:()=>go(k)})));
  items.push({n:"New page",g:"Create",fn:()=>{go("pages");setTimeout(()=>window.newPageWizard&&newPageWizard(),50)}},{n:"New section on the homepage",g:"Create",fn:()=>openAddSection("home")},{n:"New announcement",g:"Create",fn:()=>{go("announce");setTimeout(()=>COLL.announce&&COLL.announce.add(),50)}},{n:"New event",g:"Create",fn:()=>{go("events");setTimeout(()=>COLL.events&&COLL.events.add(),50)}},{n:"New changelog entry",g:"Create",fn:()=>{go("updates");setTimeout(()=>COLL.updates&&COLL.updates.add(),50)}},{n:"Publish changes",g:"Action",fn:()=>!$("#publishBtn").disabled&&publish()});
  const m=modal({title:"Quick actions",cls:"pal",html:`<input type="text" id="palq" placeholder="Type to search pages and actions…"><div id="pall" class="pall"></div>`,noFocus:true,onMount:api=>{
    const q=api.body.querySelector("#palq"),l=api.body.querySelector("#pall");let sel=0,cur=items;
    const draw=()=>{cur=items.filter(i=>i.n.toLowerCase().includes(q.value.toLowerCase())).slice(0,12);sel=Math.min(sel,cur.length-1);l.innerHTML=cur.map((i,k)=>`<button class="${k===sel?"on":""}" data-k="${k}"><span>${esc(i.n)}</span><small>${i.g}</small></button>`).join("")||`<p class="hint" style="padding:12px">No matches</p>`;l.querySelectorAll("button").forEach(b=>b.onclick=()=>{api.close();cur[+b.dataset.k].fn()})};
    q.oninput=()=>{sel=0;draw()};q.onkeydown=e=>{if(e.key==="ArrowDown"){sel=Math.min(cur.length-1,sel+1);draw();e.preventDefault()}if(e.key==="ArrowUp"){sel=Math.max(0,sel-1);draw();e.preventDefault()}if(e.key==="Enter"&&cur[sel]){api.close();cur[sel].fn()}};draw();q.focus();
  }});
}

/* ---------------- zip (store only) ---------------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c}return t})();
const crc32=b=>{let c=~0;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return~c>>>0};
function makeZip(files){
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  const d=new Date(),dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate()),tm=(d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1);
  Object.entries(files).forEach(([name,data])=>{
    const nb=enc.encode(name),b=typeof data==="string"?enc.encode(data):data,crc=crc32(b);
    const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(10,tm,true);lh.setUint16(12,dt,true);lh.setUint32(14,crc,true);lh.setUint32(18,b.length,true);lh.setUint32(22,b.length,true);lh.setUint16(26,nb.length,true);
    parts.push(lh.buffer,nb,b);
    const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(12,tm,true);ch.setUint16(14,dt,true);ch.setUint32(16,crc,true);ch.setUint32(20,b.length,true);ch.setUint32(24,b.length,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
    cd.push(ch.buffer,nb);off+=30+nb.length+b.length;
  });
  const cdSize=cd.reduce((n,x)=>n+x.byteLength,0),end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,Object.keys(files).length,true);end.setUint16(10,Object.keys(files).length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cd,end.buffer],{type:"application/zip"});
}
function download(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}

/* ---------------- pages: validation, shells, sitemap ---------------- */
const RESERVED=new Set(["admin","assets","forms","info","events","status","support","wiki","legal","updates","p","preview","card","cloudflare-worker","test","404","index","sitemap","robots","content","app","styles","cname","readme","editor"]);
const slugOk=s=>/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(s)&&!RESERVED.has(s.split("/")[0]);
const slugify=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
const pageLiveUrl=p=>"/"+p.slug+"/";
function validatePages(){
  const errors=[],seen={};
  S.pages.forEach(p=>{
    const n=p.title||"Untitled page";
    if(!p.title.trim())errors.push({id:p.id,msg:"A page has no title."});
    if(!p.slug)errors.push({id:p.id,msg:`"${n}" needs a URL.`});
    else if(!slugOk(p.slug))errors.push({id:p.id,msg:`"${n}": the URL "${p.slug}" isn't allowed. Use lowercase letters, numbers and hyphens (not ${[...RESERVED].slice(0,6).join(", ")}…).`});
    else if(seen[p.slug])errors.push({id:p.id,msg:`"${n}" uses the same URL as another page.`});
    seen[p.slug]=1;
  });
  return errors;
}
const attr=s=>esc(String(s||"").replace(/\s+/g," ").trim());
function pageShell(tpl,p){
  const base=(S.seo.canonicalBase||"https://miragesmp.org").replace(/\/$/,"");
  const t=p.seo.title||p.title,title=p.seo.title&&p.seo.title.includes("|")?t:(S.seo.titleTemplate||"%s").replace("%s",t);
  const desc=p.seo.description||p.description||S.seo.description||"";
  const img=p.seo.image||S.seo.image||S.seo.card||"assets/og-image.jpg",imgU=/^https?:/.test(img)?img:base+"/"+img.replace(/^\//,"");
  const robots=(p.seo.noindex||stateOf(p)!=="live")?'<meta name="robots" content="noindex, nofollow">':"";
  return tpl.replace(/{{TITLE}}/g,attr(title)).replace(/{{DESC}}/g,attr(desc)).replace(/{{CANON}}/g,attr(p.seo.canonical||base+pageLiveUrl(p))).replace(/{{OG_IMAGE}}/g,attr(imgU)).replace("{{ROBOTS}}",robots).replace("{{PAGE_ID}}",attr(p.id));
}
function sitemapBlock(){
  if(S.seo.sitemap===false)return"";
  const base=(S.seo.canonicalBase||"https://miragesmp.org").replace(/\/$/,"");
  return S.pages.filter(p=>stateOf(p)==="live"&&!p.seo.noindex&&p.slug).map(p=>`  <url><loc>${esc(base+pageLiveUrl(p))}</loc><lastmod>${(p.updatedAt||new Date().toISOString()).slice(0,10)}</lastmod><priority>0.6</priority></url>`).join("\n");
}
const SM_A="<!-- mirage-studio:start -->",SM_B="<!-- mirage-studio:end -->";
function patchSitemap(xml){
  const blk=sitemapBlock(),inner=`${SM_A}\n${blk}${blk?"\n":""}  ${SM_B}`;
  if(xml.includes(SM_A))return xml.replace(new RegExp(SM_A+"[\\s\\S]*?"+SM_B),inner);
  return xml.replace("</urlset>",`  ${inner}\n</urlset>`);
}
function syncPageNav(p){
  const items=S.navigation.items,i=items.findIndex(x=>x.pageId===p.id);
  if(p.nav.show){const label=p.nav.label||p.title;if(i<0)items.push({id:sid(),label,url:"",pageId:p.id,visible:true,newTab:false});else items[i].label=label}
  else if(i>=0)items.splice(i,1);
}

/* ---------------- link card: the picture Discord and others show for a link ----------------
   They read the saved HTML and never run scripts, so the picture is drawn from the theme here and written into each page. */
const CARD_PAGES=["index.html","info/index.html","events/index.html","forms/index.html","updates/index.html","updates.html","status/index.html","status.html","support/index.html","wiki/index.html","legal/index.html","legal.html"];
async function drawCard(){
  store.set("mirage-preview",JSON.stringify(S));
  const fr=document.createElement("iframe");
  fr.style.cssText="position:fixed;left:-3000px;top:0;width:1200px;height:630px;border:0";fr.setAttribute("aria-hidden","true");fr.tabIndex=-1;
  fr.src="/card/?preview=1&t="+Date.now();
  const late=new Promise((_,no)=>setTimeout(()=>no(new Error("The link card took too long")),15000));
  try{
    const loaded=new Promise(ok=>fr.addEventListener("load",ok));
    document.body.append(fr);
    return await Promise.race([late,loaded.then(async()=>{
      const card=await(fr.contentWindow.mirageCard||Promise.reject(new Error("The card page is missing")));
      return{file:card.file,colour:card.colour,bytes:new Uint8Array(await card.blob.arrayBuffer())};   // read it before the frame goes away
    })]);
  }finally{fr.remove()}
}
function patchHead(html,image,colour){
  return html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*/g,(m,a)=>a+attr(image)).replace(/(<meta name="theme-color" content=")[^"]*/,(m,a)=>a+attr(colour));
}
// The newest saved copy: GitHub when signed in, otherwise the live site.
async function readSaved(path){
  if(CFG.offline){const r=await fetch("/"+path,{cache:"no-store"});if(!r.ok)throw new Error(path+" couldn't be read");return r.text()}
  const f=await gh(R(`contents/${path}?ref=${encodeURIComponent(CFG.branch)}`));
  return new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g,"")),c=>c.charCodeAt(0)));
}
async function cardFiles(){
  const card=await drawCard(),own=S.seo.image,base=(S.seo.canonicalBase||"https://miragesmp.org").replace(/\/$/,"");
  const image=own?(/^https?:/.test(own)?own:base+"/"+own.replace(/^\//,"")):base+"/"+card.file;
  if(S.seo.card===card.file&&S.seo.cardLive===image)return{};      // nothing changed since last time
  const files={};
  await Promise.all(CARD_PAGES.map(async p=>{
    try{const old=await readSaved(p),next=patchHead(old,image,card.colour);if(next!==old)files[p]=next}
    catch(e){if(e.status!==404)throw e}
  }));
  files[card.file]=card.bytes;
  S.seo.card=card.file;S.seo.cardLive=image;
  return files;
}

/* ---------------- publish pipeline ---------------- */
async function loadTemplate(){const r=await fetch("../assets/page-template.html",{cache:"no-store"});if(!r.ok)throw new Error("Couldn't load the page template");return r.text()}
async function buildFiles(){
  const needs=S.pages.some(p=>p.status==="published");
  const old=(()=>{try{return JSON.parse(ORIG).generated||[]}catch(e){return[]}})();
  const files={},gen=[];
  if(needs||old.length){
    const tpl=await loadTemplate();
    S.pages.forEach(p=>{if(p.status==="published"){const path=p.slug+"/index.html";files[path]=pageShell(tpl,p).replace(/(name="theme-color" content=")[^"]*/,(m,a)=>a+attr(S.theme.accent));gen.push(path)}});
  }
  S.generated=gen;
  try{Object.assign(files,await cardFiles())}catch(e){console.error(e);toast("The link card couldn't be updated this time. Everything else is being published.",true)}
  const deletes=old.filter(x=>!gen.includes(x));
  // sitemap
  let sm=null;
  try{const r=await fetch("../sitemap.xml",{cache:"no-store"});if(r.ok)sm=await r.text()}catch(e){}
  if(sm!==null){const next=patchSitemap(sm);if(next!==sm)files["sitemap.xml"]=next}
  files["content.json"]=ser(S);
  return{files,deletes};
}
async function commitFiles(files,deletes,message){
  const br=encodeURIComponent(CFG.branch);
  const ref=await gh(R(`git/ref/heads/${br}`));const head=ref.object.sha;
  const cm=await gh(R(`git/commits/${head}`));
  const tree=[];
  for(const[path,content]of Object.entries(files)){
    const b=await gh(R("git/blobs"),{method:"POST",body:JSON.stringify({content:b64(content),encoding:"base64"})});
    tree.push({path,mode:"100644",type:"blob",sha:b.sha});
  }
  deletes.forEach(path=>tree.push({path,mode:"100644",type:"blob",sha:null}));
  const nt=await gh(R("git/trees"),{method:"POST",body:JSON.stringify({base_tree:cm.tree.sha,tree})});
  const nc=await gh(R("git/commits"),{method:"POST",body:JSON.stringify({message,tree:nt.sha,parents:[head]})});
  await gh(R(`git/refs/heads/${br}`),{method:"PATCH",body:JSON.stringify({sha:nc.sha})});
  return tree.find(t=>t.path==="content.json").sha;
}
function pageSummary(){const c=S.pages.filter(p=>p.status==="published").length;return c?` (${c} custom page${c>1?"s":""})`:""}
async function publish(){
  const v=validateForms();
  if(v.errors.length){SUBTAB.apps="roles";APP.sub="roles";APP.role=Math.max(0,v.errors[0].role||0);go("forms");toast("Fix the highlighted application problems first.",true);return}
  const pe=validatePages();
  if(pe.length){SUBTAB.pg=pe[0].id;go("pages");toast(pe[0].msg,true);return}
  const btn=$("#publishBtn");btn.disabled=true;btn.textContent="Publishing…";
  S.pages.forEach(p=>{p.sections.forEach(normSection)});
  const cardWas={card:S.seo.card,cardLive:S.seo.cardLive};          // put back if the pages don't get saved
  try{
    if(CFG.offline){
      const{files,deletes}=await buildFiles();
      const z={};Object.entries(files).forEach(([k,x])=>z[k]=x);
      z["_DELETE-THESE-FILES.txt"]=deletes.length?deletes.join("\n"):"Nothing to delete.";
      download(makeZip(z),"mirage-publish.zip");ORIG=ser(S);store.del("mirageDraft");
      toast("Downloaded mirage-publish.zip. Unzip it into your repo and commit.");
    }else{
      // conflict check: has content.json changed on GitHub since we loaded it?
      if(SHA){try{const cur=await gh(R(`contents/${FILE}?ref=${encodeURIComponent(CFG.branch)}`));if(cur.sha!==SHA){const e=new Error("conflict");e.status=409;throw e}}catch(e){if(e.status===409)throw e}}
      const prevGen=(()=>{try{return JSON.parse(ORIG).generated||[]}catch(e){return[]}})();
      const{files,deletes}=await buildFiles();
      let newSha;
      try{newSha=await commitFiles(files,deletes,"Update site via Mirage Access"+pageSummary())}
      catch(e){
        if(!(e.status===404||e.status===403||e.status===422)||e.message==="conflict")throw e;
        // fallback to the original single-file commit
        S.generated=prevGen;Object.assign(S.seo,cardWas);const body={message:"Update site content via Mirage Access",content:b64(ser(S)),branch:CFG.branch};if(SHA)body.sha=SHA;
        const res=await gh(R(`contents/${FILE}`),{method:"PUT",body:JSON.stringify(body)});newSha=res.content.sha;
        toast("Published content only: this token can't write multiple files, so new page URLs weren't generated.",true);
      }
      SHA=newSha;ORIG=ser(S);store.del("mirageDraft");COMMITS=null;
      toast("Published. The live site updates in about a minute.");
    }
    if(["dash","history","schedule"].includes(TAB))render(true);
  }catch(e){
    Object.assign(S.seo,cardWas);
    if(e.status===409||e.status===422||e.message==="conflict")toast("Someone else changed the content. Download a backup from Backups, sign in again and re-apply.",true);
    else if(e.status===401||e.status===403)toast("Not allowed to publish.",true);
    else toast("Publish failed: "+e.message,true);
  }
  btn.textContent=CFG.offline?"Download update":"Publish changes";refreshState();
}

/* ---------------- device frames: render at a true logical width, scaled to fit ---------------- */
const DEV_W={desktop:1280,tablet:820,phone:390};
function fitDevice(stage,dev,wrap){
  /* stage: scrolling container; wrap: element holding the iframe */
  const fr=wrap.querySelector("iframe"),logical=DEV_W[dev]||1280,avail=Math.max(280,stage.clientWidth-32),sc=Math.min(1,avail/logical);
  const h=Math.max(400,stage.clientHeight-32);
  wrap.dataset.d=dev;wrap.style.width=Math.round(logical*sc)+"px";wrap.style.height=h+"px";
  fr.style.width=logical+"px";fr.style.height=Math.round(h/sc)+"px";fr.style.transform=`scale(${sc})`;fr.style.transformOrigin="0 0";
}

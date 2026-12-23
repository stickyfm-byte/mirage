/* Content: collection manager (events, announcements, changelog), navigation, footer, server status, SEO */
const COLLS={},COLL={};
const EVSEC=[["current","Current"],["future","Future"],["previous","Previous"]];
// Same rule as eventSection() in /app.js: a start time decides where the event shows.
const evSec=e=>{const s=Date.parse(e.startsAt),f=Date.parse(e.endsAt),n=Date.now();return isNaN(s)?e.section:n<s?"future":n<(f>s?f:s+3*36e5)?"current":"previous"};
const STATUS_OPTS=[["published","Published"],["draft","Draft: hidden"],["archived","Archived: hidden"]];
const SCHED_F=base=>grid2(FD({k:"publishAt",t:"dt",l:"Go live at (optional)"},base)+FD({k:"unpublishAt",t:"dt",l:"Hide after (optional)"},base));
const COLL_CFG={
  events:{key:"events",path:"events.items",label:"event",plural:"Events",page:"/events/",sort:true,
    head:()=>grid2(FD({k:"title",l:"Page heading"},"events")+FD({k:"text",l:"Page intro"},"events")),
    tpl:()=>normItem({section:"future",startsAt:"",endsAt:"",cancelled:false,cancelNote:"",title:"New event",description:"",date:"",location:"",link:"",linkLabel:"",image:""}),
    meta:e=>[e.cancelled&&"Cancelled",(EVSEC.find(x=>x[0]===evSec(e))||[])[1],e.startsAt?fmtDate(e.startsAt):e.date].filter(Boolean).join(" · "),
    filters:`<select data-cf="sec"><option value="all">All sections</option>${EVSEC.map(([k,n])=>`<option value="${k}">${n}</option>`).join("")}</select>`,
    pass:(e,st)=>st.sec==="all"||evSec(e)===st.sec,
    fields:b=>`<p class="hint">Set a start time and the event moves from Future to Current to Previous by itself, with a countdown on the homepage. Without a finish time it counts as running for three hours.</p>`+grid2(FD({k:"title",l:"Event title"},b)+FD({k:"location",l:"Where"},b)+FD({k:"startsAt",t:"dt",l:"Starts (your local time)"},b)+FD({k:"endsAt",t:"dt",l:"Finishes (optional)"},b)+FD({k:"section",t:"select",l:"Shows under (only if no start time)",opts:EVSEC.map(([k,n])=>[k,n+" events"])},b)+FD({k:"date",l:"Date wording (only if no start time)",ph:"Sat 14 Dec, 8pm GMT"},b)+FD({k:"link",t:"url",l:"Link (optional)"},b)+FD({k:"linkLabel",l:"Button label"},b))+(get(S,b).cancelled?FD({k:"cancelNote",l:"Message about the cancellation (optional)",ph:"e.g. We'll announce a new date soon."},b):"")+FD({k:"image",t:"image",l:"Image"},b)+FD({k:"description",t:"md",l:"Description"},b),
    bulkExtra:`<select data-bx="section"><option value="">Move to…</option>${EVSEC.map(([k,n])=>`<option value="${k}">${n} events</option>`).join("")}</select>`},
  announce:{key:"announce",path:"announcements.items",label:"announcement",plural:"Announcements",page:null,sort:true,
    head:()=>`<p class="hint" style="margin-top:0">Announcements appear wherever you place an <b>Announcements</b> component. Pinned ones stay on top.</p><div class="row tight"><button class="btn sm" id="annPage">Create an Announcements page</button></div>`,
    tpl:()=>normItem({title:"New announcement",body:"",date:new Date().toISOString().slice(0,10),tag:"",pinned:false,image:"",link:"",linkLabel:""}),
    meta:a=>[a.tag,a.date,a.pinned?"Pinned":""].filter(Boolean).join(" · "),
    fields:b=>grid2(FD({k:"title",l:"Title"},b)+FD({k:"tag",l:"Badge (e.g. Update, Event)"},b)+FD({k:"date",t:"date",l:"Date"},b)+FD({k:"link",t:"url",l:"Link (optional)"},b)+FD({k:"linkLabel",l:"Button label"},b))+SW("Pin to the top",b+".pinned")+FD({k:"image",t:"image",l:"Image"},b)+FD({k:"body",t:"md",l:"Announcement"},b)},
  updates:{key:"updates",path:"updates.items",label:"update",plural:"Changelog",page:"/updates/",sort:true,
    head:()=>grid2(FD({k:"title",l:"Page heading"},"updates")+FD({k:"text",l:"Page intro"},"updates")),
    tpl:()=>normItem({date:new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}),title:"New update",body:"",image:"",link:"",linkLabel:""}),
    meta:u=>u.date,newestFirst:true,
    fields:b=>grid2(FD({k:"date",l:"Date",ph:"9 November 2026"},b)+FD({k:"title",l:"Headline"},b)+FD({k:"link",t:"url",l:"Link (optional)"},b)+FD({k:"linkLabel",l:"Button label"},b))+FD({k:"image",t:"image",l:"Image"},b)+FD({k:"body",t:"md",l:"Details"},b)}
};
function collView(cfg){
  const st=COLLS[cfg.key]||(COLLS[cfg.key]={q:"",f:"all",sec:"all",sort:"manual",bulk:false,sel:new Set(),open:new Set()});
  const arr=get(S,cfg.path),counts={all:arr.length,live:0,draft:0,scheduled:0,archived:0,expired:0};arr.forEach(i=>counts[stateOf(i)]++);
  const rows=arr.map((it,i)=>({it,i})).filter(({it})=>(st.f==="all"||stateOf(it)===st.f)&&(!cfg.pass||cfg.pass(it,st))&&(!st.q||JSON.stringify(it).toLowerCase().includes(st.q.toLowerCase())));
  if(st.sort==="newest")rows.sort((a,b)=>(Date.parse(b.it.date)||0)-(Date.parse(a.it.date)||0));
  if(st.sort==="oldest")rows.sort((a,b)=>(Date.parse(a.it.date)||0)-(Date.parse(b.it.date)||0));
  if(st.sort==="title")rows.sort((a,b)=>(a.it.title||"").localeCompare(b.it.title||""));
  const canDrag=st.sort==="manual"&&st.f==="all"&&!st.q&&(!cfg.pass||st.sec==="all");
  return `<div class="pagehead"><div><h2>${cfg.plural}</h2><p class="hint">Write, schedule and organise. Drafts and archived items stay off the site.</p></div><div class="row tight">${cfg.page?`<button class="btn" data-cpv>Preview page</button>`:""}<button class="btn primary" data-cadd>＋ New ${cfg.label}</button></div></div>
  <div class="card collhead">${cfg.head()}</div>
  <div class="card"><div class="coltool"><input type="search" data-cq placeholder="Search ${cfg.plural.toLowerCase()}…" value="${esc(st.q)}" aria-label="Search">${cfg.filters?cfg.filters.replace(`value="${st.sec}"`,`value="${st.sec}" selected`):""}<select data-cs aria-label="Sort"><option value="manual" ${st.sort==="manual"?"selected":""}>Manual order</option><option value="newest" ${st.sort==="newest"?"selected":""}>Newest first</option><option value="oldest" ${st.sort==="oldest"?"selected":""}>Oldest first</option><option value="title" ${st.sort==="title"?"selected":""}>Title A–Z</option></select><label class="sw sm"><input type="checkbox" data-cb ${st.bulk?"checked":""}><i></i><span>Select</span></label></div>
  <div class="chips fchips">${[["all","All"],["live","Live"],["draft","Drafts"],["scheduled","Scheduled"],["archived","Archived"],["expired","Expired"]].filter(([k])=>k==="all"||counts[k]).map(([k,l])=>`<button class="chipb ${st.f===k?"on":""}" data-cf2="${k}">${l} <b>${counts[k]}</b></button>`).join("")}</div>
  ${st.bulk&&st.sel.size?`<div class="bulkbar"><b>${st.sel.size} selected</b><button class="btn sm" data-bk="published">Publish</button><button class="btn sm" data-bk="draft">Make draft</button><button class="btn sm" data-bk="archived">Archive</button><button class="btn sm" data-bk="schedule">Schedule…</button><button class="btn sm" data-bk="dup">Duplicate</button>${cfg.bulkExtra||""}<button class="btn sm danger" data-bk="del">Delete</button><button class="btn sm" data-bk="none">Clear</button></div>`:""}
  <div class="clist" data-drag="${canDrag}">${rows.length?rows.map(({it,i})=>collRow(cfg,st,it,i,canDrag)).join(""):`<div class="empty">${arr.length?"Nothing matches.":"Nothing here yet."}<br><button class="btn primary sm" data-cadd style="margin-top:12px">＋ New ${cfg.label}</button></div>`}</div></div>`;
}
function collRow(cfg,st,it,i,canDrag){
  const s=stateOf(it),open=st.open.has(it.id),b=cfg.path+"."+i;
  return `<div class="crow ${open?"open":""} ${s!=="live"?"muted":""}" data-i="${i}" data-id="${it.id}" ${canDrag?'draggable="true"':""}><div class="crowh">${st.bulk?`<input type="checkbox" class="cck" ${st.sel.has(it.id)?"checked":""} aria-label="Select">`:""}${canDrag?`<span class="grip" title="Drag to reorder">⠿</span>`:""}<button class="ctitle" data-a="open"><b>${esc(it.title||"Untitled")}</b><small>${esc(cfg.meta(it))}${it.publishAt&&s==="scheduled"?` · goes live ${esc(fmtDate(it.publishAt))}`:""}</small></button>${chip(s)}${cfg.key==="events"?`<button class="btn sm" data-a="cancel">${it.cancelled?"Undo cancel":"Cancel event"}</button>`:""}<button class="ibtn" data-a="prev" title="Preview on the site">👁</button><button class="ibtn" data-a="dup" title="Duplicate">⧉</button><button class="ibtn" data-a="arch" title="${it.status==="archived"?"Restore":"Archive"}">${it.status==="archived"?"↩":"▣"}</button><button class="ibtn bad" data-a="del" title="Delete">✕</button></div>
  ${open?`<div class="cbody">${grid2(FD({k:"status",t:"select",l:"Status",opts:STATUS_OPTS,after:"collRefreshChip"},b))}${SCHED_F(b)}<hr class="sep">${cfg.fields(b)}</div>`:""}</div>`;
}
function collRefreshChip(){}
async function toggleCancelled(e,redraw){
  if(e.cancelled){e.cancelled=false;touch();redraw();return toast("The event is back on. Publish to update the site. Check any banner about it too.")}
  if(!await ask(`Cancel “${e.title||"Untitled"}”? It stays on the site, marked as cancelled, until its date has passed.`,"Cancel event",true))return;
  e.cancelled=true;COLLS.events.open.add(e.id);touch();redraw();
  const t=(e.title||"").trim().toLowerCase(),ads=t?S.banners.filter(b=>b.enabled&&!/cancel/i.test(b.text)&&((b.label||"")+" "+b.text).toLowerCase().includes(t)):[];
  if(ads.length&&await ask("A banner on your site still invites people to this event. Change it to say the event is cancelled?","Change banner")){ads.forEach(b=>{if(!(b.label||"").trim())b.label=e.title;b.text="This event has been cancelled."});touch();redraw()}
  toast("Marked as cancelled. Publish to update the site.");
}
function collMount(p,cfg){
  const st=COLLS[cfg.key],arr=()=>get(S,cfg.path);const redraw=()=>{const y=scrollY;render(true);scrollTo(0,y)};
  const q=s=>p.querySelector(s),qa=s=>p.querySelectorAll(s);
  const add=()=>{st.q="";const it=cfg.tpl();if(cfg.key==="events"&&st.sec!=="all")it.section=st.sec;arr().unshift(it);st.open.add(it.id);st.f="all";touch();redraw()};
  COLL[cfg.key]={add:()=>{add()}};
  qa("[data-cadd]").forEach(b=>b.onclick=add);
  const pv=q("[data-cpv]");if(pv)pv.onclick=()=>go("preview",{pvPath:cfg.page,pvDrafts:true});
  const qs=q("[data-cq]");qs.oninput=()=>{st.q=qs.value;clearTimeout(collMount.t);collMount.t=setTimeout(()=>{redraw();const n=$("[data-cq]");n.focus();n.setSelectionRange(n.value.length,n.value.length)},220)};
  q("[data-cs]").onchange=e=>{st.sort=e.target.value;redraw()};q("[data-cb]").onchange=e=>{st.bulk=e.target.checked;if(!st.bulk)st.sel.clear();redraw()};
  const sf=q("[data-cf]");if(sf){sf.value=st.sec;sf.onchange=()=>{st.sec=sf.value;redraw()}}
  qa("[data-cf2]").forEach(b=>b.onclick=()=>{st.f=b.dataset.cf2;redraw()});
  const bulk=(fn)=>{const ids=st.sel;arr().forEach(it=>{if(ids.has(it.id))fn(it)});touch();redraw()};
  qa("[data-bk]").forEach(b=>b.onclick=async()=>{const k=b.dataset.bk;
    if(k==="none"){st.sel.clear();return redraw()}
    if(k==="del"){if(!await ask(`Delete ${st.sel.size} item${st.sel.size>1?"s":""}?`,"Delete",true))return;const a=arr();for(let i=a.length-1;i>=0;i--)if(st.sel.has(a[i].id))a.splice(i,1);st.sel.clear();touch();return redraw()}
    if(k==="dup"){const a=arr(),copies=[];a.forEach(it=>{if(st.sel.has(it.id)){const c=clone(it);c.id="i"+Math.random().toString(36).slice(2,9);c.title=(c.title||"")+" (copy)";c.status="draft";copies.push(c)}});a.unshift(...copies);st.sel.clear();touch();return redraw()}
    if(k==="schedule"){modal({title:"Schedule selected",html:`<p class="hint">They go live automatically at this time. No need to publish again.</p>${`<label class="f"><span>Go live at</span><input type="datetime-local" id="bkDt"></label>`}`,buttons:[{label:"Cancel",fn:a=>a.close()},{label:"Schedule",cls:"primary",fn:a=>{const v=fromLocal(a.body.querySelector("#bkDt").value);if(!v)return toast("Pick a date and time.",true);a.close();bulk(it=>{it.status="published";it.publishAt=v})}}]});return}
    bulk(it=>{it.status=k;if(k==="published"&&it.publishAt&&Date.parse(it.publishAt)>Date.now()){}})});
  const bx=q("[data-bx]");if(bx)bx.onchange=()=>{if(bx.value)bulk(it=>{it.section=bx.value})};
  qa(".crow").forEach(r=>{const i=+r.dataset.i,id=r.dataset.id,it=arr()[i];
    const ck=r.querySelector(".cck");if(ck)ck.onchange=()=>{ck.checked?st.sel.add(id):st.sel.delete(id);redraw()};
    r.querySelector('[data-a=open]').onclick=()=>{st.open.has(id)?st.open.delete(id):st.open.add(id);redraw()};
    r.querySelector('[data-a=prev]').onclick=()=>{go("preview",{pvPath:cfg.page||"/",pvDrafts:true,pvNote:cfg.page?"":"Announcements appear wherever you add an Announcements component."})};
    r.querySelector('[data-a=dup]').onclick=()=>{const c=clone(it);c.id="i"+Math.random().toString(36).slice(2,9);c.title=(c.title||"")+" (copy)";c.status="draft";arr().splice(i+1,0,c);st.open.add(c.id);touch();redraw();toast("Duplicated as a draft")};
    r.querySelector('[data-a=arch]').onclick=()=>{it.status=it.status==="archived"?"published":"archived";touch();redraw()};
    const cn=r.querySelector('[data-a=cancel]');if(cn)cn.onclick=()=>toggleCancelled(it,redraw);
    r.querySelector('[data-a=del]').onclick=async()=>{if(await ask(`Delete “${it.title||"Untitled"}”?`,"Delete",true)){arr().splice(i,1);st.open.delete(id);touch();redraw()}};
    const body=r.querySelector(".cbody");if(body){bindAll(body);wireWidgets(body);body.addEventListener("input",()=>{const t=r.querySelector(".ctitle b");if(t)t.textContent=it.title||"Untitled"});body.addEventListener("change",()=>{const c=r.querySelector(".chip");if(c){const s=stateOf(it);c.className="chip "+s;c.textContent=STATUS_LABEL_(s)}})}
    if(r.draggable){r.addEventListener("dragstart",e=>{r.classList.add("drag");e.dataTransfer.effectAllowed="move";collMount.d=i;try{e.dataTransfer.setData("text/plain","x")}catch(_){}});r.addEventListener("dragend",()=>{r.classList.remove("drag");qa(".over").forEach(x=>x.classList.remove("over"))});
      r.addEventListener("dragover",e=>{if(collMount.d==null)return;e.preventDefault();r.classList.add("over")});r.addEventListener("dragleave",()=>r.classList.remove("over"));
      r.addEventListener("drop",e=>{e.preventDefault();const from=collMount.d;collMount.d=null;if(from==null||from===i)return;const a=arr(),[m]=a.splice(from,1);a.splice(i,0,m);touch();redraw()})}
  });
  const ap=q("#annPage");if(ap)ap.onclick=()=>{if(S.pages.some(x=>x.slug==="announcements"))return toast("You already have a page at /announcements/.",true);const pg=newPage("Announcements","blank","announcements");pg.sections=[addSectionObj("announce",{title:"Announcements",count:10})];pg.nav={show:false,label:""};touch();SUBTAB.pg=pg.id;go("pages");toast("Created a draft page. Publish it from the Page Builder.")};
}
const STATUS_LABEL_=s=>STATE_LABEL[s]||s;
function addSectionObj(type,props){const s=newSection(type);Object.assign(s.props,props||{});return s}
["events","announce","updates"].forEach(k=>{VIEWS[k]=()=>collView(COLL_CFG[k]);AFTER[k]=p=>collMount(p,COLL_CFG[k])});

/* ================= Navigation ================= */
VIEWS.nav=()=>{
  const used=new Set(S.navigation.items.map(i=>i.pageId).filter(Boolean)),free=S.pages.filter(p=>!used.has(p.id));
  return `<div class="pagehead"><div><h2>Navigation</h2><p class="hint">The links across the top of every page. Drag to reorder, hide, rename or add new pages.</p></div><button class="btn" data-goto="styling" data-sub="st:nav">Navigation style →</button></div>
  <div class="grid2 top"><div class="card"><h2>Menu links</h2><div data-w="list" data-path="navigation.items" data-spec='${esc(JSON.stringify({l:"Links",title:"label",addLabel:"Add link",tpl:{label:"New link",url:"/",visible:true},after:"navPrev",item:[{k:"label",l:"Label",after:"navPrev"},{k:"url",t:"url",l:"Address (https://… or /page/)",after:"navPrev"},{k:"pageId",t:"select",l:"…or link to one of your pages",opts:[["","— use the address above —"],...S.pages.map(p=>[p.id,p.title||p.slug])],after:"navPrev"},{k:"newTab",t:"toggle",l:"Open in a new tab"}]}))}'></div>
    ${free.length?`<div class="row tight wrapr" style="margin-top:12px"><span class="hint">Add a page:</span>${free.map(p=>`<button class="btn sm" data-addpg="${p.id}">＋ ${esc(p.title||p.slug)}</button>`).join("")}</div>`:""}</div>
   <div><div class="card"><h2>Preview</h2><div class="navprev" id="navPrev"></div><p class="hint">Hidden links and pages that aren’t live yet don’t appear on the site.</p></div>
    <div class="card"><h2>Brand & button</h2><div class="grid2">${FD({k:"line1",l:"Brand name"},"navigation.brand")}${FD({k:"line2",l:"Small text under it"},"navigation.brand")}</div>${SW("Show the button on the right","navigation.cta.show")}<div class="grid2">${FD({k:"label",l:"Button label"},"navigation.cta")}${FD({k:"url",t:"url",l:"Button link"},"navigation.cta")}</div></div></div></div>`;
};
function navPrev(){const b=$("#navPrev");if(!b)return;b.innerHTML=S.navigation.items.filter(i=>i.visible!==false&&!i.hide&&i.label).map(i=>{const pg=i.pageId&&S.pages.find(p=>p.id===i.pageId);return `<span class="${pg&&stateOf(pg)!=="live"?"dim":""}">${esc(i.label)}</span>`}).join("")+(S.navigation.cta.show?`<em>${esc(S.navigation.cta.label)}</em>`:"")}
AFTER.nav=p=>{navPrev();p.querySelectorAll("[data-addpg]").forEach(b=>b.onclick=()=>{const pg=S.pages.find(x=>x.id===b.dataset.addpg);S.navigation.items.push({id:sid(),label:pg.title,url:"",pageId:pg.id,visible:true,newTab:false});pg.nav.show=true;touch();render(true)});
  p.querySelectorAll('[data-bind^="navigation"]').forEach(i=>i.addEventListener("input",navPrev))};

/* ================= Footer ================= */
const _footerLegacyV=VIEWS.footer,_footerLegacyA=AFTER.footer;
VIEWS.footerLegacy=_footerLegacyV;AFTER.footerLegacy=_footerLegacyA;
VIEWS.footer=()=>`<div class="pagehead"><div><h2>Footer</h2><p class="hint">Links, brand, extra columns and the legal line at the bottom of every page.</p></div><button class="btn" data-goto="styling" data-sub="st:nav">Colours & style →</button></div>
  <div class="card"><h2>Footer links</h2>${S.footer.links.length?"":`<div class="notice"><p class="hint" style="margin:0 0 10px">Each page currently uses its own built-in footer links. Customise them to use one list on every page.</p><button class="btn primary sm" id="ftCustom">Customise footer links</button></div>`}<div data-w="list" data-path="footer.links" ${S.footer.links.length?"":"hidden"} data-spec='${esc(JSON.stringify({l:"Links",title:"label",addLabel:"Add link",tpl:{label:"New link",url:"/"},item:[{k:"label",l:"Label"},{k:"url",t:"url",l:"Address"},{k:"newTab",t:"toggle",l:"Open in a new tab"},{k:"cookie",t:"toggle",l:"Opens the cookie settings instead"}]}))}'></div></div>
  <div class="card"><h2>Brand</h2>${SW("Show the logo","footer.showBrand")}<div data-w="image" data-path="footer.logo" data-spec='{"l":"Custom logo (blank = default)"}'></div>${FD({k:"tagline",t:"area",rows:2,l:"Short line under the logo"},"footer")}${FD({k:"align",t:"seg",l:"Layout",opts:[["","Standard"],["center","Centred"]]},"footer")}</div>
  <div class="card"><h2>Extra link columns</h2><p class="hint">Add your own groups, like “Community” or “Resources”.</p><div data-w="list" data-path="footer.columns" data-spec='${esc(JSON.stringify({l:"Columns",title:"title",addLabel:"Add column",tpl:{title:"Column",links:[]},item:[{k:"title",l:"Column title"},{k:"links",t:"list",l:"Links",title:"label",addLabel:"Add link",tpl:{label:"Link",url:"/"},item:[{k:"label",l:"Label"},{k:"url",t:"url",l:"Address"}]}]}))}'></div></div>
  <div class="card"><h2>Background</h2><div class="grid2"><div data-w="ocolor" data-path="design.footer.bg" data-spec='{"l":"Footer colour"}'></div>${FD({k:"bgOpacity",t:"numopt",l:"Opacity (%)",min:0,max:100,ph:"92"},"design.footer")}</div></div>
  ${VIEWS.footerLegacy()}`;
AFTER.footer=p=>{const c=p.querySelector('#ftCustom');if(c)c.onclick=()=>{S.footer.links=DEFAULT_FOOTER_LINKS();touch();render(true)};if(AFTER.footerLegacy)AFTER.footerLegacy(p)};

/* ================= Server Status ================= */
const _statusLegacy=VIEWS.status;
VIEWS.status=()=>VIEWS.site()+`<div class="card"><h2>Live check</h2><p class="hint">What visitors see right now for <b>${esc(S.site.serverIp)}</b>.</p><div class="row"><button class="btn sm" id="ssCheck">Check now</button><span id="ssOut" class="hint"></span></div></div>`+_statusLegacy();
AFTER.status=p=>{const b=p.querySelector('#ssCheck');if(b)b.onclick=async()=>{const o=p.querySelector('#ssOut');o.textContent='Checking…';try{const g=(await Promise.allSettled(['https://api.mcstatus.io/v2/status/java/','https://api.mcsrvstat.us/3/'].map(async u=>{const r=await fetch(u+encodeURIComponent(S.site.serverIp));if(!r.ok)throw 0;return r.json()}))).map(x=>x.value),j=g.find(x=>x&&x.online)||(g.every(Boolean)?g[0]:null);if(!j)throw 0;o.textContent=j.online?`Online · ${j.players?j.players.online:0}/${j.players?j.players.max:'?'} players · ${(j.version&&j.version.name_clean)||(typeof j.version==='string'?j.version:'')}`:'Offline or unreachable'}catch(e){o.textContent='Couldn\'t reach the status service'}}};

/* ================= SEO ================= */
function seoHealth(){
  const out=[],add=(lvl,msg,go_)=>out.push({lvl,msg,go:go_});
  if(!S.seo.description)add("warn","The site has no default description.");
  if(!S.seo.image)add("warn","No default sharing image. Links shared on Discord and social media will look plain.");
  BUILTIN_PAGES.forEach(([u,n,k])=>{const o=S.seo.pages[k]||{};if(!o.description&&k!=="home"&&!document.title)add("info",n+" uses its built-in description.")});
  S.pages.forEach(p=>{const d=p.seo.description||p.description;if(!d)add("warn",`“${p.title}” has no description.`,p.id);else if(d.length>160)add("warn",`“${p.title}” description is long (${d.length}). Google shows about 160.`,p.id);
    const t=p.seo.title||p.title;if(t.length>60)add("warn",`“${p.title}” title is long (${t.length}).`,p.id);if(p.seo.noindex&&p.status==="published")add("info",`“${p.title}” is hidden from search engines.`,p.id);
    p.sections.forEach(s=>{(s.props.items||[]).forEach(it=>{if(it.src&&it.alt==="")add("info",`“${p.title}”: an image has no alt text.`,p.id)})})});
  if(!out.length)add("ok","Everything looks good.");return out;
}
VIEWS.seo=()=>{
  const t=sub("seo","global");
  let body="";
  if(t==="global")body=`<div class="grid2 top"><div class="card"><h2>Site defaults</h2>${FDS([{k:"siteName",l:"Site name"},{k:"titleTemplate",l:"Title pattern",help:"%s is the page title"},{k:"description",t:"area",rows:3,l:"Default description"},{k:"image",t:"image",l:"Default sharing image"},{k:"canonicalBase",t:"url",l:"Website address",ph:"https://miragesmp.org"},{k:"twitterCard",t:"select",l:"Social card style",opts:[["summary_large_image","Large image"],["summary","Small image"]]}],"seo")}</div>
    <div class="card"><h2>How it looks</h2><div class="serp" id="gserp"></div><div class="og" id="gog"></div><h3>Health check</h3>${seoHealth().map(h=>`<div class="health ${h.lvl}"><span>${h.lvl==="ok"?"✓":h.lvl==="warn"?"!":"i"}</span><p>${esc(h.msg)}</p>${h.go?`<button class="btn sm" data-pgfix="${h.go}">Fix</button>`:""}</div>`).join("")}</div></div>`;
  if(t==="pages")body=`<div class="card"><h2>Built-in pages</h2><p class="hint">Titles and descriptions for pages that already exist. Leave blank to keep the current text.</p>${BUILTIN_PAGES.map(([u,n,k])=>`<details class="adv" ${k==="home"?"open":""}><summary>${n} <small>${u}</small></summary>${FDS([{k:"title",l:"Title"},{k:"description",t:"area",rows:2,l:"Description"},{k:"image",t:"image",l:"Sharing image"},{k:"noindex",t:"toggle",l:"Hide from search engines"}],"seo.pages."+k)}</details>`).join("")}</div>
    <div class="card"><h2>Your pages</h2>${S.pages.length?S.pages.map(p=>`<div class="lrow"><b>${esc(p.title)}</b><span class="hint">/${esc(p.slug)}/ · ${(p.seo.description||p.description||"").length} char description</span><button class="btn sm" data-pgfix="${p.id}">Edit SEO</button></div>`).join(""):`<p class="hint">No custom pages yet.</p>`}</div>`;
  if(t==="tech")body=`<div class="card"><h2>Search engines</h2>${SW("Include my published pages in the sitemap","seo.sitemap")}<p class="hint">The sitemap is rewritten each time you publish (only the part between the Mirage Studio markers).</p></div>
    <div class="card"><h2>Structured data (organisation)</h2><p class="hint">Helps search engines understand who runs the site.</p>${FDS([{k:"name",l:"Organisation name"},{k:"logo",l:"Logo address"},{k:"sameAs",t:"lines",l:"Official profiles (one link per line)",rows:4}],"seo.jsonLd")}</div>
    <div class="card"><h2>Good to know</h2><p class="hint">Your new pages get their own title, description, canonical link and sharing tags built into the page when you publish. Built-in pages (Home, Events and so on) get their SEO changes applied by the site as it loads. Google reads this, but some chat apps’ link previews only read the original page source.</p></div>`;
  return `<div class="pagehead"><div><h2>SEO</h2><p class="hint">How Mirage appears in search results and when links are shared.</p></div></div>${subtabs("seo",[["global","Site & health"],["pages","Pages"],["tech","Technical"]],t)}${body}`;
};
function gseoDraw(){const g=$("#gserp");if(!g)return;const base=(S.seo.canonicalBase||"").replace(/^https?:\/\//,""),t=(S.seo.titleTemplate||"%s").replace("%s","Home").replace(/^Home — /,""),d=S.seo.description||"Add a default description.";
  g.innerHTML=`<small>${esc(base)}</small><b>${esc(S.seo.siteName||"Site")}</b><p>${esc(d.slice(0,160))}</p>`;const img=S.seo.image;$("#gog").innerHTML=`${img?`<img src="${esc(mediaUrl(img))}" alt="">`:`<div class="noimg">No share image</div>`}<div><small>${esc(base)}</small><b>${esc(S.seo.siteName||"")}</b></div>`}
AFTER.seo=p=>{wireSubtabs(p);gseoDraw();p.querySelectorAll('[data-bind^="seo."]').forEach(i=>i.addEventListener("input",gseoDraw));
  p.querySelectorAll("[data-pgfix]").forEach(b=>b.onclick=()=>{SUBTAB.pg=b.dataset.pgfix;SUBTAB.pgTab="seo";go("pages")})};

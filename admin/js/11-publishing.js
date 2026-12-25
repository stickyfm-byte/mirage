/* Dashboard, Components, Live Preview, Scheduled Publishing, Version History, Backups */
const allSections=()=>S.home.sections.map(s=>({s,t:"home",where:"Homepage"})).concat(S.pages.flatMap(p=>p.sections.map(s=>({s,t:p.id,where:p.title}))));

/* ================= Dashboard ================= */
function lastEdits(){
  const a=[];if(S.home.updatedAt)a.push({n:"Homepage",at:S.home.updatedAt,go:()=>go("homebuilder")});
  S.pages.forEach(p=>{if(p.updatedAt)a.push({n:p.title||"Untitled page",at:p.updatedAt,st:stateOf(p),go:()=>{SUBTAB.pg=p.id;go("pages")}})});
  return a.sort((x,y)=>Date.parse(y.at)-Date.parse(x.at)).slice(0,5);
}
function scheduledItems(){
  const out=[],t=Date.now();
  const add=(kind,name,at,until,go_)=>{const a=at&&Date.parse(at),b=until&&Date.parse(until);if(a&&a>t)out.push({kind,name,at,type:"live",go:go_});if(b&&b>t)out.push({kind,name,at:until,type:"end",go:go_})};
  S.pages.forEach(p=>{if(p.status==="published"){add("Page",p.title,p.publishAt,p.unpublishAt,()=>{SUBTAB.pg=p.id;go("pages")})}});
  allSections().forEach(({s,t,where})=>add("Section",(s.name||s.type)+" · "+where,s.publishAt,s.unpublishAt,()=>VE.open(t,s.id)));
  [["Event","events.items","events"],["Announcement","announcements.items","announce"],["Update","updates.items","updates"]].forEach(([k,path,tab])=>get(S,path).forEach(i=>{if(i.status==="published")add(k,i.title,i.publishAt,i.unpublishAt,()=>go(tab))}));
  S.banners.forEach(b=>{if(b.enabled)add("Banner",b.label||b.text,b.start,b.end,()=>go("alerts"))});
  S.messages.forEach(m=>{if(m.enabled)add("Message",m.title||m.text,m.start,m.end,()=>go("messages"))});
  S.themeSchedule.forEach(x=>{});
  return out.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
}
function activeThemes(){
  const out=[],t=S.theme;out.push({n:(PRESETS[t.preset]||{}).name||"Custom theme",note:"Base theme",sw:[t.from,t.mid,t.to]});
  try{const p=typeof pickTheme==="function"?null:null}catch(e){}
  const a=allDesignPresets().find(p=>JSON.stringify(p.data.design)===JSON.stringify(S.design));
  return{theme:out[0],design:a?a.name:(Object.values(S.design).some(v=>v&&Object.keys(v).length)?"Custom styling":"Mirage Default"),sched:S.themeSchedule.length};
}
VIEWS.dash=()=>{
  const dirty=ser(S)!==ORIG,open=S.forms.roles.filter(r=>r.open).length,sc=scheduledItems(),ed=lastEdits(),th=activeThemes();
  const all=allSections(),byType={};all.forEach(({s})=>{const k=s.type==="builtin"?"Built-in":(CATALOG[s.type]||{}).name||s.type;byType[k]=(byType[k]||0)+1});
  const hidden=all.filter(({s})=>s.visible===false).length,drafts=S.pages.filter(p=>p.status==="draft").length+["events.items","announcements.items","updates.items"].reduce((n,p)=>n+get(S,p).filter(i=>i.status==="draft").length,0);
  const recent=S.media.filter(m=>m.uploadedAt).sort((a,b)=>Date.parse(b.uploadedAt)-Date.parse(a.uploadedAt)).slice(0,6);
  return `<div class="dashhero"><div><h2>Welcome back</h2><p class="hint">Design, write and publish the Mirage website from here. ${CFG.offline?"You’re working offline, so publishing downloads a ZIP.":""}</p></div><div class="row tight wrapr"><button class="btn" data-q="newpage">＋ New page</button><button class="btn" data-q="newsec">＋ New section</button><button class="btn primary" data-goto="editor">Open Visual Editor</button></div></div>
  <div class="stats">${stat(S.pages.length,"Custom pages","pages")}${stat(all.length,"Sections","homebuilder")}${stat(S.videos.length,"Videos","videos")}${stat(S.creators.length,"Creators","creators")}${stat(open+" of "+S.forms.roles.length,"Roles open","forms")}</div>
  <div class="dgrid">
   <div class="card dprev"><div class="dcardhead"><h2>Website preview</h2><button class="btn sm" data-goto="preview">Full preview</button></div><div class="thumbframe" id="dThumb"><iframe tabindex="-1" title="Homepage preview" loading="lazy"></iframe><button class="thumbhit" data-goto="editor" aria-label="Open the visual editor"><span>Edit this page</span></button></div></div>
   <div class="card"><div class="dcardhead"><h2>Publishing</h2></div><div class="pubstat ${dirty?"dirty":"clean"}"><i></i><div><b>${dirty?"Unpublished changes":"Everything is published"}</b><small id="lastPub">Checking last publish…</small></div></div>
     <div class="kv"><span>Drafts</span><b>${drafts}</b></div><div class="kv"><span>Scheduled</span><b>${sc.length}</b></div><div class="kv"><span>Hidden sections</span><b>${hidden}</b></div>
     <div class="row tight" style="margin-top:12px"><button class="btn primary sm" id="dPub" ${dirty?"":"disabled"}>Publish changes</button><button class="btn sm" data-goto="schedule">Schedule</button></div></div>
   <div class="card"><div class="dcardhead"><h2>Quick tools</h2></div><div class="qgrid">${[["editor","Visual Editor"],["homebuilder","Homepage Builder"],["pages","Page Builder"],["components","Components"],["animations","Animations"],["styling","Global Styling"],["media","Media Library"],["imgedit","Image Editor"]].map(([k,l])=>`<button class="qbtn" data-goto="${k}"><svg viewBox="0 0 24 24">${I[k]}</svg>${l}</button>`).join("")}</div></div>
   <div class="card"><div class="dcardhead"><h2>Recently edited</h2></div>${ed.length?ed.map((e,i)=>`<button class="lrow btnrow" data-ed="${i}"><b>${esc(e.n)}</b><span class="hint">${ago(e.at)}</span>${e.st?chip(e.st):""}</button>`).join(""):`<p class="hint">Edits to your homepage and pages show up here.</p>`}</div>
   <div class="card"><div class="dcardhead"><h2>Scheduled content</h2><button class="btn sm" data-goto="schedule">All</button></div>${sc.length?sc.slice(0,5).map((e,i)=>`<button class="lrow btnrow" data-sc="${i}"><b>${esc(e.name)}</b><span class="hint">${e.kind} ${e.type==="live"?"goes live":"ends"} ${esc(fmtDate(e.at))}</span></button>`).join(""):`<p class="hint">Nothing scheduled. Set “Go live at” on a page, section or post.</p>`}</div>
   <div class="card"><div class="dcardhead"><h2>Active theme & design</h2></div><div class="themerow"><i style="background:linear-gradient(135deg,${S.theme.from},${S.theme.mid},${S.theme.to})"></i><div><b>${esc(th.theme.n)}</b><small>Seasonal theme${th.sched?` · ${th.sched} scheduled`:""}</small></div><button class="btn sm" data-goto="styling" data-sub="st:color">Change</button></div><div class="themerow"><i style="background:linear-gradient(135deg,${S.theme.accent},${S.theme.accent2})"></i><div><b>${esc(th.design)}</b><small>Design preset</small></div><button class="btn sm" data-goto="presets">Presets</button></div></div>
   <div class="card"><div class="dcardhead"><h2>Recent uploads</h2><button class="btn sm" data-goto="media">Library</button></div>${recent.length?`<div class="rup">${recent.map(m=>`<img src="${esc(mediaUrl(m.path))}" alt="${esc(m.alt||"")}" title="${esc(m.path.split("/").pop())}" loading="lazy">`).join("")}</div>`:`<p class="hint">Files you upload appear here.</p>`}</div>
   <div class="card"><div class="dcardhead"><h2>Components in use</h2><button class="btn sm" data-goto="components">Library</button></div>${Object.keys(byType).length?Object.entries(byType).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="bar"><span>${esc(k)}</span><i style="width:${Math.round(n/Math.max(...Object.values(byType))*100)}%"></i><b>${n}</b></div>`).join(""):""}</div>
   <div class="card"><div class="dcardhead"><h2>Quick controls</h2></div><div class="line"><span>Banners live now</span><button class="btn sm" data-goto="alerts">${S.banners.filter(b=>b.enabled).length} on · Manage</button></div><h3>Applications</h3>${S.forms.roles.map((r,i)=>`<div class="line"><span>${esc(r.name||"(unnamed)")}</span>${SW("","forms.roles."+i+".open")}</div>`).join("")}<h3>System status</h3>${S.status.items.map((s,i)=>`<div class="line"><span>${esc(s.name)}</span><select data-st="${i}"><option value="ok" ${s.level==="ok"?"selected":""}>Operational</option><option value="warn" ${s.level==="warn"?"selected":""}>Degraded</option><option value="bad" ${s.level==="bad"?"selected":""}>Down</option></select></div>`).join("")}</div>
   <div class="card"><div class="dcardhead"><h2>Add a video</h2></div><p class="hint">Paste a YouTube link. It goes to the end of the rotation.</p><div class="vadd"><textarea id="vquick" placeholder="https://youtu.be/…"></textarea><button class="btn primary" id="vquickBtn">Add</button></div><h3>Recent activity</h3><div id="activity"><p class="hint">Loading…</p></div></div>
  </div>`;
};
AFTER.dash=p=>{
  const q=s=>p.querySelector(s);
  q("#vquickBtn").onclick=()=>{const t=q("#vquick");if(addVideos(t.value,()=>{t.value=""}))render(true)};
  p.querySelectorAll("[data-st]").forEach(s=>s.addEventListener("change",()=>{const it=S.status.items[+s.dataset.st];it.level=s.value;it.label=LV[s.value];touch()}));
  p.querySelectorAll("[data-q]").forEach(b=>b.onclick=()=>b.dataset.q==="newpage"?(go("pages"),setTimeout(newPageWizard,40)):openAddSection("home",null,s=>s&&VE.open("home",s.id)));
  const ed=lastEdits(),sc=scheduledItems();p.querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>ed[+b.dataset.ed].go());p.querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>sc[+b.dataset.sc].go());
  const pub=q("#dPub");if(pub)pub.onclick=publish;
  store.set("mirage-preview",JSON.stringify(S));const f=q("#dThumb iframe");f.src="../?preview=1&drafts=1&_="+Date.now();const fit=()=>{const w=q("#dThumb").clientWidth||640;f.style.transform="scale("+(w/1280)+")";q("#dThumb").style.height=Math.round(w/1280*820)+"px";f.style.height="820px"};fit();window.addEventListener("resize",fit,{once:true});
  getCommits().then(cs=>{
    if(!$("#activity"))return;$("#activity").innerHTML=cs.slice(0,5).map((c,i)=>`<div class="act"><div><b>${esc(c.commit.message.split("\n")[0])}</b><small>${esc(c.commit.author.name)} · ${ago(c.commit.author.date)}</small></div>${i===0?'<span class="tag">Live</span>':""}</div>`).join("")||`<p class="hint">Nothing published yet.</p>`;
    $("#lastPub").textContent=cs[0]?"Last published "+ago(cs[0].commit.author.date):"Nothing published yet";
  }).catch(()=>{const ac=$("#activity");if(ac)ac.innerHTML=`<p class="hint">${CFG.offline?"Activity needs a GitHub token.":"Couldn't load activity."}</p>`;const l=$("#lastPub");if(l)l.textContent=CFG.offline?"Offline mode":"Couldn't check"});
};

/* ================= Components ================= */
VIEWS.components=()=>{
  const all=allSections(),use={};all.forEach(({s})=>{use[s.type]=(use[s.type]||0)+1});
  const cats=[...new Set(Object.values(CATALOG).map(c=>c.cat))];
  return `<div class="pagehead"><div><h2>Components</h2><p class="hint">Ready-made building blocks. Add them to your homepage or any page, then style and animate them.</p></div></div>
  <div class="stats"><div class="stat"><b>${Object.keys(CATALOG).length}</b><span>Component types</span></div><div class="stat"><b>${all.filter(x=>x.s.type!=="builtin").length}</b><span>Used on the site</span></div><div class="stat"><b>${S.components.length}</b><span>Saved components</span></div><div class="stat"><b>${all.filter(x=>x.s.visible===false).length}</b><span>Hidden sections</span></div></div>
  ${cats.map(cat=>`<h3 class="cathead">${cat}</h3><div class="compgrid">${Object.entries(CATALOG).filter(([k,c])=>c.cat===cat).map(([k,c])=>`<div class="compcard" data-k="${k}"><div class="compico"><svg viewBox="0 0 24 24">${CI[k]}</svg></div><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p><small class="hint">${use[k]?`Used ${use[k]}×`:"Not used yet"}</small><div class="row tight wrapr"><button class="btn sm" data-c="prev">Preview</button><button class="btn sm primary" data-c="home">Add to homepage</button><select data-c="page" aria-label="Add to a page"><option value="">Add to page…</option>${S.pages.map(p=>`<option value="${p.id}">${esc(p.title||p.slug)}</option>`).join("")}</select></div></div>`).join("")}</div>`).join("")}
  <h3 class="cathead">Saved components</h3>${S.components.length?`<div class="compgrid">${S.components.map(c=>`<div class="compcard" data-sk="${c.id}"><div class="compico"><svg viewBox="0 0 24 24">${CI[c.type]||CI.text}</svg></div><h3>${esc(c.name)} ★</h3><p>${esc(CATALOG[c.type]?.name||c.type)} with your content and styling.</p><div class="row tight wrapr"><button class="btn sm primary" data-s="home">Add to homepage</button><select data-s="page"><option value="">Add to page…</option>${S.pages.map(p=>`<option value="${p.id}">${esc(p.title||p.slug)}</option>`).join("")}</select></div></div>`).join("")}</div>`:`<div class="empty">Save any section as a reusable component from its Visibility tab.</div>`}`;
};
AFTER.components=p=>{
  p.querySelectorAll(".compcard[data-k]").forEach(c=>{const k=c.dataset.k;
    c.querySelector('[data-c=prev]').onclick=()=>{store.set("mirage-comp-demo",JSON.stringify(CATALOG[k].defaults().props));modal({title:CATALOG[k].name+" preview",wide:true,cls:"iemodal",html:`<div class="compprev"><iframe src="../preview/?preview=1&component=${k}" title="Component preview"></iframe></div><p class="hint">This is the component with its default content. Add it to a page to change everything.</p>`,buttons:[{label:"Close",fn:a=>a.close()},{label:"Add to homepage",cls:"primary",fn:a=>{a.close();const s=addSection("home",k);s&&VE.open("home",s.id)}}]})};
    c.querySelector('[data-c=home]').onclick=()=>{const s=addSection("home",k);toast("Added to the homepage");s&&VE.open("home",s.id)};
    c.querySelector('[data-c=page]').onchange=e=>{if(!e.target.value)return;const s=addSection(e.target.value,k);toast("Added");VE.open(e.target.value,s&&s.id)}});
  p.querySelectorAll(".compcard[data-sk]").forEach(c=>{const id=c.dataset.sk;c.querySelector('[data-s=home]').onclick=()=>{const s=addSaved("home",id);s&&VE.open("home",s.id)};c.querySelector('[data-s=page]').onchange=e=>{if(!e.target.value)return;const s=addSaved(e.target.value,id);VE.open(e.target.value,s&&s.id)}});
};

/* ================= Live Preview ================= */
const PV={dev:"desktop",drafts:true,at:""};
function pvUrl(){
  const q="preview=1"+(PV.drafts?"&drafts=1":"")+(PV.at?"&at="+encodeURIComponent(PV.at):"")+"&_="+Date.now();
  if(SUBTAB.pvTarget&&S.pages.find(p=>p.id===SUBTAB.pvTarget))return"../preview/?page="+encodeURIComponent(SUBTAB.pvTarget)+"&"+q;
  return ".."+(SUBTAB.pvPath||"/")+"?"+q;
}
VIEWS.preview=()=>{
  const cur=SUBTAB.pvTarget?"pg:"+SUBTAB.pvTarget:(SUBTAB.pvPath||"/");
  return `<div class="vebar"><select id="pvSel" aria-label="Page"><optgroup label="Built-in pages">${BUILTIN_PAGES.map(([u,n])=>`<option value="${u}" ${cur===u?"selected":""}>${n}</option>`).join("")}</optgroup>${S.pages.length?`<optgroup label="Your pages">${S.pages.map(p=>`<option value="pg:${p.id}" ${cur==="pg:"+p.id?"selected":""}>${esc(p.title||p.slug)} (${STATE_LABEL[stateOf(p)]})</option>`).join("")}</optgroup>`:""}</select>
   <div class="seg sm"><button class="segb" data-dev="desktop">Desktop</button><button class="segb" data-dev="tablet">Tablet</button><button class="segb" data-dev="phone">Phone</button></div>
   <label class="sw sm"><input type="checkbox" id="pvDr" ${PV.drafts?"checked":""}><i></i><span>Include drafts</span></label>
   <label class="f inline"><span>Pretend it’s</span><input type="datetime-local" id="pvAt" value="${toLocal(PV.at)}"></label><button class="btn sm" id="pvNow">Now</button><span class="sp"></span><button class="btn sm" id="pvRel">Reload</button><a class="btn sm" id="pvOpen" href="/" target="_blank" rel="noopener">Open live site ↗</a></div>
   <div class="pvwrap"><div class="vedev" id="pvDev"><iframe id="pvFr" title="Preview"></iframe></div></div>
   ${SUBTAB.pvNote?`<p class="hint" style="padding:10px 24px">${esc(SUBTAB.pvNote)}</p>`:""}`;
};
AFTER.preview=p=>{
  const q=s=>p.querySelector(s),fr=q("#pvFr");let t=0;
  const load=()=>{store.set("mirage-preview",JSON.stringify(S));fr.src=pvUrl()};
  const dev=d=>{PV.dev=d;fitDevice(q(".pvwrap"),d,q("#pvDev"));p.querySelectorAll("[data-dev]").forEach(b=>b.classList.toggle("on",b.dataset.dev===d))};
  q("#pvSel").onchange=e=>{const v=e.target.value;SUBTAB.pvNote="";if(v.startsWith("pg:")){SUBTAB.pvTarget=v.slice(3);SUBTAB.pvPath=null}else{SUBTAB.pvTarget=null;SUBTAB.pvPath=v}q("#pvOpen").href=v.startsWith("pg:")?pageLiveUrl(S.pages.find(x=>x.id===v.slice(3))):v;load()};
  p.querySelectorAll("[data-dev]").forEach(b=>b.onclick=()=>dev(b.dataset.dev));
  q("#pvDr").onchange=e=>{PV.drafts=e.target.checked;load()};q("#pvAt").onchange=e=>{PV.at=e.target.value?new Date(e.target.value).toISOString():"";load()};q("#pvNow").onclick=()=>{PV.at="";q("#pvAt").value="";load()};q("#pvRel").onclick=load;
  if(SUBTAB.pvDrafts!==undefined){PV.drafts=true;q("#pvDr").checked=true}
  window.LIVE_HOOK=()=>{clearTimeout(t);t=setTimeout(load,900)};
  window.addEventListener("resize",()=>{if(q("#pvDev"))dev(PV.dev)});dev(PV.dev);load();
};

/* ================= Scheduled Publishing ================= */
VIEWS.schedule=()=>{
  const rows=[];const t=Date.now();
  const mk=(kind,name,obj,go_,tabLabel)=>{if(!(obj.publishAt||obj.unpublishAt))return;rows.push({kind,name,obj,go:go_,st:obj.status===undefined?stateOf({status:obj.visible===false?"draft":"published",publishAt:obj.publishAt,unpublishAt:obj.unpublishAt}):stateOf(obj)})};
  S.pages.forEach(p=>mk("Page",p.title,p,()=>{SUBTAB.pg=p.id;SUBTAB.pgTab="settings";go("pages")}));
  allSections().forEach(({s,t:tt,where})=>mk("Section",(s.name||s.type)+" · "+where,s,()=>VE.open(tt,s.id)));
  [["Event","events.items","events"],["Announcement","announcements.items","announce"],["Update","updates.items","updates"]].forEach(([k,path,tab])=>get(S,path).forEach(i=>mk(k,i.title,i,()=>go(tab))));
  const upcoming=rows.filter(r=>r.st==="scheduled"||(Date.parse(r.obj.unpublishAt)>t)).length;
  const ban=S.banners.filter(b=>b.start||b.end),msgs=S.messages.filter(m=>m.start||m.end);
  return `<div class="pagehead"><div><h2>Scheduled Publishing</h2><p class="hint">Everything with a go-live or take-down time. Scheduled items switch on and off by themselves in your visitors’ browsers. Publish once, then relax.</p></div><button class="btn" data-goto="preview">Preview a future date →</button></div>
  <div class="stats"><div class="stat"><b>${rows.length}</b><span>With a schedule</span></div><div class="stat"><b>${upcoming}</b><span>Still to come</span></div><div class="stat"><b>${rows.filter(r=>r.st==="live").length}</b><span>Live now</span></div></div>
  <div class="card"><h2>Content</h2>${rows.length?`<div class="stable"><div class="sth"><span>Item</span><span>Go live</span><span>Take down</span><span>Status</span><span></span></div>${rows.map((r,i)=>`<div class="str" data-i="${i}"><span><b>${esc(r.name||"Untitled")}</b><small>${r.kind}</small></span><input type="datetime-local" data-k="publishAt" value="${toLocal(r.obj.publishAt)}" aria-label="Go live"><input type="datetime-local" data-k="unpublishAt" value="${toLocal(r.obj.unpublishAt)}" aria-label="Take down"><span>${chip(r.st)}</span><span class="row tight"><button class="btn sm" data-a="open">Open</button><button class="btn sm" data-a="now" title="Go live now">Now</button><button class="btn sm danger" data-a="clr" title="Remove schedule">✕</button></span></div>`).join("")}</div>`:`<div class="empty">Nothing is scheduled. Open any page, section, event, announcement or update and set “Go live at”.</div>`}</div>
  <div class="card"><h2>Banners & themes</h2>${ban.length?ban.map(b=>`<div class="lrow"><b>${esc(b.label||b.text)}</b><span class="hint">${b.start?"from "+esc(fmtDate(b.start)):""} ${b.end?"until "+esc(fmtDate(b.end)):""}</span><button class="btn sm" data-goto="alerts">Edit</button></div>`).join(""):`<p class="hint">No scheduled banners.</p>`}${msgs.map(m=>`<div class="lrow"><b>${esc(m.title||m.text)}</b><span class="hint">${m.start?"from "+esc(fmtDate(m.start)):""} ${m.end?"until "+esc(fmtDate(m.end)):""}</span><button class="btn sm" data-goto="messages">Edit</button></div>`).join("")}${S.themeSchedule.map(x=>`<div class="lrow"><b>${esc(x.theme&&PRESETS[x.theme.preset]?PRESETS[x.theme.preset].name:"Theme")}</b><span class="hint">${esc(x.start)} → ${esc(x.end)}${x.yearly?" · every year":""}</span><button class="btn sm" data-goto="styling" data-sub="st:color">Edit</button></div>`).join("")}</div>
  <div class="card"><h2>How it works</h2><p class="hint" style="margin:0">Scheduled pages, sections and posts are published with the site, but the website only reveals them once their time arrives. Visitors’ browsers check the clock. Anything that is hidden before its time is still stored in the website’s public data file, so don’t put secrets in scheduled content. For a page that must appear in search results on a certain day, publish again that day so the sitemap updates.</p></div>`;
};
AFTER.schedule=p=>{
  const rows=[];const mk=o=>{if(o.publishAt||o.unpublishAt)rows.push(o)};
  S.pages.forEach(mk);allSections().forEach(({s})=>mk(s));["events.items","announcements.items","updates.items"].forEach(pa=>get(S,pa).forEach(mk));
  p.querySelectorAll(".str").forEach(r=>{const o=rows[+r.dataset.i];
    r.querySelectorAll("[data-k]").forEach(i=>i.onchange=()=>{const v=fromLocal(i.value);v?o[i.dataset.k]=v:delete o[i.dataset.k];touch();render(true)});
    r.querySelector('[data-a=now]').onclick=()=>{delete o.publishAt;if(o.status==="draft")o.status="published";if(o.visible===false)o.visible=true;touch();render(true)};
    r.querySelector('[data-a=clr]').onclick=()=>{delete o.publishAt;delete o.unpublishAt;touch();render(true)};
    r.querySelector('[data-a=open]').onclick=()=>{p.querySelectorAll(".str")[+r.dataset.i];const all=[];const g=()=>{};scheduleOpen(+r.dataset.i)}});
  bindAll(p);
};
function scheduleOpen(i){
  const rows=[];const mk=(kind,obj,go_)=>{if(obj.publishAt||obj.unpublishAt)rows.push(go_)};
  S.pages.forEach(pg=>mk("p",pg,()=>{SUBTAB.pg=pg.id;SUBTAB.pgTab="settings";go("pages")}));
  allSections().forEach(({s,t})=>mk("s",s,()=>VE.open(t,s.id)));
  [["events.items","events"],["announcements.items","announce"],["updates.items","updates"]].forEach(([pa,tab])=>get(S,pa).forEach(it=>mk("i",it,()=>go(tab))));
  rows[i]&&rows[i]();
}

/* ================= Version History & Backups ================= */
function diffSummary(a,b){
  const out=[],cnt=(x)=>x==null?0:Array.isArray(x)?x.length:1;
  const ch=(label,x,y)=>{if(JSON.stringify(x)!==JSON.stringify(y))out.push(label)};
  ch("Homepage layout",a.home,b.home);ch("Global styling",a.design,b.design);ch("Theme",a.theme,b.theme);ch("Navigation",a.navigation,b.navigation);ch("Footer",a.footer,b.footer);ch("SEO",a.seo,b.seo);
  const pa=(a.pages||[]).length,pb=(b.pages||[]).length;if(pa!==pb)out.push(`Pages: ${pa} → ${pb}`);else ch("Pages",a.pages,b.pages);
  const l=(k,n)=>{const x=(a[k]||[]).length||0,y=(b[k]||[]).length||0;if(x!==y)out.push(`${n}: ${x} → ${y}`);else ch(n,a[k],b[k])};
  l("videos","Videos");l("creators","Creators");l("banners","Banners");l("messages","Messages");
  ch("Events",a.events,b.events);ch("Changelog",a.updates,b.updates);ch("Announcements",a.announcements,b.announcements);ch("Applications",a.forms,b.forms);ch("Status board",a.status,b.status);ch("Support",a.support,b.support);ch("Legal",a.legal,b.legal);ch("Animations & presets",[a.animations,a.presets],[b.animations,b.presets]);
  return out;
}
VIEWS.history=()=>`<div class="pagehead"><div><h2>Version History</h2><p class="hint">Every publish is saved by GitHub. Compare any version with what you’re editing, then load it back into the editor and publish to restore it.</p></div></div><div class="card"><div id="vers"><p class="hint">${CFG.offline?"Version history needs a GitHub token.":"Loading…"}</p></div></div>`;
AFTER.history=()=>{
  if(CFG.offline)return;
  getCommits().then(cs=>{
    if(!$("#vers"))return;$("#vers").innerHTML=cs.map((c,i)=>`<div class="ver"><div><b>${esc(c.commit.message.split("\n")[0])}</b><small>${esc(c.commit.author.name)} · ${ago(c.commit.author.date)} · ${fmtDate(c.commit.author.date)}</small><div class="vdiff" data-d="${c.sha}"></div></div><div class="row tight">${i===0?'<span class="tag">Live</span>':""}<button class="btn sm" data-cmp="${c.sha}">Compare</button>${i===0?"":`<button class="btn sm" data-load="${c.sha}">Load</button>`}</div></div>`).join("")||`<p class="hint">No versions yet.</p>`;
    const fetchV=async sha=>normalise(JSON.parse(unb64((await gh(R(`contents/${FILE}?ref=${sha}`))).content)));
    $("#vers").querySelectorAll("[data-cmp]").forEach(b=>b.onclick=async()=>{const d=$(`[data-d="${b.dataset.cmp}"]`);d.textContent="Comparing…";try{const v=await fetchV(b.dataset.cmp),df=diffSummary(v,S);d.innerHTML=df.length?`<span class="hint">Different from your current edit:</span> ${df.map(x=>`<span class="chip draft">${esc(x)}</span>`).join(" ")}`:`<span class="chip live">Same as your current edit</span>`}catch(e){d.textContent="Couldn't compare."}});
    $("#vers").querySelectorAll("[data-load]").forEach(b=>b.addEventListener("click",async()=>{
      if(!await ask("Load this version into the editor? Your current unpublished edits will be replaced (a restore point is saved in Backups first).","Load version"))return;
      try{addSnapshot("Before loading an older version");S=await fetchV(b.dataset.load);touch();toast("Version loaded. Publish to make it live.");go("dash")}catch(e){toast("Couldn't load that version.",true)}}));
  }).catch(()=>{$("#vers").innerHTML=`<p class="hint">Couldn't load history.</p>`});
};
/* local snapshots */
const SNAPKEY="mirage-snapshots";
function snaps(){try{return JSON.parse(store.get(SNAPKEY)||"[]")}catch(e){return[]}}
function addSnapshot(name){const l=snaps();l.unshift({id:sid(),name,at:new Date().toISOString(),data:ser(S)});while(l.length>8||JSON.stringify(l).length>3.8e6)l.pop();store.set(SNAPKEY,JSON.stringify(l))}
VIEWS.backups=()=>{const l=snaps();return `<div class="pagehead"><div><h2>Backups</h2><p class="hint">Keep copies of your whole website configuration: pages, design, content and settings.</p></div></div>
  <div class="grid2 top"><div class="card"><h2>Download</h2><p class="hint">One file with everything you’ve edited, including unpublished changes.</p><div class="row tight wrapr"><button class="btn primary" id="bkDl">Download backup (.json)</button><button class="btn" id="bkZip">Download site bundle (.zip)</button></div><p class="hint" style="margin-top:10px">The bundle holds content.json and the generated pages, ready to drop into the repo.</p></div>
  <div class="card"><h2>Restore from a file</h2><p class="hint">Loads it into the editor so you can review it before publishing.</p><label class="btn" style="cursor:pointer">Choose a backup file<input type="file" id="bkImp" accept="application/json,.json" hidden></label></div></div>
  <div class="card"><div class="dcardhead"><h2>Restore points on this device</h2><button class="btn sm primary" id="bkSnap">Save one now</button></div><p class="hint">Stored in this browser only. A restore point is also saved automatically before you load an older version or a backup.</p>${l.length?l.map(s=>`<div class="ver"><div><b>${esc(s.name)}</b><small>${fmtDate(s.at)} · ${fmtSize(s.data.length)}</small></div><div class="row tight"><button class="btn sm" data-sr="${s.id}">Restore</button><button class="btn sm danger" data-sd="${s.id}">Delete</button></div></div>`).join(""):`<p class="hint">None yet.</p>`}</div>`};
AFTER.backups=p=>{
  const q=s=>p.querySelector(s);
  q("#bkDl").onclick=()=>download(new Blob([ser(S)],{type:"application/json"}),"mirage-backup-"+new Date().toISOString().slice(0,10)+".json");
  q("#bkZip").onclick=async()=>{try{const{files,deletes}=await buildFiles();download(makeZip(files),"mirage-site-bundle.zip");S.generated=JSON.parse(ORIG).generated||[]}catch(e){toast(e.message,true)}};
  q("#bkImp").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=normalise(JSON.parse(await f.text()));addSnapshot("Before loading a backup file");S=j;touch();toast("Backup loaded. Review it, then publish.");go("dash")}catch(x){toast("That file isn't valid.",true)}e.target.value=""};
  q("#bkSnap").onclick=async()=>{const n=await askText("Name this restore point","Manual restore point");if(n){addSnapshot(n);render(true)}};
  p.querySelectorAll("[data-sr]").forEach(b=>b.onclick=async()=>{const s=snaps().find(x=>x.id===b.dataset.sr);if(!s||!await ask("Replace your current edits with this restore point?","Restore"))return;addSnapshot("Before restoring “"+s.name+"”");S=normalise(JSON.parse(s.data));touch();toast("Restored. Review it, then publish.");go("dash")});
  p.querySelectorAll("[data-sd]").forEach(b=>b.onclick=()=>{store.set(SNAPKEY,JSON.stringify(snaps().filter(x=>x.id!==b.dataset.sd)));render(true)});
};

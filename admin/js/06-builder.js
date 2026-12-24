/* Section builder: operations, structure list, inspector, add picker, Homepage Builder, Page Builder */
const CLIP={kind:null,data:null};
function targetOf(t){
  if(t==="home")return{key:"home",path:"home",list:S.home.sections,title:"Homepage"};
  const i=S.pages.findIndex(p=>p.id===t);if(i<0)return null;
  return{key:t,path:"pages."+i,list:S.pages[i].sections,title:S.pages[i].title||"Untitled page",page:S.pages[i]};
}
const secIdx=(t,id)=>targetOf(t).list.findIndex(s=>s.id===id);
const secPath=(t,id)=>{const i=secIdx(t,id);return i<0?null:targetOf(t).path+".sections."+i};
const secOf=(t,id)=>{const T=targetOf(t);return T&&T.list.find(s=>s.id===id)};
function afterStructure(t,sel){const T=targetOf(t);if(!T)return;const n=new Date().toISOString();if(T.page)T.page.updatedAt=n;else S.home.updatedAt=n;touch();if(window.STRUCT_HOOK)STRUCT_HOOK(t,sel);else rerender()}
function addSection(t,type,index){const s=typeof type==="string"?newSection(type):type;if(!s)return null;const T=targetOf(t);const i=index==null?T.list.length:Math.max(0,Math.min(index,T.list.length));T.list.splice(i,0,s);afterStructure(t,s.id);return s}
function addSaved(t,cid,index){const c=S.components.find(x=>x.id===cid);if(!c)return;const s=normSection(clone(c.section));s.id=sid();return addSection(t,s,index)}
function dupSection(t,id){const T=targetOf(t),i=secIdx(t,id);if(i<0)return;const c=normSection(clone(T.list[i]));c.id=sid();c.name=(c.name||"Section")+" copy";if(c.type==="builtin"){toast("Built-in sections can't be duplicated. Use a custom component instead.",true);return}T.list.splice(i+1,0,c);afterStructure(t,c.id)}
async function delSection(t,id,noAsk){const T=targetOf(t),s=T.list.find(x=>x.id===id);if(!s)return;
  if(s.type==="builtin"){s.visible=false;afterStructure(t,id);toast("Built-in sections are hidden rather than deleted. You can show them again any time.");return}
  if(!noAsk&&!await ask(`Delete “${s.name||s.type}”?`,"Delete",true))return;T.list.splice(T.list.indexOf(s),1);afterStructure(t,null)}
function moveSection(t,id,to){const T=targetOf(t),i=secIdx(t,id);if(i<0)return;to=Math.max(0,Math.min(T.list.length-1,to));if(to===i)return;const[s]=T.list.splice(i,1);T.list.splice(to,0,s);afterStructure(t,id)}
function toggleVis(t,id){const s=secOf(t,id);if(!s)return;s.visible=s.visible===false;afterStructure(t,id)}
async function saveAsComponent(t,id){const s=secOf(t,id);if(!s||s.type==="builtin")return toast("Only custom sections can be saved as reusable components.",true);const n=await askText("Name this reusable component",s.name||CATALOG[s.type].name);if(!n)return;const c=clone(s);delete c.id;S.components.push({id:sid(),name:n,type:s.type,section:c});touch();toast("Saved. Find it in the Saved tab when you add a section, or under Design Presets.")}
function copyStyle(t,id,kind){const s=secOf(t,id);CLIP.kind=kind;CLIP.data=clone(kind==="motion"?{anim:s.anim,scroll:s.scroll}:kind==="all"?{style:s.style,anim:s.anim,scroll:s.scroll,hideOn:s.hideOn}:{style:s.style});toast("Copied "+(kind==="motion"?"motion":kind==="all"?"all styling":"appearance")+". Select another section and paste.")}
function pasteStyle(t,id){if(!CLIP.data)return toast("Copy a style first.",true);const s=secOf(t,id);Object.keys(CLIP.data).forEach(k=>{s[k]=clone(CLIP.data[k])});afterStructure(t,id);toast("Style pasted")}
function applyPreset(t,id,preset){const s=secOf(t,id);const p=preset.style?{style:preset.style}:preset.data;Object.keys(p).forEach(k=>{if(k==="style")s.style=Object.assign({},s.style,clone(p.style));else s[k]=clone(p[k])});afterStructure(t,id)}
const allPresets=()=>SECTION_PRESETS.concat(S.presets.section.map(p=>({...p,user:true})));

/* add picker */
function openAddSection(t,index,cb){
  const T=targetOf(t);if(!T)return;let tab="components";
  const missing=t==="home"?BUILTIN_SECTIONS.filter(([r])=>!T.list.some(s=>s.ref===r)):[];
  const m=modal({title:"Add a section",wide:true,html:`<div class="seg" id="apTabs"></div><div id="apBody"></div>`,noFocus:true,onMount:api=>{
    const draw=()=>{
      api.body.querySelector("#apTabs").innerHTML=[["components","Components"],["saved","Saved ("+S.components.length+")"],...(missing.length?[["builtin","Built-in"]]:[]),["templates","Templates"]].map(([k,l])=>`<button class="segb ${tab===k?"on":""}" data-t="${k}">${l}</button>`).join("");
      const b=api.body.querySelector("#apBody");let h="";
      if(tab==="components"){const cats=[...new Set(Object.values(CATALOG).map(c=>c.cat))];h=cats.map(cat=>`<h3 class="cathead">${cat}</h3><div class="apgrid">${Object.entries(CATALOG).filter(([k,c])=>c.cat===cat).map(([k,c])=>`<button class="apc" data-add="${k}"><svg viewBox="0 0 24 24">${CI[k]}</svg><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></button>`).join("")}</div>`).join("")}
      if(tab==="saved")h=S.components.length?`<div class="apgrid">${S.components.map(c=>`<button class="apc" data-saved="${c.id}"><svg viewBox="0 0 24 24">${CI[c.type]||CI.text}</svg><b>${esc(c.name)}</b><span>${esc(CATALOG[c.type]?.name||c.type)}</span></button>`).join("")}</div>`:`<div class="empty">No saved components yet. Use “Save as component” on any section to reuse it.</div>`;
      if(tab==="builtin")h=`<p class="hint">Bring back a built-in homepage section you removed.</p><div class="apgrid">${missing.map(([r,n])=>`<button class="apc" data-bi="${r}"><svg viewBox="0 0 24 24">${CI.builtin}</svg><b>${n}</b><span>${esc(BUILTIN_INFO[r].desc)}</span></button>`).join("")}</div>`;
      if(tab==="templates")h=`<p class="hint">Add a ready-made group of sections.</p><div class="apgrid">${PAGE_TEMPLATES.filter(x=>x.sections.length).map(x=>`<button class="apc" data-tpl="${x.id}"><svg viewBox="0 0 24 24">${CI.cards}</svg><b>${x.name}</b><span>${x.desc}</span></button>`).join("")}</div>`;
      b.innerHTML=h;
      api.body.querySelectorAll("[data-t]").forEach(x=>x.onclick=()=>{tab=x.dataset.t;draw()});
      b.querySelectorAll("[data-add]").forEach(x=>x.onclick=()=>{api.close();const s=addSection(t,x.dataset.add,index);cb&&cb(s)});
      b.querySelectorAll("[data-saved]").forEach(x=>x.onclick=()=>{api.close();const s=addSaved(t,x.dataset.saved,index);cb&&cb(s)});
      b.querySelectorAll("[data-bi]").forEach(x=>x.onclick=()=>{api.close();const s=addSection(t,normSection({id:x.dataset.bi,type:"builtin",ref:x.dataset.bi,name:BUILTIN_INFO[x.dataset.bi].name}),index);cb&&cb(s)});
      b.querySelectorAll("[data-tpl]").forEach(x=>x.onclick=()=>{api.close();const tp=PAGE_TEMPLATES.find(y=>y.id===x.dataset.tpl);let i=index==null?T.list.length:index,last;tp.sections.forEach(ty=>{last=newSection(ty);T.list.splice(i++,0,last)});afterStructure(t,last&&last.id);cb&&cb(last)});
    };draw();
  }});
}

/* structure list (drag & drop) */
function structureHTML(t,sel){
  const T=targetOf(t);
  if(!T.list.length)return `<div class="empty">No sections yet.<br><button class="btn primary sm" data-st="add" style="margin-top:12px">＋ Add a section</button></div>`;
  return T.list.map((s,i)=>{const inf=infoOf(s),st=stateOf({status:s.visible===false?"draft":"published",publishAt:s.publishAt,unpublishAt:s.unpublishAt});
    return `<div class="srow ${s.id===sel?"on":""} ${st!=="live"?"off":""}" draggable="true" data-id="${s.id}"><span class="grip" title="Drag to reorder">⠿</span><span class="sico">${iconOf(s)}</span><button class="sname" data-st="sel"><b>${esc(s.name||inf.name||s.type)}</b><small>${s.type==="builtin"?"Built-in":esc(inf.name||s.type)}${st==="scheduled"?" · scheduled":""}</small></button><button class="ibtn" data-st="vis" title="${s.visible===false?"Show":"Hide"}">${s.visible===false?"◌":"◉"}</button><button class="ibtn" data-st="dup" title="Duplicate">⧉</button><button class="ibtn bad" data-st="del" title="${s.type==="builtin"?"Hide":"Delete"}">✕</button></div>`}).join("")+`<button class="btn sm addrow" data-st="add">＋ Add section</button>`;
}
function mountStructure(box,t,o){
  const T=targetOf(t);let dragId=null;
  box.querySelectorAll(".srow").forEach(r=>{const id=r.dataset.id;
    r.addEventListener("dragstart",e=>{dragId=id;r.classList.add("drag");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",id)}catch(_){}});
    r.addEventListener("dragend",()=>{dragId=null;r.classList.remove("drag");box.querySelectorAll(".over").forEach(x=>x.classList.remove("over"))});
    r.addEventListener("dragover",e=>{if(!dragId)return;e.preventDefault();r.classList.add("over")});r.addEventListener("dragleave",()=>r.classList.remove("over"));
    r.addEventListener("drop",e=>{e.preventDefault();if(!dragId||dragId===id)return;moveSection(t,dragId,secIdx(t,id))});
    r.querySelector('[data-st=sel]').onclick=()=>o.select(id);
    r.querySelector('[data-st=vis]').onclick=e=>{e.stopPropagation();toggleVis(t,id)};
    r.querySelector('[data-st=dup]').onclick=e=>{e.stopPropagation();dupSection(t,id)};
    r.querySelector('[data-st=del]').onclick=e=>{e.stopPropagation();delSection(t,id)};
    r.addEventListener("keydown",e=>{if(e.altKey&&e.key==="ArrowUp"){e.preventDefault();moveSection(t,id,secIdx(t,id)-1)}if(e.altKey&&e.key==="ArrowDown"){e.preventDefault();moveSection(t,id,secIdx(t,id)+1)}});
  });
  box.querySelectorAll('[data-st=add]').forEach(b=>b.onclick=()=>openAddSection(t,null,s=>s&&o.select(s.id)));
}

/* inspector */
const INSP_TABS=[["content","Content"],["layout","Layout"],["style","Style"],["motion","Motion"],["vis","Show"]];
function builtinContent(sec,t){
  const r=sec.ref,sp=secPath(t,sec.id);
  if(r==="hero")return `${FDS([{k:"hero.tag",l:"Small tag above the title"},{k:"hero.titleLine1",l:"Title line 1 (white)"},{k:"hero.titleLine2",l:"Title line 2 (accent colour)"},{k:"hero.text",t:"area",rows:4,l:"Intro paragraph"}],"")}
   <h4 class="sub">Buttons</h4>${FDS([{k:"hero.buttonLabel",l:"Main button label"},{k:"buttonUrl",l:"Main button link",ph:"#videos"},{k:"buttonStyle",t:"select",l:"Main button style",opts:[["","Site default"],...BTN_STYLES]},{k:"button2Label",l:"Second button label (optional)"},{k:"button2Url",l:"Second button link"},{k:"button2Style",t:"select",l:"Second button style",opts:BTN_STYLES,def:"secondary"}],sp+".props")}
   <h4 class="sub">Animated title</h4>${FD({k:"titleFx",t:"select",l:"Title effect",opts:TFX_OPTS},sp+".props")}${FD({k:"align",t:"seg",l:"Text alignment",opts:[["","Default"],["center","Centered"]]},sp+".props")}`;
  if(r==="videos")return FDS([{k:"sections.videosEyebrow",l:"Small label"},{k:"sections.videosTitle",l:"Heading"},{k:"sections.videosNote",t:"area",rows:3,l:"Note beside the heading (clear it to hide it)"},{k:"videoRail.speed",t:"range",l:"Scroll speed (0 = still)",min:0,max:140,step:2,def:44,unit:" px/s"}],"")+`<button class="btn sm" data-goto="videos">Manage videos →</button>`;
  if(r==="event")return FDS([{k:"sections.eventTitle",l:"Heading"}],"")+`<p class="hint">Shows the next event that has a start time.</p><button class="btn sm" data-goto="events">Manage events →</button>`;
  if(r==="socials")return FDS([{k:"sections.socialsTitle",l:"Heading"},{k:"sections.socialsText",t:"area",rows:2,l:"Text"}],"")+`<button class="btn sm" data-goto="footer">Manage links →</button>`;
  if(r==="join")return FDS([{k:"sections.joinTitle",l:"Heading"},{k:"sections.joinText",t:"area",rows:3,l:"Text"}],"")+`<button class="btn sm" data-goto="forms">Manage roles →</button>`;
  if(r==="creators")return FDS([{k:"sections.creatorsEyebrow",l:"Small label"},{k:"sections.creatorsTitle",l:"Heading"}],"")+`<button class="btn sm" data-goto="creators">Manage creators →</button>`;
  if(r==="status")return FDS([{k:"status.homeTitle",l:"Heading"}],"")+`<button class="btn sm" data-goto="status">Edit status board →</button>`;
  if(r==="info")return FDS([{k:"disclaimer.title",l:"Disclaimer title"},{k:"eula.title",l:"EULA title"},{k:"eula.text",t:"area",rows:2,l:"EULA text"},{k:"eula.buttonLabel",l:"EULA button label"},{k:"eula.url",t:"url",l:"EULA link"}],"");
  return"";
}
function inspectorHTML(t,id,tab){
  const sec=secOf(t,id);if(!sec)return `<div class="empty">Select a section to edit it.</div>`;
  const sp=secPath(t,id),inf=infoOf(sec),custom=sec.type!=="builtin";
  const tabs=`<div class="seg sm itabs">${INSP_TABS.map(([k,l])=>`<button class="segb ${k===tab?"on":""}" data-itab="${k}">${l}</button>`).join("")}</div>`;
  let body="";
  if(tab==="content")body=custom?FDS(CATALOG[sec.type].fields,sp+".props"):builtinContent(sec,t);
  if(tab==="layout")body=grid2(FD({k:"padTop",t:"numopt",l:"Space above (px)",ph:"Default",min:0,max:400},sp+".style")+FD({k:"padBottom",t:"numopt",l:"Space below (px)",ph:"Default",min:0,max:400},sp+".style"))
    +FD({k:"minHeight",t:"numopt",l:"Minimum height (px)",ph:"Auto",min:0,max:1400},sp+".style")
    +(custom?FD({k:"width",t:"seg",l:"Content width",opts:[["","Standard"],["narrow","Narrow"],["wide","Wide"],["full","Full screen"]]},sp+".style")+FD({k:"align",t:"seg",l:"Text alignment",opts:[["","Left"],["center","Centre"],["right","Right"]]},sp+".style"):"")
    +SW("Boxed panel with rounded corners",sp+".style.boxed")+(sec.style.boxed?FD({k:"radius",t:"range",l:"Corner radius",min:0,max:60,unit:"px",def:20},sp+".style"):"")
    +(custom?FD({k:"anchor",l:"Anchor ID (for links like #faq)",ph:"e.g. faq"},sp+".style"):"");
  if(tab==="style")body=`<div data-w="bg" data-path="${sp}.style.bg" data-spec='{"l":"Background"}'></div>${FD({k:"textColor",t:"ocolor",l:"Text colour"},sp+".style")}
    <h4 class="sub">Copy & presets</h4><div class="row tight wrapr"><button class="btn sm" data-sty="copy-style">Copy appearance</button><button class="btn sm" data-sty="copy-motion">Copy motion</button><button class="btn sm" data-sty="copy-all">Copy all</button><button class="btn sm" data-sty="paste" ${CLIP.data?"":"disabled"}>Paste</button></div>
    <div class="row tight" style="margin-top:8px"><select data-sty="preset"><option value="">Apply a style preset…</option>${allPresets().map(p=>`<option value="${p.id}">${esc(p.name)}${p.user?" ★":""}</option>`).join("")}</select><button class="btn sm" data-sty="save-preset">Save as preset</button></div>
    <div class="row tight" style="margin-top:8px"><button class="btn sm" data-sty="all-page">Apply this style to every section on this page</button></div>`;
  if(tab==="motion")body=(inf.parts||[]).concat([]).length||true?`<div data-w="anim" data-path="${sp}.anim.section" data-spec='{"l":"Whole section"}'></div>`+(inf.parts||[]).map(([k,l])=>`<div data-w="anim" data-path="${sp}.anim.${k}" data-spec='${esc(JSON.stringify({l,group:k==="items"}))}'></div>`).join("")+`<h4 class="sub">Scroll effects</h4>${FD({k:"parallax",t:"range",l:"Background parallax",min:0,max:100,unit:"%",def:0},sp+".scroll")}${SW("Fade content as it scrolls away",sp+".scroll.fade")}${SW("Slowly zoom the background while scrolling",sp+".scroll.zoom")}<p class="hint">Visitors who prefer reduced motion never see these effects.</p>`:"";
  if(tab==="vis"){
    const hid=sec.hide||[];
    body=`${FD({k:"name",l:"Section name (only you see this)"},sp)}${SW("Visible on the site",sp+".visible")}${grid2(FD({k:"publishAt",t:"dt",l:"Show from"},sp)+FD({k:"unpublishAt",t:"dt",l:"Hide after"},sp))}
      <h4 class="sub">Individual elements</h4>${(inf.elements||[]).length?`<div class="chk">${inf.elements.map(([k,l])=>`<label class="sw"><input type="checkbox" data-hide="${k}" ${hid.includes(k)?"":"checked"}><i></i><span>${l}</span></label>`).join("")}</div>`:`<p class="hint">Nothing to hide here.</p>`}
      <h4 class="sub">Hide on devices</h4><div class="chk">${SW("Phones",sp+".hideOn.mobile")}${SW("Tablets",sp+".hideOn.tablet")}${SW("Desktop",sp+".hideOn.desktop")}</div>
      <h4 class="sub">Actions</h4><div class="row tight wrapr"><button class="btn sm" data-sty="dup" ${custom?"":"disabled"}>Duplicate</button>${custom?`<button class="btn sm" data-sty="save-comp">Save as component</button>`:""}<button class="btn sm danger" data-sty="del">${custom?"Delete":"Hide"}</button></div>`;
  }
  return `<div class="insp"><div class="ihead"><span class="sico">${iconOf(sec)}</span><div><b>${esc(sec.name||inf.name)}</b><small>${esc(inf.name||sec.type)}</small></div></div>${tabs}<div class="ibody">${body}</div></div>`;
}
function mountInspector(box,t,id,onTab){
  const sec=secOf(t,id);if(!sec)return;
  bindAll(box);wireWidgets(box);
  box.querySelectorAll("[data-itab]").forEach(b=>b.onclick=()=>{SUBTAB.itab=b.dataset.itab;onTab()});
  box.querySelectorAll("[data-hide]").forEach(c=>c.addEventListener("change",()=>{const k=c.dataset.hide;sec.hide=(sec.hide||[]).filter(x=>x!==k);if(!c.checked)sec.hide.push(k);touch();if(window.VE_changed)VE_changed()}));
  const nm=box.querySelector('[data-bind$=".name"]');if(nm)nm.addEventListener("input",()=>{if(window.STRUCT_NAME)STRUCT_NAME()});
  const q=a=>box.querySelector(`[data-sty="${a}"]`);
  const on=(a,f)=>{const x=q(a);if(x)x.addEventListener("click",f)};
  on("copy-style",()=>{copyStyle(t,id,"style");onTab()});on("copy-motion",()=>{copyStyle(t,id,"motion");onTab()});on("copy-all",()=>{copyStyle(t,id,"all");onTab()});on("paste",()=>pasteStyle(t,id));
  on("dup",()=>dupSection(t,id));on("del",()=>delSection(t,id));on("save-comp",()=>saveAsComponent(t,id));
  on("save-preset",async()=>{const n=await askText("Name this style preset");if(!n)return;S.presets.section.push({id:sid(),name:n,data:{style:clone(sec.style),anim:clone(sec.anim),scroll:clone(sec.scroll)}});touch();toast("Saved preset “"+n+"”");onTab()});
  on("all-page",async()=>{if(!await ask("Copy this section’s appearance to every other section on the page?","Apply"))return;const T=targetOf(t);T.list.forEach(s=>{if(s.id!==id){s.style=Object.assign({},s.style,{bg:clone(sec.style.bg),padTop:sec.style.padTop,padBottom:sec.style.padBottom,textColor:sec.style.textColor})}});afterStructure(t,id)});
  const ps=q("preset");if(ps)ps.onchange=()=>{const p=allPresets().find(x=>x.id===ps.value);if(p)applyPreset(t,id,p)};
}

/* ================= Homepage Builder ================= */
VIEWS.homebuilder=()=>{
  const cur=sub("hb","sections"),sel=SUBTAB.hbSel&&secOf("home",SUBTAB.hbSel)?SUBTAB.hbSel:(S.home.sections[0]||{}).id;SUBTAB.hbSel=sel;
  return `<div class="pagehead"><div><h2>Homepage Builder</h2><p class="hint">Arrange, style and animate every section of your homepage. Changes preview on the right and go live when you publish.</p></div><div class="row tight"><button class="btn" id="hbVe">Open in Visual Editor</button><button class="btn primary" id="hbAdd">＋ Add section</button></div></div>
  ${subtabs("hb",[["sections","Sections"],["page","Page settings"],["text","Text & labels"]],cur)}
  ${cur==="sections"?`<div class="split2"><div class="card sticky"><h3 style="margin-top:0">Sections <small class="hint">drag to reorder</small></h3><div id="hbList" class="slist">${structureHTML("home",sel)}</div></div><div class="card" id="hbInsp">${inspectorHTML("home",sel,sub("itab","content"))}</div></div>`
   :cur==="page"?`<div class="card"><h2>Homepage background</h2><p class="hint">Sits behind the whole page (behind the sections' own backgrounds).</p><div data-w="bg" data-path="home.bg" data-spec='{}'></div></div><div class="card"><h2>Search & sharing</h2>${FDS([{k:"title",l:"Page title"},{k:"description",t:"area",rows:2,l:"Description"},{k:"image",t:"image",l:"Sharing image"}],"seo.pages.home")}<p class="hint">More options under Website → SEO.</p></div>`
   :`<div class="homeText">${VIEWS.homeText()}</div>`}`;
};
AFTER.homebuilder=p=>{
  wireSubtabs(p);
  const draw=()=>{const sel=SUBTAB.hbSel;const L=p.querySelector("#hbList");if(!L)return;L.innerHTML=structureHTML("home",sel);mountStructure(L,"home",{select:id=>{SUBTAB.hbSel=id;draw()}});const I_=p.querySelector("#hbInsp");I_.innerHTML=inspectorHTML("home",sel,sub("itab","content"));mountInspector(I_,"home",sel,draw)};
  window.STRUCT_HOOK=(t,sel)=>{if(sel)SUBTAB.hbSel=sel;else if(!secOf("home",SUBTAB.hbSel))SUBTAB.hbSel=(S.home.sections[0]||{}).id;draw()};
  window.STRUCT_NAME=()=>{const L=p.querySelector("#hbList");if(!L)return;const s=secOf("home",SUBTAB.hbSel),r=L.querySelector(`.srow[data-id="${SUBTAB.hbSel}"] .sname b`);if(r&&s)r.textContent=s.name||""};
  if(sub("hb","sections")==="sections")draw();
  p.querySelector("#hbAdd").onclick=()=>openAddSection("home",null,s=>s&&(SUBTAB.hbSel=s.id));
  p.querySelector("#hbVe").onclick=()=>{VE.open("home",SUBTAB.hbSel)};
  if(sub("hb","sections")==="text")AFTER.homeText&&AFTER.homeText(p);
};

/* ================= Page Builder ================= */
const PAGE_ICON='<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>';
function newPage(title,tplId,slug){
  const tpl=PAGE_TEMPLATES.find(x=>x.id===tplId)||PAGE_TEMPLATES[0];const n=new Date().toISOString();
  const p=normaliseOnePage({id:sid(),title,slug:slug||slugify(title),status:"draft",createdAt:n,updatedAt:n,sections:tpl.sections.map(newSection)});
  if(tplId==="landing"||tplId==="recruit"||tplId==="event"){const h=p.sections[0];if(h&&h.type==="hero"){h.props.title=title;}}
  S.pages.push(p);return p;
}
function normaliseOnePage(p){const base=Object.assign({id:sid(),title:"",slug:"",description:"",status:"draft",publishAt:"",unpublishAt:"",createdAt:"",updatedAt:"",nav:{show:false,label:""},seo:{title:"",description:"",image:"",noindex:false,canonical:"",ogTitle:""},layout:{width:"",showNav:true,showFooter:true,bg:{type:"none"}},sections:[]},p);base.sections=base.sections.map(normSection);return base}
function newPageWizard(){
  let pick="landing",slugEdited=false;
  modal({title:"Create a new page",wide:true,html:`<div class="grid2">${`<label class="f"><span>Page title</span><input type="text" id="npT" placeholder="e.g. Join the team"></label><label class="f"><span>URL</span><input type="text" id="npS" placeholder="join-the-team"></label>`}</div><p class="hint" id="npH">Your page will live at <b>${esc(location.origin.replace("/admin",""))}/<span id="npU">…</span>/</b></p><h3>Start from</h3><div class="apgrid" id="npTpl">${PAGE_TEMPLATES.map(x=>`<button class="apc ${x.id===pick?"on":""}" data-p="${x.id}"><svg viewBox="0 0 24 24">${PAGE_ICON}</svg><b>${x.name}</b><span>${x.desc}</span></button>`).join("")}</div>`,
  buttons:[{label:"Cancel",fn:a=>a.close()},{label:"Create page",cls:"primary",fn:a=>{
    const t=a.body.querySelector("#npT").value.trim(),s=a.body.querySelector("#npS").value.trim();
    if(!t)return toast("Give the page a title.",true);if(!slugOk(s))return toast("That URL isn't allowed. Use lowercase letters, numbers and hyphens, and avoid names the site already uses.",true);
    if(S.pages.some(p=>p.slug===s))return toast("Another page already uses that URL.",true);
    const p=newPage(t,pick,s);a.close();SUBTAB.pg=p.id;SUBTAB.pgTab="sections";SUBTAB.pgSel=(p.sections[0]||{}).id;touch();go("pages");toast("Page created as a draft")}}],
  onMount:a=>{const T=a.body.querySelector("#npT"),Sx=a.body.querySelector("#npS"),U=a.body.querySelector("#npU");
    T.oninput=()=>{if(!slugEdited)Sx.value=slugify(T.value);U.textContent=Sx.value};Sx.oninput=()=>{slugEdited=true;U.textContent=Sx.value};
    a.body.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{pick=b.dataset.p;a.body.querySelectorAll("[data-p]").forEach(x=>x.classList.toggle("on",x===b))})}});
}
function pageCard(p){
  const st=stateOf(p),n=p.sections.length,live=st==="live";
  return `<div class="pcard" data-id="${p.id}"><div class="pcardtop"><svg viewBox="0 0 24 24">${PAGE_ICON}</svg>${chip(st)}</div><h3>${esc(p.title||"Untitled")}</h3><a class="purl" href="${esc(pageLiveUrl(p))}" target="_blank" rel="noopener">/${esc(p.slug||"…")}/</a>
  <div class="pmeta"><span>${n} section${n===1?"":"s"}</span>${p.nav.show?"<span>In navigation</span>":""}${p.publishAt&&st==="scheduled"?`<span>Goes live ${esc(fmtDate(p.publishAt))}</span>`:""}<span>Edited ${p.updatedAt?ago(p.updatedAt):"never"}</span></div>
  <div class="row tight wrapr"><button class="btn sm primary" data-pa="edit">Edit</button><button class="btn sm" data-pa="ve">Visual editor</button><button class="btn sm" data-pa="prev">Preview</button><button class="btn sm" data-pa="dup">Duplicate</button><button class="btn sm danger" data-pa="del">Delete</button></div></div>`;
}
VIEWS.pages=()=>{
  const pid=SUBTAB.pg,p=pid&&S.pages.find(x=>x.id===pid);
  if(!p){SUBTAB.pg=null;
    return `<div class="pagehead"><div><h2>Page Builder</h2><p class="hint">Create entirely new pages with their own address, look, navigation entry and SEO. No code needed.</p></div><button class="btn primary" id="pgNew">＋ New page</button></div>
    ${S.pages.length?`<div class="pgrid">${S.pages.map(pageCard).join("")}</div>`:`<div class="card hero-empty"><h2>No custom pages yet</h2><p class="hint">Start from a template: a landing page, FAQ, recruitment page, event page and more.</p><div class="apgrid">${PAGE_TEMPLATES.filter(x=>x.id!=="blank").map(x=>`<button class="apc" data-tpl="${x.id}"><svg viewBox="0 0 24 24">${PAGE_ICON}</svg><b>${x.name}</b><span>${x.desc}</span></button>`).join("")}</div></div>`}
    <div class="card"><h3 style="margin-top:0">Built-in pages</h3><p class="hint">These keep their layout. Change their title and description under Website → SEO, and their links under Navigation.</p><div class="chips">${BUILTIN_PAGES.map(([u,n])=>`<a class="chip live" href="${u}" target="_blank" rel="noopener">${n}</a>`).join("")}</div></div>`;
  }
  const tab=sub("pgTab","sections"),i=S.pages.indexOf(p),sel=SUBTAB.pgSel&&secOf(p.id,SUBTAB.pgSel)?SUBTAB.pgSel:(p.sections[0]||{}).id;SUBTAB.pgSel=sel;
  const base="pages."+i,st=stateOf(p);
  const head=`<div class="pagehead"><div class="row"><button class="btn sm" id="pgBack">← All pages</button><div><h2 style="margin:0">${esc(p.title||"Untitled")} ${chip(st)}</h2><a class="purl" href="${esc(pageLiveUrl(p))}" target="_blank" rel="noopener">/${esc(p.slug)}/</a></div></div><div class="row tight"><button class="btn" id="pgVe">Visual editor</button><button class="btn" id="pgPrev">Preview</button></div></div>${subtabs("pgTab",[["sections","Sections"],["settings","Settings"],["seo","SEO"],["look","Appearance"]],tab)}`;
  if(tab==="sections")return head+`<div class="split2"><div class="card sticky"><h3 style="margin-top:0">Sections <small class="hint">drag to reorder</small></h3><div id="pgList" class="slist">${structureHTML(p.id,sel)}</div></div><div class="card" id="pgInsp">${inspectorHTML(p.id,sel,sub("itab","content"))}</div></div>`;
  if(tab==="settings")return head+`<div class="card"><h2>Page details</h2>${FDS([{k:"title",l:"Page title",after:"pgTitleChanged"}],base)}${FD({k:"slug",l:"URL",help:"lowercase letters, numbers, hyphens",after:"slugCheck"},base)}<p class="hint" id="slugMsg"></p>${FD({k:"description",t:"area",rows:2,l:"Short description (used for search and sharing)"},base)}</div>
   <div class="card"><h2>Publishing</h2>${FD({k:"status",t:"select",l:"Status",opts:[["draft","Draft: not on the site"],["published","Published"],["archived","Archived: hidden, kept for later"]],after:"pageStatusChanged"},base)}${grid2(FD({k:"publishAt",t:"dt",l:"Go live at (optional)"},base)+FD({k:"unpublishAt",t:"dt",l:"Take down at (optional)"},base))}<p class="hint">Set “Published” plus a future go-live time to schedule it. The page appears automatically at that moment. Nothing needs publishing again.</p></div>
   <div class="card"><h2>Navigation & layout</h2>${SW("Show in the site navigation",base+".nav.show").replace("<input ",'<input data-after="pageNavSync" ')}${p.nav.show?FD({k:"label",l:"Menu label (blank = page title)",after:"pageNavSync"},base+".nav"):""}${FD({k:"width",t:"seg",l:"Page width",opts:[["","Standard"],["narrow","Narrow"],["wide","Wide"],["full","Full width"]]},base+".layout")}${SW("Show the top navigation bar",base+".layout.showNav")}${SW("Show the footer",base+".layout.showFooter")}</div>
   <div class="card"><h2>Danger zone</h2><div class="row tight"><button class="btn" id="pgDup">Duplicate page</button><button class="btn danger" id="pgDel">Delete page</button></div></div>`;
  if(tab==="seo"){const base2=(S.seo.canonicalBase||"").replace(/\/$/,""),t=p.seo.title||p.title,d=p.seo.description||p.description||S.seo.description;
    return head+`<div class="grid2 top"><div class="card"><h2>Search & social</h2>${FDS([{k:"title",l:"SEO title",ph:p.title,after:"seoPrev"},{k:"description",t:"area",rows:3,l:"Meta description",ph:p.description,help:"about 150 characters",after:"seoPrev"},{k:"ogTitle",l:"Social share title (optional)"},{k:"image",t:"image",l:"Social share image"},{k:"canonical",t:"url",l:"Canonical URL (optional)"},{k:"noindex",t:"toggle",l:"Ask search engines not to list this page"}],base+".seo")}</div>
      <div class="card"><h2>Preview</h2><div class="serp" id="serp"></div><div class="og" id="og"></div></div></div>`}
  if(tab==="look")return head+`<div class="card"><h2>Page background</h2><p class="hint">Behind the whole page. Each section can add its own background on top.</p><div data-w="bg" data-path="${base}.layout.bg" data-spec='{}'></div></div>`;
};
function seoPrevDraw(){const p=S.pages.find(x=>x.id===SUBTAB.pg);if(!p||!$("#serp"))return;const base=(S.seo.canonicalBase||"").replace(/^https?:\/\//,"").replace(/\/$/,"");const t=p.seo.title||p.title,tt=(S.seo.titleTemplate||"%s").replace("%s",t),d=p.seo.description||p.description||S.seo.description||"No description yet. Search engines will pick text from the page.";const len=(p.seo.description||p.description||"").length;
  $("#serp").innerHTML=`<small>${esc(base)} › ${esc(p.slug)}</small><b>${esc(tt.slice(0,62))}${tt.length>62?"…":""}</b><p>${esc(d.slice(0,160))}${d.length>160?"…":""}</p><em class="${len>160||(len&&len<70)?"warn":"ok"}">${len} characters${len>160?" (too long)":len&&len<70?" (a little short)":""}</em>`;
  const img=p.seo.image||S.seo.image;$("#og").innerHTML=`${img?`<img src="${esc(mediaUrl(img))}" alt="">`:`<div class="noimg">No share image</div>`}<div><small>${esc(base)}</small><b>${esc(p.seo.ogTitle||tt)}</b></div>`}
function pgTitleChanged(){const p=S.pages.find(x=>x.id===SUBTAB.pg);if(p){p.updatedAt=new Date().toISOString()}}
function slugCheck(n){const v=n.value.toLowerCase().replace(/\s+/g,"-").replace(/[^a-z0-9\-\/]/g,"").replace(/\/{2,}/g,"/").replace(/^\/|\/$/g,"");if(v!==n.value){n.value=v;const p=S.pages.find(x=>x.id===SUBTAB.pg);if(p)p.slug=v}
  const m=$("#slugMsg"),p=S.pages.find(x=>x.id===SUBTAB.pg);if(!m||!p)return;
  if(!v)m.textContent="Enter a URL.";else if(!slugOk(v))m.innerHTML=`<span class="bad">That URL isn't allowed. Use lowercase letters, numbers and hyphens, and avoid names the site already uses.</span>`;
  else if(S.pages.some(x=>x!==p&&x.slug===v))m.innerHTML=`<span class="bad">Another page already uses this URL.</span>`;else m.innerHTML=`<span class="ok">✓ Will be published at ${esc(location.origin.replace(/\/admin.*/,""))}/${esc(v)}/</span>`}
function pageStatusChanged(){const p=S.pages.find(x=>x.id===SUBTAB.pg);if(p)p.updatedAt=new Date().toISOString()}
function pageNavSync(){const p=S.pages.find(x=>x.id===SUBTAB.pg);if(!p)return;syncPageNav(p);if(sub("pgTab")==="settings"&&!window._navRend){window._navRend=1;setTimeout(()=>{window._navRend=0;rerender()},0)}}
AFTER.pages=p=>{
  wireSubtabs(p);
  const q=s=>p.querySelector(s);
  if(q("#pgNew"))q("#pgNew").onclick=newPageWizard;
  p.querySelectorAll("[data-tpl]").forEach(b=>b.onclick=()=>{const tp=PAGE_TEMPLATES.find(x=>x.id===b.dataset.tpl);const pg=newPage(tp.name,tp.id,slugify(tp.name));SUBTAB.pg=pg.id;SUBTAB.pgTab="sections";SUBTAB.pgSel=(pg.sections[0]||{}).id;touch();render();toast("Page created as a draft")});
  p.querySelectorAll(".pcard").forEach(c=>{const id=c.dataset.id,pg=S.pages.find(x=>x.id===id);
    c.querySelector('[data-pa=edit]').onclick=()=>{SUBTAB.pg=id;SUBTAB.pgTab="sections";render()};
    c.querySelector('[data-pa=ve]').onclick=()=>VE.open(id);
    c.querySelector('[data-pa=prev]').onclick=()=>{go("preview",{pvTarget:id})};
    c.querySelector('[data-pa=dup]').onclick=()=>dupPage(id);
    c.querySelector('[data-pa=del]').onclick=()=>delPage(id)});
  const pg=S.pages.find(x=>x.id===SUBTAB.pg);if(!pg)return;
  if(q("#pgBack"))q("#pgBack").onclick=()=>{SUBTAB.pg=null;render()};
  if(q("#pgVe"))q("#pgVe").onclick=()=>VE.open(pg.id,SUBTAB.pgSel);
  if(q("#pgPrev"))q("#pgPrev").onclick=()=>go("preview",{pvTarget:pg.id});
  if(q("#pgDup"))q("#pgDup").onclick=()=>dupPage(pg.id);if(q("#pgDel"))q("#pgDel").onclick=()=>delPage(pg.id);
  const draw=()=>{const sel=SUBTAB.pgSel;const L=q("#pgList");if(!L)return;L.innerHTML=structureHTML(pg.id,sel);mountStructure(L,pg.id,{select:id=>{SUBTAB.pgSel=id;draw()}});const I_=q("#pgInsp");I_.innerHTML=inspectorHTML(pg.id,sel,sub("itab","content"));mountInspector(I_,pg.id,sel,draw)};
  window.STRUCT_HOOK=(t,sel)=>{if(sel)SUBTAB.pgSel=sel;else if(!secOf(pg.id,SUBTAB.pgSel))SUBTAB.pgSel=(pg.sections[0]||{}).id;draw()};
  window.STRUCT_NAME=()=>{const L=q("#pgList"),s=secOf(pg.id,SUBTAB.pgSel),r=L&&L.querySelector(`.srow[data-id="${SUBTAB.pgSel}"] .sname b`);if(r&&s)r.textContent=s.name||""};
  if(sub("pgTab","sections")==="sections")draw();
  if(sub("pgTab")==="seo")seoPrevDraw();if(sub("pgTab")==="settings")slugCheck(q('[data-bind$=".slug"]'));
};
function dupPage(id){const p=S.pages.find(x=>x.id===id);if(!p)return;const c=clone(p);c.id=sid();c.title=p.title+" (copy)";let s=p.slug+"-copy",k=2;while(S.pages.some(x=>x.slug===s))s=p.slug+"-copy-"+k++;c.slug=s;c.status="draft";c.nav={show:false,label:""};c.sections=c.sections.map(x=>({...x,id:sid()}));c.createdAt=c.updatedAt=new Date().toISOString();S.pages.push(c);touch();SUBTAB.pg=c.id;render();toast("Duplicated as a draft")}
async function delPage(id){const p=S.pages.find(x=>x.id===id);if(!p||!await ask(`Delete “${p.title}”? Its address will stop working after you publish.`,"Delete page",true))return;S.pages.splice(S.pages.indexOf(p),1);S.navigation.items=S.navigation.items.filter(x=>x.pageId!==id);SUBTAB.pg=null;touch();render();toast("Page deleted")}
function seoPrev(){seoPrevDraw()}

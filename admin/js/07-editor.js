/* Visual Editor: live canvas + structure + inspector */
const VE={
  t:"home",sel:null,device:"desktop",drafts:true,timer:0,typing:false,loaded:false,
  open(t,sel){SUBTAB.veT=t;SUBTAB.veSel=sel||null;go("editor")},
  leave(){window.removeEventListener("resize",VE.fit);window.VE_changed=null;window.STRUCT_HOOK=null;window.removeEventListener("message",VE._msg)},
  frame(){return document.getElementById("veFrame")},
  url(){const q="?preview=1&edit=1"+(VE.drafts?"&drafts=1":"")+"&_="+Date.now();return VE.t==="home"?"../"+q:"../preview/"+q+"&page="+encodeURIComponent(VE.t)},
  load(){store.set("mirage-preview",JSON.stringify(S));VE.loaded=false;VE.frame().src=VE.url()},
  push(){const f=VE.frame();if(!f||!f.contentWindow||!VE.loaded)return;store.set("mirage-preview",JSON.stringify(S));f.contentWindow.postMessage({mi:"ve-host",type:"content",content:JSON.parse(JSON.stringify(S))},location.origin);if(VE.sel)f.contentWindow.postMessage({mi:"ve-host",type:"select",id:VE.sel},location.origin)},
  queue(){clearTimeout(VE.timer);VE.timer=setTimeout(()=>{if(!VE.typing)VE.push()},50)},
  select(id,scroll){VE.sel=id;SUBTAB.veSel=id;VE.renderLeft();VE.renderInsp();const f=VE.frame();if(f&&f.contentWindow&&VE.loaded)f.contentWindow.postMessage({mi:"ve-host",type:"select",id,scroll:!!scroll},location.origin)},
  renderLeft(){
    const box=document.getElementById("veStruct");if(!box)return;
    box.innerHTML=structureHTML(VE.t,VE.sel);mountStructure(box,VE.t,{select:id=>VE.select(id,true)});
    const lt=sub("veLeft","structure");
    document.querySelectorAll("[data-vl]").forEach(b=>b.classList.toggle("on",b.dataset.vl===lt));
    document.getElementById("veStructW").hidden=lt!=="structure";document.getElementById("veAddW").hidden=lt!=="add";
  },
  renderInsp(){
    const box=document.getElementById("veInsp");if(!box)return;
    const sec=VE.sel&&secOf(VE.t,VE.sel);
    if(!sec){
      const T=targetOf(VE.t);
      box.innerHTML=`<div class="insp"><div class="ihead"><span class="sico"><svg viewBox="0 0 24 24">${CI.hero}</svg></span><div><b>${esc(T.title)}</b><small>Page settings</small></div></div><div class="ibody"><p class="hint">Click any section in the preview to edit it. Double-click text to edit it right on the page. Drag the ⠿ handle to rearrange.</p>${VE.t==="home"?`<div data-w="bg" data-path="home.bg" data-spec='{"l":"Page background"}'></div>`:`<div data-w="bg" data-path="${T.path}.layout.bg" data-spec='{"l":"Page background"}'></div><button class="btn sm" id="veSettings">Page settings & SEO →</button>`}<button class="btn primary" id="veAddBtn" style="margin-top:10px">＋ Add a section</button></div></div>`;
      bindAll(box);wireWidgets(box);const s=box.querySelector("#veSettings");if(s)s.onclick=()=>{SUBTAB.pg=VE.t;SUBTAB.pgTab="settings";go("pages")};box.querySelector("#veAddBtn").onclick=()=>openAddSection(VE.t,null,s=>s&&VE.select(s.id,true));return;
    }
    box.innerHTML=inspectorHTML(VE.t,VE.sel,sub("itab","content"));mountInspector(box,VE.t,VE.sel,()=>VE.renderInsp());
  },
  structChanged(t,sel){if(sel&&secOf(VE.t,sel))VE.sel=sel;else if(!secOf(VE.t,VE.sel))VE.sel=null;SUBTAB.veSel=VE.sel;VE.renderLeft();VE.renderInsp();VE.queue()},
  afterRestore(){VE.sel=secOf(VE.t,VE.sel)?VE.sel:null;if(!targetOf(VE.t))VE.t="home";VE.renderLeft();VE.renderInsp();VE.queue()},
  _msg(e){
    if(e.origin!==location.origin||!e.data||e.data.mi!=="ve")return;const m=e.data;
    if(m.type==="select")VE.select(m.id);
    else if(m.type==="action"){const id=m.id,a=m.action;
      if(a==="up")moveSection(VE.t,id,secIdx(VE.t,id)-1);else if(a==="down")moveSection(VE.t,id,secIdx(VE.t,id)+1);else if(a==="dup")dupSection(VE.t,id);else if(a==="hide")toggleVis(VE.t,id);else if(a==="del")delSection(VE.t,id)}
    else if(m.type==="addAt")openAddSection(VE.t,m.index,s=>s&&VE.select(s.id,true));
    else if(m.type==="reorder")moveSection(VE.t,m.id,m.to);
    else if(m.type==="text"){VE.typing=true;set(S,m.path,m.value);touch();const sec=VE.sel&&secOf(VE.t,VE.sel);if(sec)VE.syncField(m.path,m.value)}
    else if(m.type==="textDone"){VE.typing=false;VE.renderInsp();VE.queue()}
  },
  syncField(path,v){const i=document.querySelector(`#veInsp [data-bind="${path}"]`);if(i&&i!==document.activeElement)i.value=v},
  setDevice(d){VE.device=d;VE.fit();document.querySelectorAll("[data-dev]").forEach(b=>b.classList.toggle("on",b.dataset.dev===d))},
  fit(){const st=document.querySelector(".vestage"),dv=document.getElementById("veDev");if(st&&dv)fitDevice(st,VE.device,dv)}
};
VIEWS.editor=()=>{
  const t=SUBTAB.veT&&targetOf(SUBTAB.veT)?SUBTAB.veT:"home";VE.t=t;VE.sel=SUBTAB.veSel&&secOf(t,SUBTAB.veSel)?SUBTAB.veSel:null;
  return `<div class="ve"><div class="vebar"><select id="veTarget" aria-label="Page to edit"><option value="home" ${t==="home"?"selected":""}>Homepage</option>${S.pages.map(p=>`<option value="${p.id}" ${p.id===t?"selected":""}>${esc(p.title||"Untitled")} (${STATE_LABEL[stateOf(p)]})</option>`).join("")}</select>
    <div class="seg sm"><button class="segb" data-dev="desktop">Desktop</button><button class="segb" data-dev="tablet">Tablet</button><button class="segb" data-dev="phone">Phone</button></div>
    <button class="btn sm" id="veReplay" title="Replay entrance animations">▶ Replay motion</button><label class="sw sm"><input type="checkbox" id="veDrafts" ${VE.drafts?"checked":""}><i></i><span>Show hidden &amp; scheduled</span></label><span class="sp"></span><span class="hint hide-s">Double-click text to edit · drag ⠿ to reorder</span><button class="btn sm" id="veReload">Reload</button></div>
  <div class="vebody"><aside class="veleft"><div class="seg sm"><button class="segb" data-vl="structure">Structure</button><button class="segb" data-vl="add">Add</button></div>
    <div id="veStructW" class="slist"><div id="veStruct"></div></div>
    <div id="veAddW" hidden>${Object.entries(CATALOG).map(([k,c])=>`<button class="apc sm" data-vadd="${k}"><svg viewBox="0 0 24 24">${CI[k]}</svg><b>${esc(c.name)}</b></button>`).join("")}${S.components.map(c=>`<button class="apc sm" data-vsaved="${c.id}"><svg viewBox="0 0 24 24">${CI[c.type]||CI.text}</svg><b>${esc(c.name)} ★</b></button>`).join("")}</div></aside>
  <div class="vestage"><div class="vedev" id="veDev"><iframe id="veFrame" title="Live editor canvas"></iframe></div></div>
  <aside class="veright" id="veInsp"></aside></div></div>`;
};
AFTER.editor=p=>{
  VE.drafts=VE.drafts!==false;
  window.addEventListener("message",VE._msg);
  window.STRUCT_HOOK=(t,sel)=>VE.structChanged(t,sel);
  window.VE_changed=()=>VE.queue();window.LIVE_HOOK=()=>VE.queue();
  window.STRUCT_NAME=()=>VE.renderLeft();
  const q=s=>p.querySelector(s);
  q("#veTarget").onchange=e=>{VE.t=e.target.value;SUBTAB.veT=VE.t;VE.sel=null;SUBTAB.veSel=null;VE.renderLeft();VE.renderInsp();VE.load()};
  p.querySelectorAll("[data-dev]").forEach(b=>b.onclick=()=>VE.setDevice(b.dataset.dev));
  p.querySelectorAll("[data-vl]").forEach(b=>b.onclick=()=>{SUBTAB.veLeft=b.dataset.vl;VE.renderLeft()});
  p.querySelectorAll("[data-vadd]").forEach(b=>b.onclick=()=>{const s=addSection(VE.t,b.dataset.vadd);s&&VE.select(s.id,true)});
  p.querySelectorAll("[data-vsaved]").forEach(b=>b.onclick=()=>{const s=addSaved(VE.t,b.dataset.vsaved);s&&VE.select(s.id,true)});
  q("#veReplay").onclick=()=>{const f=VE.frame();f.contentWindow&&f.contentWindow.postMessage({mi:"ve-host",type:"replay"},location.origin)};
  q("#veReload").onclick=()=>VE.load();
  q("#veDrafts").onchange=e=>{VE.drafts=e.target.checked;VE.load()};
  VE.frame().addEventListener("load",()=>{VE.loaded=true;VE.push()});
  window.addEventListener("resize",VE.fit);VE.setDevice(VE.device);VE.renderLeft();VE.renderInsp();VE.load();
};

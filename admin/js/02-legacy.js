/* Existing Mirage Access views, kept as they were */
/* ---------------- application builder ---------------- */
let APP={sub:"roles",role:0,open:new Set()};
const QTYPES={text:"Short answer",textarea:"Long answer",number:"Number",email:"Email",url:"Link",select:"Dropdown",radio:"Choose one",checkbox:"Choose many",yesno:"Yes / No",heading:"Section heading"};
const HAS_OPTS=t=>["select","radio","checkbox"].includes(t);
const HAS_LEN=t=>["text","textarea","email","url"].includes(t);
const newQ=(label,type="textarea",o={})=>Object.assign({id:uid(),label,type,required:true,placeholder:"",help:"",width:"full",maxLength:type==="textarea"?1000:200,options:[]},o);
const TEMPLATES={
 blank:{name:"Blank: one long answer",make:()=>[newQ("Application","textarea",{placeholder:"Tell us about yourself, your experience and your availability."}),newQ("Additional Information","textarea",{required:false,placeholder:"Anything else the team should know"})]},
 staff:{name:"Staff role: availability and scenario",make:()=>[newQ("Timezone","text",{width:"half",maxLength:100}),newQ("Availability","text",{width:"half",maxLength:300}),newQ("Past experience","textarea"),newQ("Why do you want this role?","textarea"),newQ("Scenario: how would you handle a player breaking the rules?","textarea"),newQ("Additional Information","textarea",{required:false})]},
 creative:{name:"Creative role: portfolio and experience",make:()=>[newQ("Portfolio link","url",{required:false,placeholder:"https://"}),newQ("Previous work and experience","textarea"),newQ("Why do you want to join Mirage?","textarea"),newQ("Additional Information","textarea",{required:false})]}
};
const COLORS=["#5865F2","#57F287","#FEE75C","#EB459E","#ED4245","#3BA9FF","#FFA24C"];
function qSize(q){
  if(q.type==="heading") return 0;
  if(HAS_LEN(q.type)) return Math.min(Number(q.maxLength)||(q.type==="textarea"?1000:200),1000);
  if(q.type==="checkbox") return Math.min(q.options.join(", ").length,1000);
  if(HAS_OPTS(q.type)) return Math.max(0,...q.options.map(o=>o.length));
  return q.type==="yesno"?3:20;
}
function roleSize(r){
  const core=S.forms.core.fields.reduce((n,f)=>n+f.key.length+(f.key==="Email"?200:f.key==="Age"?3:100),0);
  return core+4+r.name.length+r.questions.reduce((n,q)=>n+q.label.length+qSize(q),0);
}
function validateForms(){
  const errors=[],warns=[],names=new Set(),reserved=new Set(["Role",...S.forms.core.fields.map(f=>f.key)]);
  S.forms.roles.forEach((r,ri)=>{
    const n=r.name.trim(),rn=n||("Role "+(ri+1));
    if(!n) errors.push({role:ri,msg:`Role ${ri+1} needs a name.`});
    else if(names.has(n.toLowerCase())) errors.push({role:ri,msg:`"${rn}" is used for more than one role.`});
    names.add(n.toLowerCase());
    const seen=new Set();
    r.questions.forEach((q,qi)=>{
      if(q.type==="heading") q.required=false;   // a required heading would make every application fail
      const l=q.label.trim();
      if(!l) errors.push({role:ri,msg:`${rn}: question ${qi+1} has no text.`});
      else if(seen.has(l.toLowerCase())) errors.push({role:ri,msg:`${rn}: "${l}" appears twice.`});
      else if(reserved.has(l)) errors.push({role:ri,msg:`${rn}: "${l}" is already a common question. Reword it.`});
      seen.add(l.toLowerCase());
      if(HAS_OPTS(q.type)&&q.options.length<2) errors.push({role:ri,msg:`${rn}: "${l||"question "+(qi+1)}" needs at least two options.`});
    });
    if(1+S.forms.core.fields.length+r.questions.length>40) errors.push({role:ri,msg:`${rn} has too many questions. The limit is 40 including the common ones.`});
    if(roleSize(r)>12000) warns.push(`${rn}: if every answer was at its maximum length the application would be over 12,000 characters and be rejected. Lower some maximum lengths.`);
    if(!r.questions.length) warns.push(`${rn} has no questions.`);
  });
  return {errors,warns};
}
const roleStatus=r=>!r.open?["bad","Closed"]:(r.closesOn&&new Date(r.closesOn+"T23:59:59")<new Date())?["bad","Auto-closed"]:["ok",r.closesOn?"Open until "+r.closesOn:"Open"];
function qHTML(q,ri,qi){
  const p=`forms.roles.${ri}.questions.${qi}`,open=APP.open.has(q.id);
  const body=open?`<div class="qbody">
    <label class="f"><span>Question</span><input type="text" data-bind="${p}.label" data-qlabel value="${esc(q.label)}"></label>
    <div class="grid2"><label class="f"><span>Answer type</span><select data-bind="${p}.type" data-after="rr">${Object.entries(QTYPES).map(([k,l])=>`<option value="${k}" ${q.type===k?"selected":""}>${l}</option>`).join("")}</select></label>
    <label class="f"><span>Width</span><select data-bind="${p}.width"><option value="full" ${q.width!=="half"?"selected":""}>Full width</option><option value="half" ${q.width==="half"?"selected":""}>Half width (pairs with the next half)</option></select></label></div>
    ${q.type==="heading"?"":SW("Required",p+".required")}<div style="height:14px"></div>
    ${F(q.type==="heading"?"Text under the heading (optional)":"Help text under the question (optional)",p+".help")}
    ${(q.type==="yesno"||q.type==="radio"||q.type==="checkbox"||q.type==="heading")?"":F(q.type==="select"?"Prompt shown before choosing":"Placeholder",p+".placeholder")}
    ${HAS_LEN(q.type)?F("Maximum characters",p+".maxLength",{type:"number"}):""}
    ${HAS_OPTS(q.type)?`<label class="f"><span>Options (one per line, at least two)</span><textarea data-opts="${ri}.${qi}" rows="4">${esc(q.options.join("\n"))}</textarea></label>`:""}</div>`:"";
  return `<div class="q ${open?"open":""}" data-qid="${q.id}"><div class="qhead" data-qt="${ri}.${qi}"><span class="qtype">${QTYPES[q.type]||q.type}</span><b class="qtitle">${esc(q.label||"(no question text)")}</b>${q.required?'<span class="qreq">required</span>':""}
    <span class="qbtns"><button class="ibtn" data-qa="up" data-qi="${ri}.${qi}" aria-label="Move up">↑</button><button class="ibtn" data-qa="down" data-qi="${ri}.${qi}" aria-label="Move down">↓</button><button class="ibtn" data-qa="dup" data-qi="${ri}.${qi}" aria-label="Duplicate" title="Duplicate">⧉</button><button class="ibtn x" data-qa="del" data-qi="${ri}.${qi}" aria-label="Delete">✕</button></span></div>${body}</div>`;
}
function roleEditor(r,ri){
  const p="forms.roles."+ri,size=roleSize(r);
  return `<div class="card"><div class="item-head" style="margin-bottom:10px"><h2 style="margin:0 auto 0 0;font:800 19px var(--display)">${esc(r.name||"New role")}</h2>
    <button class="btn sm" data-rpv="${esc(r.name)}">Preview</button><button class="ibtn" data-rmv="-1" aria-label="Move role up">↑</button><button class="ibtn" data-rmv="1" aria-label="Move role down">↓</button><button class="ibtn x" data-rdel="${ri}" aria-label="Delete role">✕</button></div>
    <div class="grid2">${F("Role name",p+".name")}<div style="padding-top:24px">${SW("Accepting applications",p+".open")}</div>
    ${F("Close automatically after (optional)",p+".closesOn",{type:"date"})}${F("Colour of the Discord message",p+".color",{type:"color"})}${F("Minimum age for this role (0 = same as every role)",p+".minAge",{type:"number"})}</div>
    ${F("Short description on the role button (optional)",p+".blurb",{ph:"What this role does, in one line"})}
    ${F("Message shown when closed (optional)",p+".note",{ph:"We're not taking applications for this role right now."})}
    <h3>Heading and introduction</h3>
    <div class="grid2">${F("Section heading",p+".legend")}${F("Intro title (optional)",p+".introTitle")}</div>
    ${F("Subheading (optional)",p+".sub")}${F("Intro text (optional)",p+".introText",{area:1,rows:3})}</div>
  <div class="card"><h2>Questions</h2><p class="hint">Applicants answer the common questions first, then these. The question text is also the heading reviewers see in Discord, so keep each one unique.</p>
    <div class="meter"><i style="width:${Math.min(100,size/120)}%" class="${size>12000?"bad":""}"></i></div>
    <p class="hint" style="margin:6px 0 16px">Largest possible application: ${size.toLocaleString()} of 12,000 characters. Real answers are usually much shorter. Long applications arrive as several Discord messages.</p>
    ${r.questions.map((q,qi)=>qHTML(q,ri,qi)).join("")||`<div class="empty">No questions yet. Add one below.</div>`}
    <div class="addbar" style="margin-top:14px"><select id="newQType" style="width:auto">${Object.entries(QTYPES).map(([k,l])=>`<option value="${k}" ${k==="textarea"?"selected":""}>${l}</option>`).join("")}</select><button class="btn primary" id="newQ">＋ Add question</button></div></div>`;
}
function rolesView(){
  const roles=S.forms.roles;if(APP.role>=roles.length)APP.role=Math.max(0,roles.length-1);
  const list=roles.map((x,i)=>{const[st,txt]=roleStatus(x);return `<button class="rcard ${i===APP.role?"on":""}" data-role="${i}"><span class="dot ${st}"></span><span class="rn">${esc(x.name||"(unnamed)")}</span><small>${x.questions.filter(q=>q.type!=="heading").length} questions · ${esc(txt)}</small></button>`}).join("");
  return `<div class="appgrid"><div><div class="rolelist">${list}</div>
    <div class="card" style="margin-top:12px;padding:18px"><h3 style="margin-top:0">Add a role</h3><label class="f"><span>Start from</span><select id="newTpl">${Object.entries(TEMPLATES).map(([k,t])=>`<option value="${k}">${esc(t.name)}</option>`).join("")}${roles.map((x,i)=>`<option value="copy:${i}">Copy of ${esc(x.name||"role "+(i+1))}</option>`).join("")}</select></label>
    <button class="btn primary" id="newRole" style="width:100%;justify-content:center">＋ Add role</button></div></div>
    <div>${roles[APP.role]?roleEditor(roles[APP.role],APP.role):`<div class="empty">No roles yet. Add one on the left.</div>`}</div></div>`;
}
const coreView=()=>`<div class="card"><h2>Common questions</h2><p class="hint">Every applicant answers these first. Name, email, Discord and age are always included so reviewers can reach people. You can reword them.</p>
  <div class="grid2">${F("Section heading","forms.core.legend")}${F("Minimum age for every role","forms.minAge",{type:"number"})}</div>${F("Subheading","forms.core.sub",{area:1,rows:2})}
  ${S.forms.core.fields.map((f,i)=>`<div class="item"><div class="item-head"><b>${esc(f.key)}</b></div><div class="grid2">${F("Question text","forms.core.fields."+i+".label")}${F("Placeholder","forms.core.fields."+i+".placeholder")}</div></div>`).join("")}</div>`;
const pageView=()=>`<div class="card"><h2>Page and messages</h2>
  ${F("Page heading","forms.title")}${F("Intro text","forms.text",{area:1,rows:3})}
  <div class="grid2">${F("Heading above the role buttons","forms.rolesHeading")}${F("Send button label","forms.submitLabel")}</div>
  <h3>Notice beside the form</h3><p class="hint">Shown under the role buttons. Clear both boxes to hide it.</p>${F("Notice heading","forms.noticeTitle")}${F("Notice text","forms.noticeText",{area:1,rows:3})}
  ${F("Privacy note under the button","forms.privacyNote",{area:1,rows:2})}
  <h3>After sending</h3>${F("Confirmation heading","forms.successTitle")}${F("Confirmation message","forms.successText",{area:1,rows:2})}</div>`;
function formsView(){
  const sub=APP.sub,v=validateForms();
  const seg=`<div class="seg">${[["roles","Roles and questions"],["core","Common questions"],["page","Page and messages"]].map(([k,l])=>`<button class="segb ${k===sub?"on":""}" data-sub="${k}">${l}</button>`).join("")}</div>`;
  const al=(v.errors.length?`<div class="note"><b>Fix before publishing</b><ul>${v.errors.map(e=>`<li>${esc(e.msg)}</li>`).join("")}</ul></div>`:"")+(v.warns.length?`<div class="note warn"><b>Heads up</b><ul style="color:#f3dfae">${v.warns.map(w=>`<li>${esc(w)}</li>`).join("")}</ul></div>`:"");
  return seg+al+(sub==="roles"?rolesView():sub==="core"?coreView():pageView());
}

/* ---------------- views ---------------- */
const stat=(n,l,k)=>`<button class="stat" data-goto="${k}"><b>${esc(n)}</b><span>${esc(l)}</span></button>`;
const LV={ok:"Operational",warn:"Degraded",bad:"Down"};
const VIEWS={
homeText:()=>`
<div class="card"><h2>Hero</h2><p class="hint">The intro at the top of the home page.</p>
  <div class="grid2">${F("Small tag above the title","hero.tag")}${F("Button label","hero.buttonLabel")}${F("Title line 1 (white)","hero.titleLine1")}${F("Title line 2 (accent colour)","hero.titleLine2")}</div>
  ${F("Intro paragraph","hero.text",{area:1,rows:4})}</div>
<div class="card"><h2>Small labels</h2><p class="hint">The small words above headings (like "Videos" or "Mirage support") are hidden on the site at the moment. Turn this on to show them.</p>${SW("Show small labels above headings","site.showLabels")}</div>
<div class="card"><h2>Section headings</h2>
  <div class="grid2">${F("Videos: small label","sections.videosEyebrow")}${F("Videos: heading","sections.videosTitle")}${F("Creators: small label","sections.creatorsEyebrow")}${F("Creators: heading","sections.creatorsTitle")}</div></div>`,

videos:()=>`
<div class="card"><h2>Trailer</h2><p class="hint">Where new visitors start. It comes first on the big screen, and the main button at the top of the homepage plays it. Clear the link to go back to the newest video.</p>
  <div class="grid2">${F("YouTube link","trailer.url",{type:"url"})}${F("Title","trailer.title")}</div></div>
<div class="card"><h2>Video rotation</h2>
  <p class="hint">They scroll under the big screen in this order. Without a trailer, the first one is on the big screen. Paste links one per line. Drag a card to reorder it.</p>
  ${F("Note beside the heading (clear it to hide it)","sections.videosNote",{area:1,rows:2})}
  ${S.videos.some(v=>!v.title)?`<p><button class="btn" id="vtitles">Fill in missing titles (${S.videos.filter(v=>!v.title).length})</button></p>`:""}
  <div class="vadd"><textarea id="vnew" placeholder="https://www.youtube.com/watch?v=…&#10;https://youtu.be/…"></textarea><button class="btn primary" id="vaddBtn">Add</button></div>
  ${S.videos.length?`<div class="vgrid" id="vgrid">${S.videos.map(vcard).join("")}</div>`:`<div class="empty" style="margin-top:18px">No videos yet. The site shows its built-in list until you add some.</div>`}
  <h3>Rotation speed</h3>
  <label class="f"><span>Speed: <b id="spv">${S.videoRail.speed}</b> px per second (0 = still, 44 = default)</span><input type="range" min="0" max="140" step="2" value="${S.videoRail.speed}" data-bind="videoRail.speed" data-after="spd" style="width:100%;accent-color:#0b70a6"></label></div>`,

creators:()=>`
<div class="card"><h2>Creators</h2><p class="hint">The Minecraft username loads the 3D head. Only upload a head image if the automatic one shows wrongly.</p>
  ${listHTML("creators",(c,i,p)=>`
    <div class="grid2">${F("Display name",p+".name")}${F("Minecraft username",p+".lookup")}${F("NameMC link",p+".profile",{type:"url"})}${F("YouTube channel link",p+".yt",{type:"url"})}${F("Caption under name",p+".role")}${F("Minecraft UUID (optional)",p+".uuid")}</div>
    <div class="f">${SW("Hide this creator from the site",p+".hide")}</div>
    <div class="row">${c.head?`<img class="thumb" src="../${esc(c.head)}" alt="">`:""}<div style="flex:1">${F("Custom head image path (optional)",p+".head",{ph:"assets/uploads/…"})}</div>
    <label class="btn sm" style="margin-bottom:16px;cursor:pointer">Upload<input type="file" accept="image/*" data-up="${p}.head" hidden></label></div>`,"Creator")}
  ${addBtn("creators",{name:"",lookup:"",uuid:"",head:"",profile:"https://namemc.com/profile/",yt:"https://www.youtube.com/@",role:"Minecraft creator"},"Add creator")}</div>`,

updates:()=>`
<div class="card"><h2>Changelog</h2><p class="hint">Newest first. The Updates page shows these as a timeline.</p>
  <div class="grid2">${F("Page heading","updates.title")}${F("Page intro","updates.text")}</div>
  <div class="addbar" style="margin:4px 0 16px"><button class="btn primary" id="newestUpdate">＋ New update at the top</button></div>
  ${S.updates.items.length?listHTML("updates.items",(u,i,p)=>`<div class="grid2">${F("Date",p+".date",{ph:"9 November 2026"})}${F("Headline",p+".title")}</div>${F("Details",p+".body",{area:1,rows:3})}`,"Update"):`<div class="empty">No updates yet.</div>`}</div>`,

site:()=>`
<div class="card"><h2>Minecraft server</h2>
  <div class="grid2">${F("Server address","site.serverIp")}${F("Discord invite link","site.discordUrl",{type:"url"})}</div>
  <p class="hint" style="margin:0">The address is used by the Copy button and the live player count.</p></div>`,

forms:formsView,

support:()=>`
<div class="card"><h2>Top of the page</h2>
  <div class="grid2">${F("Small label","support.eyebrow")}${F("Page heading","support.title")}</div>
  ${F("Intro","support.text",{area:1,rows:3})}
  <div class="grid2">${F("Main button label","support.buttonLabel")}${F("Main button link","support.buttonUrl",{type:"url"})}</div>
  ${F("Discord button label","support.discordLabel")}</div>
<div class="card"><h2>Support portal card</h2>
  <div class="grid2">${F("Small label","support.cardEyebrow")}${F("Heading","support.cardTitle")}</div>
  ${F("Text","support.cardText",{area:1,rows:3})}
  ${F("Checklist heading","support.tipsTitle")}
  <h3>Checklist items</h3>
  ${listHTML("support.tips",(t,i,p)=>`<label class="f"><span>Item</span><input type="text" data-bind="${p}" value="${esc(t)}"></label>`,"Item")}
  <div class="addbar"><button class="btn" data-add="support.tips" data-tpl='""'>＋ Add item</button></div></div>
<div class="card"><h2>Safety reminder</h2>
  ${F("Heading","support.securityTitle")}${F("Message","support.securityNote",{area:1,rows:3})}</div>
<div class="card"><h2>Contact cards</h2><p class="hint">The Discord link comes from "Banner & server" and the email cards come from "Footer & links", so you only change them in one place.</p>
  ${F("Section heading","support.contactsTitle")}</div>`,

legal:()=>`
<div class="card"><h2>Legal page intro</h2><p class="hint">The policy documents themselves (Terms, Privacy and so on) are long legal text and are still edited in the page file.</p>
  ${F("Heading","legal.title")}${F("Intro","legal.text",{area:1,rows:4})}</div>
<div class="card"><h2>Content disclaimer</h2>${F("Heading","disclaimer.title")}
  <h3>Paragraphs</h3>
  ${listHTML("disclaimer.paragraphs",(t,i,p)=>`<label class="f"><span>Text</span><textarea data-bind="${p}" rows="3">${esc(t)}</textarea></label>`,"Paragraph")}
  <div class="addbar"><button class="btn" data-add="disclaimer.paragraphs" data-tpl='""'>＋ Add paragraph</button></div></div>
<div class="card"><h2>EULA card</h2>
  <div class="grid2">${F("Heading","eula.title")}${F("Button label","eula.buttonLabel")}</div>${F("Text","eula.text",{area:1,rows:2})}${F("Link to the EULA document","eula.url",{type:"url"})}</div>`,

status:()=>`
<div class="card"><h2>Status board</h2><p class="hint">Shown on the home page and the Status page. The banner on the Status page turns yellow or red automatically.</p>
  <div class="grid2">${F("Home page heading","status.homeTitle")}${F("Status page heading","status.pageTitle")}</div>${F("Status page intro","status.pageText",{area:1,rows:2})}
  <h3>Services</h3>
  ${listHTML("status.items",(s,i,p)=>`<div class="grid2">${F("Service name",p+".name")}${F("Text shown",p+".label",{ph:"Operational"})}</div>
   ${SW("This is the Minecraft server: check it automatically",p+".live","Set Degraded or Down by hand to override it")}<div style="height:12px"></div>
    <label class="f"><span>Colour</span><select data-bind="${p}.level"><option value="ok" ${s.level==="ok"?"selected":""}>Green: all good</option><option value="warn" ${s.level==="warn"?"selected":""}>Yellow: degraded or maintenance</option><option value="bad" ${s.level==="bad"?"selected":""}>Red: outage or closed</option></select></label>`,"Service")}
  ${addBtn("status.items",{name:"",label:"Operational",level:"ok"},"Add service")}</div>`,

footer:()=>`
<div class="card"><h2>Footer</h2><p class="hint">Shown on every page.</p>
  <h3>Official links</h3><p class="hint">These also show on the homepage under “Follow Mirage”. Add or remove your socials here.</p>
  ${listHTML("footer.officialLinks",(l,i,p)=>`<div class="grid2">${F("Label",p+".label")}${F("URL",p+".url",{type:"url"})}</div>${F("Heading in the YouTube list (YouTube links only)",p+".group",{ph:"POV or Staff"})}`,"Link")}
  ${addBtn("footer.officialLinks",{label:"",url:"https://"},"Add link")}
  <h3>Contact emails</h3>
  ${listHTML("footer.emails",(m,i,p)=>`<label class="f"><span>Email</span><input type="text" data-bind="${p}" value="${esc(m)}"></label>`,"Email")}
  <div class="addbar"><button class="btn" data-add="footer.emails" data-tpl='""'>＋ Add email</button></div>
  <h3>Copyright line</h3>${F("Text after the © and year","footer.copyright")}</div>`,


};
/* ---------------- tab behaviour ---------------- */
function vcard(v,i){
  return `<div class="vc ${v.hide?"hid":""}" draggable="true" data-i="${i}">
    <div class="vth"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" onload="if(this.naturalWidth<=120)this.closest('.vc').classList.add('broken')" onerror="this.closest('.vc').classList.add('broken')"><span class="vpos">#${i+1}</span><span class="vbad" hidden>Not found</span></div>
    <div class="vbody"><input type="text" placeholder="Title (optional)" value="${esc(v.title)}" data-vt="${i}"><div class="vid">${esc(v.id)}</div>
    <div class="vact"><button class="ibtn" data-vm="${i}" data-d="-1" aria-label="Earlier">←</button><button class="ibtn" data-vm="${i}" data-d="1" aria-label="Later">→</button><a class="ibtn" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener" aria-label="Open on YouTube">↗</a><button class="ibtn" data-vh="${i}" aria-label="${v.hide?'Show on site':'Hide from site'}" title="${v.hide?'Hidden: click to show':'Hide from the site'}">${v.hide?"◌":"◉"}</button><button class="ibtn x" data-vx="${i}" aria-label="Remove">✕</button></div></div></div>`;
}
window.spd=()=>{$("#spv").textContent=S.videoRail.speed};
function addVideos(text,after){
  const parts=text.split(/[\s,]+/).filter(Boolean);if(!parts.length)return false;
  let added=0,dup=0,bad=[];
  parts.forEach(l=>{const id=ytId(l);if(!id){bad.push(l);return}if(S.videos.some(v=>v.id===id)){dup++;return}S.videos.push({id,title:""});added++});
  touch();after(bad);
  toast(`${added} added`+(dup?`, ${dup} already in the list`:"")+(bad.length?`, ${bad.length} not recognised`:""),!!bad.length&&!added);
  if(added)fetchTitles(S.videos.slice(-added));
  return true;
}
// Looks up titles on YouTube for videos that don't have one. Returns how many it found.
async function fetchTitles(list){
  const found=await Promise.all(list.filter(v=>!v.title).map(async v=>{
    try{const r=await fetch("https://noembed.com/embed?url="+encodeURIComponent("https://www.youtube.com/watch?v="+v.id));const j=await r.json();
      if(j.title&&!v.title){v.title=j.title;const inp=document.querySelector(`[data-vt="${S.videos.indexOf(v)}"]`);if(inp)inp.value=j.title;touch();return 1}}catch(e){}return 0}));
  return found.reduce((a,b)=>a+b,0);
}
async function uploadFile(file){
  if(file.size>5*1024*1024) throw new Error(file.name+" is over 5 MB");
  const buf=new Uint8Array(await file.arrayBuffer());let bin="";for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));
  const dot=file.name.lastIndexOf(".");const ext=(dot>0?file.name.slice(dot):".png").toLowerCase().replace(/[^.\w]/g,"");
  const slug=(dot>0?file.name.slice(0,dot):file.name).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"image";
  const path=`${UP}/${slug}-${Date.now().toString(36)}${ext}`;
  await gh(R(`contents/${path}`),{method:"PUT",body:JSON.stringify({message:"Upload image via Mirage Access",content:btoa(bin),branch:CFG.branch})});
  return path;
}
async function listUploads(){
  try{return (await gh(R(`contents/${UP}?ref=${encodeURIComponent(CFG.branch)}&t=${Date.now()}`))).filter(f=>f.type==="file"&&/\.(png|jpe?g|webp|gif|svg)$/i.test(f.name))}catch(e){if(e.status===404)return[];throw e}
}
async function getCommits(){
  if(!COMMITS)COMMITS=await gh(R(`commits?path=${FILE}&sha=${encodeURIComponent(CFG.branch)}&per_page=20`));
  return COMMITS;
}
const AFTER={
videos(p){
  const ta=$("#vnew");
  const add=()=>{if(addVideos(ta.value,bad=>{ta.value=bad.join("\n")}))render(true)};
  $("#vaddBtn").addEventListener("click",add);
  const vt=$("#vtitles");
  if(vt)vt.addEventListener("click",async()=>{vt.disabled=true;vt.textContent="Looking up titles…";const n=await fetchTitles(S.videos);render(true);toast(n?`${n} title${n===1?"":"s"} added. Check them, then publish.`:"No titles found. You can type them in instead.",!n)});
  ta.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();add()}});
  ta.addEventListener("paste",()=>setTimeout(()=>{if(/\n/.test(ta.value.trim()))add()},0));
  p.querySelectorAll("[data-vt]").forEach(i=>i.addEventListener("input",()=>{S.videos[+i.dataset.vt].title=i.value;touch()}));
  p.querySelectorAll("[data-vh]").forEach(b=>b.addEventListener("click",()=>{const v=S.videos[+b.dataset.vh];v.hide=!v.hide;if(!v.hide)delete v.hide;touch();render(true)}));
  p.querySelectorAll("[data-vx]").forEach(b=>b.addEventListener("click",()=>{S.videos.splice(+b.dataset.vx,1);touch();render(true)}));
  p.querySelectorAll("[data-vm]").forEach(b=>b.addEventListener("click",()=>{const i=+b.dataset.vm,j=i+ +b.dataset.d;if(j<0||j>=S.videos.length)return;[S.videos[i],S.videos[j]]=[S.videos[j],S.videos[i]];touch();render(true)}));
  p.querySelectorAll(".vc").forEach(c=>{
    c.addEventListener("dragstart",e=>{c.classList.add("drag");e.dataTransfer.setData("text/plain",c.dataset.i);e.dataTransfer.effectAllowed="move"});
    c.addEventListener("dragend",()=>{c.classList.remove("drag");p.querySelectorAll(".over").forEach(o=>o.classList.remove("over"))});
    c.addEventListener("dragover",e=>{e.preventDefault();c.classList.add("over")});
    c.addEventListener("dragleave",()=>c.classList.remove("over"));
    c.addEventListener("drop",e=>{e.preventDefault();const f=+e.dataTransfer.getData("text/plain"),t=+c.dataset.i;if(isNaN(f)||f===t)return;const [m]=S.videos.splice(f,1);S.videos.splice(t,0,m);touch();render(true)});
  });
  setTimeout(()=>p.querySelectorAll(".vc.broken .vbad").forEach(x=>x.hidden=false),700);
},
creators(p){
  p.querySelectorAll("[data-up]").forEach(inp=>inp.addEventListener("change",async()=>{
    const f=inp.files[0];if(!f)return;toast("Uploading…");
    try{const path=await uploadFile(f);set(S,inp.dataset.up,path);touch();render(true);toast("Uploaded")}catch(e){toast("Upload failed: "+e.message,true)}
  }));
},
forms(p){
  p.querySelectorAll("[data-sub]").forEach(b=>b.addEventListener("click",()=>{APP.sub=b.dataset.sub;render()}));
  p.querySelectorAll("[data-role]").forEach(b=>b.addEventListener("click",()=>{APP.role=+b.dataset.role;render()}));
  const nr=$("#newRole");
  if(nr) nr.addEventListener("click",()=>{
    const v=$("#newTpl").value;let qs;
    if(v.startsWith("copy:")){qs=JSON.parse(JSON.stringify(S.forms.roles[+v.slice(5)].questions)).map(q=>({...q,id:uid()}))}else qs=TEMPLATES[v].make();
    const src=v.startsWith("copy:")?S.forms.roles[+v.slice(5)]:null;
    S.forms.roles.push(Object.assign({name:"",blurb:"",minAge:0,open:true,note:"",closesOn:"",color:COLORS[S.forms.roles.length%COLORS.length],legend:"Your application",sub:"Tell us about yourself, your experience and your availability.",introTitle:"",introText:""},src?{legend:src.legend,sub:src.sub,introTitle:src.introTitle,introText:src.introText,color:src.color}:{},{questions:qs}));
    APP.role=S.forms.roles.length-1;touch();render();
    const n=document.querySelector('[data-bind$=".name"]');n&&n.focus();
  });
  p.querySelectorAll("[data-rpv]").forEach(b=>b.addEventListener("click",()=>previewRole(b.dataset.rpv)));
  p.querySelectorAll("[data-rmv]").forEach(b=>b.addEventListener("click",()=>{
    const i=APP.role,j=i+ +b.dataset.rmv,a=S.forms.roles;if(j<0||j>=a.length)return;
    [a[i],a[j]]=[a[j],a[i]];APP.role=j;touch();render(true)}));
  p.querySelectorAll("[data-rdel]").forEach(b=>b.addEventListener("click",async()=>{
    const r=S.forms.roles[+b.dataset.rdel];if(!await ask(`Delete the "${r.name||"unnamed"}" role and all its questions?`,"Delete",true))return;
    S.forms.roles.splice(+b.dataset.rdel,1);APP.role=Math.max(0,APP.role-1);touch();render()}));
  p.querySelectorAll(".qhead").forEach(h=>h.addEventListener("click",e=>{
    if(e.target.closest("[data-qa]"))return;
    const [ri,qi]=h.dataset.qt.split(".").map(Number),id=S.forms.roles[ri].questions[qi].id;
    APP.open.has(id)?APP.open.delete(id):APP.open.add(id);render(true)}));
  p.querySelectorAll("[data-qa]").forEach(b=>b.addEventListener("click",async e=>{
    e.stopPropagation();
    const [ri,qi]=b.dataset.qi.split(".").map(Number),qs=S.forms.roles[ri].questions,a=b.dataset.qa;
    if(a==="del"){if(!await ask("Delete this question?","Delete",true))return;qs.splice(qi,1)}
    if(a==="dup"){const c={...JSON.parse(JSON.stringify(qs[qi])),id:uid()};c.label+=" (copy)";qs.splice(qi+1,0,c);APP.open.add(c.id)}
    if(a==="up"&&qi>0)[qs[qi-1],qs[qi]]=[qs[qi],qs[qi-1]];
    if(a==="down"&&qi<qs.length-1)[qs[qi+1],qs[qi]]=[qs[qi],qs[qi+1]];
    touch();render(true)}));
  const nq=$("#newQ");
  if(nq) nq.addEventListener("click",()=>{
    const r=S.forms.roles[APP.role],t=$("#newQType").value;
    const q=newQ("",t,{options:HAS_OPTS(t)?["Option 1","Option 2"]:[]});r.questions.push(q);APP.open.add(q.id);touch();render();
    const el=document.querySelector(`[data-qid="${q.id}"] [data-qlabel]`);if(el){el.scrollIntoView({block:"center"});el.focus()}
  });
  p.querySelectorAll("[data-opts]").forEach(t=>t.addEventListener("input",()=>{
    const [ri,qi]=t.dataset.opts.split(".").map(Number);
    S.forms.roles[ri].questions[qi].options=t.value.split("\n").map(x=>x.trim()).filter(Boolean);touch()}));
  p.querySelectorAll("[data-qlabel]").forEach(i=>i.addEventListener("input",()=>{
    const t=i.closest(".q").querySelector(".qtitle");if(t)t.textContent=i.value||"(no question text)"}));
},
updates(){
  $("#newestUpdate").addEventListener("click",()=>{
    const d=new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
    S.updates.items.unshift({date:d,title:"",body:""});touch();render(true);
    const f=document.querySelector("#panel .item input");f&&f.focus();
  });
}
};
/* ---------------- Theme customiser ---------------- */
VIEWS.theme=()=>{const t=S.theme,col=(k,l)=>`<label class="f"><span>${l}</span><input type="color" data-th="${k}" value="${t[k]}"></label>`;
return `<div class="card"><h2>Seasonal presets</h2><p class="hint">Pick a preset as a starting point, then tweak it below. Nothing changes on the live site until you publish.</p>
<div class="presets">${Object.entries(PRESETS).map(([k,p])=>`<button type="button" class="preset ${t.preset===k?"on":""}" data-preset="${k}"><i style="background:linear-gradient(${p.angle}deg,${p.from},${p.mid},${p.to})"></i><b>${p.name}</b></button>`).join("")}</div></div>
<div class="card"><h2>Custom gradient</h2>
<div class="thprev" id="thPrev"><h3>Mirage Productions</h3><span id="thBtn">Join the story</span></div>
<div class="thcols">${col("from","Gradient start")}${col("mid","Gradient middle")}${col("to","Gradient end")}${col("accent","Accent")}${col("accent2","Secondary accent")}</div>
<div class="grid2"><label class="f"><span>Angle: <b id="thAng">${t.angle}</b>°</span><input type="range" min="0" max="360" step="5" data-th="angle" value="${t.angle}"></label>
<label class="f"><span>Falling particles</span><select data-th="fx">${[["none","None"],["snow","Snow"],["petals","Petals"],["embers","Embers"]].map(([v,n])=>`<option value="${v}" ${t.fx===v?"selected":""}>${n}</option>`).join("")}</select></label></div>
<div class="addbar"><button class="btn" id="thReset">Reset to default</button></div></div>`};
AFTER.theme=p=>{
  const prev=()=>{const t=S.theme,r=p.querySelector("#thPrev");if(!r)return;r.style.background=`linear-gradient(${t.angle}deg,${t.from},${t.mid},${t.to})`;const b=p.querySelector("#thBtn");b.style.color=t.accent;b.style.borderColor=t.accent;b.style.background=t.accent+"24";p.querySelector("#thAng").textContent=t.angle};
  prev();
  p.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{S.theme=Object.assign({},PRESETS[b.dataset.preset],{preset:b.dataset.preset});delete S.theme.name;touch();render(true)}));
  p.querySelectorAll("[data-th]").forEach(i=>i.addEventListener(i.tagName==="SELECT"?"change":"input",()=>{const k=i.dataset.th;S.theme[k]=k==="angle"?+i.value:i.value;S.theme.preset="custom";p.querySelectorAll(".preset").forEach(x=>x.classList.remove("on"));prev();touch()}));
  p.querySelector("#thReset").addEventListener("click",()=>{S.theme=Object.assign({},PRESETS.default,{preset:"default"});delete S.theme.name;touch();render(true)});
};

/* ---------------- Banners (label + colour + schedule) ---------------- */
const SWATCH={Info:"#0b70a6",Good:"#127a4a",Warning:"#f1c76c",Critical:"#b3261e",Christmas:"#c0392b",Halloween:"#e8681a"};
const lum=h=>{const n=parseInt(h.slice(1),16);return .299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255)};
const toLocal=iso=>{if(!iso)return "";const d=new Date(iso);if(isNaN(d))return "";const z=n=>String(n).padStart(2,"0");return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`};
const fromLocal=v=>{if(!v)return "";const d=new Date(v);return isNaN(d)?"":d.toISOString()};
const bnPrev=b=>`<div class="bnp" style="background:${b.color};color:${lum(b.color)>150?"#1b1400":"#fff"};${b.enabled?"":"opacity:.4"}">${b.label?`<b>${esc(b.label.replace(/:?\s*$/,":"))}</b>`:""}<span>${esc(b.text||"Your message appears here")}</span></div>`;
const dt=(l,k,v)=>`<label class="f"><span>${l}</span><input type="datetime-local" data-b="${k}" data-dt="1" value="${toLocal(v)}"></label>`;
const bnItem=(b,i)=>`<div class="item" data-i="${i}">
 <div class="item-head"><b>Banner ${i+1}</b><button class="ibtn" data-act="up" title="Move up">↑</button><button class="ibtn" data-act="down" title="Move down">↓</button><button class="ibtn x" data-act="del" title="Delete">✕</button></div>
 <div data-prev>${bnPrev(b)}</div>
 <div class="grid2"><label class="f"><span>Label (shown in bold, e.g. Critical or Merry Christmas)</span><input type="text" data-b="label" value="${esc(b.label)}" placeholder="Critical"></label>
 <label class="f"><span>Message</span><input type="text" data-b="text" value="${esc(b.text)}" placeholder="The server is down for maintenance."></label></div>
 <label class="f"><span>Colour</span><div class="swatches"><input type="color" data-b="color" value="${b.color}">${Object.entries(SWATCH).map(([n,c])=>`<button type="button" data-sw="${c}" title="${n}" style="background:${c}"></button>`).join("")}</div></label>
 <div class="grid2"><label class="f"><span>Link (optional)</span><input type="url" data-b="link" value="${esc(b.link)}" placeholder="https://"></label><label class="f"><span>Link label</span><input type="text" data-b="linkLabel" value="${esc(b.linkLabel)}" placeholder="Learn more ↗"></label></div>
 <div class="grid2">${dt("Show from (optional)","start",b.start)}${dt("Hide after (optional)","end",b.end)}</div>
 <div class="row" style="gap:24px;flex-wrap:wrap"><label class="chk"><input type="checkbox" data-b="enabled" ${b.enabled?"checked":""}> Show on site</label><label class="chk"><input type="checkbox" data-b="dismissible" ${b.dismissible?"checked":""}> Visitors can dismiss</label></div></div>`;
VIEWS.alerts=()=>`<div class="card"><h2>Banners</h2><p class="hint">Coloured strips across the top of every site page. Give each one a label and colour, and optionally a start and end time so it switches on and off by itself. Remember to publish.</p>
 ${S.banners.length?S.banners.map(bnItem).join(""):`<div class="empty">No banners yet.</div>`}
 <div class="addbar"><button class="btn primary" data-add="">+ Banner</button><button class="btn danger" data-add="Critical">+ Critical</button><button class="btn" data-add="Christmas">+ Christmas</button><button class="btn" data-add="Halloween">+ Halloween</button></div></div>`;
const BNDEF={"":["","", SWATCH.Info],Critical:["Critical","The server is currently down. We're working on it.",SWATCH.Critical],Christmas:["Merry Christmas","Happy Christmas everybody!",SWATCH.Christmas],Halloween:["Happy Halloween","Something wicked this way comes…",SWATCH.Halloween]};
AFTER.alerts=p=>{
  p.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{const d=BNDEF[b.dataset.add];S.banners.push({id:uid(),enabled:true,label:d[0],text:d[1],color:d[2],link:"",linkLabel:"",dismissible:b.dataset.add!=="Critical",start:"",end:""});touch();render(true)}));
  p.querySelectorAll(".item[data-i]").forEach(it=>{
    const i=+it.dataset.i,B=()=>S.banners[i],upd=()=>{it.querySelector("[data-prev]").innerHTML=bnPrev(B())};
    it.querySelectorAll("[data-b]").forEach(f=>{const go=()=>{const k=f.dataset.b;B()[k]=f.type==="checkbox"?f.checked:f.dataset.dt?fromLocal(f.value):f.value;upd();touch()};f.addEventListener("input",go);f.addEventListener("change",go)});
    it.querySelectorAll("[data-sw]").forEach(s=>s.addEventListener("click",()=>{B().color=s.dataset.sw;it.querySelector('[data-b="color"]').value=s.dataset.sw;upd();touch()}));
    it.querySelectorAll("[data-act]").forEach(x=>x.addEventListener("click",async()=>{const a=x.dataset.act,L=S.banners;if(a==="del"){if(!await ask("Delete this banner?","Delete",true))return;L.splice(i,1)}else{const j=a==="up"?i-1:i+1;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}touch();render(true)}));
  });
};

/* ---------------- Message (popup in the middle of the screen) ---------------- */
const MSGDEF={
  plain:{title:"",text:"",icon:"",color:"#ffb92e",opacity:45},
  christmas:{title:"Merry Christmas!",text:"Happy Christmas from everyone at Mirage. Have a wonderful day.",icon:"🎄",color:"#ffb92e",opacity:45,button:"Merry Christmas!",lights:true,snow:true},
  important:{title:"Important",text:"",icon:"⚠️",color:"#5c1410",opacity:90,button:"Got it",show:"once"}};
const msField=(l,m,k,ph)=>`<label class="f"><span>${l}</span><input type="text" data-m="${k}" value="${esc(m[k])}" placeholder="${ph||""}"></label>`;
const msChk=(l,m,k)=>`<label class="chk"><input type="checkbox" data-m="${k}" ${m[k]?"checked":""}> ${l}</label>`;
const msItem=(m,i)=>`<div class="item" data-i="${i}">
 <div class="item-head"><b>Message ${i+1}</b><button class="btn sm" data-act="see">Preview</button><button class="ibtn" data-act="up" title="Move up">↑</button><button class="ibtn" data-act="down" title="Move down">↓</button><button class="ibtn x" data-act="del" title="Delete">✕</button></div>
 <div class="grid2">${msField("Title",m,"title","Merry Christmas!")}${msField("Icon (an emoji, optional)",m,"icon","🎄")}</div>
 <label class="f"><span>Message</span><textarea rows="3" data-m="text">${esc(m.text)}</textarea></label>
 <label class="f"><span>Colour</span><div class="swatches"><input type="color" data-m="color" value="${esc(m.color)}">${Object.entries({Gold:"#ffb92e",...SWATCH}).map(([n,c])=>`<button type="button" data-sw="${c}" title="${n}" style="background:${c}"></button>`).join("")}</div></label>
 <label class="f"><span>Opacity (lower is more see-through)</span><input type="range" min="10" max="100" step="5" data-m="opacity" value="${+m.opacity}"></label>
 <div class="grid2">${msField("Close button text",m,"button","Close")}<label class="f"><span>How often a visitor sees it</span><select data-m="show">${[["visit","Once per visit"],["once","Once, until you change the wording"],["always","On every page load"]].map(([v,n])=>`<option value="${v}" ${m.show===v?"selected":""}>${n}</option>`).join("")}</select></label></div>
 <div class="grid2">${msField("Link (optional)",m,"link","https://")}${msField("Link label",m,"linkLabel","Learn more")}</div>
 <div class="grid2">${dt("Show from (optional)","start",m.start).replace("data-b=","data-m=")}${dt("Hide after (optional)","end",m.end).replace("data-b=","data-m=")}</div>
 <div class="row" style="gap:24px;flex-wrap:wrap">${msChk("Show on site",m,"enabled")}${msChk("Visitors can dismiss",m,"dismissible")}${msChk("Fairy lights",m,"lights")}${msChk("Falling snow",m,"snow")}</div></div>`;
VIEWS.messages=()=>`<div class="card"><h2>Message</h2><p class="hint">A popup in the middle of the screen when someone enters the site, for things more important than a banner. If several are live, they appear one at a time from the top of this list. Turning off “Visitors can dismiss” blocks the whole site (except the Legal page) until you hide the message or its end time passes. Remember to publish.</p>
 ${S.messages.length?S.messages.map(msItem).join(""):`<div class="empty">No messages yet.</div>`}
 <div class="addbar"><button class="btn primary" data-add="plain">+ Message</button><button class="btn" data-add="christmas">+ Christmas</button><button class="btn danger" data-add="important">+ Important</button></div></div>`;
AFTER.messages=p=>{
  p.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{S.messages.push(Object.assign({id:uid(),enabled:true,button:"",link:"",linkLabel:"",dismissible:true,show:"visit",lights:false,snow:false,start:"",end:""},MSGDEF[b.dataset.add]));touch();render(true)}));
  p.querySelectorAll(".item[data-i]").forEach(it=>{
    const i=+it.dataset.i,M=()=>S.messages[i];
    it.querySelectorAll("[data-m]").forEach(f=>{const go=()=>{const k=f.dataset.m;M()[k]=f.type==="checkbox"?f.checked:f.dataset.dt?fromLocal(f.value):f.type==="range"?+f.value:f.value;touch()};f.addEventListener("input",go);f.addEventListener("change",go)});
    it.querySelectorAll("[data-sw]").forEach(s=>s.addEventListener("click",()=>{M().color=s.dataset.sw;it.querySelector('[data-m="color"]').value=s.dataset.sw;touch()}));
    it.querySelectorAll("[data-act]").forEach(x=>x.addEventListener("click",async()=>{const a=x.dataset.act,L=S.messages;
      if(a==="see"){if(!M().title&&!M().text)return toast("Add a title or message first.",true);return MirageStudio.showMessage(M(),null,true)}
      if(a==="del"){if(!await ask("Delete this message?","Delete",true))return;L.splice(i,1)}else{const j=a==="up"?i-1:i+1;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}touch();render(true)}));
  });
};

/* ---------------- Scheduled themes (added to the Theme tab) ---------------- */
const scHTML=(e,i)=>`<div class="item" data-si="${i}">
 <div class="item-head"><b>${esc(e.theme.name||"Scheduled theme")}</b><button class="ibtn" data-sact="up" title="Higher priority">↑</button><button class="ibtn" data-sact="down" title="Lower priority">↓</button><button class="ibtn x" data-sact="del" title="Remove">✕</button></div>
 <div class="grid2"><label class="f"><span>Theme</span><select data-sp>${Object.entries(PRESETS).map(([k,p])=>`<option value="${k}" ${e.theme.name===p.name?"selected":""}>${p.name}</option>`).join("")}<option value="_cur" ${e.theme.name==="My current theme"?"selected":""}>Copy of my current theme</option></select></label>
 <label class="f"><span>Repeat</span><label class="chk" style="padding:10px 0"><input type="checkbox" data-s="yearly" ${e.yearly?"checked":""}> Every year on these dates</label></label></div>
 <div class="grid2">${dt("Starts","start",e.start).replace('data-b=','data-s=')}${dt("Ends","end",e.end).replace('data-b=','data-s=')}</div></div>`;
const _themeView=VIEWS.theme;
VIEWS.theme=()=>_themeView()+`<div class="card"><h2>Schedule</h2><p class="hint">Switch themes automatically. When a schedule's dates cover the current time it replaces the theme above, then everything goes back afterwards. If two overlap, the higher one wins. This runs in the visitor's browser, so just publish once.</p>
 ${S.themeSchedule.length?S.themeSchedule.map(scHTML).join(""):`<div class="empty">Nothing scheduled.</div>`}
 <div class="addbar"><button class="btn primary" data-sadd="christmas">+ Christmas (1–27 Dec, yearly)</button><button class="btn" data-sadd="halloween">+ Halloween (24 Oct–1 Nov, yearly)</button><button class="btn" data-sadd="easter">+ Easter (pick dates)</button></div></div>`;
const _themeAfter=AFTER.theme;
AFTER.theme=p=>{
  _themeAfter(p);
  const y=new Date().getFullYear(),iso=(m,d,h=0)=>new Date(y,m,d,h,0).toISOString();
  const PRE={christmas:[iso(11,1),iso(11,27,23),true],halloween:[iso(9,24),iso(10,1,23),true],easter:["","",false]};
  p.querySelectorAll("[data-sadd]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.sadd,q=PRE[k];S.themeSchedule.push({id:uid(),start:q[0],end:q[1],yearly:q[2],theme:Object.assign({},PRESETS[k])});touch();render(true)}));
  p.querySelectorAll(".item[data-si]").forEach(it=>{
    const i=+it.dataset.si,E=()=>S.themeSchedule[i];
    it.querySelectorAll("[data-s]").forEach(f=>{const go=()=>{const k=f.dataset.s;E()[k]=f.type==="checkbox"?f.checked:fromLocal(f.value);touch()};f.addEventListener("input",go);f.addEventListener("change",go)});
    it.querySelector("[data-sp]").addEventListener("change",e=>{const v=e.target.value;E().theme=v==="_cur"?Object.assign({},S.theme,{name:"My current theme"}):Object.assign({},PRESETS[v]);touch();render(true)});
    it.querySelectorAll("[data-sact]").forEach(x=>x.addEventListener("click",()=>{const a=x.dataset.sact,L=S.themeSchedule;if(a==="del")L.splice(i,1);else{const j=a==="up"?i-1:i+1;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}touch();render(true)}));
  });
};


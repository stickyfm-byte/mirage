/* Editor widgets: seg, ocolor, image, file, link, md (rich text), list, grad, bg, anim, pins */
function ytNorm(n){const id=typeof ytId==="function"?ytId(n.value):n.value;if(id&&id!==n.value){n.value=id;set(S,n.dataset.bind,id)}}

WIDGETS.seg=(el,path,sp)=>{
  const cur=()=>val(path,sp.def!==undefined?sp.def:sp.opts[0][0]);
  const draw=()=>{el.innerHTML=`${sp.l?`<span class="lbl">${esc(sp.l)}</span>`:""}<div class="seg sm">${sp.opts.map(([v,l])=>`<button type="button" class="segb ${String(cur())===String(v)?"on":""}" data-v="${esc(v)}">${esc(l)}</button>`).join("")}</div>`;
    el.querySelectorAll(".segb").forEach(b=>b.onclick=()=>{const o=sp.opts.find(x=>String(x[0])===b.dataset.v);set(S,path,o[0]);draw();changed(el,sp);if(sp.rerender)rerender()})};
  draw();
};
WIDGETS.ocolor=(el,path,sp)=>{
  const draw=()=>{const v=val(path,"");el.innerHTML=`<span class="lbl">${esc(sp.l||"")}</span><div class="ocol"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(v)?v:(sp.def||"#65eaff"))}" aria-label="${esc(sp.l||"Colour")}"><span>${v||"Default"}</span>${v?`<button type="button" class="ibtn" title="Reset to default">↺</button>`:""}</div>`;
    el.querySelector("input").oninput=e=>{set(S,path,e.target.value);el.querySelector(".ocol span").textContent=e.target.value;changed(el,sp)};
    el.querySelector("input").onchange=draw;const r=el.querySelector("button");if(r)r.onclick=()=>{del(S,path);draw();changed(el,sp)}};
  draw();
};
WIDGETS.link=(el,path,sp)=>{el.innerHTML=`<button type="button" class="btn sm" data-goto="${sp.tab}">${esc(sp.l)} →</button>`;bindAll(el)};

/* image picker */
WIDGETS.image=(el,path,sp)=>{
  const set_=v=>{if(v)set(S,path,v);else del(S,path);draw();changed(el,sp)};
  const draw=()=>{
    const v=val(path,"");
    el.innerHTML=`${sp.l?`<span class="lbl">${esc(sp.l)}</span>`:""}<div class="imgw"><div class="thumb ${v?"":"empty"}">${v?`<img src="${esc(mediaUrl(v))}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'?'}))">`:"<span>No image</span>"}</div>
    <div class="ctl"><input type="text" value="${esc(v)}" placeholder="Path or https:// link" aria-label="Image path"><div class="row tight"><button type="button" class="btn sm" data-a="lib">Library</button><label class="btn sm" style="cursor:pointer">Upload<input type="file" accept="image/*" hidden></label>${v?`<button type="button" class="btn sm" data-a="crop">Crop / edit</button><button type="button" class="btn sm danger" data-a="clr">Clear</button>`:""}</div></div></div>`;
    const inp=el.querySelector("input[type=text]");inp.onchange=()=>set_(inp.value.trim());
    el.querySelector('[data-a=lib]').onclick=()=>pickMedia(set_);
    el.querySelector("input[type=file]").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{toast("Uploading…");set_(await uploadAsset(f));toast("Uploaded")}catch(x){toast(x.message,true)}};
    const c=el.querySelector('[data-a=crop]');if(c)c.onclick=()=>openImageEditor({src:val(path,""),onSave:set_});
    const x=el.querySelector('[data-a=clr]');if(x)x.onclick=()=>set_("");
  };
  draw();
};
WIDGETS.file=(el,path,sp)=>{
  const target=path.split(".").slice(0,-1).concat(sp.to).join(".");
  el.innerHTML=`<span class="lbl">${esc(sp.l)}</span><label class="btn sm" style="cursor:pointer">Choose file…<input type="file" hidden></label>`;
  el.querySelector("input").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{toast("Uploading…");const p=await uploadAsset(f);set(S,target,p);const i=document.querySelector(`[data-bind="${target}"]`);if(i)i.value=p;changed(el,sp);toast("Uploaded: "+p)}catch(x){toast(x.message,true)}};
};

/* ---------- rich text / markdown ---------- */
function htmlToMd(root){
  const out=[];
  const inl=n=>{
    if(n.nodeType===3)return n.textContent.replace(/\u00a0/g," ");
    if(n.nodeType!==1)return"";const t=n.tagName.toLowerCase(),c=()=>[...n.childNodes].map(inl).join("");
    if(t==="strong"||t==="b")return c().trim()?"**"+c()+"**":"";
    if(t==="em"||t==="i")return c().trim()?"*"+c()+"*":"";
    if(t==="del"||t==="s"||t==="strike")return"~~"+c()+"~~";
    if(t==="code")return"`"+n.textContent+"`";
    if(t==="a")return"["+c()+"]("+(n.getAttribute("href")||"")+")";
    if(t==="br")return"\n";
    if(t==="img")return`![${n.alt||""}](${n.getAttribute("src")||""})`;
    return c();
  };
  const block=n=>{
    if(n.nodeType===3){const s=n.textContent.trim();if(s)out.push(s);return}
    if(n.nodeType!==1)return;const t=n.tagName.toLowerCase();
    if(/^h[1-6]$/.test(t)){const lv=Math.max(1,Math.min(2,+t[1]-2));out.push("#".repeat(lv)+" "+inl(n).trim());return}
    if(t==="ul"||t==="ol"){out.push([...n.children].map((li,i)=>(t==="ul"?"- ":(i+1)+". ")+inl(li).trim().replace(/\n/g," ")).join("\n"));return}
    if(t==="blockquote"){const sub=htmlToMd(n);out.push(sub.split("\n").map(l=>"> "+l).join("\n"));return}
    if(t==="pre"){out.push("```\n"+n.textContent.replace(/\n$/,"")+"\n```");return}
    if(t==="hr"){out.push("---");return}
    if(t==="p"||t==="div"){if([...n.children].some(k=>/^(p|div|ul|ol|h[1-6]|blockquote|pre)$/i.test(k.tagName))){[...n.childNodes].forEach(block)}else{const s=inl(n).replace(/\n+$/,"");if(s.trim())out.push(s)}return}
    const s=inl(n).trim();if(s)out.push(s);
  };
  [...root.childNodes].forEach(block);return out.join("\n\n");
}
WIDGETS.md=(el,path,sp)=>{
  let mode=store.get("mirage-rte")||"rich";
  const draw=()=>{
    const v=val(path,"");
    const tb=mode==="rich"?[["bold","B","Bold"],["italic","I","Italic"],["h3","H","Heading"],["h4","h","Subheading"],["ul","•","Bulleted list"],["ol","1.","Numbered list"],["quote","❝","Quote"],["link","🔗","Link"],["clear","⌧","Clear formatting"]]:[["**","B","Bold"],["*","I","Italic"],["# ","H","Heading"],["- ","•","Bulleted list"],["> ","❝","Quote"],["[]","🔗","Link"]];
    el.innerHTML=`<div class="rte"><div class="rtebar"><span class="lbl" style="margin:0 auto 0 0">${esc(sp.l||"")}</span>${tb.map(([k,l,t])=>`<button type="button" class="ibtn" data-k="${esc(k)}" title="${t}" aria-label="${t}">${l}</button>`).join("")}<div class="seg sm"><button type="button" class="segb ${mode==="rich"?"on":""}" data-m="rich">Rich</button><button type="button" class="segb ${mode==="md"?"on":""}" data-m="md">Markdown</button></div></div>
    ${mode==="rich"?`<div class="rtearea prose" contenteditable="true" spellcheck="true">${MS().md(v)||""}</div>`:`<div class="rtesplit"><textarea rows="8" spellcheck="true">${esc(v)}</textarea><div class="rtearea prose pv">${MS().md(v)||'<p class="hint">Preview</p>'}</div></div>`}</div>`;
    el.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{mode=b.dataset.m;store.set("mirage-rte",mode);draw()});
    const push=s=>{if(s)set(S,path,s);else set(S,path,"");changed(el,sp)};
    if(mode==="rich"){
      const ed=el.querySelector(".rtearea");
      ed.addEventListener("input",()=>push(htmlToMd(ed)));
      ed.addEventListener("paste",e=>{e.preventDefault();document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"))});
      el.querySelectorAll("[data-k]").forEach(b=>b.addEventListener("mousedown",e=>{e.preventDefault();ed.focus();const k=b.dataset.k;
        if(k==="bold")document.execCommand("bold");else if(k==="italic")document.execCommand("italic");
        else if(k==="h3"||k==="h4")document.execCommand("formatBlock",false,document.queryCommandValue("formatBlock")===k?"p":k);
        else if(k==="ul")document.execCommand("insertUnorderedList");else if(k==="ol")document.execCommand("insertOrderedList");
        else if(k==="quote")document.execCommand("formatBlock",false,"blockquote");
        else if(k==="link"){const s=getSelection(),r=s.rangeCount?s.getRangeAt(0).cloneRange():null;askText("Link address (https://…)").then(u=>{if(!u||!r)return;s.removeAllRanges();s.addRange(r);document.execCommand("createLink",false,u)})}
        else if(k==="clear"){document.execCommand("removeFormat");document.execCommand("formatBlock",false,"p")}
        push(htmlToMd(ed))}));
    }else{
      const ta=el.querySelector("textarea"),pv=el.querySelector(".pv");
      ta.addEventListener("input",()=>{push(ta.value);pv.innerHTML=MS().md(ta.value)||'<p class="hint">Preview</p>'});
      el.querySelectorAll("[data-k]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.k,s=ta.selectionStart,e=ta.selectionEnd,sel=ta.value.slice(s,e);let ins;
        if(k==="**"||k==="*")ins=k+(sel||"text")+k;else if(k==="[]")ins="["+(sel||"link text")+"](https://)";else ins=ta.value.slice(0,s).endsWith("\n")||s===0?k+(sel||"text"):"\n"+k+(sel||"text");
        ta.setRangeText(ins,s,e,"end");ta.focus();ta.dispatchEvent(new Event("input"))}));
    }
  };
  draw();
};

/* ---------- list editor ---------- */
const LISTOPEN=new Set();
WIDGETS.list=(el,path,sp)=>{
  let dragI=null;
  const arr=()=>{let a=get(S,path);if(!Array.isArray(a)){a=[];set(S,path,a)}return a};
  const ch=()=>{changed(el,sp)};
  const draw=()=>{
    const a=arr();
    el.innerHTML=`<div class="lh"><span class="lbl">${esc(sp.l||"")}</span><small>${a.length}</small></div><div class="llist"></div><div class="addbar row tight">${!sp.max||a.length<sp.max?`<button type="button" class="btn sm" data-a="add">＋ ${esc(sp.addLabel||"Add")}</button>`:""}${sp.multi?`<label class="btn sm" style="cursor:pointer">＋ Upload several<input type="file" accept="image/*" multiple hidden></label>`:""}</div>`;
    const box=el.querySelector(".llist");
    a.forEach((it,i)=>{
      const key=path+"#"+i,open=LISTOPEN.has(key);
      const ttl=(sp.title&&it&&it[sp.title])||it&&(it.title||it.label||it.name||it.q)||"Untitled";
      const li=document.createElement("div");li.className="li"+(open?" open":"")+(it&&it.hide?" off":"");
      li.innerHTML=`<div class="lihead" draggable="true"><span class="grip" title="Drag to reorder">⠿</span><button type="button" class="lit" data-a="open"><b>${esc(String(ttl).slice(0,60))}</b><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><button type="button" class="ibtn" data-a="hide" title="${it&&it.hide?"Show":"Hide"}">${it&&it.hide?"◌":"◉"}</button><button type="button" class="ibtn" data-a="dup" title="Duplicate">⧉</button><button type="button" class="ibtn bad" data-a="del" title="Delete">✕</button></div>${open?`<div class="libody">${FDS(sp.item,path+"."+i)}</div>`:""}`;
      box.appendChild(li);
      const hd=li.querySelector(".lihead");
      hd.addEventListener("dragstart",e=>{dragI=i;li.classList.add("drag");e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain","x")}catch(_){}});
      hd.addEventListener("dragend",()=>{dragI=null;li.classList.remove("drag");box.querySelectorAll(".over").forEach(x=>x.classList.remove("over"))});
      li.addEventListener("dragover",e=>{if(dragI==null)return;e.preventDefault();li.classList.add("over")});li.addEventListener("dragleave",()=>li.classList.remove("over"));
      li.addEventListener("drop",e=>{if(dragI==null)return;e.preventDefault();const [m]=a.splice(dragI,1);a.splice(i,0,m);LISTOPEN.clear();dragI=null;draw();ch()});
      li.querySelector('[data-a=open]').onclick=()=>{open?LISTOPEN.delete(key):LISTOPEN.add(key);draw()};
      li.querySelector('[data-a=hide]').onclick=()=>{it.hide=!it.hide;if(!it.hide)delete it.hide;draw();ch()};
      li.querySelector('[data-a=dup]').onclick=()=>{a.splice(i+1,0,clone(it));LISTOPEN.clear();LISTOPEN.add(path+"#"+(i+1));draw();ch()};
      li.querySelector('[data-a=del]').onclick=()=>{a.splice(i,1);LISTOPEN.clear();draw();ch()};
      if(open){const b=li.querySelector(".libody");bindAll(b);wireWidgets(b);b.addEventListener("input",()=>{const t=li.querySelector(".lit b");const v=(sp.title&&it[sp.title])||it.title||it.label||it.name||it.q;if(t&&v)t.textContent=String(v).slice(0,60)})}
    });
    const add=el.querySelector('[data-a=add]');if(add)add.onclick=()=>{a.push(clone(sp.tpl||{}));LISTOPEN.clear();LISTOPEN.add(path+"#"+(a.length-1));draw();ch()};
    const up=el.querySelector('input[type=file]');if(up)up.onchange=async e=>{for(const f of e.target.files){try{toast("Uploading "+f.name+"…");const p=await uploadAsset(f);a.push(Object.assign(clone(sp.tpl||{}),{[sp.multi]:p}))}catch(x){toast(x.message,true)}}draw();ch()};
  };
  draw();
};

/* ---------- gradient ---------- */
const GRAD_DEF=()=>({type:"linear",angle:135,x:50,y:50,stops:[{c:"#0b3a63",p:0},{c:"#031827",p:100}]});
function gradBar(g){return `background:${MS().gradCSS(Object.assign({},g,{type:"linear",angle:90}))||"#000"}`}
WIDGETS.grad=(el,path,sp)=>{
  if(!val(path))set(S,path,GRAD_DEF());
  const draw=()=>{
    const g=val(path);
    el.innerHTML=`${sp.l?`<span class="lbl">${esc(sp.l)}</span>`:""}<div class="gradw"><div class="gbar" style="${gradBar(g)}"></div>
      <div class="row tight"><div class="seg sm">${["linear","radial","conic"].map(t=>`<button type="button" class="segb ${g.type===t?"on":""}" data-t="${t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join("")}</div></div>
      ${g.type!=="radial"?`<label class="f rng"><span>Angle: <b>${g.angle}</b>°</span><input type="range" min="0" max="360" value="${g.angle}" data-r="angle"></label>`:`<div class="grid2"><label class="f rng"><span>Centre X: <b>${g.x}</b>%</span><input type="range" min="0" max="100" value="${g.x}" data-r="x"></label><label class="f rng"><span>Centre Y: <b>${g.y}</b>%</span><input type="range" min="0" max="100" value="${g.y}" data-r="y"></label></div>`}
      <div class="stops">${g.stops.map((s,i)=>`<div class="stop"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(s.c)?s.c:"#000000")}" data-c="${i}"><input type="range" min="0" max="100" value="${s.p}" data-p="${i}"><b>${s.p}%</b>${g.stops.length>2?`<button type="button" class="ibtn bad" data-d="${i}">✕</button>`:""}</div>`).join("")}</div>
      <button type="button" class="btn sm" data-add ${g.stops.length>=6?"disabled":""}>＋ Colour stop</button></div>`;
    const upd=()=>{el.querySelector(".gbar").style.cssText=gradBar(val(path));changed(el,sp)};
    el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{val(path).type=b.dataset.t;draw();changed(el,sp)});
    el.querySelectorAll("[data-r]").forEach(i=>i.oninput=()=>{val(path)[i.dataset.r]=Number(i.value);i.previousElementSibling.querySelector("b").textContent=i.value;upd()});
    el.querySelectorAll("[data-c]").forEach(i=>i.oninput=()=>{val(path).stops[+i.dataset.c].c=i.value;upd()});
    el.querySelectorAll("[data-p]").forEach(i=>i.oninput=()=>{val(path).stops[+i.dataset.p].p=Number(i.value);i.nextElementSibling.textContent=i.value+"%";upd()});
    el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{val(path).stops.splice(+b.dataset.d,1);draw();changed(el,sp)});
    el.querySelector("[data-add]").onclick=()=>{const st=val(path).stops;st.push({c:st[st.length-1].c,p:Math.min(100,st[st.length-1].p)});st.sort((a,b)=>a.p-b.p);draw();changed(el,sp)};
  };
  draw();
};

/* ---------- background ---------- */
function bgCSS(b){
  if(!b)return"background:#06182a";const t=b.type||"none";
  if(t==="color")return`background:${b.color||"#06182a"}`;if(t==="gradient")return`background:${MS().gradCSS(b.grad)||"#06182a"}`;
  if(t==="image"&&b.image)return`background:url('${mediaUrl(b.image)}') ${b.posX??50}% ${b.posY??50}%/${b.size||"cover"} no-repeat`;
  if(t==="video"&&b.poster)return`background:url('${mediaUrl(b.poster)}') center/cover`;
  return"background:repeating-conic-gradient(#0a2236 0 25%,#06182a 0 50%) 0 0/14px 14px";
}
const BG_BUILTIN=[
 {id:"bg-midnight",name:"Midnight",bg:{type:"gradient",grad:{type:"linear",angle:160,stops:[{c:"#0b3a63",p:0},{c:"#031827",p:100}]}}},
 {id:"bg-aurora",name:"Aurora",bg:{type:"gradient",animated:true,speed:16,grad:{type:"linear",angle:120,stops:[{c:"#0a3d62",p:0},{c:"#16a085",p:45},{c:"#4b2e83",p:100}]}}},
 {id:"bg-dune",name:"Desert dusk",bg:{type:"gradient",grad:{type:"linear",angle:170,stops:[{c:"#1d2b53",p:0},{c:"#7e2553",p:50},{c:"#ffa36c",p:100}]}}},
 {id:"bg-ocean",name:"Deep ocean",bg:{type:"gradient",grad:{type:"radial",x:50,y:0,stops:[{c:"#1580b8",p:0},{c:"#031827",p:75}]}}},
 {id:"bg-ember",name:"Ember",bg:{type:"gradient",grad:{type:"linear",angle:145,stops:[{c:"#2b0f1a",p:0},{c:"#a3321f",p:60},{c:"#f4a34a",p:100}]}}},
 {id:"bg-violet",name:"Violet haze",bg:{type:"gradient",animated:true,speed:20,grad:{type:"linear",angle:135,stops:[{c:"#1a1040",p:0},{c:"#5b2a86",p:50},{c:"#20406b",p:100}]}}},
 {id:"bg-emerald",name:"Emerald",bg:{type:"gradient",grad:{type:"linear",angle:150,stops:[{c:"#052e2b",p:0},{c:"#0f766e",p:100}]}}},
 {id:"bg-spot",name:"Spotlight",bg:{type:"gradient",grad:{type:"radial",x:50,y:20,stops:[{c:"#244f78",p:0},{c:"#031827",p:65}]}}},
 {id:"bg-slate",name:"Slate",bg:{type:"color",color:"#0a1f33"}},
 {id:"bg-conic",name:"Prism",bg:{type:"gradient",animated:true,speed:24,grad:{type:"conic",angle:0,x:50,y:50,stops:[{c:"#0b3a63",p:0},{c:"#4b2e83",p:33},{c:"#0f766e",p:66},{c:"#0b3a63",p:100}]}}}
];
const bgLibrary=()=>BG_BUILTIN.concat(S.backgrounds.map(b=>({...b,user:true})));
WIDGETS.bg=(el,path,sp)=>{
  if(!val(path))set(S,path,{type:"none"});
  const draw=()=>{
    const b=val(path),t=b.type||"none";
    const T=[["none","None"],["color","Colour"],["gradient","Gradient"],["image","Image"],["video","Video"]];
    let body="";
    if(t==="color")body=`<label class="f"><span>Colour</span><input type="color" data-bind="${path}.color" value="${esc(b.color||"#06182a")}"></label>`;
    if(t==="gradient"){if(!b.grad)b.grad=GRAD_DEF();body=`<div data-w="grad" data-path="${path}.grad" data-spec='{}'></div>${SW("Animate the gradient",path+".animated")}${b.animated?FD({k:"speed",t:"range",l:"Animation length",min:4,max:40,unit:"s",def:14},path):""}`}
    if(t==="image")body=`<div data-w="image" data-path="${path}.image" data-spec='{"l":"Background image"}'></div><div class="grid2">${FD({k:"posX",t:"range",l:"Focus left–right",min:0,max:100,unit:"%",def:50},path)}${FD({k:"posY",t:"range",l:"Focus top–bottom",min:0,max:100,unit:"%",def:50},path)}</div>${FD({k:"size",t:"select",l:"Fit",opts:[["cover","Fill (cover)"],["contain","Fit inside"],["auto","Tile"]],def:"cover"},path)}${SW("Fixed while scrolling",path+".fixed")}`;
    if(t==="video")body=`${FD({k:"video",t:"url",l:"Video link or path (.mp4 / .webm)"},path)}<div class="row tight"><button type="button" class="btn sm" data-pickvid>Choose from library</button></div><div data-w="image" data-path="${path}.poster" data-spec='{"l":"Poster image (shown while loading)"}'></div><div class="grid2">${FD({k:"posX",t:"range",l:"Focus left–right",min:0,max:100,unit:"%",def:50},path)}${FD({k:"posY",t:"range",l:"Focus top–bottom",min:0,max:100,unit:"%",def:50},path)}</div><p class="hint">Plays muted and looping. Keep it small (under ~8 MB). Visitors with reduced motion see the poster.</p>`;
    const adv=t==="none"?"":`<details class="adv"><summary>Overlay & effects</summary><div class="grid2">${FD({k:"overlayColor",t:"color",l:"Overlay colour",def:"#021220"},path)}${FD({k:"overlayOpacity",t:"range",l:"Overlay strength",min:0,max:95,unit:"%",def:0},path)}</div>${t==="image"||t==="video"?`<div class="grid2">${FD({k:"blur",t:"range",l:"Blur",min:0,max:30,unit:"px",def:0},path)}${FD({k:"brightness",t:"range",l:"Brightness",min:30,max:150,unit:"%",def:100},path)}</div>${SW("Black & white",path+".grayscale")}`:""}</details>`;
    el.innerHTML=`${sp.l?`<span class="lbl">${esc(sp.l)}</span>`:""}<div class="bgw"><div class="bgprev" style="${bgCSS(b)}"></div><div class="seg sm wrapseg">${T.map(([k,l])=>`<button type="button" class="segb ${t===k?"on":""}" data-t="${k}">${l}</button>`).join("")}</div>${body}${adv}
      <div class="row tight"><select data-lib><option value="">Apply from library…</option>${bgLibrary().map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>${t!=="none"?`<button type="button" class="btn sm" data-save>Save to library</button>`:""}</div></div>`;
    el.querySelectorAll("[data-t]").forEach(x=>x.onclick=()=>{b.type=x.dataset.t;if(b.type==="gradient"&&!b.grad)b.grad=GRAD_DEF();draw();changed(el,sp)});
    bindAll(el);wireWidgets(el);
    el.querySelectorAll("[data-bind]").forEach(i=>i.addEventListener("input",()=>{const p=el.querySelector(".bgprev");if(p)p.style.cssText=bgCSS(val(path))}));
    el.querySelectorAll("[data-bind]").forEach(i=>{if(i.type==="checkbox")i.addEventListener("change",()=>{draw();changed(el,sp)})});
    const pv=el.querySelector("[data-pickvid]");if(pv)pv.onclick=()=>pickMedia(p=>{set(S,path+".video",p);draw();changed(el,sp)},{kind:"video"});
    el.querySelector("[data-lib]").onchange=e=>{const x=bgLibrary().find(y=>y.id===e.target.value);if(x){set(S,path,clone(x.bg));draw();changed(el,sp);toast("Applied “"+x.name+"”")}};
    const sv=el.querySelector("[data-save]");if(sv)sv.onclick=async()=>{const n=await askText("Name for this background");if(!n)return;S.backgrounds.push({id:sid(),name:n,bg:clone(val(path))});touch();draw();toast("Saved to the Background Library")};
  };
  draw();
};

/* ---------- animation spec ---------- */
function animList(){return Object.entries(MS().ANIMS).map(([id,a])=>[id,a.label]).concat(S.animations.custom.map(a=>[a.id,a.name+" (custom)"]))}
function playAnim(el,spec){
  if(!el)return;const ms=MS(),base=spec&&spec.preset?(ms.ANIMS[spec.preset]?.spec||(S.animations.custom.find(a=>a.id===spec.preset)||{}).spec||{}):{};const o=Object.assign({},base,spec||{});
  ["miA","miH","miL"].forEach(k=>delete el.dataset[k]);el.classList.remove("mi-go","mi-pre");void el.offsetWidth;
  if(o.hover&&o.hover!=="none")el.dataset.miH=o.hover;if(o.loop&&o.loop!=="none")el.dataset.miL=o.loop;
  if(!o.effect||o.effect==="none")return;
  el.dataset.miA=o.effect;el.style.setProperty("--mi-d",(o.duration||700)+"ms");el.style.setProperty("--mi-dl",(o.delay||0)+"ms");el.style.setProperty("--mi-e",ms.EASE[o.ease]||ms.EASE.smooth);el.style.setProperty("--mi-dist",(o.distance??24)+"px");el.style.setProperty("--mi-blur",(o.blur??14)+"px");
  el.classList.add("mi-go");el.addEventListener("animationend",()=>el.classList.remove("mi-go"),{once:true});
}
WIDGETS.anim=(el,path,sp)=>{
  const draw=()=>{
    const a=val(path)||{},p=a.preset||"";const custom=a.effect!==undefined||a.duration!==undefined||a.hover!==undefined||a.delay!==undefined||a.ease!==undefined;
    const ms=MS(),base=p?(ms.ANIMS[p]?.spec||(S.animations.custom.find(x=>x.id===p)||{}).spec||{}):{};const o=Object.assign({},base,a);
    el.innerHTML=`<div class="animw"><div class="row tight"><label class="f grow"><span>${esc(sp.l||"Entrance")}</span><select data-p><option value="">None</option>${animList().filter(x=>x[0]!=="none").map(([id,l])=>`<option value="${esc(id)}" ${id===p?"selected":""}>${esc(l)}</option>`).join("")}</select></label><div class="animdemo" title="Preview"><span>Aa</span></div><button type="button" class="btn sm" data-play>▶ Play</button></div>
    <details class="adv" ${custom?"open":""}><summary>Fine-tune</summary><div class="grid2">
      <label class="f"><span>Effect</span><select data-k="effect">${ms.EFFECTS.map(x=>`<option ${o.effect===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="f"><span>Easing</span><select data-k="ease">${Object.keys(ms.EASE).map(x=>`<option ${(o.ease||"smooth")===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="f rng"><span>Duration: <b>${o.duration||700}</b> ms</span><input type="range" min="100" max="3000" step="50" value="${o.duration||700}" data-k="duration" data-n></label>
      <label class="f rng"><span>Delay: <b>${o.delay||0}</b> ms</span><input type="range" min="0" max="2000" step="50" value="${o.delay||0}" data-k="delay" data-n></label>
      <label class="f rng"><span>Distance: <b>${o.distance??24}</b> px</span><input type="range" min="0" max="200" step="2" value="${o.distance??24}" data-k="distance" data-n></label>
      ${sp.group?`<label class="f rng"><span>Stagger: <b>${o.stagger??80}</b> ms</span><input type="range" min="0" max="400" step="10" value="${o.stagger??80}" data-k="stagger" data-n></label>`:""}
      <label class="f"><span>Trigger</span><select data-k="trigger"><option value="scroll" ${o.trigger!=="load"?"selected":""}>When scrolled into view</option><option value="load" ${o.trigger==="load"?"selected":""}>On page load</option></select></label>
      <label class="f"><span>Hover effect</span><select data-k="hover">${ms.HOVERS.map(x=>`<option ${(o.hover||"none")===x?"selected":""}>${x}</option>`).join("")}</select></label>
      <label class="f"><span>Continuous</span><select data-k="loop"><option value="none">None</option><option value="float" ${o.loop==="float"?"selected":""}>Float</option><option value="pulse" ${o.loop==="pulse"?"selected":""}>Pulse</option></select></label>
      <label class="f"><span>Repeat</span><select data-k="once"><option value="1" ${o.once!==false?"selected":""}>Play once</option><option value="0" ${o.once===false?"selected":""}>Every time it scrolls in</option></select></label>
    </div></details></div>`;
    const demo=el.querySelector(".animdemo span");
    el.querySelector("[data-play]").onclick=()=>playAnim(demo,val(path));
    el.querySelector("[data-p]").onchange=e=>{const v=e.target.value;const cur=val(path)||{};if(v)set(S,path,{preset:v});else del(S,path);draw();changed(el,sp);playAnim(el.querySelector(".animdemo span"),val(path))};
    el.querySelectorAll("[data-k]").forEach(i=>{const h=()=>{let v=i.value;const k=i.dataset.k;if(i.hasAttribute("data-n")){v=Number(v);i.previousElementSibling.querySelector("b").textContent=v}if(k==="once")v=v==="1";
      const cur=Object.assign({},val(path)||{});cur[k]=v;if(!cur.preset&&!cur.effect)cur.effect="up";set(S,path,cur);changed(el,sp)};i.addEventListener("change",()=>{h();playAnim(el.querySelector(".animdemo span"),val(path))});i.addEventListener("input",()=>{if(i.type==="range")h()})});
  };
  draw();
};

/* ---------- map pins ---------- */
WIDGETS.pins=(el,path,sp)=>{
  const imgPath=path.split(".").slice(0,-1).concat("image").join(".");
  const pins=()=>{let a=get(S,path);if(!Array.isArray(a)){a=[];set(S,path,a)}return a};
  const draw=()=>{
    const img=val(imgPath,"");const a=pins();
    el.innerHTML=`<span class="lbl">${esc(sp.l||"")}</span>${img?`<div class="pinbox"><img src="${esc(mediaUrl(img))}" alt="">${a.map((p,i)=>`<span class="pinp" style="left:${p.x}%;top:${p.y}%" data-i="${i}">${i+1}</span>`).join("")}</div>`:`<p class="hint">Choose a map image first, then click it to add pins.</p>`}
      <div class="pinlist">${a.map((p,i)=>`<div class="pinrow"><b>${i+1}</b><input type="text" value="${esc(p.title||"")}" placeholder="Pin title" data-i="${i}" data-f="title"><input type="text" value="${esc(p.text||"")}" placeholder="Description" data-i="${i}" data-f="text"><button type="button" class="ibtn bad" data-d="${i}">✕</button></div>`).join("")}</div>`;
    const box=el.querySelector(".pinbox");
    if(box)box.addEventListener("click",e=>{if(e.target.classList.contains("pinp"))return;const r=box.getBoundingClientRect();a.push({x:Math.round((e.clientX-r.left)/r.width*100),y:Math.round((e.clientY-r.top)/r.height*100),title:"Pin "+(a.length+1),text:""});draw();changed(el,sp)});
    el.querySelectorAll(".pinp").forEach(p=>p.addEventListener("pointerdown",e=>{e.preventDefault();const i=+p.dataset.i,r=box.getBoundingClientRect();const mv=ev=>{a[i].x=Math.max(0,Math.min(100,Math.round((ev.clientX-r.left)/r.width*100)));a[i].y=Math.max(0,Math.min(100,Math.round((ev.clientY-r.top)/r.height*100)));p.style.left=a[i].x+"%";p.style.top=a[i].y+"%"};const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);changed(el,sp)};addEventListener("pointermove",mv);addEventListener("pointerup",up)}));
    el.querySelectorAll("[data-f]").forEach(i=>i.oninput=()=>{a[+i.dataset.i][i.dataset.f]=i.value;changed(el,sp)});
    el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{a.splice(+b.dataset.d,1);draw();changed(el,sp)});
  };
  draw();
};

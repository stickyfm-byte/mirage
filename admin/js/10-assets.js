/* Assets: Media Library and Image Editor */
const fmtSize=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
const MLS={q:"",kind:"all",folder:"all",tag:"all",sort:"new",view:"grid",bulk:false,sel:new Set()};
VIEWS.media=()=>`<div class="pagehead"><div><h2>Media Library</h2><p class="hint">Everything you’ve uploaded: images, videos and files. Add descriptions and tags so things are easy to find.</p></div><div class="row tight"><label class="btn primary" style="cursor:pointer">＋ Upload<input type="file" id="mlUp" hidden multiple></label></div></div>
  <div class="card"><div id="mlDrop" class="dropz">Drop files here to upload · images up to 8 MB · videos and files up to 25 MB</div>
  <div class="coltool"><input type="search" id="mlQ" placeholder="Search by name, description or tag…" value="${esc(MLS.q)}"><select id="mlKind"><option value="all">All types</option><option value="image">Images</option><option value="video">Videos</option><option value="file">Files</option></select><select id="mlFolder"></select><select id="mlTag"></select><select id="mlSort"><option value="new">Newest</option><option value="name">Name</option><option value="size">Largest</option></select><div class="seg sm"><button class="segb" data-v="grid">Grid</button><button class="segb" data-v="list">List</button></div><label class="sw sm"><input type="checkbox" id="mlBulk" ${MLS.bulk?"checked":""}><i></i><span>Select</span></label></div>
  <div id="mlBulkBar"></div><div id="mlBody"><p class="hint">Loading…</p></div></div>`;
AFTER.media=async p=>{
  const q=s=>p.querySelector(s);const body=q("#mlBody");
  ["mlKind","mlSort"].forEach(id=>q("#"+id).value=id==="mlKind"?MLS.kind:MLS.sort);
  const doUpload=async files=>{for(const f of files){try{toast("Uploading "+f.name+"…");await uploadAsset(f,{folder:MLS.folder!=="all"&&MLS.folder!=="none"?MLS.folder:""})}catch(e){toast(e.message,true)}}toast("Upload finished");draw(true)};
  q("#mlUp").onchange=e=>doUpload([...e.target.files]);
  const dz=q("#mlDrop");["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add("on")}));["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove("on")}));dz.addEventListener("drop",e=>doUpload([...e.dataTransfer.files]));
  let list=[];
  const draw=async force=>{
    try{list=await mediaList(force)}catch(e){body.innerHTML=`<div class="empty">Couldn't load the library: ${esc(e.message)}</div>`;return}
    const metaFolders=[...new Set(S.media.map(m=>m.folder).filter(Boolean))],tags=[...new Set(S.media.flatMap(m=>m.tags||[]))];
    q("#mlFolder").innerHTML=`<option value="all">All folders</option><option value="none">No folder</option>${metaFolders.map(f=>`<option ${MLS.folder===f?"selected":""}>${esc(f)}</option>`).join("")}`;q("#mlFolder").value=MLS.folder;
    q("#mlTag").innerHTML=`<option value="all">All tags</option>${tags.map(t=>`<option ${MLS.tag===t?"selected":""}>${esc(t)}</option>`).join("")}`;q("#mlTag").value=MLS.tag;
    p.querySelectorAll("[data-v]").forEach(b=>b.classList.toggle("on",b.dataset.v===MLS.view));
    let items=list.map(f=>({...f,meta:metaOf(f.path)||{}})).filter(f=>(MLS.kind==="all"||f.kind===MLS.kind)&&(MLS.folder==="all"||(MLS.folder==="none"?!f.meta.folder:f.meta.folder===MLS.folder))&&(MLS.tag==="all"||(f.meta.tags||[]).includes(MLS.tag))&&(!MLS.q||(f.name+" "+(f.meta.alt||"")+" "+(f.meta.tags||[]).join(" ")).toLowerCase().includes(MLS.q.toLowerCase())));
    const t=f=>Date.parse(f.meta.uploadedAt)||0;
    if(MLS.sort==="new")items.sort((a,b)=>t(b)-t(a)||b.name.localeCompare(a.name));if(MLS.sort==="name")items.sort((a,b)=>a.name.localeCompare(b.name));if(MLS.sort==="size")items.sort((a,b)=>b.size-a.size);
    const bb=q("#mlBulkBar");bb.innerHTML=MLS.bulk&&MLS.sel.size?`<div class="bulkbar"><b>${MLS.sel.size} selected</b><button class="btn sm" data-bk="folder">Move to folder…</button><button class="btn sm" data-bk="tag">Add tag…</button><button class="btn sm danger" data-bk="del">Delete</button><button class="btn sm" data-bk="none">Clear</button></div>`:"";
    bb.querySelectorAll("[data-bk]").forEach(b=>b.onclick=async()=>{const k=b.dataset.bk,paths=[...MLS.sel];
      if(k==="none"){MLS.sel.clear();return draw()}
      if(k==="folder"){const n=await askText("Folder name (blank to remove)");if(n===null)return;paths.forEach(x=>setMeta(x,{folder:n.trim()}));return draw()}
      if(k==="tag"){const n=await askText("Tag to add");if(!n)return;paths.forEach(x=>{const m=metaOf(x)||setMeta(x,{});m.tags=[...new Set([...(m.tags||[]),n.trim().toLowerCase()])]});touch();return draw()}
      if(k==="del"){const used=paths.filter(x=>usageOf(x).length);if(!await ask(`Delete ${paths.length} file${paths.length>1?"s":""}?${used.length?` ${used.length} ${used.length>1?"are":"is"} still used on your site.`:""}`,"Delete",true))return;for(const x of paths)await deleteMedia(x);MLS.sel.clear();draw(true)}});
    if(!items.length){body.innerHTML=`<div class="empty">${list.length?"Nothing matches.":CFG.offline?"The media library needs a GitHub token. Sign in with your token to upload and browse.":"No files yet. Upload something above."}</div>`;return}
    body.innerHTML=MLS.view==="grid"?`<div class="mgrid">${items.map(f=>`<div class="mc ${MLS.sel.has(f.path)?"sel":""}" data-p="${esc(f.path)}">${MLS.bulk?`<input type="checkbox" class="mck" ${MLS.sel.has(f.path)?"checked":""}>`:""}<div class="im">${f.kind==="image"?`<img src="${esc(mediaUrl(f.path))}" alt="${esc(f.meta.alt||"")}" loading="lazy">`:`<span class="ftype">${f.kind==="video"?"▶":"📄"}</span>`}</div><div class="cap"><b>${esc(f.name)}</b><small>${fmtSize(f.size)}${usageOf(f.path).length?` · used ${usageOf(f.path).length}×`:""}</small></div></div>`).join("")}</div>`
      :`<div class="mlist">${items.map(f=>`<div class="mrow" data-p="${esc(f.path)}">${MLS.bulk?`<input type="checkbox" class="mck" ${MLS.sel.has(f.path)?"checked":""}>`:""}<div class="mth">${f.kind==="image"?`<img src="${esc(mediaUrl(f.path))}" alt="" loading="lazy">`:`<span>${f.kind==="video"?"▶":"📄"}</span>`}</div><div class="mi"><b>${esc(f.name)}</b><small>${esc(f.meta.alt||"No description")} · ${(f.meta.tags||[]).map(x=>"#"+x).join(" ")}</small></div><span class="hint">${fmtSize(f.size)}</span><span class="hint">${f.meta.folder?esc(f.meta.folder):""}</span></div>`).join("")}</div>`;
    body.querySelectorAll("[data-p]").forEach(c=>{const path=c.dataset.p;
      c.addEventListener("click",e=>{if(e.target.classList.contains("mck")){e.target.checked?MLS.sel.add(path):MLS.sel.delete(path);return draw()}if(MLS.bulk){MLS.sel.has(path)?MLS.sel.delete(path):MLS.sel.add(path);return draw()}mediaDetail(items.find(x=>x.path===path),()=>draw())})});
  };
  q("#mlQ").oninput=e=>{MLS.q=e.target.value;clearTimeout(draw.t);draw.t=setTimeout(()=>draw(),200)};
  q("#mlKind").onchange=e=>{MLS.kind=e.target.value;draw()};q("#mlFolder").onchange=e=>{MLS.folder=e.target.value;draw()};q("#mlTag").onchange=e=>{MLS.tag=e.target.value;draw()};q("#mlSort").onchange=e=>{MLS.sort=e.target.value;draw()};
  p.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{MLS.view=b.dataset.v;draw()});q("#mlBulk").onchange=e=>{MLS.bulk=e.target.checked;if(!MLS.bulk)MLS.sel.clear();draw()};
  draw();
};
async function deleteMedia(path){
  const f=(MEDIA.list||[]).find(x=>x.path===path);
  try{let sha=f&&f.sha;if(!sha)sha=(await gh(R(`contents/${path}?ref=${encodeURIComponent(CFG.branch)}`))).sha;await gh(R(`contents/${path}`),{method:"DELETE",body:JSON.stringify({message:"Delete "+path.split("/").pop()+" via Mirage Access",sha,branch:CFG.branch})});
    MEDIA.list=(MEDIA.list||[]).filter(x=>x.path!==path);S.media=S.media.filter(m=>m.path!==path);touch()}catch(e){toast("Couldn't delete: "+e.message,true)}
}
function mediaDetail(f,done){
  const use=usageOf(f.path),m=f.meta;
  modal({title:f.name,wide:true,html:`<div class="mdet"><div class="mprev">${f.kind==="image"?`<img src="${esc(mediaUrl(f.path))}" alt="">`:f.kind==="video"?`<video src="${esc(mediaUrl(f.path))}" controls preload="metadata"></video>`:`<div class="ftype big">📄</div>`}</div><div class="minfo">
    <label class="f"><span>Description (alt text)</span><input type="text" id="mdAlt" value="${esc(m.alt||"")}" placeholder="Describe the image for people using screen readers"></label>
    <div class="grid2"><label class="f"><span>Folder</span><input type="text" id="mdFolder" value="${esc(m.folder||"")}" placeholder="e.g. Events"></label><label class="f"><span>Tags (comma separated)</span><input type="text" id="mdTags" value="${esc((m.tags||[]).join(", "))}"></label></div>
    <label class="f"><span>File path</span><div class="row tight"><input type="text" readonly value="${esc(f.path)}" id="mdPath"><button class="btn sm" id="mdCopy">Copy</button></div></label>
    <p class="hint">${fmtSize(f.size)}${m.uploadedAt?" · uploaded "+ago(m.uploadedAt):""}</p>
    <h4 class="sub">Used in</h4>${use.length?`<ul class="uselist">${use.slice(0,12).map(u=>`<li>${esc(u.replace(/\./g," › "))}</li>`).join("")}${use.length>12?`<li>…and ${use.length-12} more</li>`:""}</ul>`:`<p class="hint">Not used anywhere yet.</p>`}
    <div class="row tight wrapr" style="margin-top:12px">${f.kind==="image"?`<button class="btn" id="mdEdit">Crop & edit</button>`:""}<a class="btn" href="${esc(mediaUrl(f.path))}" download target="_blank" rel="noopener">Download</a><button class="btn danger" id="mdDel">Delete</button></div></div></div>`,
    buttons:[{label:"Done",cls:"primary",fn:a=>a.close()}],noFocus:true,
    onMount:a=>{const b=a.body,sv=()=>{setMeta(f.path,{alt:b.querySelector("#mdAlt").value,folder:b.querySelector("#mdFolder").value.trim(),tags:b.querySelector("#mdTags").value.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean)})};
      ["#mdAlt","#mdFolder","#mdTags"].forEach(s=>b.querySelector(s).addEventListener("input",sv));
      b.querySelector("#mdCopy").onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(f.path);toast("Path copied")};
      const e=b.querySelector("#mdEdit");if(e)e.onclick=()=>{a.close();openImageEditor({src:f.path,name:f.name,onSave:()=>done&&done()})};
      b.querySelector("#mdDel").onclick=async()=>{if(!await ask(use.length?`This file is used ${use.length} time${use.length>1?"s":""} on your site. Delete anyway?`:"Delete this file?","Delete",true))return;await deleteMedia(f.path);a.close();done&&done()};
    },onClose:()=>done&&done()});
}

/* ================= Image Editor ================= */
const ASPECTS=[["free","Free",null],["1:1","Square",1],["4:3","4:3",4/3],["3:2","3:2",3/2],["16:9","16:9",16/9],["1.91:1","Share card",1.91],["3:4","Portrait",3/4],["9:16","Story",9/16]];
function mountImageEditor(root,opt){
  const st={img:null,rot:0,fh:false,fv:false,crop:{x:0,y:0,w:1,h:1},aspect:null,f:{brightness:100,contrast:100,saturation:100,blur:0,gray:0,sepia:0},max:1920,fmt:"webp",q:85,name:(opt.name||"image").replace(/\.[^.]+$/,"")};
  root.innerHTML=`<div class="ie"><div class="iestage"><div class="iebox" id="ieBox"><canvas id="ieCv"></canvas><div class="iecrop" id="ieCrop"><i data-h="nw"></i><i data-h="n"></i><i data-h="ne"></i><i data-h="e"></i><i data-h="se"></i><i data-h="s"></i><i data-h="sw"></i><i data-h="w"></i></div></div><p class="hint" id="ieMsg">Loading image…</p></div>
  <div class="iepanel"><h4 class="sub" style="margin-top:0">Crop</h4><div class="chipsrow" id="ieAsp">${ASPECTS.map(([k,l])=>`<button class="chipb ${k==="free"?"on":""}" data-a="${k}">${l}</button>`).join("")}</div>
  <div class="row tight wrapr" style="margin:10px 0"><button class="btn sm" data-t="rl">⟲ 90°</button><button class="btn sm" data-t="rr">⟳ 90°</button><button class="btn sm" data-t="fh">⇋ Flip</button><button class="btn sm" data-t="fv">⇅ Flip</button><button class="btn sm" data-t="reset">Reset crop</button></div>
  <h4 class="sub">Adjust</h4>${[["brightness","Brightness",0,200,100],["contrast","Contrast",0,200,100],["saturation","Colour",0,200,100],["blur","Blur",0,10,0],["gray","Black & white",0,100,0],["sepia","Warm tone",0,100,0]].map(([k,l,a,b,d])=>`<label class="f rng"><span>${l}: <b>${d}</b></span><input type="range" min="${a}" max="${b}" value="${d}" data-f="${k}"></label>`).join("")}
  <h4 class="sub">Export</h4><div class="grid2"><label class="f"><span>Longest side</span><select id="ieMax"><option value="0">Keep size</option><option value="3840">3840 px</option><option value="2560">2560 px</option><option value="1920" selected>1920 px</option><option value="1280">1280 px</option><option value="800">800 px</option><option value="400">400 px</option></select></label><label class="f"><span>Format</span><select id="ieFmt"><option value="webp">WebP (smallest)</option><option value="jpeg">JPEG</option><option value="png">PNG (lossless)</option></select></label></div>
  <label class="f rng"><span>Quality: <b>85</b></span><input type="range" min="40" max="100" value="85" id="ieQ"></label><label class="f"><span>File name</span><input type="text" id="ieName" value="${esc(st.name)}"></label><p class="hint" id="ieInfo"></p></div></div>`;
  const q=s=>root.querySelector(s),cv=q("#ieCv"),box=q("#ieBox"),cropEl=q("#ieCrop"),msg=q("#ieMsg");
  let base=null;
  const baseCanvas=()=>{const im=st.img,sw=st.rot%180?im.naturalHeight:im.naturalWidth,sh=st.rot%180?im.naturalWidth:im.naturalHeight;const c=document.createElement("canvas");c.width=sw;c.height=sh;const x=c.getContext("2d");x.translate(sw/2,sh/2);x.rotate(st.rot*Math.PI/180);x.scale(st.fh?-1:1,st.fv?-1:1);x.drawImage(im,-im.naturalWidth/2,-im.naturalHeight/2);return c};
  const cssFilter=()=>{const f=st.f;return`brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%) grayscale(${f.gray}%) sepia(${f.sepia}%) blur(${f.blur*(cv.clientWidth/Math.max(1,base.width))}px)`};
  const draw=()=>{base=baseCanvas();const maxW=Math.min(720,root.querySelector(".iestage").clientWidth-4||720),maxH=460,sc=Math.min(maxW/base.width,maxH/base.height,1);cv.width=Math.round(base.width*sc);cv.height=Math.round(base.height*sc);cv.getContext("2d").drawImage(base,0,0,cv.width,cv.height);cv.style.filter=cssFilter();placeCrop();estimate()};
  const placeCrop=()=>{const c=st.crop;Object.assign(cropEl.style,{left:c.x*100+"%",top:c.y*100+"%",width:c.w*100+"%",height:c.h*100+"%"})};
  const clampC=()=>{const c=st.crop;c.w=Math.max(.04,Math.min(1,c.w));c.h=Math.max(.04,Math.min(1,c.h));c.x=Math.max(0,Math.min(1-c.w,c.x));c.y=Math.max(0,Math.min(1-c.h,c.y))};
  const fitAspect=()=>{if(!st.aspect)return;const W=base.width,H=base.height;let w=1,h=W/(st.aspect*H);if(h>1){h=1;w=H*st.aspect/W}st.crop={w,h,x:(1-w)/2,y:(1-h)/2}};
  // crop interaction
  cropEl.addEventListener("pointerdown",e=>{
    e.preventDefault();const h=e.target.dataset.h||"move",r=box.getBoundingClientRect(),o={...st.crop},sx=e.clientX,sy=e.clientY;cropEl.setPointerCapture(e.pointerId);
    const mv=ev=>{const dx=(ev.clientX-sx)/r.width,dy=(ev.clientY-sy)/r.height;let{x,y,w,h:hh}=o;
      if(h==="move"){x+=dx;y+=dy}else{
        if(h.includes("e"))w=o.w+dx;if(h.includes("s"))hh=o.h+dy;if(h.includes("w")){w=o.w-dx;x=o.x+dx}if(h.includes("n")){hh=o.h-dy;y=o.y+dy}
        if(st.aspect){const W=base.width,H=base.height;if(h==="n"||h==="s")w=hh*H*st.aspect/W;else hh=w*W/(st.aspect*H);if(h.includes("w"))x=o.x+o.w-w;if(h.includes("n"))y=o.y+o.h-hh}
      }
      st.crop={x,y,w,h:hh};if(h==="move")clampC();else{if(st.crop.w<.04||st.crop.h<.04||st.crop.x<-.001||st.crop.y<-.001||st.crop.x+st.crop.w>1.001||st.crop.y+st.crop.h>1.001){st.crop={...o};}else{}}placeCrop();estimate()};
    const up=()=>{cropEl.removeEventListener("pointermove",mv);cropEl.removeEventListener("pointerup",up)};cropEl.addEventListener("pointermove",mv);cropEl.addEventListener("pointerup",up)});
  root.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{const a=ASPECTS.find(x=>x[0]===b.dataset.a);st.aspect=a[2];root.querySelectorAll("[data-a]").forEach(x=>x.classList.toggle("on",x===b));if(st.aspect)fitAspect();placeCrop();estimate()});
  root.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(t==="rl")st.rot=(st.rot+270)%360;if(t==="rr")st.rot=(st.rot+90)%360;if(t==="fh")st.fh=!st.fh;if(t==="fv")st.fv=!st.fv;st.crop={x:0,y:0,w:1,h:1};if(t!=="reset"||st.aspect){}draw();if(st.aspect)fitAspect(),placeCrop()});
  root.querySelectorAll("[data-f]").forEach(i=>i.oninput=()=>{st.f[i.dataset.f]=Number(i.value);i.previousElementSibling.querySelector("b").textContent=i.value;cv.style.filter=cssFilter();estimate()});
  q("#ieMax").onchange=e=>{st.max=+e.target.value;estimate()};q("#ieFmt").onchange=e=>{st.fmt=e.target.value;estimate()};q("#ieQ").oninput=e=>{st.q=+e.target.value;e.target.previousElementSibling.querySelector("b").textContent=e.target.value;estimate()};q("#ieName").oninput=e=>{st.name=e.target.value};
  const render=()=>{
    const c=st.crop,sx=c.x*base.width,sy=c.y*base.height,sw=c.w*base.width,sh=c.h*base.height;let ow=Math.round(sw),oh=Math.round(sh);
    if(st.max&&Math.max(ow,oh)>st.max){const k=st.max/Math.max(ow,oh);ow=Math.round(ow*k);oh=Math.round(oh*k)}
    const out=document.createElement("canvas");out.width=Math.max(1,ow);out.height=Math.max(1,oh);const x=out.getContext("2d");
    if(st.fmt==="jpeg"){x.fillStyle="#fff";x.fillRect(0,0,out.width,out.height)}
    const f=st.f,fs=`brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%) grayscale(${f.gray}%) sepia(${f.sepia}%) blur(${f.blur*(ow/Math.max(1,sw))}px)`;
    if("filter" in x){x.filter=fs;x.drawImage(base,sx,sy,sw,sh,0,0,ow,oh);x.filter="none"}
    else{x.drawImage(base,sx,sy,sw,sh,0,0,ow,oh);const d=x.getImageData(0,0,ow,oh),p=d.data,b=f.brightness/100,ct=f.contrast/100,sa=f.saturation/100,g=f.gray/100,se=f.sepia/100;for(let i=0;i<p.length;i+=4){let r=p[i]*b,gg=p[i+1]*b,bl=p[i+2]*b;r=(r-128)*ct+128;gg=(gg-128)*ct+128;bl=(bl-128)*ct+128;const l=.299*r+.587*gg+.114*bl;r=l+(r-l)*sa;gg=l+(gg-l)*sa;bl=l+(bl-l)*sa;r=r*(1-g)+l*g;gg=gg*(1-g)+l*g;bl=bl*(1-g)+l*g;if(se){const nr=.393*r+.769*gg+.189*bl,ng=.349*r+.686*gg+.168*bl,nb=.272*r+.534*gg+.131*bl;r=r*(1-se)+nr*se;gg=gg*(1-se)+ng*se;bl=bl*(1-se)+nb*se}p[i]=r;p[i+1]=gg;p[i+2]=bl}x.putImageData(d,0,0)}
    return out;
  };
  const toBlob=()=>new Promise(res=>render().toBlob(res,"image/"+st.fmt,st.q/100));
  let et=0;const estimate=()=>{clearTimeout(et);et=setTimeout(async()=>{if(!st.img)return;const b=await toBlob(),c=st.crop;q("#ieInfo").textContent=`Result: about ${fmtSize(b.size)}`+` · ${Math.round(c.w*base.width)}×${Math.round(c.h*base.height)} px before resizing`},250)};
  const load=src=>{const im=new Image();if(/^https?:/.test(src))im.crossOrigin="anonymous";im.onload=()=>{st.img=im;msg.textContent=`${im.naturalWidth}×${im.naturalHeight} px · drag the box to crop`;draw()};im.onerror=()=>{msg.textContent="Couldn't open that image."};im.src=src};
  if(opt.file){const r=new FileReader();r.onload=()=>load(r.result);r.readAsDataURL(opt.file)}else load(mediaUrl(opt.src));
  const ext={webp:"webp",jpeg:"jpg",png:"png"};
  return{
    async save(){if(!st.img)return null;const b=await toBlob(),name=(slugify(st.name)||"image")+"."+ext[st.fmt];return await uploadAsset(new File([b],name,{type:b.type}),{name,alt:(opt.src&&metaOf(opt.src)&&metaOf(opt.src).alt)||""})},
    async download(){if(!st.img)return;const b=await toBlob();download(b,(slugify(st.name)||"image")+"."+ext[st.fmt])}
  };
}
function openImageEditor(opt){
  const host=document.createElement("div");let ed;
  modal({title:"Crop & edit image",wide:true,cls:"iemodal",node:host,noFocus:true,buttons:[{label:"Cancel",fn:a=>a.close()},{label:"Download",fn:()=>ed.download()},{label:"Save as new image",cls:"primary",fn:async a=>{try{toast("Saving…");const p=await ed.save();if(p){a.close();toast("Saved to the media library");opt.onSave&&opt.onSave(p)}}catch(e){toast(e.message,true)}}}],onMount:()=>{ed=mountImageEditor(host,opt)}});
}
VIEWS.imgedit=()=>`<div class="pagehead"><div><h2>Image Editor</h2><p class="hint">Crop to any shape, rotate, flip, adjust colours, resize and convert to a smaller format. Your original is never changed. The result is saved as a new image.</p></div></div>
  ${SUBTAB.ieSrc||SUBTAB.ieFile?`<div class="card" id="ieHost"></div>`:`<div class="card"><div id="ieDrop" class="dropz big">Drop an image here, or<div class="row tight" style="justify-content:center;margin-top:14px"><label class="btn primary" style="cursor:pointer">Choose a file<input type="file" id="ieFile" accept="image/*" hidden></label><button class="btn" id="ieLib">Pick from the library</button></div></div></div>`}`;
let IE_FILE=null;
AFTER.imgedit=p=>{
  const start=o=>{SUBTAB.ieSrc=o.src||"__file";IE_FILE=o.file||null;SUBTAB.ieName=o.name;render()};
  const f=p.querySelector("#ieFile");if(f)f.onchange=e=>start({file:e.target.files[0],name:e.target.files[0].name});
  const l=p.querySelector("#ieLib");if(l)l.onclick=()=>pickMedia(path=>start({src:path,name:path.split("/").pop()}));
  const d=p.querySelector("#ieDrop");if(d){d.addEventListener("dragover",e=>e.preventDefault());d.addEventListener("drop",e=>{e.preventDefault();const x=e.dataTransfer.files[0];if(x&&x.type.startsWith("image/"))start({file:x,name:x.name})})}
  const h=p.querySelector("#ieHost");if(h){const ed=mountImageEditor(h,{src:SUBTAB.ieSrc==="__file"?null:SUBTAB.ieSrc,file:IE_FILE,name:SUBTAB.ieName});
    const bar=document.createElement("div");bar.className="row tight";bar.style.marginTop="16px";bar.innerHTML=`<button class="btn" id="ieClose">Close</button><span class="sp"></span><button class="btn" id="ieDl">Download</button><button class="btn primary" id="ieSave">Save to media library</button>`;h.appendChild(bar);
    bar.querySelector("#ieClose").onclick=()=>{SUBTAB.ieSrc=null;IE_FILE=null;render()};bar.querySelector("#ieDl").onclick=()=>ed.download();
    bar.querySelector("#ieSave").onclick=async()=>{try{toast("Saving…");const path=await ed.save();if(path){toast("Saved: "+path)}}catch(e){toast(e.message,true)}}}
};

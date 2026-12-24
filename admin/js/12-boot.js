/* Boot, login, top bar */
function fillPvPages(){
  const sel=$("#pvPage");if(!sel)return;const cur=sel.value;
  const base=[["/","Home"],["/info/","About"],["/events/","Events"],["/forms/","Forms"],["/updates/","Updates"],["/status/","Status"],["/wiki/","Wiki"],["/support/","Support"],["/legal/","Legal"]];
  sel.innerHTML=base.map(([v,n])=>`<option value="${v}">${n}</option>`).join("")+S.pages.map(p=>`<option value="/preview/?page=${encodeURIComponent(p.id)}&drafts=1">${esc(p.title||p.slug)}</option>`).join("");
  if([...sel.options].some(o=>o.value===cur))sel.value=cur;
}
function startApp(data){
  S=normalise(data);ORIG=ser(S);
  const d=store.get("mirageDraft");
  if(d&&d!==ORIG&&SHA&&store.get("mirageDraftBase")!==SHA){      // written before the last publish: restoring it here would undo everything published since
    try{S=normalise(JSON.parse(d));addSnapshot("Unpublished edits from an older version")}catch(e){}
    S=normalise(JSON.parse(ORIG));store.del("mirageDraft");
    setTimeout(()=>toast("Your old unpublished edits were made before the last publish, so they're in Backups and the site stays as it is.",true),400);
  }else if(d&&d!==ORIG){if(confirm("You have unpublished edits from last time on this device. Restore them?")){try{S=normalise(JSON.parse(d))}catch(e){}}else store.del("mirageDraft")}
  HIST.stack=[ser(S)];HIST.i=0;undoState();
  $("#loginView").hidden=true;$("#appView").hidden=false;
  $("#publishBtn").textContent=CFG.offline?"Download update":"Publish changes";
  if(CFG.offline)$("#state").title="Offline mode: publishing downloads a ZIP";
  fillPvPages();render();
}
$("#loginBtn").addEventListener("click",async()=>{
  const btn=$("#loginBtn"),err=$("#loginErr");err.textContent="";
  CFG.token=$("#tok").value.trim();CFG.offline=false;
  if(!CFG.token){err.textContent="Enter your authorization token.";return}
  btn.disabled=true;btn.textContent="Checking…";
  try{startApp(await loadContent())}catch(e){err.textContent="Access denied."}
  btn.disabled=false;btn.textContent="Continue";
});
$("#offlineBtn").addEventListener("click",async()=>{
  const err=$("#loginErr");err.textContent="";
  try{const r=await fetch("../content.json",{cache:"no-store"});if(!r.ok)throw 0;CFG.offline=true;CFG.token="";SHA=null;startApp(await r.json())}catch(e){err.textContent="Couldn't load content.json."}
});
$("#tok").addEventListener("keydown",e=>{if(e.key==="Enter")$("#loginBtn").click()});
$("#logoutBtn").addEventListener("click",()=>{if(S&&ser(S)!==ORIG&&!confirm("You have unpublished changes. Sign out anyway?"))return;store.del("mirage-preview");location.reload()});
$("#discardBtn").addEventListener("click",async()=>{
  if(!await ask("Throw away all unpublished changes?","Discard",true))return;
  addSnapshot("Before discarding changes");S=normalise(JSON.parse(ORIG));store.del("mirageDraft");HIST.stack=[ser(S)];HIST.i=0;undoState();
  if(TAB==="editor")VE.afterRestore();else render();toast("Changes discarded");
});
$("#publishBtn").addEventListener("click",publish);
$("#undoBtn").addEventListener("click",()=>stepHist(-1));$("#redoBtn").addEventListener("click",()=>stepHist(1));
$("#palBtn").addEventListener("click",palette);
$("#menuBtn").addEventListener("click",()=>document.body.classList.toggle("navopen"));
document.addEventListener("keydown",e=>{
  if(!S||$("#appView").hidden)return;const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),typing=/^(input|textarea|select)$/i.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
  if(mod&&k==="s"){e.preventDefault();if(!$("#publishBtn").disabled)publish()}
  else if(mod&&k==="k"){e.preventDefault();palette()}
  else if(mod&&!typing&&k==="z"){e.preventDefault();stepHist(e.shiftKey?1:-1)}
  else if(mod&&!typing&&k==="y"){e.preventDefault();stepHist(1)}
});
const _pvBtn=$("#pvBtn");_pvBtn.addEventListener("click",fillPvPages);
store.del("mirageTok");$("#loginView").hidden=false;

let creators=[
{name:"ykni", lookup:"ykni", uuid:"bf2501d592d9430884f66f7fd6c61735", skin:"assets/ykni-skin.png", profile:"https://namemc.com/profile/ykni.8", yt:"https://www.youtube.com/@yknimc"},
{name:"NaltRexo", lookup:"NaltRexo", profile:"https://namemc.com/profile/NaltRexo.2", yt:"https://www.youtube.com/@naltrexi"},
{name:"Kingstxn__", lookup:"Kingstxn__", profile:"https://namemc.com/profile/Kingstxn__.1", yt:"https://www.youtube.com/@Kingston_isGud"}
];

// ---------------------------------------------------------------------------
// Editable content. Everything the Mirage Editor (/admin/) can change lives in
// /content.json. The HTML and the defaults below still work if it can't load.
// ---------------------------------------------------------------------------
const IS_PREVIEW=/[?&]preview=1/.test(location.search);
let SERVER_IP="mc.miragesmp.org";
let RAIL_SPEED=44;
const getPath=(o,p)=>p.split(".").reduce((x,k)=>x==null?x:x[k],o);
const safeUrl=u=>/^(https?:|mailto:|\/|#|\.\.?\/|assets\/)/i.test(u||"")?u:"#";
function el(tag,props,kids){
  const n=document.createElement(tag);
  Object.entries(props||{}).forEach(([k,v])=>{ if(k==="text") n.textContent=v; else n.setAttribute(k,v); });
  (kids||[]).forEach(c=>n.appendChild(c));
  return n;
}
// ---------------------------------------------------------------------------
// Seasonal theme (set in /admin/ > Theme): gradient, accent colours, falling particles
// ---------------------------------------------------------------------------
function themeCSS(t){
  const ok=v=>/^#[0-9a-f]{3,8}$/i.test(v||"");
  if(!t||!ok(t.from)||!ok(t.accent))return "";
  const rgb=h=>{h=h.slice(1);if(h.length===3)h=h.replace(/./g,"$&$&");const n=parseInt(h,16);return [n>>16&255,n>>8&255,n&255].join(",");};
  const mid=ok(t.mid)?t.mid:t.from,to=ok(t.to)?t.to:t.from,b2=ok(t.accent2)?t.accent2:t.accent,A=rgb(t.accent),B=rgb(b2);
  // Cards, panels and fields are darker shades of the theme's own background, capped so light text stays readable.
  const shade=(h,cap)=>{const c=rgb(h).split(",").map(Number),k=Math.min(1,cap/Math.max(1,...c));return c.map(v=>Math.round(v*k)).join(",");};
  return `:root{--cyan:${t.accent};--sand:${b2};--accent:${A};${t.preset==="default"?"":`--surface:${shade(t.from,28)};--surface2:${shade(mid,48)};--well:${shade(t.from,16)}`}}body{background:${t.from}}
.gradient-bg{background:linear-gradient(${(+t.angle||180)%360}deg,${t.from},${mid},${to})!important}
.gradient-bg:before{background:radial-gradient(40% 35% at 22% 30%,rgba(${A},.18),transparent 72%),radial-gradient(38% 34% at 78% 24%,rgba(${B},.14),transparent 72%),radial-gradient(60% 28% at 50% 104%,rgba(${B},.2),transparent 75%)!important}
.button.primary,.topbar .discord{background:linear-gradient(rgba(${A},.17),rgba(${A},.17)),rgb(var(--surface))!important;border-color:rgba(${A},.6)!important}
.button.primary:hover,.topbar .discord:hover{background:${t.accent}!important}
.topbar nav a.active,.topbar nav a[aria-current="page"]{background:rgba(${A},.13)!important}`;
}
function schedActive(e,now){
  const s=Date.parse(e.start),en=Date.parse(e.end);if(isNaN(s)||isNaN(en))return false;
  if(!e.yearly)return now>=s&&now<=en;
  const S=new Date(s),E=new Date(en),y=new Date(now).getFullYear();
  for(const d of [-1,0]){
    const a=new Date(y+d,S.getMonth(),S.getDate(),S.getHours(),S.getMinutes()).getTime();
    let b=new Date(y+d,E.getMonth(),E.getDate(),E.getHours(),E.getMinutes()).getTime();
    if(b<a)b=new Date(y+d+1,E.getMonth(),E.getDate(),E.getHours(),E.getMinutes()).getTime();
    if(now>=a&&now<=b)return true;
  }
  return false;
}
// the first scheduled theme whose dates cover right now wins; otherwise the base theme
function pickTheme(base,sched){const now=Date.now(),hit=(sched||[]).find(e=>e&&e.theme&&schedActive(e,now));return hit?hit.theme:base;}
function applyTheme(t){
  let st=document.getElementById("themeStyle");
  if(!st){st=document.createElement("style");st.id="themeStyle";document.head.appendChild(st);}
  const css=themeCSS(t);
  document.documentElement.dataset.fx=css&&t.fx||"";   // read by scene.js
  st.textContent=css;
  if(css) document.querySelector('meta[name="theme-color"]')?.setAttribute("content",t.from);
  document.getElementById("themeFx")?.remove();
  const kind=t&&t.fx;
  if(!css||!["snow","petals","embers"].includes(kind)||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  const f=document.createElement("div");f.id="themeFx";f.className="fx-"+kind;f.setAttribute("aria-hidden","true");
  for(let i=0;i<32;i++){const d=document.createElement("i");d.style.cssText=`left:${Math.random()*100}%;--d:${9+Math.random()*10}s;--dl:${-Math.random()*19}s;--s:${(.5+Math.random()*1).toFixed(2)};--x:${Math.round(Math.random()*80-40)}px`;f.appendChild(d);}
  document.body.appendChild(f);
}
// instant apply from the last published theme, so there's no flash before content.json loads
try{if(!/[?&]preview=1/.test(location.search)){const k=JSON.parse(localStorage.getItem("mirage-theme"));if(k)applyTheme(pickTheme(k.theme||k,k.sched));}}catch(_){}

// ---------------------------------------------------------------------------
// Events page (edited in /admin/ > Events, or posted with the bot's /event-notice)
// ---------------------------------------------------------------------------
const EVENT_SECTIONS=[
  ["current","Current events","Happening right now.","Nothing is running at the moment. Check the upcoming events below."],
  ["future","Future events","Coming up next.","No events announced yet. Join the Discord to hear first."],
  ["previous","Previous events","Looking back.","Past events will be listed here."]
];
const PREVIEW_AT=IS_PREVIEW?Date.parse(new URLSearchParams(location.search).get("at")):NaN;   // "Pretend it's" in the editor
const nowMs=()=>isNaN(PREVIEW_AT)?Date.now():PREVIEW_AT;
const EVENT_LENGTH=3*36e5;                           // used when an event has no finish time
function eventTimes(i){
  const start=Date.parse(i.startsAt),end=Date.parse(i.endsAt);
  return isNaN(start)?null:{start,end:end>start?end:start+EVENT_LENGTH};
}
// With a start time the event files itself. Without one, "Shows under" decides, except that a plain
// date like "23 December 2026" still moves to Previous once that day is over.
function eventSection(i){
  const t=eventTimes(i),now=nowMs();
  if(t) return now<t.start||(i.cancelled&&now<t.end)?"future":now<t.end?"current":"previous";
  if(/^\s*\d{1,2} [a-z]+,? 20\d\d\s*$/i.test(i.date||"")&&now>Date.parse(i.date)+864e5) return "previous";
  return i.section;
}
const eventWhen=i=>{const t=eventTimes(i);return t?new Date(t.start).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZoneName:"short"}):i.date||"";};
let eventTimer;
function liveEvents(ev){const MS=window.MirageStudio;return (Array.isArray(ev&&ev.items)?ev.items:[]).filter(i=>i&&i.title&&(!MS||MS.isLive(i)));}
function renderEvents(ev){
  // Come back at the next start or finish, so open pages update by themselves.
  clearTimeout(eventTimer);
  const next=Math.min(...liveEvents(ev).map(eventTimes).filter(Boolean).flatMap(t=>[t.start,t.end]).filter(t=>t>nowMs()));
  if(isFinite(next)&&isNaN(PREVIEW_AT)) eventTimer=setTimeout(()=>renderEvents(ev),Math.min(next-Date.now()+500,36e5));
  renderNextEvent(ev);
  const root=document.getElementById("eventsRoot");
  if(!root)return;
  ev=ev||{};
  const t=document.getElementById("evTitle"),x=document.getElementById("evText");
  if(t&&ev.title)t.textContent=ev.title;
  if(x)x.textContent=ev.text||"";
  const items=liveEvents(ev),startOf=i=>(eventTimes(i)||{start:0}).start;
  root.textContent="";
  EVENT_SECTIONS.forEach(([key,name,sub,empty])=>{
    const list=items.filter(i=>eventSection(i)===key).sort((a,b)=>key==="previous"?startOf(b)-startOf(a):startOf(a)-startOf(b));
    if(!list.length&&key!=="future") return;           // an empty Current or Previous heading says nothing
    const grid=el("div",{class:"ev-list"});
    if(!list.length) grid.appendChild(el("p",{class:"ev-empty",text:empty}));
    list.forEach(i=>grid.appendChild(eventCard(i,key)));
    root.appendChild(el("section",{class:"ev-sec ev-"+key,id:key},[
      el("div",{class:"about-head"},[el("h2",{text:name}),el("p",{text:sub})]),grid
    ]));
  });
}
function eventCard(i,key){
  const MS=window.MirageStudio,t=eventTimes(i),body=el("div",{class:"ev-body"});
  if(i.cancelled) body.appendChild(el("p",{class:"ev-cancelled",text:"Cancelled"}));
  body.appendChild(el("h3",{text:i.title}));
  const meta=[eventWhen(i),i.location].filter(Boolean).join(", ");
  if(meta) body.appendChild(el("p",{class:"ev-date",text:meta}));
  if(i.cancelled&&i.cancelNote) body.appendChild(el("p",{class:"ev-note",text:i.cancelNote}));
  if(i.image) body.appendChild(el("img",{class:"mi-card-img",src:safeUrl(i.image),alt:"",loading:"lazy"}));
  if(i.description){
    if(MS){const d=el("div",{class:"ev-desc mi-prose"});d.innerHTML=MS.md(i.description);body.appendChild(d);}
    else body.appendChild(el("p",{class:"ev-desc",text:i.description}));
  }
  const acts=el("div",{class:"ev-actions"});
  if(t&&key!=="previous"&&!i.cancelled) acts.appendChild(calendarMenu(i));
  if(i.link) acts.appendChild(el("a",{class:"button secondary",href:safeUrl(i.link),target:"_blank",rel:"noopener",text:i.linkLabel||"More info ↗"}));
  if(acts.children.length) body.appendChild(acts);
  const inner=el("div",{class:"ev-in"},[body]);
  if(t){
    const d=new Date(t.start),part=o=>d.toLocaleDateString("en-GB",o);
    inner.prepend(el("div",{class:"ev-day","aria-hidden":"true"},[el("span",{text:part({weekday:"short"})}),el("b",{text:part({day:"numeric"})}),el("span",{text:part({month:"short"})})]));
  }
  return el("article",{class:"ev-card"+(key==="previous"?"":" blocky")+(i.cancelled?" is-cancelled":"")},[inner]);
}

// ---------------------------------------------------------------------------
// Add to calendar: a Google Calendar link, or an .ics file for Apple, Outlook and others
// ---------------------------------------------------------------------------
const icsDate=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d+/g,"");
function icsFile(i){
  const t=eventTimes(i),esc=s=>String(s||"").replace(/[\\;,]/g,"\\$&").replace(/\r?\n/g,"\\n");
  // Calendar files wrap long lines: 75 bytes at most, continued with a space.
  const fold=line=>{let out="",n=0;for(const ch of line){const b=new TextEncoder().encode(ch).length;if(n+b>73){out+="\r\n ";n=1;}out+=ch;n+=b;}return out;};
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Mirage Productions//Events//EN","BEGIN:VEVENT",
    "UID:"+(i.id||t.start)+"@miragesmp.org","DTSTAMP:"+icsDate(Date.now()),"DTSTART:"+icsDate(t.start),"DTEND:"+icsDate(t.end),
    "SUMMARY:"+esc(i.title),"LOCATION:"+esc(i.location),"DESCRIPTION:"+esc(i.description),"URL:https://miragesmp.org/events/",
    "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esc(i.title),"TRIGGER:-PT30M","END:VALARM",
    "END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
}
function calendarMenu(i){
  const t=eventTimes(i);
  const google="https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:i.title,dates:icsDate(t.start)+"/"+icsDate(t.end),details:i.description||"",location:i.location||""});
  const file=el("a",{href:"#",download:"mirage-event.ics",text:"Apple, Outlook or other"});
  file.addEventListener("click",()=>{file.href=URL.createObjectURL(new Blob([icsFile(i)],{type:"text/calendar"}));setTimeout(()=>URL.revokeObjectURL(file.href),60000);});
  const box=el("details",{class:"cal"},[el("summary",{class:"button primary",text:"Add to calendar"}),el("div",{class:"cal-menu"},[el("a",{href:google,target:"_blank",rel:"noopener",text:"Google Calendar"}),file])]);
  box.addEventListener("click",e=>{if(e.target.closest(".cal-menu a")) box.open=false;});
  return box;
}
document.addEventListener("click",e=>document.querySelectorAll("details.cal[open]").forEach(d=>{if(!d.contains(e.target)) d.open=false;}));
document.addEventListener("keydown",e=>{if(e.key==="Escape") document.querySelectorAll("details.cal[open]").forEach(d=>{d.open=false;d.firstElementChild.focus();});});

function applyContent(c){
  try{renderEvents(c.events);}catch(_){}
  try{applyTheme(pickTheme(c.theme,c.themeSchedule));if(!IS_PREVIEW)localStorage.setItem("mirage-theme",JSON.stringify({theme:c.theme,sched:c.themeSchedule||[]}));}catch(_){}
  if(!c) return;
  document.querySelectorAll("[data-c]").forEach(n=>{
    const v=getPath(c,n.dataset.c);
    if(typeof v==="string" && v!=="") n.textContent=v;
    if("optional" in n.dataset) n.hidden=v==="";      // cleared in the editor
  });
  document.querySelectorAll("[data-c-href]").forEach(n=>{
    const v=getPath(c,n.dataset.cHref);
    if(typeof v==="string" && v) n.setAttribute("href",safeUrl(v));
  });
  document.body.classList.toggle("labels-on",!!c.site?.showLabels);
  if(c.site?.serverIp) SERVER_IP=c.site.serverIp;
  if(c.site?.discordUrl) document.querySelectorAll('a[href^="https://discord.gg/"]').forEach(a=>a.setAttribute("href",safeUrl(c.site.discordUrl)));
  if(Number.isFinite(c.videoRail?.speed)) RAIL_SPEED=c.videoRail.speed;

  // Alert banners on every page: label + message, any colour, optional schedule.
  (function(){
    let list=Array.isArray(c.banners)?c.banners.slice():[];
    const an=c.site?.announcement;
    if(!list.length&&an?.enabled&&an.text)list=[{id:"legacy",enabled:true,color:"#0b70a6",text:an.text,link:an.link,linkLabel:an.linkLabel}];
    const now=Date.now(),hex=v=>/^#[0-9a-f]{6}$/i.test(v||"")?v:"#0b70a6";
    const live=b=>{if(!b||!b.enabled||!b.text)return false;const s=b.start&&Date.parse(b.start),e=b.end&&Date.parse(b.end);return !(s&&now<s)&&!(e&&now>e);};
    const dark=h=>{const n=parseInt(h.slice(1),16);return (0.299*(n>>16&255)+0.587*(n>>8&255)+0.114*(n&255))>150;};
    let wrap=document.getElementById("alertStack");
    if(!wrap){wrap=el("div",{id:"alertStack",class:"alert-stack"});document.body.prepend(wrap);}
    wrap.textContent="";
    list.filter(live).forEach(b=>{
      const key="mirage-dismiss-"+(b.id||"x")+"-"+b.text.length+(b.label||"").length;
      let gone=false;try{gone=b.dismissible&&localStorage.getItem(key);}catch(_){}
      if(gone)return;
      const col=hex(b.color),bar=el("div",{class:"alert-bar",role:"status"});
      bar.style.background=col;bar.style.color=dark(col)?"#1b1400":"#fff";
      if(b.label)bar.appendChild(el("b",{class:"alert-label",text:b.label.replace(/:?\s*$/,":")}));
      bar.appendChild(el("span",{text:b.text}));
      if(b.link)bar.appendChild(el("a",{href:safeUrl(b.link),target:"_blank",rel:"noopener",text:b.linkLabel||"Learn more ↗"}));
      if(b.dismissible){const x=el("button",{class:"alert-x",type:"button","aria-label":"Dismiss",text:"✕"});x.addEventListener("click",()=>{try{localStorage.setItem(key,"1");}catch(_){}bar.remove();});bar.appendChild(x);}
      wrap.appendChild(bar);
    });
  })();

  // Disclaimer paragraphs
  const dis=document.getElementById("disclaimerBody");
  if(dis && Array.isArray(c.disclaimer?.paragraphs) && c.disclaimer.paragraphs.length){
    dis.textContent="";
    c.disclaimer.paragraphs.forEach(t=>dis.appendChild(el("p",{text:t})));
  }

  if(Array.isArray(c.status?.items)&&c.status.items.length){STATUS_ITEMS=c.status.items;renderStatus();}

  // Changelog
  const ul=document.querySelector(".update-list");
  if(ul && Array.isArray(c.updates?.items)){
    ul.textContent="";
    c.updates.items.forEach(u=>ul.appendChild(el("article",{class:"update-card"},[el("time",{text:u.date||""}),el("h2",{text:u.title||""}),el("p",{text:u.body||""})])));
  }

  // Footer (every page)
  const f=c.footer;
  if(f){
    const ol=document.querySelector(".official-links");
    if(ol && Array.isArray(f.officialLinks)){
      ol.textContent="";
      ol.appendChild(el("b",{text:"Official Links"}));
      f.officialLinks.forEach(l=>ol.appendChild(el("a",{href:safeUrl(l.url),target:"_blank",rel:"noopener",text:l.label})));
    }
    const oe=document.querySelector(".official-emails");
    if(oe && Array.isArray(f.emails)){
      oe.textContent="";
      oe.appendChild(el("b",{text:"Contact"}));
      f.emails.forEach(m=>oe.appendChild(el("a",{href:"mailto:"+m,text:m})));
    }
    const sm=document.querySelector("footer small");
    if(sm && f.copyright){ sm.textContent=""; sm.append("© ",el("span",{id:"year",text:String(new Date().getFullYear())})," "+f.copyright); }
  }
  // Homepage: the footer's official links. YouTube channels are a list at the side, in their groups; everything else is a row of app icons.
  const so=document.getElementById("socialList");
  if(so&&Array.isArray(f?.officialLinks)){
    const LOGO=[[/(^|\.)discord\.(gg|com)$/,"Discord"],[/(^|\.)(x|twitter)\.com$/,"X"],[/(^|\.)(youtube\.com|youtu\.be)$/,"YouTube"],[/(^|\.)tiktok\.com$/,"TikTok"],[/(^|\.)instagram\.com$/,"Instagram"],[/(^|\.)twitch\.tv$/,"Twitch"]];
    const logo=(n,alt)=>el("img",{src:`/assets/social/${n.toLowerCase()}.webp`,alt}),apps=el("ul",{class:"social-apps"}),groups={"":[]};
    f.officialLinks.forEach(l=>{
      let u;try{u=new URL(l.url)}catch(e){return}
      if(!/^https?:$/.test(u.protocol)||u.hostname===location.hostname||/(^|\.)miragesmp\.org$/.test(u.hostname))return;
      const g=LOGO.find(x=>x[0].test(u.hostname))?.[1],yt=g==="YouTube",at=u.pathname.split("/").filter(Boolean).pop()||"";
      const a=el("a",{href:u.href,target:"_blank",rel:"noopener noreferrer"},[el("b",{text:l.label||g||u.hostname}),el("small",{text:!g?u.hostname:g==="Discord"?"Join our community":at.startsWith("@")?at:"@"+at})]);
      if(!yt){
        const ic=el("span",{class:g?"c-icon logo":"c-icon"});
        if(g)ic.append(logo(g,g));else ic.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg>';
        a.prepend(ic);
      }
      const li=el("li",{},[a]);
      if(yt)(groups[(l.group||"").trim()]??=[]).push(li);else apps.append(li);
    });
    so.replaceChildren(...[apps.children.length&&apps,Object.values(groups).some(g=>g.length)&&el("div",{class:"social-yt"},[el("h3",{},[logo("YouTube",""),el("span",{text:"YouTube"})]),
      ...Object.entries(groups).filter(([,g])=>g.length).flatMap(([name,g])=>[name&&el("h4",{text:name}),el("ul",{},g)]).filter(Boolean)])].filter(Boolean));
    document.getElementById("socials").hidden=!so.children.length;
  }
  // Support page: checklist + contact cards
  const tips=document.getElementById("supportTips");
  if(tips&&Array.isArray(c.support?.tips)){tips.textContent="";c.support.tips.filter(Boolean).forEach(t=>tips.appendChild(el("li",{text:t})));}
  const sc=document.getElementById("supportContacts");
  if(sc&&(c.footer?.emails||c.site?.discordUrl)){
    const ICON={discord:'<img src="/assets/social/discord.webp" alt="">',mail:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'};
    const card=(href,icon,title,sub,ext)=>{
      const a=el("a",{class:"contact-card",href:safeUrl(href)});
      if(ext){a.target="_blank";a.rel="noopener noreferrer";}
      const ic=el("span",{class:icon==="discord"?"c-icon logo":"c-icon"});ic.innerHTML=ICON[icon];
      a.appendChild(ic);a.appendChild(el("span",{},[el("b",{text:title}),el("small",{text:sub})]));
      return a;
    };
    const names={contact:"General enquiries",applications:"Applications",staff:"Staff",support:"Support"};
    sc.textContent="";
    sc.appendChild(card(c.site?.discordUrl||"https://discord.gg/mirageevents","discord","Discord","Chat with the community and staff",true));
    (c.footer?.emails||[]).filter(Boolean).forEach(m=>{
      const local=m.split("@")[0];
      sc.appendChild(card("mailto:"+m,"mail",names[local.toLowerCase()]||local.charAt(0).toUpperCase()+local.slice(1),m,false));
    });
  }
  if(Array.isArray(c.forms?.roles) && c.forms.roles.some(r=>r.questions&&r.questions.length)) FORMS=Object.assign({},DEFAULT_FORMS,c.forms);
  if(Array.isArray(c.creators) && c.creators.length) creators=c.creators.filter(x=>!(x&&x.hide));
  if(Array.isArray(c.videos)){
    const list=c.videos.filter(v=>v&&!v.hide).map(v=>typeof v==="string"?{id:v}:v).filter(v=>v.id);
    if(list.length) videos=list;
  }
  const tr=/(?:[?&]v=|youtu\.be\/|\/(?:shorts|embed|live)\/)([\w-]{11})/.exec(c.trailer?.url||"")?.[1];
  if(tr) videos=[{id:tr,title:c.trailer.title||"Trailer",trailer:true},...videos.filter(v=>v.id!==tr)];
}
const contentReady=(IS_PREVIEW
  ? Promise.resolve().then(()=>{try{return JSON.parse(localStorage.getItem("mirage-preview"));}catch(_){return null;}})
  : Promise.resolve(null)
).then(p=>p||fetch("/content.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null));

const year=document.getElementById("year");
if(year) year.textContent=new Date().getFullYear();

// Copy the Minecraft server address. The control is only present on the homepage.
const copyIpButton=document.getElementById("copyIp");
if(copyIpButton){
  const label=copyIpButton.querySelector(".ip-copy-label"),original=label.textContent,tick=tickMark("round");
  copyIpButton.prepend(tick);
  let timer;
  copyIpButton.addEventListener("click",async()=>{
    let ok=true;
    try{
      if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(SERVER_IP);
      else{
        const area=el("textarea",{readonly:"",style:"position:fixed;opacity:0"});
        area.value=SERVER_IP;document.body.appendChild(area);area.select();
        ok=document.execCommand("copy");area.remove();
      }
    }catch{ok=false;}
    label.textContent=ok?"Copied":"Couldn't copy";
    setTick(tick,false);if(ok) setTick(tick,true,true);
    clearTimeout(timer);
    timer=setTimeout(()=>{label.textContent=original;setTick(tick,false);},2200);
  });
}

// ---------------------------------------------------------------------------
// System status: homepage strip, status page and its beacons. The Minecraft server row is checked for real
// ("Check automatically" in the editor). Setting it to Degraded or Down by hand still wins, for planned work.
// ---------------------------------------------------------------------------
let STATUS_ITEMS=[],SERVER=null;                       // SERVER: {level,label} once checked
function renderStatus(){
  const grid=document.querySelector(".status-grid"),list=document.querySelector(".system-list"),sum=document.getElementById("statusSummary");
  if(!grid&&!list) return;
  const items=STATUS_ITEMS.map(i=>i.live&&(i.level||"ok")==="ok"?{...i,...(SERVER||{level:"unknown",label:"Checking…"})}:i);
  const dot=i=>el("span",{class:"status-dot "+(i.level||"ok")});
  if(grid) grid.replaceChildren(...items.map(i=>el("div",{},[dot(i),el("b",{text:i.name}),el("span",{text:i.label})])));
  if(!list) return;
  list.replaceChildren(...items.map(i=>el("div",{class:"system-row"},[dot(i),el("b",{text:i.name}),el("span",{text:i.label})])));
  const has=l=>items.some(i=>i.level===l),waiting=!SERVER&&items.some(i=>i.live);
  const level=has("bad")?"bad":has("warn")?"warn":has("unknown")?"unknown":"ok";
  const text=waiting?"Checking…":{bad:"Something is down",warn:"Something isn't running properly",unknown:"We couldn't check everything",ok:"All systems operational"}[level];
  if(sum.dataset.text!==text){
    sum.dataset.text=text;sum.className="status-summary "+level;
    sum.replaceChildren(el("span",{class:"status-dot "+level}),el("b",{text}),el("span",{class:"when"}));
  }
  if(!waiting) sum.lastChild.textContent="Checked at "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
  const scene=document.querySelector('canvas[data-scene="beacons"]'),levels=items.map(i=>i.level||"ok").join();
  if(scene&&scene.dataset.levels!==levels) scene.dataset.levels=levels;
}
// Asks two services, because one alone can be blocked by the server's host and wrongly report it as down.
// Online if either gets through, offline only if both say so, otherwise an error ("couldn't check").
async function checkServer(ip){
  const ask=async url=>{const r=await fetch(url+encodeURIComponent(ip),{cache:"no-store",signal:AbortSignal.timeout(10000)});if(!r.ok) throw new Error("Status request failed");return r.json();};
  const got=(await Promise.allSettled(["https://api.mcstatus.io/v2/status/java/","https://api.mcsrvstat.us/3/"].map(ask))).map(x=>x.value);
  const up=got.find(d=>d&&d.online);
  if(up) return up;
  if(got.every(d=>d&&d.online===false)) return got[0];
  throw new Error("Couldn't check");
}
async function serverStatus(){
  const state=document.getElementById("serverState");
  if(!state) return;                                 // homepage and status page
  const box=document.getElementById("playerBox"),dot=document.getElementById("liveDot");
  const show=(text,level)=>{if(state.textContent!==text) state.textContent=text;dot.className="live-dot "+level;box.hidden=level!=="on";renderStatus();};
  try{
    const d=await checkServer(SERVER_IP);
    if(!d.online){SERVER={level:"bad",label:"Offline"};return show("Server offline","off");}
    const on=Number(d.players?.online)||0,cap=Number(d.players?.max)||0,max=cap>500?0:cap;   // a limit like 10,000 is a placeholder, so leave it out
    document.getElementById("playerCount").textContent=on;
    document.getElementById("playerMax").textContent=max?"of "+max+" players online":on===1?"player online":"players online";
    const blocks=document.getElementById("playerBlocks"),lit=max?Math.min(20,Math.ceil(on/max*20)):0;
    blocks.hidden=!max;
    blocks.replaceChildren(...Array.from({length:20},(_,i)=>el("i",i<lit?{class:"on",style:"--i:"+i}:{})));
    SERVER={level:"ok",label:on===1?"Online, 1 player":"Online, "+on+" players"};
    show("Server online","on");
  }catch{SERVER={level:"unknown",label:"Couldn't check"};show("Couldn't check the server","unknown");}
}
contentReady.then(()=>serverStatus());
if(document.getElementById("serverState")){
  setInterval(serverStatus,30000);
}

const grid=document.getElementById("creatorGrid");
function headUrl(creator){
  if(creator.head) return creator.head;
  return `https://mc-heads.net/avatar/${encodeURIComponent(creator.lookup||creator.name)}/256`;
}
function renderCreators(){
  if(!grid) return;
  grid.textContent="";
  creators.forEach(creator=>{
    const card=document.createElement("article");
    card.className="creator-card";
    const src=headUrl(creator);
    const fallback=creator.head ? "" : ` onerror="this.onerror=()=>this.remove();this.src='https://minotar.net/avatar/${encodeURIComponent(creator.lookup||creator.name)}/256'"`;
    card.innerHTML=`
      <div class="skin-wrap head-wrap">
        <div class="head-glow"></div>
        <img class="creator-head" src="${src}" alt="" loading="lazy" draggable="false"${fallback}>
      </div>
      <div class="creator-info">
        <div><b>${esc(creator.name)}</b><small>${esc(creator.role||"Minecraft creator")}</small></div>
        <div class="creator-links">
          <a class="creator-icon-link" href="${safeUrl(creator.yt)}" target="_blank" rel="noopener" aria-label="${esc(creator.name)} on YouTube"><img src="assets/youtube-logo.png" alt="" draggable="false"><span>YouTube</span></a>
          <a class="creator-icon-link" href="${safeUrl(creator.profile)}" target="_blank" rel="noopener" aria-label="${esc(creator.name)} on NameMC"><img src="assets/namemc-logo.png" alt="" draggable="false"><span>NameMC</span></a>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}
// Homepage: open roles, straight from the application form's settings
function renderJoin(){
  const list=document.getElementById("joinList");
  if(!list) return;
  const row=(r,closed)=>{
    const kids=[el("b",{text:r.name}),el("span",{text:r.blurb||""}),el("em",{text:closed?"Closed":"Apply"})];
    return el("li",closed?{class:"closed"}:{},[closed?el("div",{},kids):el("a",{href:"/forms/?role="+encodeURIComponent(r.name)},kids)]);
  };
  const open=FORMS.roles.filter(r=>!isClosed(r)),shut=FORMS.roles.filter(isClosed);
  list.replaceChildren(...open.map(r=>row(r)),...shut.map(r=>row(r,true)));
}
// Homepage: the event that is running, or a countdown to the next one
let clockTimer;
function renderNextEvent(ev){
  const box=document.getElementById("nextEvent");
  if(!box) return;
  clearInterval(clockTimer);
  const by=(key,off)=>liveEvents(ev).filter(i=>eventSection(i)===key&&!!i.cancelled===!!off).sort((a,b)=>(eventTimes(a)?.start??Infinity)-(eventTimes(b)?.start??Infinity))[0];
  const running=by("current"),e=running||by("future")||by("future",true);   // a cancelled event only shows if nothing else is planned
  box.hidden=!e;
  if(!e) return;
  box.classList.toggle("is-live",!!running);box.classList.toggle("is-cancelled",!!e.cancelled);
  document.getElementById("neOff").hidden=!e.cancelled;
  document.getElementById("neSoon").hidden=!!running||!!e.cancelled;document.getElementById("neNow").hidden=!running;
  document.getElementById("neTitle").textContent=e.title;
  document.getElementById("neWhen").textContent=[eventWhen(e),e.location].filter(Boolean).join(", ");
  const note=document.getElementById("neNote");note.textContent=e.cancelled&&e.cancelNote||"";note.hidden=!note.textContent;
  const clock=document.getElementById("neClock"),t=eventTimes(e);
  const cal=document.getElementById("neCal");
  cal.replaceChildren(...(t&&!running&&!e.cancelled?[calendarMenu(e)]:[]));
  clock.hidden=!!running||!t||!!e.cancelled;
  if(clock.hidden) return;
  const tick=()=>{
    const left=Math.max(0,Math.floor((t.start-nowMs())/1000));
    const parts=[["day",Math.floor(left/86400)],["hour",Math.floor(left/3600)%24],["minute",Math.floor(left/60)%60],["second",left%60]];
    if(!parts[0][1]) parts.shift();
    if(clock.children.length!==parts.length) clock.replaceChildren(...parts.map(()=>el("div",{},[el("b"),el("span")])));
    parts.forEach(([unit,n],i)=>{
      const [b,s]=clock.children[i].children,v=String(n).padStart(2,"0");
      if(b.textContent!==v){b.textContent=v;s.textContent=unit+(n===1?"":"s");}
    });
  };
  tick();clockTimer=setInterval(tick,1000);
}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}

// ---------------------------------------------------------------------------
// Videos: one big screen that plays on the page, and an endlessly looping
// filmstrip of the rest.
// - YouTube's player only loads once a visitor presses play.
// - The filmstrip eases to a stop on hover and while a video is playing.
// - Drag / swipe it; it keeps its momentum and eases back to cruising speed.
// ---------------------------------------------------------------------------
let videos=["hoPNEa9tVBw","cHDVYJYpFiE","uKXckokWTmM","M1Fe9Z4o0c0","5jlf___qFsc"].map(id=>({id}));

function initVideos(){
  const rail=document.getElementById("videoRail");
  const track=document.getElementById("videoTrack");
  const stage=document.getElementById("videoStage"),screen=document.getElementById("videoScreen");
  if(!rail || !track || !stage) return;

  const PLAY='<svg viewBox="2 0 24 24" aria-hidden="true"><path d="M8.5 6.2v11.6c0 .8.9 1.3 1.6.9l9.1-5.8c.6-.4.6-1.3 0-1.7L10.1 5.3c-.7-.4-1.6.1-1.6.9z" fill="currentColor"/></svg>';
  const thumb=(id,q)=>`https://i.ytimg.com/vi/${encodeURIComponent(id)}/${q}.jpg`;
  const nameOf=i=>videos[i].title||`Video ${i+1} of ${videos.length}`;
  let current=0, playing=false;

  // ---- The big screen ---------------------------------------------------
  function show(index,play){
    current=(index+videos.length)%videos.length;playing=!!play;
    const {id}=videos[current],name=nameOf(current);
    document.getElementById("videoTitle").replaceChildren(...(videos[current].trailer?[el("b",{text:"Start here"})]:[]),name);
    document.getElementById("videoLink").href=`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
    stage.classList.toggle("is-playing",playing);
    if(playing){
      screen.replaceChildren(el("iframe",{src:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`,title:name,allow:"autoplay; encrypted-media; picture-in-picture; fullscreen",allowfullscreen:"",referrerpolicy:"strict-origin-when-cross-origin"}));
    }else{
      const button=el("button",{type:"button",class:"vposter","aria-label":"Play "+name}),img=el("img",{alt:"",src:thumb(id,"hqdefault")});
      button.append(img);button.insertAdjacentHTML("beforeend",`<span class="vplay">${PLAY}</span>`);
      button.addEventListener("click",()=>show(current,true));
      screen.replaceChildren(button);
      // Not every video has the sharp picture; YouTube sends a tiny placeholder instead.
      const sharp=new Image();
      sharp.onload=()=>{if(sharp.naturalWidth>160) img.src=sharp.src;};
      sharp.src=thumb(id,"maxresdefault");
    }
    stage.style.setProperty("--glow",`url("${thumb(id,"mqdefault")}")`);
    track.querySelectorAll(".vcard").forEach(c=>{
      const on=Number(c.dataset.i)===current;
      c.classList.toggle("is-on",on);
      if(on) c.setAttribute("aria-current","true"); else c.removeAttribute("aria-current");
    });
  }
  // With a trailer set, the main button at the top plays it.
  document.querySelector(".hero-actions")?.addEventListener("click",e=>{
    if(!videos[0].trailer||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.closest('a[href="#videos"]')) return;
    e.preventDefault();show(0,true);stage.scrollIntoView({block:"center"});
  });
  document.getElementById("videoPrev").addEventListener("click",()=>show(current-1,playing));
  document.getElementById("videoNext").addEventListener("click",()=>show(current+1,playing));

  // ---- The filmstrip ----------------------------------------------------
  function buildCard(video,index,clone){
    const a=el("a",{class:"vcard",href:`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`,"data-i":index});
    a.draggable=false;
    a.style.setProperty("--i",Math.min(index,8));
    if(clone){a.setAttribute("aria-hidden","true");a.tabIndex=-1;}
    else a.setAttribute("aria-label","Play "+nameOf(index));
    a.addEventListener("click",e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey) return;     // still opens YouTube in a new tab
      e.preventDefault();
      show(index,true);
      const box=stage.getBoundingClientRect();
      if(box.top<70||box.bottom>innerHeight) stage.scrollIntoView({block:"center"});
    });
    const img=document.createElement("img");
    img.alt="";
    img.draggable=false;
    img.decoding="async";
    if(index>5 && !clone) img.loading="lazy";
    img.addEventListener("load",()=>img.classList.add("is-loaded"));
    img.src=thumb(video.id,"mqdefault");
    if(img.complete && img.naturalWidth) img.classList.add("is-loaded");
    a.appendChild(img);
    a.insertAdjacentHTML("beforeend",`<span class="vshade"></span><span class="vplay">${PLAY}</span>`);
    if(video.title) a.appendChild(el("span",{class:"vname",text:video.title}));
    return a;
  }

  videos.forEach((v,i)=>track.appendChild(buildCard(v,i,false)));
  show(0,false);

  // ---- Looping geometry -------------------------------------------------
  const count=videos.length;
  let groupWidth=0;          // pixel width of one full set of cards (incl. gaps)
  let x=0;                   // current translateX (always in (-groupWidth, 0])

  function measure(){
    const cards=track.querySelectorAll(".vcard");
    if(cards.length<count) return;
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const first=cards[0], last=cards[count-1];
    groupWidth=(last.offsetLeft+last.offsetWidth+gap)-first.offsetLeft;
    if(!groupWidth) return;
    // Enough copies that the visible window is never left empty.
    const needed=Math.max(2,Math.ceil(rail.clientWidth/groupWidth)+1);
    const have=Math.floor(cards.length/count);
    for(let c=have;c<needed;c++){
      videos.forEach((v,i)=>track.appendChild(buildCard(v,i,true)));
    }
    track.querySelectorAll(".vcard").forEach(c=>c.classList.toggle("is-on",Number(c.dataset.i)===current));
  }

  function wrap(){
    if(!groupWidth) return;
    x=x%groupWidth;
    if(x>0) x-=groupWidth;
  }

  // ---- Motion -----------------------------------------------------------
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const CRUISE=()=>reduceMotion.matches?0:RAIL_SPEED;   // px per second, moving left
  let v=0;                    // current speed (px/s, positive = moving left)
  let hovering=false, focused=false, dragging=false;
  let raf=0, last=0;

  function frame(now){
    const dt=Math.min(.05,(now-last)/1000||0);
    last=now;
    if(!dragging){
      const target=(hovering||focused||playing)?0:CRUISE();
      // Frame-rate independent easing toward the target speed.
      v+=(target-v)*(1-Math.exp(-dt*2.6));
      x-=v*dt;
    }
    wrap();
    track.style.transform=`translate3d(${x.toFixed(2)}px,0,0)`;
    raf=requestAnimationFrame(frame);
  }
  function start(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(frame);} }
  function stop(){ if(raf){ cancelAnimationFrame(raf); raf=0; } }

  // Only animate while the rail is on screen. The first time it appears,
  // cards stagger in.
  if("IntersectionObserver" in window){
    new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){ rail.classList.add("is-in"); start(); }
        else stop();
      });
    },{threshold:.12}).observe(rail);
  }else{
    rail.classList.add("is-in");
    start();
  }

  // ---- Pointer: hover slow-down, spotlight, drag with momentum ---------
  rail.addEventListener("pointerenter",e=>{ if(e.pointerType==="mouse") hovering=true; });
  rail.addEventListener("pointerleave",()=>{ hovering=false; });

  rail.addEventListener("pointermove",e=>{
    if(dragging) return;
    const card=e.target.closest?.(".vcard");
    if(!card) return;
    const r=card.getBoundingClientRect();
    card.style.setProperty("--mx",`${e.clientX-r.left}px`);
    card.style.setProperty("--my",`${e.clientY-r.top}px`);
  });

  let startX=0, startPos=0, moved=false, suppressClick=false;
  let lastX=0, lastT=0, flingV=0, activeId=null;

  rail.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse" && e.button!==0) return;
    dragging=true; moved=false; activeId=e.pointerId;
    startX=lastX=e.clientX; startPos=x; lastT=performance.now(); flingV=0;
  });
  rail.addEventListener("pointermove",e=>{
    if(!dragging || e.pointerId!==activeId) return;
    const dx=e.clientX-startX;
    if(!moved && Math.abs(dx)>6){
      moved=true;
      try{rail.setPointerCapture(e.pointerId);}catch(_){}
      rail.classList.add("is-dragging");
    }
    if(!moved) return;
    x=startPos+dx;
    const now=performance.now(), dt=(now-lastT)/1000;
    if(dt>0){
      const inst=-(e.clientX-lastX)/dt;            // px/s in "moving left" terms
      flingV=flingV*.6+inst*.4;                    // smooth the estimate
    }
    lastX=e.clientX; lastT=now;
  });
  function endDrag(e){
    if(!dragging || (e && e.pointerId!==activeId)) return;
    dragging=false;
    rail.classList.remove("is-dragging");
    if(moved){
      v=Math.max(-2600,Math.min(2600,flingV));     // hand momentum to the easing loop
      suppressClick=true;
      setTimeout(()=>{suppressClick=false;},60);
      try{rail.releasePointerCapture(activeId);}catch(_){}
    }
    activeId=null;
  }
  rail.addEventListener("pointerup",endDrag);
  rail.addEventListener("pointercancel",endDrag);
  // A drag must never open a video.
  rail.addEventListener("click",e=>{ if(suppressClick){e.preventDefault();e.stopPropagation();} },true);
  rail.addEventListener("dragstart",e=>e.preventDefault());

  // ---- Keyboard focus: pause and keep the focused card in view ----------
  rail.addEventListener("focusin",e=>{
    focused=true;
    rail.scrollLeft=0;                              // browsers may try to scroll the clipped rail
    const card=e.target.closest?.(".vcard");
    if(!card) return;
    const rr=rail.getBoundingClientRect(), cr=card.getBoundingClientRect();
    const pad=Math.min(80,rr.width*.08);
    if(cr.left<rr.left+pad) x+=(rr.left+pad)-cr.left;
    else if(cr.right>rr.right-pad) x-=cr.right-(rr.right-pad);
  });
  rail.addEventListener("focusout",e=>{
    if(!rail.contains(e.relatedTarget)) focused=false;
  });

  // ---- Layout upkeep ----------------------------------------------------
  function relayout(){ measure(); wrap(); }
  if("ResizeObserver" in window) new ResizeObserver(relayout).observe(rail);
  window.addEventListener("resize",relayout);
  window.addEventListener("load",relayout);
  relayout();
}

contentReady.then(c=>{
  applyContent(c);
  renderJoin();
  renderCreators();
  initVideos();
  initRoles();
});

// ---------------------------------------------------------------------------
// Application form: built from the definition in content.json (forms.*).
// DEFAULT_FORMS is only used if content.json can't be loaded.
// ---------------------------------------------------------------------------
const DEFAULT_FORMS={"title": "Join the Mirage Team", "text": "Pick a role, tell us about yourself and send it in. Give accurate details so the team can review your application properly.", "rolesHeading": "Choose a role", "noticeTitle": "Applying for more than one role?", "noticeText": "Please don't use the same form for each one, with the same answers copied across. Write new answers for every role you apply for.", "successTitle": "Application sent", "successText": "Thanks for applying to Mirage. The team will review it and get in touch on Discord or by email.", "submitLabel": "Send application", "privacyNote": "Your details go to the Mirage team and are shared with authorised reviewers in a private Discord channel.", "minAge": 13, "roles": [{"name": "Actor", "blurb": "Play characters in roleplay and productions.", "open": true, "note": "", "closesOn": "", "color": "#5865F2", "legend": "Availability and setup", "sub": "When you're free, and what you play with.", "introTitle": "", "introText": "", "questions": [{"id": "qact01", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "qact02", "label": "Hours you can give each week", "type": "select", "required": true, "placeholder": "Choose an option", "help": "", "width": "half", "maxLength": 200, "options": ["Under 3 hours", "3 to 5 hours", "6 to 10 hours", "More than 10 hours"]}, {"id": "qact03", "label": "When are you usually free?", "type": "checkbox", "required": true, "placeholder": "", "help": "Pick every time that suits you, in your own timezone.", "width": "full", "maxLength": 200, "options": ["Weekday afternoons", "Weekday evenings", "Weekend daytimes", "Weekend evenings"]}, {"id": "qact04", "label": "Do you own Minecraft: Java Edition?", "type": "yesno", "required": true, "placeholder": "", "help": "", "width": "half", "maxLength": 200, "options": []}, {"id": "qact05", "label": "Do you have a working microphone?", "type": "yesno", "required": true, "placeholder": "", "help": "", "width": "half", "maxLength": 200, "options": []}, {"id": "qact07", "label": "Are you happy for your voice and character to appear in published Mirage videos?", "type": "yesno", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 200, "options": []}, {"id": "qact08", "label": "Your experience", "type": "heading", "required": false, "placeholder": "", "help": "New to acting? That's fine. Tell us what you'd bring instead.", "width": "full", "maxLength": 200, "options": []}, {"id": "qact09", "label": "Acting and roleplay experience", "type": "textarea", "required": true, "placeholder": "SMPs, roleplay servers, voice acting, theatre or videos you've been in. If this is your first time, say so.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qact10", "label": "Links to your acting or videos", "type": "textarea", "required": false, "placeholder": "Paste links to clips, videos or a channel, one per line.", "help": "", "width": "full", "maxLength": 500, "options": []}, {"id": "qact11", "label": "Why do you want to act for Mirage?", "type": "textarea", "required": true, "placeholder": "What draws you to the story, and what would you add to the cast?", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qact12", "label": "Show us your acting", "type": "heading", "required": false, "placeholder": "", "help": "There are no right answers here. We want to see how you think in character.", "width": "full", "maxLength": 200, "options": []}, {"id": "qact13", "label": "Which characters do you enjoy playing?", "type": "checkbox", "required": true, "placeholder": "", "help": "Pick as many as you like.", "width": "full", "maxLength": 200, "options": ["Heroes", "Villains", "Leaders and nobles", "Mysterious strangers", "Comic relief", "Background characters"]}, {"id": "qact14", "label": "Describe a character you would like to play in Mirage", "type": "textarea", "required": true, "placeholder": "Who are they, what do they want, and what's standing in their way?", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qact15", "label": "Scene: your closest ally has just betrayed you in front of the whole kingdom. What does your character say and do?", "type": "textarea", "required": true, "placeholder": "Write it as a short scene, with dialogue and actions.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qact16", "label": "Another actor goes off script in the middle of a recording. What do you do?", "type": "textarea", "required": true, "placeholder": "Tell us how you would keep the scene going, and what you would do after the take.", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qact17", "label": "Is there anything you would not be comfortable acting out?", "type": "textarea", "required": false, "placeholder": "Themes, situations or types of scene. This will not count against you.", "help": "", "width": "full", "maxLength": 500, "options": []}, {"id": "qd2364e7b", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}], "minAge": 15}, {"name": "Trusted", "blurb": "Join as a trusted member of the community.", "open": true, "note": "", "closesOn": "", "color": "#57F287", "legend": "You and Mirage", "sub": "How you know us, and when you're around.", "introTitle": "", "introText": "", "questions": [{"id": "qtru01", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "qtru02", "label": "How long have you been part of the Mirage community?", "type": "select", "required": true, "placeholder": "Choose an option", "help": "", "width": "half", "maxLength": 200, "options": ["Less than a month", "1 to 3 months", "3 to 6 months", "More than 6 months"]}, {"id": "qtru03", "label": "When are you usually online?", "type": "checkbox", "required": true, "placeholder": "", "help": "Pick every time that suits you, in your own timezone.", "width": "full", "maxLength": 200, "options": ["Weekday afternoons", "Weekday evenings", "Weekend daytimes", "Weekend evenings"]}, {"id": "qtru04", "label": "What have you taken part in so far?", "type": "textarea", "required": true, "placeholder": "Events, videos, Discord chats or anything else. If you are new, tell us how you found Mirage.", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qtru05", "label": "Trust and judgement", "type": "heading", "required": false, "placeholder": "", "help": "Tell us what you would really do, not what you think we want to hear.", "width": "full", "maxLength": 200, "options": []}, {"id": "qtru06", "label": "Why do you want to be Trusted, and why should we trust you?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qtru07", "label": "Have you held a trusted or staff position before?", "type": "textarea", "required": false, "placeholder": "Where it was, what you did, and why it ended.", "help": "", "width": "full", "maxLength": 600, "options": []}, {"id": "qtru08", "label": "A friend asks you to share part of a storyline that is not public yet. What do you do?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qtru09", "label": "You see someone you get along with breaking the rules. What do you do?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qtru10", "label": "Have you ever been banned or punished on Mirage or another server?", "type": "yesno", "required": true, "placeholder": "", "help": "Saying yes does not rule you out. Use the last box to explain.", "width": "full", "maxLength": 200, "options": []}, {"id": "q7d68b3fc", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}]}, {"name": "Builder", "blurb": "Build the kingdoms, realms and sets.", "open": true, "note": "", "closesOn": "", "color": "#FEE75C", "legend": "Availability and tools", "sub": "When you're free, and what you build with.", "introTitle": "", "introText": "", "questions": [{"id": "qbld01", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "qbld02", "label": "Hours you can give each week", "type": "select", "required": true, "placeholder": "Choose an option", "help": "", "width": "half", "maxLength": 200, "options": ["Under 3 hours", "3 to 5 hours", "6 to 10 hours", "More than 10 hours"]}, {"id": "qbld03", "label": "How well do you know WorldEdit?", "type": "radio", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 200, "options": ["Never used it", "I know the basics", "Confident", "Advanced"]}, {"id": "qbld04", "label": "Other building tools you use", "type": "checkbox", "required": false, "placeholder": "", "help": "Leave this blank if you only build by hand.", "width": "full", "maxLength": 200, "options": ["FastAsyncWorldEdit", "Axiom", "VoxelSniper", "goBrush", "WorldPainter", "Litematica"]}, {"id": "qbld05", "label": "Your builds", "type": "heading", "required": false, "placeholder": "", "help": "Screenshots matter more to us than long answers.", "width": "full", "maxLength": 200, "options": []}, {"id": "qbld06", "label": "Portfolio", "type": "textarea", "required": true, "placeholder": "Links to screenshots, videos or a portfolio, one per line. Google Drive, Imgur and YouTube links are all fine.", "help": "Only share builds you made. If it was a team build, say which parts were yours.", "width": "full", "maxLength": 800, "options": []}, {"id": "qbld07", "label": "Which styles do you build best?", "type": "checkbox", "required": true, "placeholder": "", "help": "Pick as many as you like.", "width": "full", "maxLength": 200, "options": ["Medieval", "Fantasy", "Ruins and ancient", "Modern", "Terrain and landscapes", "Interiors", "Organics and statues"]}, {"id": "qbld08", "label": "Building experience", "type": "textarea", "required": true, "placeholder": "Servers, build teams, events or your own projects, and what you did on each. If this is your first team, say so.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qbld09", "label": "How you work", "type": "heading", "required": false, "placeholder": "", "help": "", "width": "full", "maxLength": 200, "options": []}, {"id": "qbld10", "label": "Pick one of your builds and tell us how you made it", "type": "textarea", "required": true, "placeholder": "How did you plan it, what went wrong, and what would you change now?", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qbld11", "label": "You are asked to build a city gate for a kingdom that has just lost a war. What would it look like?", "type": "textarea", "required": true, "placeholder": "Think about shape, blocks, damage and what it tells players about the kingdom.", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qbld12", "label": "A build you spent days on needs big changes before filming. What do you do?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 600, "options": []}, {"id": "qcccb0820", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}]}, {"name": "Script Writer", "blurb": "Write the stories and scenes for our events.", "open": true, "note": "", "closesOn": "", "color": "#EB459E", "legend": "Writing experience", "sub": "", "introTitle": "Script Writer", "introText": "Tell us about your writing experience, how you approach storytelling, and what you could bring to Mirage Events.", "questions": [{"id": "q9e1b6634", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "qca2f6b61", "label": "Availability", "type": "text", "required": true, "placeholder": "e.g. 8–12 hours per week", "help": "", "width": "half", "maxLength": 300, "options": []}, {"id": "q8a39f996", "label": "Previous writing experience", "type": "textarea", "required": true, "placeholder": "Tell us about any scripts, stories, SMPs, events or other projects you have written for.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qd304bf9e", "label": "Portfolio / writing samples", "type": "textarea", "required": false, "placeholder": "Links to previous work, documents or videos (optional).", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qc6f35e1c", "label": "Why do you want to join Mirage as a Script Writer?", "type": "textarea", "required": true, "placeholder": "Tell us what interests you about writing for Mirage Events.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q91be0fe7", "label": "How would you build a storyline for a Minecraft event?", "type": "textarea", "required": true, "placeholder": "Explain how you would develop characters, conflict, pacing and a satisfying conclusion.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q36ebafda", "label": "Writing sample", "type": "textarea", "required": true, "placeholder": "Write a short scene for a Minecraft event. Include at least two characters and a clear source of tension or conflict.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qf2349ae4", "label": "Working with a team", "type": "textarea", "required": true, "placeholder": "How do you handle feedback, changes to your writing and working from someone else's plot or ideas?", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qac48faca", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}]}, {"name": "Wiki Writer / Editor", "blurb": "Write and look after the pages of the Mirage Wiki.", "minAge": 0, "open": true, "note": "", "closesOn": "", "color": "#1ABC9C", "legend": "Availability and experience", "sub": "When you're free, and what you've written before.", "introTitle": "", "introText": "", "questions": [{"id": "qwik01", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "qwik02", "label": "Hours you can give each week", "type": "select", "required": true, "placeholder": "Choose an option", "help": "", "width": "half", "maxLength": 200, "options": ["Under 3 hours", "3 to 5 hours", "6 to 10 hours", "More than 10 hours"]}, {"id": "qwik03", "label": "What would you like to do?", "type": "radio", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 200, "options": ["Write new pages", "Edit and correct pages", "Both"]}, {"id": "qwik04", "label": "Have you edited a wiki before?", "type": "radio", "required": true, "placeholder": "", "help": "It's fine if you haven't. We can show you how ours works.", "width": "full", "maxLength": 200, "options": ["Never", "A few small edits", "Regularly", "I have run or managed one"]}, {"id": "qwik05", "label": "Writing or wiki experience", "type": "textarea", "required": true, "placeholder": "Wikis, stories, articles, scripts or school work. If this is your first time, say so.", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qwik06", "label": "Links to your work", "type": "textarea", "required": false, "placeholder": "Wiki pages, documents or anything else you have written, one per line.", "help": "", "width": "full", "maxLength": 500, "options": []}, {"id": "qwik07", "label": "You and the story", "type": "heading", "required": false, "placeholder": "", "help": "Wiki pages have to match what happened in the videos.", "width": "full", "maxLength": 200, "options": []}, {"id": "qwik08", "label": "How much of the Mirage storyline have you watched?", "type": "select", "required": true, "placeholder": "Choose an option", "help": "", "width": "full", "maxLength": 200, "options": ["All of it", "Most of it", "Some of it", "I am just starting"]}, {"id": "qwik09", "label": "Which characters, places or events do you know best?", "type": "textarea", "required": true, "placeholder": "Tell us which pages you would feel confident writing.", "help": "", "width": "full", "maxLength": 600, "options": []}, {"id": "qwik10", "label": "Why do you want to work on the Mirage Wiki?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 800, "options": []}, {"id": "qwik11", "label": "Show us your writing", "type": "heading", "required": false, "placeholder": "", "help": "Use your own words. We read these answers most closely.", "width": "full", "maxLength": 200, "options": []}, {"id": "qwik12", "label": "Write a short wiki introduction for any Mirage character", "type": "textarea", "required": true, "placeholder": "Who are they, what side are they on, and why do they matter to the story?", "help": "Four to eight sentences, as it would appear at the top of their page. Stick to what the videos show.", "width": "full", "maxLength": 1000, "options": []}, {"id": "qwik13", "label": "Rewrite this so it fits on a wiki page: \"The Imperial got totally destroyed lol, it was honestly the best fight ever\"", "type": "textarea", "required": true, "placeholder": "Keep the facts, and leave out opinions and slang.", "help": "", "width": "full", "maxLength": 500, "options": []}, {"id": "qwik14", "label": "Look at any page on the Mirage Wiki. What would you improve?", "type": "textarea", "required": true, "placeholder": "Name the page and tell us what you would change and why.", "help": "You can find it at wiki.miragesmp.org.", "width": "full", "maxLength": 800, "options": []}, {"id": "qwik15", "label": "Judgement", "type": "heading", "required": false, "placeholder": "", "help": "", "width": "full", "maxLength": 200, "options": []}, {"id": "qwik16", "label": "Two videos seem to disagree about what happened. What do you put on the page?", "type": "textarea", "required": true, "placeholder": "How would you check, who would you ask, and what would you write in the meantime?", "help": "", "width": "full", "maxLength": 700, "options": []}, {"id": "qwik17", "label": "Another editor rewrites a page you worked hard on. What do you do?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 600, "options": []}, {"id": "qwik18", "label": "You are told part of the story before the video is out. What do you do with it?", "type": "textarea", "required": true, "placeholder": "", "help": "", "width": "full", "maxLength": 500, "options": []}, {"id": "qwik19", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}]}, {"name": "Moderator", "blurb": "Keep the community safe and welcoming.", "open": false, "note": "", "closesOn": "", "color": "#ED4245", "legend": "Staff experience", "sub": "", "introTitle": "Moderator", "introText": "Tell us about your staff experience, judgement, and how you would help keep the Mirage community safe and welcoming. Previous staff experience is useful but not required.", "questions": [{"id": "qb6d58eaa", "label": "Timezone", "type": "text", "required": true, "placeholder": "e.g. GMT / BST", "help": "", "width": "half", "maxLength": 100, "options": []}, {"id": "q4a880045", "label": "Availability", "type": "text", "required": true, "placeholder": "e.g. evenings and weekends", "help": "", "width": "half", "maxLength": 300, "options": []}, {"id": "q2036f45c", "label": "Past staff experience", "type": "textarea", "required": true, "placeholder": "What servers or communities have you helped staff? Describe your role and responsibilities. If you have no past staff experience, explain that and share relevant skills.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "qd89bc101", "label": "Moderation experience and tools", "type": "textarea", "required": true, "placeholder": "Describe experience with reports, rule enforcement, tickets, logs or moderation bots, or how you would learn.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q80332f1b", "label": "Why do you want to be a Mirage Moderator?", "type": "textarea", "required": true, "placeholder": "What interests you about helping this community, and what strengths would you bring?", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q39db346b", "label": "Scenario: a player reports harassment, but you did not witness it. What would you do?", "type": "textarea", "required": true, "placeholder": "Explain how you would gather context, preserve evidence, protect privacy and decide whether to escalate.", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q95acdaf8", "label": "Handling conflict and staying fair", "type": "textarea", "required": true, "placeholder": "How would you respond if a friend broke a rule, or a player disagreed with a moderation decision?", "help": "", "width": "full", "maxLength": 1000, "options": []}, {"id": "q69eac53d", "label": "Additional Information", "type": "textarea", "required": false, "placeholder": "Anything else the team should know", "help": "", "width": "full", "maxLength": 1000, "options": []}]}], "core": {"legend": "About you", "sub": "Reviewers use these to find and contact you.", "fields": [{"key": "Minecraft Username", "label": "Minecraft username", "placeholder": "Your in-game name"}, {"key": "Email", "label": "Email", "placeholder": "you@example.com"}, {"key": "Discord", "label": "Discord username", "placeholder": "username"}, {"key": "Age", "label": "Age", "placeholder": "13 or older"}]}};
let FORMS=DEFAULT_FORMS;
const isClosed=r=>r.open===false||(r.closesOn&&new Date(r.closesOn+"T23:59:59")<new Date());
const subjectField=document.getElementById("subjectField");
let CURRENT_ROLE=null;
// Mirage tick: one animated mark for choices, roles, finished questions and the sent screen.
function tickMark(cls){
  const t=el("span",{class:"tk "+(cls||""),"aria-hidden":"true"});
  t.innerHTML='<svg viewBox="0 0 24 24"><path pathLength="1" d="M5.5 12.6l4.3 4.2 8.7-9.4"/></svg>';
  return t;
}
function popTick(t){if(!t)return;t.classList.remove("pop");void t.offsetWidth;t.classList.add("pop");}
// Only a visitor's own action (live) bursts; restored drafts just appear ticked.
function setTick(t,on,live){
  if(!t||t.classList.contains("on")===on) return;
  t.classList.toggle("on",on);
  if(on&&live) popTick(t);
}
function buildField(q,nameOverride){
  const name=nameOverride||q.label;
  const half=q.width==="half"?"half":"full";
  const type=q.type||"text";
  const star=()=>q.required?el("span",{class:"req",text:"*"}):el("em",{class:"opt",text:"optional"});
  const help=()=>q.help?el("small",{class:"help",text:q.help}):null;
  if(type==="heading"){
    const s=el("div",{class:"fld-section full"},[el("h3",{class:"form-legend",text:q.label})]);
    if(q.help) s.appendChild(el("p",{class:"form-sub",text:q.help}));
    return s;
  }
  if(["radio","yesno","checkbox"].includes(type)){
    const opts=type==="yesno"?["Yes","No"]:(q.options||[]);
    const g=el("fieldset",{class:"fld-group "+half});
    if(q.required) { g.dataset.required="1"; g.dataset.label=q.label; }
    const lg=el("legend",{text:q.label});lg.appendChild(star());if(q.required) lg.appendChild(tickMark("done"));g.appendChild(lg);
    const h=help();if(h) g.appendChild(h);
    const list=el("div",{class:"choices"});
    opts.forEach((o,i)=>{
      const inp=el("input",{type:type==="checkbox"?"checkbox":"radio",name:name,value:o});
      if(q.required&&type!=="checkbox"&&i===0) inp.required=true;
      list.appendChild(el("label",{class:"choice"},[inp,tickMark(type==="checkbox"?"":"round"),el("span",{text:o})]));
    });
    g.appendChild(list);return g;
  }
  const L=el("label",{class:"fld "+half});
  L.appendChild(document.createTextNode(q.label));L.appendChild(star());if(q.required) L.appendChild(tickMark("done"));
  let inp;
  if(type==="textarea"){
    inp=el("textarea",{name:name,rows:q.rows||(q.maxLength<=500?3:5)});
  }else if(type==="select"){
    inp=el("select",{name:name});
    inp.appendChild(el("option",{value:"",text:q.placeholder||"Choose an option"}));
    (q.options||[]).forEach(o=>inp.appendChild(el("option",{value:o,text:o})));
  }else{
    inp=el("input",{type:["email","url","number"].includes(type)?type:"text",name:name});
    if(type==="number"){inp.setAttribute("inputmode","numeric");}
    inp.setAttribute("autocomplete",type==="email"?"email":"off");
  }
  if(q.placeholder&&type!=="select") inp.setAttribute("placeholder",q.placeholder);
  if(q.required) inp.required=true;
  if(q.maxLength&&type!=="number"&&type!=="select") inp.setAttribute("maxlength",String(q.maxLength));
  L.appendChild(inp);
  const h=help();if(h) L.appendChild(h);
  if(type==="textarea"){
    const c=el("span",{class:"count","aria-hidden":"true"});L.appendChild(c);
    const upd=()=>{c.textContent=q.maxLength?inp.value.length+" / "+q.maxLength:(inp.value.length?inp.value.length+" characters":"");};
    inp.addEventListener("input",upd);upd();
  }
  return L;
}
function renderCore(){
  const box=document.getElementById("coreBlock");
  if(!box) return;
  const core=FORMS.core||DEFAULT_FORMS.core;
  box.textContent="";
  box.appendChild(el("h3",{class:"form-legend",text:core.legend||"About you"}));
  if(core.sub) box.appendChild(el("p",{class:"form-sub",text:core.sub}));
  const grid=el("div",{class:"fld-grid"});
  const types={Email:"email",Age:"number"};
  (core.fields||[]).forEach(fd=>{
    const fld=buildField({label:fd.label||fd.key,type:types[fd.key]||"text",required:true,placeholder:fd.placeholder||"",help:fd.help||"",width:"half",maxLength:fd.key==="Email"?200:100},fd.key);
    if(fd.key==="Age"){const i=fld.querySelector("input");i.max=99;i.setAttribute("aria-describedby","ageRule");fld.appendChild(el("small",{class:"help",id:"ageRule"}));}
    grid.appendChild(fld);
  });
  box.appendChild(grid);
}
function renderRole(cfg){
  const box=document.getElementById("roleBlock");
  if(!box) return;
  box.textContent="";
  box.appendChild(el("h3",{class:"form-legend",text:cfg.legend||"Your application"}));
  if(cfg.sub) box.appendChild(el("p",{class:"form-sub",text:cfg.sub}));
  if(cfg.introTitle||cfg.introText){
    const intro=el("div",{class:"role-intro"});
    if(cfg.introTitle) intro.appendChild(el("strong",{class:"intro-title",text:cfg.introTitle}));
    if(cfg.introText) intro.appendChild(el("p",{text:cfg.introText}));
    box.appendChild(intro);
  }
  const grid=el("div",{class:"fld-grid"});
  (cfg.questions||[]).forEach(q=>grid.appendChild(buildField(q)));
  box.appendChild(grid);
  restoreDraft(cfg.name);
}
function setRole(role){
  saveDraft();                                       // keep this role's answers before showing another role's questions
  CURRENT_ROLE=role;
  document.querySelectorAll(".role-tab").forEach(x=>{const on=x.dataset.role===role;x.classList.toggle("selected",on);x.setAttribute("aria-pressed",String(on));});
  const cfg=(FORMS.roles||[]).find(r=>r.name===role)||(FORMS.roles||[])[0];
  if(!cfg) return;
  const closed=isClosed(cfg);
  const roleField=document.getElementById("roleField");
  if(roleField) roleField.value=cfg.name;
  if(subjectField) subjectField.value="Mirage Productions application — "+cfg.name;
  const form=document.getElementById("applicationForm"),cl=document.getElementById("roleClosed");
  if(form){form.classList.toggle("is-closed",!!closed);form.classList.remove("is-sent");}
  if(cl){cl.hidden=!closed;cl.textContent="";if(closed){cl.appendChild(el("h3",{text:cfg.name+" applications are closed"}));cl.appendChild(el("p",{text:cfg.note||"We're not taking applications for this role right now. Check back soon or ask in our Discord."}));}}
  const applyAs=document.getElementById("applyAs");
  if(applyAs) applyAs.textContent=cfg.name;
  const rule=document.getElementById("ageRule");
  if(rule){                                          // a role can ask for more than the site-wide minimum
    const min=Math.max(Number(cfg.minAge)||0,Number(FORMS.minAge)||13),age=rule.parentNode.querySelector("input");
    age.min=min;age.placeholder=min+" or older";
    rule.textContent="You must be "+min+" or older to apply for "+cfg.name+".";
  }
  if(!closed) renderRole(cfg); else {const rb=document.getElementById("roleBlock");if(rb) rb.textContent="";}
  const sb=document.getElementById("submitBtn");
  if(sb){sb.dataset.label=FORMS.submitLabel||"Send application";if(!sb.disabled) sb.textContent=sb.dataset.label;}
  const pn=document.getElementById("privacyNote");
  if(pn&&FORMS.privacyNote) pn.textContent=FORMS.privacyNote;
  updateProgress();
  checkAllCopied();
}
// "4 of 14 required answered", counted from the same rules the browser validates.
function updateProgress(live){
  const form=document.getElementById("applicationForm"),out=document.getElementById("applyProgress");
  if(!form||!out) return;
  const groups=[...form.querySelectorAll("fieldset[data-required]")],fields=[...form.querySelectorAll("[required]:not([type=radio])")];
  const total=groups.length+fields.length;
  let done=0;
  const mark=(box,ok)=>{done+=ok;setTick(box.querySelector(".tk.done"),ok,live);};
  groups.forEach(g=>mark(g,!!g.querySelector("input:checked")));
  fields.forEach(i=>mark(i.closest(".fld"),!!i.value.trim()&&i.validity.valid));
  setTick(out.previousElementSibling,done===total,live);
  out.textContent=done===total?"All required questions answered":done+" of "+total+" required answered";
  form.style.setProperty("--progress",total?done/total:0);
}
function buildRoleTabs(roles){
  const wrap=document.querySelector(".role-tabs");
  if(!wrap) return;
  wrap.textContent="";
  roles.forEach(r=>{
    const closed=isClosed(r);
    const b=el("button",{type:"button",class:"role-tab"+(closed?" closed":""),"data-role":r.name,"aria-pressed":"false"},[tickMark("round"),el("b",{text:r.name})]);
    if(closed) b.appendChild(el("small",{text:"Closed"}));
    if(r.blurb) b.appendChild(el("span",{text:r.blurb}));
    wrap.appendChild(b);
  });
}
const roleWrap=document.querySelector(".role-tabs");
if(roleWrap) roleWrap.addEventListener("click",e=>{const b=e.target.closest(".role-tab");if(b){setRole(b.dataset.role);popTick(b.querySelector(".tk"));}});
function initRoles(){
  if(!document.getElementById("applicationForm")) return;
  if(!Array.isArray(FORMS.roles)||!FORMS.roles.length) FORMS=DEFAULT_FORMS;
  buildRoleTabs(FORMS.roles);
  document.getElementById("applyProgress")?.before(tickMark("done"));
  document.querySelector("#formSuccess .tick")?.replaceWith(tickMark("big"));
  const notice=document.getElementById("formNotice");
  if(notice) notice.hidden=!FORMS.noticeTitle&&!FORMS.noticeText;   // clear both in the editor to hide it
  renderCore();
  const want=new URLSearchParams(location.search).get("role");
  const d=readDraft();
  const pick=[want,d.role].map(n=>FORMS.roles.find(r=>r.name===n&&!isClosed(r))).find(Boolean)
    ||(want&&FORMS.roles.find(r=>r.name===want))||FORMS.roles.find(r=>!isClosed(r))||FORMS.roles[0];
  setRole(pick.name);
}

// Reveal effects only on elements that exist on the current page.
const revealTargets=document.querySelectorAll(".section-head, .creator-card, .info-card, .info-reveal");
if("IntersectionObserver" in window){
  const revealer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add("in-view");revealer.unobserve(entry.target);}
    });
  },{threshold:.15,rootMargin:"0px 0px -8% 0px"});
  revealTargets.forEach(el=>{el.classList.add("reveal");revealer.observe(el);});

  // Only hash links can be observed as sections. Page links such as /forms/ are not CSS selectors.
  const navLinks=[...document.querySelectorAll("nav a")];
  const hashLinks=navLinks.filter(a=>{
    const href=a.getAttribute("href")||"";
    return href.startsWith("#") && href.length>1;
  });
  const sections=hashLinks.map(a=>document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  if(sections.length){
    const navObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          const link=hashLinks.find(a=>a.getAttribute("href")===`#${entry.target.id}`);
          navLinks.forEach(a=>a.classList.remove("active"));
          if(link) link.classList.add("active");
        }
      });
    },{rootMargin:"-45% 0px -50% 0px"});
    sections.forEach(s=>navObserver.observe(s));
  }
}else{
  revealTargets.forEach(el=>el.classList.add("in-view"));
}


// ---------------------------------------------------------------------------
// Forms: draft saving, one draft per role. Only the role's own questions are
// kept, never the "About you" details or any email field.
// ---------------------------------------------------------------------------
const DRAFT_KEY="mirage-application-draft";
let DRAFTS=null;                                     // {role, roles:{Actor:{question:[answers]}}}
function readDraft(){
  if(DRAFTS) return DRAFTS;
  let d=null;
  try{d=JSON.parse(localStorage.getItem(DRAFT_KEY)||"null");}catch(_){}
  d=d||{};
  if(d.a) d={role:d.role,roles:{[d.role]:d.a}};      // drafts saved by the previous version of this page
  return DRAFTS={role:d.role,roles:d.roles||{}};
}
// Copied answers: long answers are compared with the ones written for other roles on this device.
// Sent answers are remembered only as number fingerprints of their four-word phrases, never as text.
const SENT_KEY="mirage-sent-answers";
let SENT={};
try{SENT=JSON.parse(localStorage.getItem(SENT_KEY)||"{}")||{};}catch(_){}
function fingerprint(text){
  const w=(text.toLowerCase().match(/[\p{L}\p{N}']+/gu)||[]),out=new Set();
  if(w.length<10) return [];                         // short answers are allowed to match
  for(let i=0;i+4<=w.length;i++){let h=0;for(const ch of w.slice(i,i+4).join(" ")) h=(h*31+ch.codePointAt(0))|0;out.add(h);}
  return [...out];
}
// Role whose answers contain at least 70% of this one, if any.
function copiedFrom(text){
  const mine=fingerprint(text);
  if(!mine.length) return "";
  const same=other=>{const o=new Set(other);return mine.filter(h=>o.has(h)).length>=mine.length*.7;};
  const long=new Set(FORMS.roles.flatMap(r=>r.questions.filter(q=>q.type==="textarea").map(q=>q.label)));
  for(const r of FORMS.roles){
    if(r.name===CURRENT_ROLE) continue;
    const drafts=Object.entries(readDraft().roles[r.name]||{}).filter(([k])=>long.has(k)).map(([,v])=>fingerprint([].concat(v).join(" ")));
    if([...drafts,...(SENT[r.name]||[])].some(same)) return r.name;
  }
  return "";
}
function checkCopied(t){
  const role=copiedFrom(t.value);
  let n=t.parentNode.querySelector(".copied-note");
  if(!role){if(n) n.remove();return;}
  const text="This looks the same as an answer you wrote for "+role+". You can still send it, but a new answer for "+CURRENT_ROLE+" gives you a better chance.";
  if(!n){n=el("span",{class:"copied-note",role:"status"});t.after(n);}
  if(n.textContent!==text) n.textContent=text;
}
const checkAllCopied=()=>document.querySelectorAll("#roleBlock textarea").forEach(checkCopied);
const draftFields=()=>[...document.querySelectorAll("#roleBlock input:not([type=email]),#roleBlock textarea,#roleBlock select")];
const isPick=i=>i.type==="radio"||i.type==="checkbox";
function storeDrafts(){
  try{
    if(Object.keys(DRAFTS.roles).length) localStorage.setItem(DRAFT_KEY,JSON.stringify(DRAFTS));
    else localStorage.removeItem(DRAFT_KEY);
  }catch(_){}
}
function saveDraft(){
  const fields=draftFields(),d=readDraft();
  if(!CURRENT_ROLE||!fields.length) return;
  const a={};
  fields.forEach(i=>{if(isPick(i)?i.checked:i.value.trim()) (a[i.name]=a[i.name]||[]).push(i.value);});
  d.role=CURRENT_ROLE;
  if(Object.keys(a).length) d.roles[CURRENT_ROLE]=a; else delete d.roles[CURRENT_ROLE];
  storeDrafts();
  const note=document.getElementById("draftNote");
  if(note) note.hidden=!d.roles[CURRENT_ROLE];
}
function restoreDraft(role){
  const a=readDraft().roles[role],note=document.getElementById("draftNote");
  if(note) note.hidden=!a;
  if(!a) return;
  draftFields().forEach(i=>{
    const v=[].concat(a[i.name]||[]);
    if(isPick(i)) i.checked=v.includes(i.value);
    else if(v.length){i.value=v[0];i.dispatchEvent(new Event("input"));}
  });
}
(function draftSaver(){
  const form=document.getElementById("applicationForm");
  if(!form) return;
  let timer;
  form.addEventListener("change",e=>{if(isPick(e.target)&&e.target.checked) popTick(e.target.nextElementSibling);});
  form.addEventListener("input",()=>{
    updateProgress(true);
    clearTimeout(timer);
    timer=setTimeout(saveDraft,500);
  });
  form.addEventListener("focusout",e=>{if(e.target.matches("#roleBlock textarea")) checkCopied(e.target);});
  form.addEventListener("paste",e=>{if(e.target.matches("#roleBlock textarea")) setTimeout(()=>checkCopied(e.target));});
  addEventListener("pagehide",saveDraft);
  // After sending: drop this role's answers but keep "About you", so applying for another role is quicker.
  window.clearApplicationDraft=()=>{
    clearTimeout(timer);
    SENT[CURRENT_ROLE]=[...document.querySelectorAll("#roleBlock textarea")].map(t=>fingerprint(t.value)).filter(f=>f.length);
    try{localStorage.setItem(SENT_KEY,JSON.stringify(SENT));}catch(_){}
    delete readDraft().roles[CURRENT_ROLE];storeDrafts();
    const cfg=FORMS.roles.find(r=>r.name===CURRENT_ROLE);
    if(cfg) renderRole(cfg);
    updateProgress();
  };
})();

// Mark the current page in the nav and add a status summary on /status/
(function pageExtras(){
  const path=location.pathname.replace(/index\.html$/,"");
  document.querySelectorAll(".topbar nav a").forEach(a=>{
    const h=a.getAttribute("href");
    if(h&&h!=="/"&&path.startsWith(h)){a.classList.add("active");a.setAttribute("aria-current","page");}
    if(h==="/"&&path==="/"){a.classList.add("active");a.setAttribute("aria-current","page");}
  });
})();


// ---------------------------------------------------------------------------
// Navbar: mobile menu button + "scrolled" state
// ---------------------------------------------------------------------------
(function navbar(){
  const bar=document.querySelector(".topbar");
  const nav=bar&&bar.querySelector("nav");
  if(!bar||!nav) return;
  nav.id=nav.id||"siteNav";
  const btn=document.createElement("button");
  btn.type="button";btn.className="nav-toggle";
  btn.setAttribute("aria-label","Open menu");btn.setAttribute("aria-expanded","false");btn.setAttribute("aria-controls",nav.id);
  btn.innerHTML="<span></span><span></span><span></span>";
  bar.appendChild(btn);
  const set=open=>{
    bar.classList.toggle("nav-open",open);
    btn.setAttribute("aria-expanded",String(open));
    btn.setAttribute("aria-label",open?"Close menu":"Open menu");
  };
  btn.addEventListener("click",e=>{e.stopPropagation();set(!bar.classList.contains("nav-open"));});
  nav.addEventListener("click",e=>{if(e.target.closest("a"))set(false);});
  document.addEventListener("click",e=>{if(!bar.contains(e.target))set(false);});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")set(false);});
  window.addEventListener("resize",()=>{if(innerWidth>1000)set(false);});
  const onScroll=()=>bar.classList.toggle("is-scrolled",scrollY>12);
  onScroll();addEventListener("scroll",onScroll,{passive:true});
})();

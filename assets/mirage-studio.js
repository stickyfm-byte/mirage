/* Mirage Studio runtime: renders everything the Mirage Access studio configures in content.json.
   If content.json has none of the studio keys, this file changes nothing on the page. */
(function(){
'use strict';
var W=window,D=document,Q=new URLSearchParams(location.search);
var PREVIEW=Q.get('preview')==='1',EDIT=PREVIEW&&Q.get('edit')==='1',DRAFTS=Q.get('drafts')==='1';
var AT=Q.get('at')?Date.parse(Q.get('at')):NaN;
var now=function(){return isNaN(AT)?Date.now():AT};
var C=null; // last content

/* ---------- helpers ---------- */
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var safeUrl=function(u){return /^(https?:|mailto:|\/|#|\.\.?\/|assets\/)/i.test(u||'')?u:'#'};
var isColor=function(v){return typeof v==='string'&&(/^#[0-9a-f]{3,8}$/i.test(v)||/^rgba?\([\d\s.,%]+\)$/i.test(v))};
var num=function(v,d){v=Number(v);return isFinite(v)?v:d};
var clamp=function(v,a,b){return Math.min(b,Math.max(a,v))};
var rgbOf=function(hex){if(!/^#[0-9a-f]{3,8}$/i.test(hex||''))return null;var h=hex.slice(1);if(h.length<6)h=h.replace(/./g,'$&$&');var n=parseInt(h.slice(0,6),16);return[n>>16&255,n>>8&255,n&255]};
var rgba=function(hex,a){var r=rgbOf(hex);return r?'rgba('+r.join(',')+','+a+')':hex};
function h(t,a){var n=D.createElement(t);if(a)for(var x in a){var v=a[x];if(v==null||v===false)continue;if(x==='class')n.className=v;else if(x==='html')n.innerHTML=v;else if(x==='text')n.textContent=v;else if(x==='style')n.style.cssText=v;else n.setAttribute(x,v===true?'':v)}
  for(var i=2;i<arguments.length;i++)add(n,arguments[i]);return n}
function add(n,c){if(c==null||c===false)return;if(Array.isArray(c))return c.forEach(function(x){add(n,x)});n.appendChild(c.nodeType?c:D.createTextNode(c))}
var get=function(o,p){return p.split('.').reduce(function(x,k){return x==null?x:x[k]},o)};
var ep=function(ctx,k){return EDIT&&ctx&&ctx.path?{'data-ep':ctx.path+'.props.'+k}:null};
var mix=function(){var o={};for(var i=0;i<arguments.length;i++){var a=arguments[i];if(a)for(var k in a)o[k]=a[k]}return o};

/* ---------- publish state of an item (draft / scheduled / archived / live) ---------- */
function stateOf(it,t){
  if(!it)return'gone';t=t==null?now():t;var s=it.status||'published';
  if(s==='draft'||s==='archived')return s;
  var a=it.publishAt&&Date.parse(it.publishAt),b=it.unpublishAt&&Date.parse(it.unpublishAt);
  if(a&&t<a)return'scheduled';if(b&&t>b)return'expired';return'live';
}
function isLive(it){var s=stateOf(it);return s==='live'||(DRAFTS&&(s==='draft'||s==='scheduled'))}

/* ---------- markdown (safe: escapes everything first) ---------- */
function inline(s){
  s=esc(s);
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,function(m,a,u){return'<img src="'+safeUrl(u.replace(/&amp;/g,'&'))+'" alt="'+a+'" loading="lazy">'});
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,function(m,a,u){var x=u.replace(/&amp;/g,'&');return'<a href="'+esc(safeUrl(x))+'"'+(/^https?:/i.test(x)?' target="_blank" rel="noopener"':'')+'>'+a+'</a>'});
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/__([^_]+)__/g,'<strong>$1</strong>')
     .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>').replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g,'$1<em>$2</em>').replace(/~~([^~]+)~~/g,'<del>$1</del>');
  return s;
}
function md(src){
  var L=String(src||'').replace(/\r/g,'').split('\n'),out=[],i=0,para=[];
  var flush=function(){if(para.length){out.push('<p>'+para.map(inline).join('<br>')+'</p>');para=[]}};
  while(i<L.length){
    var l=L[i],m;
    if(/^```/.test(l)){flush();var code=[];i++;while(i<L.length&&!/^```/.test(L[i]))code.push(L[i++]);i++;out.push('<pre><code>'+esc(code.join('\n'))+'</code></pre>');continue}
    if(!l.trim()){flush();i++;continue}
    if((m=l.match(/^(#{1,4})\s+(.*)$/))){flush();var lv=Math.min(4,m[1].length+2);out.push('<h'+lv+'>'+inline(m[2])+'</h'+lv+'>');i++;continue}
    if(/^\s*(---|\*\*\*)\s*$/.test(l)){flush();out.push('<hr>');i++;continue}
    if(/^>\s?/.test(l)){flush();var q=[];while(i<L.length&&/^>\s?/.test(L[i]))q.push(L[i++].replace(/^>\s?/,''));out.push('<blockquote>'+md(q.join('\n'))+'</blockquote>');continue}
    if(/^\s*[-*+]\s+/.test(l)){flush();var li=[];while(i<L.length&&/^\s*[-*+]\s+/.test(L[i]))li.push('<li>'+inline(L[i++].replace(/^\s*[-*+]\s+/,''))+'</li>');out.push('<ul>'+li.join('')+'</ul>');continue}
    if(/^\s*\d+[.)]\s+/.test(l)){flush();var lo=[];while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i]))lo.push('<li>'+inline(L[i++].replace(/^\s*\d+[.)]\s+/,''))+'</li>');out.push('<ol>'+lo.join('')+'</ol>');continue}
    para.push(l);i++;
  }
  flush();return out.join('');
}

/* ---------- gradients & backgrounds ---------- */
function gradCSS(g){
  if(!g||!g.stops||!g.stops.length)return'';
  var st=g.stops.filter(function(s){return isColor(s.c)}).map(function(s){return s.c+' '+clamp(num(s.p,0),0,100)+'%'}).join(',');
  if(!st)return'';var t=g.type||'linear',x=num(g.x,50),y=num(g.y,50);
  if(t==='radial')return'radial-gradient(circle at '+x+'% '+y+'%,'+st+')';
  if(t==='conic')return'conic-gradient(from '+num(g.angle,0)+'deg at '+x+'% '+y+'%,'+st+')';
  return'linear-gradient('+num(g.angle,135)+'deg,'+st+')';
}
function makeBg(b){
  if(!b)return null;var type=b.type||'none',hasOv=num(b.overlayOpacity,0)>0||(b.overlayGrad&&b.overlayGrad.stops);
  if(type==='none'&&!hasOv)return null;
  var wrap=h('div',{class:'mi-bg','aria-hidden':'true'}),m=h('div',{class:'mi-bg-m'});
  var s=m.style;
  if(type==='color'&&isColor(b.color))s.background=b.color;
  if(type==='gradient'){var g=gradCSS(b.grad);if(g){s.background=g;if(b.animated){m.classList.add('mi-gradanim');s.backgroundSize='300% 300%';s.setProperty('--mi-gs',clamp(num(b.speed,14),3,60)+'s')}}}
  if(type==='image'&&b.image){s.backgroundImage='url("'+safeUrl(b.image).replace(/"/g,'%22')+'")';s.backgroundSize=b.size||'cover';s.backgroundPosition=num(b.posX,50)+'% '+num(b.posY,50)+'%';s.backgroundRepeat=b.size==='auto'?'repeat':'no-repeat';if(b.fixed&&!REDUCED())s.backgroundAttachment='fixed'}
  if(type==='video'&&b.video){var v=h('video',{muted:true,loop:true,playsinline:true,preload:'metadata',poster:b.poster?safeUrl(b.poster):null,src:safeUrl(b.video)});v.muted=true;v.style.objectPosition=num(b.posX,50)+'% '+num(b.posY,50)+'%';
    if(!REDUCED()){v.autoplay=true;v.addEventListener('canplay',function(){v.play().catch(function(){})},{once:true})}m.append(v)}
  var f=[];if(num(b.blur,0)>0)f.push('blur('+clamp(num(b.blur,0),0,40)+'px)');if(b.brightness!=null&&b.brightness!==''&&num(b.brightness,100)!==100)f.push('brightness('+clamp(num(b.brightness,100),10,200)+'%)');if(b.grayscale)f.push('grayscale(1)');
  if(f.length){s.filter=f.join(' ');if(num(b.blur,0)>0)s.inset='-'+Math.ceil(num(b.blur,0)*2)+'px';}
  wrap.append(m);
  if(hasOv){var o=h('div',{class:'mi-ov'});var og=b.overlayGrad&&gradCSS(b.overlayGrad);o.style.background=og||(isColor(b.overlayColor)?b.overlayColor:'#021220');o.style.opacity=og?1:clamp(num(b.overlayOpacity,0),0,100)/100;wrap.append(o)}
  return wrap;
}

/* ---------- animation ---------- */
var ANIMS={
  none:{label:'None',spec:{effect:'none'}},
  fade:{label:'Fade in',spec:{effect:'fade',duration:800}},
  'fade-up':{label:'Fade up',spec:{effect:'up',duration:700,distance:24}},
  'fade-down':{label:'Fade down',spec:{effect:'down',duration:700,distance:24}},
  'slide-left':{label:'Slide in from right',spec:{effect:'left',duration:750,distance:70}},
  'slide-right':{label:'Slide in from left',spec:{effect:'right',duration:750,distance:70}},
  'blur-in':{label:'Blur reveal',spec:{effect:'blur',duration:900,blur:16}},
  'scale-in':{label:'Scale in',spec:{effect:'scale',duration:700}},
  'zoom-out':{label:'Zoom out',spec:{effect:'zoomout',duration:900}},
  'rotate-in':{label:'Tilt in',spec:{effect:'rotate',duration:800}},
  'flip-in':{label:'Flip in',spec:{effect:'flip',duration:800}},
  cascade:{label:'Cascade (staggered)',spec:{effect:'up',duration:650,distance:22,stagger:90}},
  'cascade-blur':{label:'Blur cascade',spec:{effect:'blur',duration:800,blur:12,stagger:110}},
  gentle:{label:'Gentle & slow',spec:{effect:'up',duration:1300,distance:14,ease:'smooth'}},
  snappy:{label:'Snappy',spec:{effect:'scale',duration:380,ease:'spring'}}
};
var EASE={smooth:'cubic-bezier(.2,.7,.2,1)',ease:'ease',inout:'ease-in-out',out:'ease-out',spring:'cubic-bezier(.34,1.56,.64,1)',linear:'linear'};
var HOVERS=['none','lift','glow','scale','tilt','shine','border','float'];
var EFFECTS=['none','fade','up','down','left','right','blur','scale','zoomout','rotate','flip'];
function REDUCED(){
  var p=(C&&C.animations&&C.animations.reduced)||'respect';
  if(EDIT&&!W.__miReplay)return true;
  if(p==='never')return false;if(p==='always')return true;
  return W.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
}
function findPreset(id,c){
  if(ANIMS[id])return ANIMS[id].spec;
  var l=(c&&c.animations&&c.animations.custom)||[];for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i].spec;return null;
}
function resolveAnim(spec,c){
  if(!spec)return null;var base=spec.preset?(findPreset(spec.preset,c)||{}):{};var o=mix(base,spec);delete o.preset;
  var has=(o.effect&&o.effect!=='none')||(o.hover&&o.hover!=='none')||(o.loop&&o.loop!=='none');
  return has?o:null;
}
var IO=null,ARMED=[];
function io(){
  if(IO||!('IntersectionObserver' in W))return IO;
  IO=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var t=e.target;if(t._miOnce!==false)IO.unobserve(t);fire(t)}else if(e.target._miOnce===false){reset(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  return IO;
}
function kids(t){return t._miGroup?Array.prototype.slice.call(t.children).filter(function(k){return!k.classList.contains('mi-bg')}):[t]}
function fire(t){
  var s=t._miSpec;if(!s)return;
  kids(t).forEach(function(e,i){
    e.style.setProperty('--mi-dl',(num(s.delay,0)+(t._miGroup?i*num(s.stagger,80):0))+'ms');
    e.classList.remove('mi-pre');e.classList.remove('mi-go');void e.offsetWidth;e.classList.add('mi-go');
    var done=function(ev){if(ev.target!==e)return;e.classList.remove('mi-go');e.removeEventListener('animationend',done)};e.addEventListener('animationend',done);
  });
}
function reset(t){kids(t).forEach(function(e){e.classList.remove('mi-go');e.classList.add('mi-pre')})}
function armPart(t,spec,group){
  if(!t||!spec)return;
  var els=group?kids({_miGroup:true,children:t.children}):[t];
  els.forEach(function(e){
    if(spec.hover&&spec.hover!=='none')e.dataset.miH=spec.hover;
    if(spec.loop&&spec.loop!=='none')e.dataset.miL=spec.loop;
  });
  if(!spec.effect||spec.effect==='none')return;
  if(REDUCED())return;
  t._miSpec=spec;t._miGroup=!!group;t._miOnce=spec.once!==false;
  els.forEach(function(e){
    e.dataset.miA=spec.effect;
    e.style.setProperty('--mi-d',clamp(num(spec.duration,700),100,4000)+'ms');
    e.style.setProperty('--mi-e',EASE[spec.ease]||EASE.smooth);
    e.style.setProperty('--mi-dist',clamp(num(spec.distance,24),0,300)+'px');
    e.style.setProperty('--mi-blur',clamp(num(spec.blur,14),0,40)+'px');
    e.classList.remove('reveal');e.classList.add('mi-pre');
  });
  ARMED.push(t);
  if(spec.trigger==='load'||!io()){setTimeout(function(){fire(t)},60)}else io().observe(t);
}
function replayAll(){
  W.__miReplay=true;ARMED.length=0;if(IO){IO.disconnect();IO=null}
  if(C)render(C);W.__miReplay=false;
}

/* ---------- built-in homepage sections ---------- */
var BUILTIN={
  hero:{sel:'main > section.hero',el:{tag:'.hero-copy .tag',title:'.hero-copy h1',text:'.hero-copy > p',buttons:'.hero-actions',server:'.server-panel'},
        anim:{eyebrow:'.hero-copy .tag',heading:'.hero-copy h1',text:'.hero-copy > p',buttons:'.hero-actions',media:'.server-panel'}},
  videos:{sel:'main > #videos',el:{eyebrow:'.eyebrow',title:'h2',stage:'.vstage',rail:'.vrail'},anim:{heading:'.section-head',media:'.vrail'}},
  event:{sel:'main > #nextEvent',el:{info:'.ne-info',clock:'.ne-clock',button:'.ne-actions'},anim:{items:'.ne-info'}},
  join:{sel:'main > #join',el:{title:'h2',text:'.join-copy > p',list:'.join-list'},anim:{heading:'.join-copy',items:'.join-list'}},
  creators:{sel:'main > #creators',el:{eyebrow:'.eyebrow',title:'h2',grid:'.creator-grid'},anim:{heading:'.section-head',items:'.creator-grid'}},
  socials:{sel:'main > #socials',el:{title:'h2',text:'.section-head p',grid:'#socialList'},anim:{heading:'.section-head',items:'#socialList'}},
  status:{sel:'main > #status',el:{eyebrow:'.eyebrow',title:'h2',button:'.section-head .button',grid:'.status-grid'},anim:{heading:'.section-head',items:'.status-grid'}},
  info:{sel:'main > #info',el:{disclaimer:'#disclaimerCard',eula:'.info-card:not(#disclaimerCard)'},anim:{items:'.legal-grid'}}
};
var DEFAULT_HOME=['hero','event','videos','join','creators','socials','status','info'];

/* ---------- section chrome: spacing, background, visibility, animation, scroll fx ---------- */
var FX=[];
function chrome(node,sec,custom,c){
  var s=sec.style||{};
  node.dataset.miSec=sec.id;node.classList.add('mi-sec');
  ['mi-hide-d','mi-hide-t','mi-hide-m','mi-ghost','mi-boxed','mi-hasbg'].forEach(function(k){node.classList.remove(k)});
  node.style.paddingTop=node.style.paddingBottom=node.style.minHeight=node.style.color='';
  Array.prototype.forEach.call(node.querySelectorAll(':scope > .mi-bg'),function(x){x.remove()});
  Array.prototype.forEach.call(node.querySelectorAll('.mi-elhide,.mi-elghost'),function(x){x.classList.remove('mi-elhide','mi-elghost')});
  var px=function(v){return v===undefined||v===null||v===''?null:Number(v)+'px'};
  if(px(s.padTop))node.style.paddingTop=px(s.padTop);if(px(s.padBottom))node.style.paddingBottom=px(s.padBottom);
  if(px(s.minHeight)&&Number(s.minHeight)>0)node.style.minHeight=px(s.minHeight);
  if(isColor(s.textColor))node.style.color=s.textColor;
  if(custom){node.dataset.align=s.align||'';node.dataset.width=s.width||''}
  var hide=sec.hideOn||{};if(hide.desktop)node.classList.add('mi-hide-d');if(hide.tablet)node.classList.add('mi-hide-t');if(hide.mobile)node.classList.add('mi-hide-m');
  var st=stateOf({status:sec.visible===false?'draft':'published',publishAt:sec.publishAt,unpublishAt:sec.unpublishAt});
  node.dataset.miState=st;
  if(st!=='live'&&!(DRAFTS&&(st==='draft'||st==='scheduled')))node.classList.add(EDIT?'mi-ghost':'mi-gone');else node.classList.remove('mi-gone');
  if(s.boxed){node.classList.add('mi-boxed');node.style.setProperty('--mi-br',num(s.radius,20)+'px')}
  var bg=makeBg(s.bg),bgm=null;
  if(bg){node.classList.add('mi-hasbg');node.prepend(bg);bgm=bg.querySelector('.mi-bg-m')}
  // hidden elements
  var map=custom?null:(BUILTIN[sec.ref]||{}).el;
  (sec.hide||[]).forEach(function(n){
    var els=custom?node.querySelectorAll('[data-mi-el="'+n+'"]'):(map&&map[n]?node.querySelectorAll(map[n]):[]);
    Array.prototype.forEach.call(els,function(e){e.classList.add(EDIT?'mi-elghost':'mi-elhide')});
  });
  // animation per part
  var an=sec.anim||{};
  Object.keys(an).forEach(function(part){
    var spec=resolveAnim(an[part],c);if(!spec)return;
    var group=part==='items';
    var targets;
    if(part==='section')targets=[node];
    else if(custom)targets=Array.prototype.slice.call(node.querySelectorAll('[data-mi-part="'+part+'"]'));
    else{var sel=(BUILTIN[sec.ref]||{}).anim;targets=sel&&sel[part]?Array.prototype.slice.call(node.querySelectorAll(sel[part])):[]}
    targets.forEach(function(t){armPart(t,spec,group&&part!=='section')});
  });
  // scroll effects
  var sc=sec.scroll||{};
  if(!REDUCED()&&(num(sc.parallax,0)>0||sc.fade||sc.zoom)){
    FX.push({node:node,bgm:bgm,par:num(sc.parallax,0)/100,fade:!!sc.fade,zoom:!!sc.zoom});
    if(bgm&&num(sc.parallax,0)>0)bgm.classList.add('mi-par');
  }
}
var raf=0;
function scrollFx(){
  raf=0;var vh=W.innerHeight;
  FX.forEach(function(f){
    if(!f.node.isConnected)return;var r=f.node.getBoundingClientRect();if(r.bottom<-300||r.top>vh+300)return;
    var p=clamp((vh-r.top)/(vh+r.height),0,1);
    if(f.bgm){var t='';if(f.par)t+='translate3d(0,'+((p-.5)*-f.par*220).toFixed(1)+'px,0) scale('+(1+f.par*.35).toFixed(3)+')';if(f.zoom)t+=' scale('+(1+p*.18).toFixed(3)+')';f.bgm.style.transform=t}
    if(f.fade){var o=clamp(r.bottom/(Math.min(r.height,vh)*.85),0,1);Array.prototype.forEach.call(f.node.children,function(k){if(!k.classList.contains('mi-bg')){k.style.opacity=o.toFixed(3);k.style.transform='translate3d(0,'+((1-o)*-24).toFixed(1)+'px,0)'}})}
  });
}
function onScroll(){if(!raf)raf=requestAnimationFrame(scrollFx)}
W.addEventListener('scroll',onScroll,{passive:true});W.addEventListener('resize',onScroll);

/* ---------- animated text ---------- */
function fillTitle(el,text,fx){
  text=String(text||'');
  var m=text.match(/\{([^{}|]+(?:\|[^{}|]+)+)\}/);
  if(m&&!EDIT){
    var words=m[1].split('|'),i=text.indexOf(m[0]);
    var sp=h('span',{class:'mi-rot'});
    words.forEach(function(w,k){sp.append(h('span',{class:k?'':'on',text:w}))});
    el.append(text.slice(0,i),sp,text.slice(i+m[0].length));
    if(!REDUCED()){var k=0,spans=sp.children;sp.style.minWidth='0';setInterval(function(){spans[k].classList.remove('on');k=(k+1)%spans.length;spans[k].classList.add('on')},2200)}
    else Array.prototype.forEach.call(sp.children,function(s,k){s.style.display=k?'none':'inline'});
    return;
  }
  text=text.replace(/\{([^{}|]+(?:\|[^{}|]+)+)\}/,function(a,b){return b.split('|')[0]});
  el.textContent=text;textFx(el,fx);
}
function textFx(el,fx){
  if(!fx||fx==='none'||EDIT)return;
  if(fx==='gradient'||fx==='shimmer'){el.classList.add(fx==='gradient'?'mi-fx-grad':'mi-fx-shim');return}
  if(REDUCED())return;
  var raw=el.textContent;
  if(fx==='split'||fx==='blur'){
    el.textContent='';el.setAttribute('aria-label',raw);var d=0;
    raw.split(/(\s+)/).forEach(function(w){
      if(/^\s+$/.test(w)){el.append(' ');return}
      var wrap=h('span',{class:'mi-w','aria-hidden':'true'});
      (fx==='split'?w.split(''):[w]).forEach(function(ch){var s=h('span',{class:'mi-ch mi-ch-'+fx,text:ch});s.style.animationDelay=(d*(fx==='split'?28:90))+'ms';d++;wrap.append(s)});
      el.append(wrap);
    });return;
  }
  if(fx==='typewriter'){
    el.textContent='';el.setAttribute('aria-label',raw);var t=h('span',{'aria-hidden':'true'}),cur=h('span',{class:'mi-caret','aria-hidden':'true'});el.append(t,cur);
    var i=0,start=function(){var iv=setInterval(function(){t.textContent=raw.slice(0,++i);if(i>=raw.length){clearInterval(iv);setTimeout(function(){cur.remove()},1800)}},48)};
    if('IntersectionObserver' in W){var o=new IntersectionObserver(function(es){if(es[0].isIntersecting){o.disconnect();start()}});o.observe(el)}else start();
  }
}

/* ---------- component library ---------- */
var BTN={primary:'primary',secondary:'secondary',solid:'mi-b-solid',gradient:'mi-b-grad',glass:'mi-b-glass',ghost:'mi-b-ghost'};
function btns(list,ctx,key){
  key=key||'buttons';var l=(list||[]).filter(function(b){return b&&b.label&&!b.hide});if(!l.length)return null;
  var w=h('div',{class:'mi-btns','data-mi-el':'buttons','data-mi-part':'buttons'});
  l.forEach(function(b){var i=list.indexOf(b);var a=h('a',{class:'button '+(BTN[b.style]||'primary'),href:safeUrl(b.url),text:b.label});
    if(b.newTab||/^https?:/i.test(b.url||'')&&b.newTab!==false){a.target='_blank';a.rel='noopener'}
    if(EDIT&&ctx.path)a.setAttribute('data-ep',ctx.path+'.props.'+key+'.'+i+'.label');w.append(a)});
  return w;
}
function head(p,ctx){
  if(!(p.eyebrow||p.title||p.subtitle))return null;
  var w=h('div',{class:'mi-head','data-mi-part':'heading'});
  if(p.eyebrow)w.append(h('span',mix({class:'mi-eyebrow','data-mi-el':'eyebrow',text:p.eyebrow},ep(ctx,'eyebrow'))));
  if(p.title){var t=h('h2',mix({'data-mi-el':'title'},ep(ctx,'title')));fillTitle(t,p.title,p.titleFx);w.append(t)}
  if(p.subtitle)w.append(h('p',mix({class:'mi-sub','data-mi-el':'subtitle',text:p.subtitle},ep(ctx,'subtitle'))));
  return w;
}
var items=function(p){return(p.items||[]).map(function(it,i){return{it:it,i:i}}).filter(function(x){return x.it&&!x.it.hide})};
function cols(p,d){return'--mi-cols:'+clamp(num(p.cols,d||3),1,6)}
function ytThumb(id){return'https://i.ytimg.com/vi/'+encodeURIComponent(id)+'/hqdefault.jpg'}
function ytLite(id,title){
  var b=h('button',{type:'button',class:'mi-yt','aria-label':'Play video'+(title?': '+title:'')},h('img',{src:ytThumb(id),alt:'',loading:'lazy'}),h('span',{class:'mi-play',html:'<svg viewBox="0 0 24 24"><path d="M8.5 6.2v11.6c0 .8.9 1.3 1.6.9l9.1-5.8c.6-.4.6-1.3 0-1.7L10.1 5.3c-.7-.4-1.6.1-1.6.9z" fill="currentColor"/></svg>'}));
  b.addEventListener('click',function(){var f=h('iframe',{src:'https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0',allow:'autoplay; encrypted-media; picture-in-picture',allowfullscreen:true,title:title||'Video',loading:'lazy'});b.replaceWith(f)});
  return b;
}
function carousel(track){
  var w=h('div',{class:'mi-car'}),prev=h('button',{type:'button',class:'mi-cb prev','aria-label':'Previous',text:'‹'}),next=h('button',{type:'button',class:'mi-cb next','aria-label':'Next',text:'›'});
  var by=function(d){var k=track.firstElementChild;track.scrollBy({left:d*((k?k.getBoundingClientRect().width:300)+16),behavior:REDUCED()?'auto':'smooth'})};
  prev.onclick=function(){by(-1)};next.onclick=function(){by(1)};w.append(track,prev,next);w._by=by;return w;
}
function lightbox(list,start){
  var i=start,ov=h('div',{class:'mi-lb',role:'dialog','aria-modal':'true','aria-label':'Image viewer'});
  var img=h('img',{alt:''}),cap=h('p',{class:'mi-lbc'}),x=h('button',{type:'button',class:'mi-lbx','aria-label':'Close',text:'✕'}),pv=h('button',{type:'button',class:'mi-lbn prev','aria-label':'Previous',text:'‹'}),nx=h('button',{type:'button',class:'mi-lbn next','aria-label':'Next',text:'›'});
  var show=function(){var it=list[i];img.src=safeUrl(it.src);img.alt=it.alt||'';cap.textContent=it.caption||''};
  var close=function(){ov.remove();D.removeEventListener('keydown',key);D.body.style.overflow=''};
  var go=function(d){i=(i+d+list.length)%list.length;show()};
  var key=function(e){if(e.key==='Escape')close();if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)};
  x.onclick=close;pv.onclick=function(){go(-1)};nx.onclick=function(){go(1)};ov.addEventListener('click',function(e){if(e.target===ov)close()});
  ov.append(img,cap,x);if(list.length>1)ov.append(pv,nx);D.body.append(ov);D.body.style.overflow='hidden';D.addEventListener('keydown',key);show();x.focus();
}
var COMP={};
function def(type,render){COMP[type]={render:render}}

def('hero',function(p,ctx){
  var layout=p.layout||'center';
  var copy=h('div',{class:'mi-hero-copy'});
  if(p.eyebrow)copy.append(h('span',mix({class:'mi-eyebrow','data-mi-el':'eyebrow','data-mi-part':'eyebrow',text:p.eyebrow},ep(ctx,'eyebrow'))));
  if(p.title){var t=h('h1',mix({'data-mi-el':'title','data-mi-part':'heading'},ep(ctx,'title')));fillTitle(t,p.title,p.titleFx);copy.append(t)}
  if(p.text)copy.append(h('p',mix({class:'mi-lead','data-mi-el':'text','data-mi-part':'text',text:p.text},ep(ctx,'text'))));
  var b=btns(p.buttons,ctx);if(b)copy.append(b);
  var w=h('div',{class:'mi-hero mi-hero-'+layout});w.append(copy);
  if(p.image&&layout==='split')w.append(h('div',{class:'mi-hero-media','data-mi-el':'media','data-mi-part':'media'},h('img',{src:safeUrl(p.image),alt:p.imageAlt||'',loading:'eager'})));
  return w;
});
def('text',function(p,ctx){
  var w=h('div',{class:'mi-text'});add(w,head(p,ctx));
  var b=h('div',{class:'mi-prose'+(p.columns==2?' two':''),'data-mi-el':'text','data-mi-part':'text',html:md(p.body)});w.append(b);return w;
});
def('split',function(p,ctx){
  var w=h('div',{class:'mi-split'+(p.imageSide==='left'?' flip':'')});
  var c=h('div',{class:'mi-split-c'});add(c,head(p,ctx));c.append(h('div',{class:'mi-prose','data-mi-el':'text','data-mi-part':'text',html:md(p.body)}));add(c,btns(p.buttons,ctx));
  w.append(c);
  if(p.image)w.append(h('div',{class:'mi-split-m','data-mi-el':'media','data-mi-part':'media'},h('img',{src:safeUrl(p.image),alt:p.imageAlt||'',loading:'lazy'})));
  return w;
});
def('cards',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var g=h('div',{class:'mi-grid mi-cardgrid','data-mi-el':'items','data-mi-part':'items',style:cols(p,3)});
  items(p).forEach(function(x){var it=x.it,tag=it.url?'a':'div',k='items.'+x.i;
    var c=h(tag,{class:'mi-card',href:it.url?safeUrl(it.url):null});
    if(it.image)c.append(h('img',{class:'mi-card-img',src:safeUrl(it.image),alt:'',loading:'lazy'}));
    if(it.icon)c.append(h('span',{class:'mi-ico',text:it.icon}));
    if(it.title)c.append(h('h3',mix({text:it.title},ep(ctx,k+'.title'))));
    if(it.text)c.append(h('p',mix({text:it.text},ep(ctx,k+'.text'))));
    if(it.url&&it.linkLabel)c.append(h('span',{class:'mi-more',text:it.linkLabel}));
    g.append(c)});
  w.append(g);return w;
});
def('gallery',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));var list=items(p).map(function(x){return x.it}).filter(function(i){return i.src});
  var layout=p.layout||'grid',tr=h('div',{class:'mi-gal mi-gal-'+layout,'data-mi-el':'items','data-mi-part':'items',style:cols(p,3)+(p.ratio&&p.ratio!=='auto'?';--mi-ratio:'+p.ratio.replace(':','/'):'')});
  list.forEach(function(it,i){
    var f=h('figure',{class:'mi-fig'});var im=h('img',{src:safeUrl(it.src),alt:it.alt||'',loading:'lazy'});
    var open=p.lightbox!==false?h('button',{type:'button',class:'mi-figb','aria-label':'Open image'+(it.caption?': '+it.caption:'')},im):im;
    if(p.lightbox!==false)open.addEventListener('click',function(){lightbox(list,i)});
    f.append(open);if(it.caption)f.append(h('figcaption',{text:it.caption}));tr.append(f)});
  w.append(layout==='carousel'?carousel(tr):tr);return w;
});
def('timeline',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var l=h('ol',{class:'mi-tl mi-tl-'+(p.layout||'vertical'),'data-mi-el':'items','data-mi-part':'items'});
  items(p).forEach(function(x){var it=x.it,k='items.'+x.i;l.append(h('li',{class:'mi-tli'},h('span',{class:'mi-dot'}),h('div',{class:'mi-tlc'},it.date?h('time',mix({text:it.date},ep(ctx,k+'.date'))):null,it.title?h('h3',mix({text:it.title},ep(ctx,k+'.title'))):null,it.text?h('p',mix({text:it.text},ep(ctx,k+'.text'))):null)))});
  w.append(l);return w;
});
def('stats',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var g=h('div',{class:'mi-grid mi-stats','data-mi-el':'items','data-mi-part':'items',style:cols(p,4)});
  items(p).forEach(function(x){var it=x.it,k='items.'+x.i,n=Number(String(it.value).replace(/,/g,''));
    var v=h('b',mix({class:'mi-num'},ep(ctx,k+'.value')));
    var fin=isFinite(n)&&String(it.value).trim()!==''?n:null,dec=clamp(num(it.decimals,0),0,3);
    var fmt=function(z){return(it.prefix||'')+z.toLocaleString(undefined,{minimumFractionDigits:dec,maximumFractionDigits:dec})+(it.suffix||'')};
    v.textContent=fin==null?(it.prefix||'')+it.value+(it.suffix||''):fmt(fin);
    if(fin!=null&&!REDUCED()&&!EDIT&&'IntersectionObserver' in W){v.textContent=fmt(0);var o=new IntersectionObserver(function(es){if(!es[0].isIntersecting)return;o.disconnect();var t0=performance.now(),d=clamp(num(p.duration,1600),300,6000);(function f(t){var q=clamp((t-t0)/d,0,1);v.textContent=fmt(fin*(1-Math.pow(1-q,3)));if(q<1)requestAnimationFrame(f)})(t0)},{threshold:.4});o.observe(v)}
    g.append(h('div',{class:'mi-stat'},v,h('span',mix({text:it.label||''},ep(ctx,k+'.label')))))});
  w.append(g);return w;
});
def('faq',function(p,ctx){
  var w=h('div',{class:'mi-block mi-narrow'});add(w,head(p,ctx));
  var l=h('div',{class:'mi-faq','data-mi-el':'items','data-mi-part':'items'});
  items(p).forEach(function(x,n){var it=x.it,k='items.'+x.i;
    var d=h('details',{class:'mi-qa',open:p.firstOpen&&n===0?true:null},h('summary',mix({text:it.q||''},ep(ctx,k+'.q'))),h('div',{class:'mi-prose',html:md(it.a)}));
    if(p.single!==false)d.addEventListener('toggle',function(){if(d.open)Array.prototype.forEach.call(l.querySelectorAll('details'),function(o){if(o!==d)o.open=false})});
    l.append(d)});
  w.append(l);return w;
});
def('testimonials',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var mk=function(x){var it=x.it,k='items.'+x.i;return h('figure',{class:'mi-quote'},h('blockquote',mix({text:it.quote||''},ep(ctx,k+'.quote'))),h('figcaption',{},it.avatar?h('img',{src:safeUrl(it.avatar),alt:'',loading:'lazy'}):null,h('span',{},h('b',mix({text:it.name||''},ep(ctx,k+'.name'))),it.role?h('small',{text:it.role}):null)))};
  var tr=h('div',{class:'mi-'+(p.layout==='carousel'?'qtrack':'grid mi-quotes'),'data-mi-el':'items','data-mi-part':'items',style:cols(p,3)});
  items(p).forEach(function(x){tr.append(mk(x))});
  if(p.layout==='carousel'){var c=carousel(tr);w.append(c);if(p.autoplay&&!REDUCED()&&!EDIT){setInterval(function(){if(!D.hidden&&c.isConnected){var m=tr.scrollLeft+tr.clientWidth>=tr.scrollWidth-4;if(m)tr.scrollTo({left:0,behavior:'smooth'});else c._by(1)}},5000)}}else w.append(tr);
  return w;
});
function mcHead(m){return m.head||('https://mc-heads.net/avatar/'+encodeURIComponent(m.lookup||m.name)+'/256')}
def('team',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var list=p.source==='creators'?((C&&C.creators)||[]).filter(function(m){return m&&!m.hide}).map(function(m){return{name:m.name,role:m.role||'Minecraft creator',lookup:m.lookup,head:m.head,url:m.yt}}).map(function(it,i){return{it:it,i:-1-i}}):items(p);
  var g=h('div',{class:'mi-grid mi-team','data-mi-el':'items','data-mi-part':'items',style:cols(p,4)});
  list.forEach(function(x){var it=x.it,k='items.'+x.i;var src=it.image||(it.lookup?mcHead(it):null);
    var c=h(it.url?'a':'div',{class:'mi-card mi-member',href:it.url?safeUrl(it.url):null,target:it.url?'_blank':null,rel:it.url?'noopener':null});
    if(src)c.append(h('img',{class:'mi-avatar',src:safeUrl(src),alt:'',loading:'lazy',onerror:it.lookup?"this.onerror=null;this.src='https://minotar.net/avatar/"+encodeURIComponent(it.lookup)+"/256'":null}));
    c.append(h('h3',mix({text:it.name||''},x.i>=0?ep(ctx,k+'.name'):null)));if(it.role)c.append(h('small',{text:it.role}));g.append(c)});
  w.append(g);return w;
});
function closedRole(r){return r.open===false||(r.closesOn&&new Date(r.closesOn+'T23:59:59')<new Date(now()))}
def('recruit',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var list=p.source==='forms'?(((C&&C.forms&&C.forms.roles)||[]).map(function(r){return{title:r.name,text:r.introText||r.sub||'',url:'/forms/?role='+encodeURIComponent(r.name),status:closedRole(r)?'closed':'open'}}).map(function(it,i){return{it:it,i:-1-i}})):items(p);
  var g=h('div',{class:'mi-grid mi-recruit','data-mi-el':'items','data-mi-part':'items',style:cols(p,3)});
  list.forEach(function(x){var it=x.it,k='items.'+x.i,closed=it.status==='closed';
    var c=h('div',{class:'mi-card mi-role'+(closed?' closed':'')},h('span',{class:'mi-pill '+(closed?'bad':'ok'),text:closed?'Closed':(it.tag||'Open')}),h('h3',mix({text:it.title||''},x.i>=0?ep(ctx,k+'.title'):null)));
    if(it.text)c.append(h('p',{text:it.text}));
    if(!closed&&it.url)c.append(h('a',{class:'button primary',href:safeUrl(it.url),text:p.buttonLabel||'Apply now'}));g.append(c)});
  w.append(g);return w;
});
def('downloads',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var g=h('div',{class:'mi-dl','data-mi-el':'items','data-mi-part':'items'});
  items(p).forEach(function(x){var it=x.it,k='items.'+x.i,loc=/^(\/|assets\/|\.\.?\/)/.test(it.url||'');
    g.append(h('a',{class:'mi-card mi-dli',href:safeUrl(it.url),download:loc?'':null,target:loc?null:'_blank',rel:loc?null:'noopener'},h('span',{class:'mi-ico',html:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>'}),h('span',{class:'mi-dlt'},h('b',mix({text:it.label||'Download'},ep(ctx,k+'.label'))),it.desc?h('small',{text:it.desc}):null),it.meta?h('span',{class:'mi-pill',text:it.meta}):null))});
  w.append(g);return w;
});
def('videoshow',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var list=p.source==='manual'?items(p).map(function(x){return x.it}):((C&&C.videos)||[]).filter(function(v){return v&&!v.hide}).map(function(v){return typeof v==='string'?{id:v}:v});
  list=list.filter(function(v){return v.id});
  var n=clamp(num(p.count,6),1,24);
  if(p.mode==='featured'){var f=list[0];if(f)w.append(h('div',{class:'mi-vfeat','data-mi-el':'items','data-mi-part':'media'},ytLite(f.id,f.title)))}
  else{var g=h('div',{class:'mi-grid mi-vgrid','data-mi-el':'items','data-mi-part':'items',style:cols(p,3)});list.slice(0,n).forEach(function(v){g.append(h('div',{class:'mi-vitem'},ytLite(v.id,v.title),v.title?h('p',{text:v.title}):null))});w.append(g)}
  return w;
});
def('announce',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));
  var l=((C&&C.announcements&&C.announcements.items)||[]).filter(isLive);
  l.sort(function(a,b){return(b.pinned?1:0)-(a.pinned?1:0)||(Date.parse(b.date)||0)-(Date.parse(a.date)||0)});
  l=l.slice(0,clamp(num(p.count,3),1,20));
  var g=h('div',{class:'mi-ann mi-ann-'+(p.layout||'list'),'data-mi-el':'items','data-mi-part':'items'});
  if(!l.length)g.append(h('p',{class:'mi-empty',text:p.empty||'No announcements right now.'}));
  l.forEach(function(a){var c=h('article',{class:'mi-card mi-annc'+(a.pinned?' pinned':'')});
    if(a.image&&p.showImages!==false)c.append(h('img',{class:'mi-card-img',src:safeUrl(a.image),alt:'',loading:'lazy'}));
    var b=h('div',{class:'mi-annb'},h('div',{class:'mi-annm'},a.tag?h('span',{class:'mi-pill',text:a.tag}):null,a.pinned?h('span',{class:'mi-pill ok',text:'Pinned'}):null,a.date?h('time',{text:a.date}):null),h('h3',{text:a.title||''}),h('div',{class:'mi-prose',html:md(a.body)}));
    if(a.link)b.append(h('a',{class:'button secondary',href:safeUrl(a.link),text:a.linkLabel||'Read more ↗'}));c.append(b);g.append(c)});
  w.append(g);return w;
});
def('countdown',function(p,ctx){
  var w=h('div',{class:'mi-block mi-cd-wrap'});add(w,head(p,ctx));
  var t=Date.parse(p.target),box=h('div',{class:'mi-cd','data-mi-el':'items','data-mi-part':'items'}),L=p.labels||{};
  var names=[['d',L.d||'Days'],['h',L.h||'Hours'],['m',L.m||'Minutes'],['s',L.s||'Seconds']],cells={};
  names.forEach(function(n){var b=h('b',{text:'00'});cells[n[0]]=b;box.append(h('div',{class:'mi-cdc'},b,h('span',{text:n[1]})))});
  var done=h('p',{class:'mi-cd-done',text:p.expiredText||'It’s time!',hidden:true});
  var tick=function(){var d=t-now();if(isNaN(t)){return}
    if(d<=0){box.hidden=true;done.hidden=false;if(p.hideWhenDone&&!EDIT)w.closest('.mi-sec')&&(w.closest('.mi-sec').style.display='none');return false}
    var z=function(n){return String(n).padStart(2,'0')};cells.d.textContent=z(Math.floor(d/864e5));cells.h.textContent=z(Math.floor(d/36e5)%24);cells.m.textContent=z(Math.floor(d/6e4)%60);cells.s.textContent=z(Math.floor(d/1e3)%60);return true};
  if(tick()!==false&&!isNaN(t)){var iv=setInterval(function(){if(!w.isConnected||tick()===false)clearInterval(iv)},1000)}
  w.append(box,done);add(w,btns(p.buttons,ctx));return w;
});
def('map',function(p,ctx){
  var w=h('div',{class:'mi-block'});add(w,head(p,ctx));var ht=clamp(num(p.height,420),200,900);
  if(p.mode==='image'){
    var m=h('div',{class:'mi-imap','data-mi-el':'media','data-mi-part':'media',style:'--mi-mh:'+ht+'px'});
    if(p.image)m.append(h('img',{src:safeUrl(p.image),alt:p.imageAlt||'Map',loading:'lazy'}));
    var pop=h('div',{class:'mi-pop',hidden:true});m.append(pop);
    (p.pins||[]).forEach(function(pin){var b=h('button',{type:'button',class:'mi-pin',style:'left:'+clamp(num(pin.x,50),0,100)+'%;top:'+clamp(num(pin.y,50),0,100)+'%','aria-label':pin.title||'Pin'},h('span'));
      b.addEventListener('click',function(e){e.stopPropagation();pop.hidden=false;pop.textContent='';pop.append(h('b',{text:pin.title||''}),h('p',{text:pin.text||''}));pop.style.left=clamp(num(pin.x,50),8,92)+'%';pop.style.top=num(pin.y,50)+'%'});m.append(b)});
    m.addEventListener('click',function(){pop.hidden=true});w.append(m);
  }else{
    var lat=num(p.lat,51.5072),lon=num(p.lon,-.1276),z=clamp(num(p.zoom,12),2,18),dx=560/Math.pow(2,z),dy=dx*.45;
    var src='https://www.openstreetmap.org/export/embed.html?bbox='+[lon-dx,lat-dy,lon+dx,lat+dy].map(function(n){return n.toFixed(5)}).join('%2C')+'&layer=mapnik&marker='+lat+'%2C'+lon;
    w.append(h('div',{class:'mi-map','data-mi-el':'media','data-mi-part':'media',style:'--mi-mh:'+ht+'px'},h('iframe',{src:src,title:p.label||'Map',loading:'lazy',referrerpolicy:'no-referrer'})),
      h('p',{class:'mi-mapl'},p.label?h('span',{text:p.label+' · '}):null,h('a',{href:'https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map='+z+'/'+lat+'/'+lon,target:'_blank',rel:'noopener',text:'Open larger map ↗'})));
  }
  return w;
});
def('cta',function(p,ctx){
  var w=h('div',{class:'mi-cta mi-cta-'+(p.variant||'card')},h('div',{class:'mi-cta-c'}));var c=w.firstChild;
  if(p.title){var t=h('h2',mix({'data-mi-el':'title','data-mi-part':'heading'},ep(ctx,'title')));fillTitle(t,p.title,p.titleFx);c.append(t)}
  if(p.text)c.append(h('p',mix({'data-mi-el':'text','data-mi-part':'text',text:p.text},ep(ctx,'text'))));
  add(c,btns(p.buttons,ctx));return w;
});
def('spacer',function(p){return h('div',{class:'mi-spacer mi-div-'+(p.divider||'none'),style:'height:'+clamp(num(p.height,40),0,400)+'px'})});

function buildSection(sec,ctx,c){
  var T=COMP[sec.type];
  var s=h('section',{class:'mi-sec mi-custom mi-t-'+sec.type,id:(sec.style&&sec.style.anchor)||('s-'+sec.id)});
  var inner=h('div',{class:'mi-inner'});
  try{if(T)inner.append(T.render(sec.props||{},ctx,sec))}catch(e){if(W.console)console.error(e);inner.append(h('p',{text:'This section could not be displayed.'}))}
  s.append(inner);chrome(s,sec,true,c);return s;
}

/* ---------- design tokens → CSS ---------- */
var FONTS={'Inter':1,'Manrope':1,'Bricolage Grotesque':1,'Poppins':1,'Space Grotesk':1,'DM Sans':1,'Outfit':1,'Sora':1,'Plus Jakarta Sans':1,'Montserrat':1,'Raleway':1,'Nunito':1,'Playfair Display':1,'Cinzel':1,'Lora':1,'Merriweather':1,'JetBrains Mono':1,'Fraunces':1,'Syne':1,'Rubik':1};
var cleanFont=function(f){return String(f||'').replace(/[^A-Za-z0-9 \-]/g,'').trim().slice(0,40)};
var CARDS='.info-card,.creator-card,.server-panel,.status-grid>div,.update-card,.ev-card,.support-card,.contact-card,.system-row,.mi-card,.mi-stat,.mi-qa,.mi-quote';
var BTNS='.button,.topbar .discord,.ip-copy';
function fontLink(d){
  var t=(d&&d.type)||{},fs=[t.headFont,t.bodyFont].map(cleanFont).filter(function(f){return f&&f!=='System'}),seen={};
  fs=fs.filter(function(f){return seen[f]?0:(seen[f]=1)});
  return fs.length?'https://fonts.googleapis.com/css2?'+fs.map(function(f){return'family='+f.replace(/ /g,'+')+':wght@300;400;500;600;700;800'}).join('&')+'&display=swap':'';
}
function designCSS(d){
  if(!d)return'';var o=[],t=d.type||{},l=d.layout||{},b=d.btn||{},cd=d.card||{},nv=d.nav||{},ft=d.footer||{},fx=d.fx||{};
  var stack=function(f){f=cleanFont(f);return f==='System'?'system-ui,-apple-system,Segoe UI,Roboto,sans-serif':'"'+f+'",Inter,Arial,sans-serif'};
  if(t.bodyFont)o.push('body,button,input,textarea,select{font-family:'+stack(t.bodyFont)+'!important}');
  if(t.headFont)o.push('h1,h2,h3,h4,.brand b,.update-card h2,.info-card h2,.creator-info b,.mi-stat b{font-family:'+stack(t.headFont)+'!important}');
  var hs=[];if(t.headWeight)hs.push('font-weight:'+num(t.headWeight,500)+'!important');if(t.headCase==='uppercase')hs.push('text-transform:uppercase!important');if(t.headTrack!=null&&t.headTrack!=='')hs.push('letter-spacing:'+num(t.headTrack,0)/100+'em!important');if(t.headLine)hs.push('line-height:'+num(t.headLine,1.1)+'!important');if(isColor(t.headColor))hs.push('color:'+t.headColor+'!important');
  if(hs.length)o.push('h1,h2,h3,h4,.hero h1 span{'+hs.join(';')+'}');
  if(t.h1)o.push('h1,.hero h1{font-size:clamp('+Math.round(num(t.h1,64)*.62)+'px,8vw,'+num(t.h1,64)+'px)!important}');
  if(t.h2)o.push('h2,.section-head h2,.info-card h2{font-size:clamp('+Math.round(num(t.h2,38)*.65)+'px,5vw,'+num(t.h2,38)+'px)!important}');
  var bs=[];if(t.bodySize)bs.push('font-size:'+num(t.bodySize,16)+'px!important');if(t.bodyWeight)bs.push('font-weight:'+num(t.bodyWeight,400)+'!important');if(t.lineHeight)bs.push('line-height:'+num(t.lineHeight,1.6)+'!important');
  if(bs.length)o.push('main p,main li,.hero-copy>p,.mi-prose{'+bs.join(';')+'}');
  if(isColor(t.textColor))o.push('body,main p,main li{color:'+t.textColor+'}');
  if(isColor(t.mutedColor))o.push('.section-head>p,.info-card p,.mi-sub,.mi-card p,.update-card p,.ev-desc{color:'+t.mutedColor+'!important}');
  if(isColor(t.linkColor))o.push('main p a,.mi-prose a{color:'+t.linkColor+'}');
  if(l.maxW)o.push('main{width:min('+num(l.maxW,1160)+'px,90vw)!important}');
  if(l.spacing&&num(l.spacing,100)!==100){var k=num(l.spacing,100)/100;o.push('.section{padding-top:'+Math.round(70*k)+'px!important;padding-bottom:'+Math.round(95*k)+'px!important}.mi-custom{--mi-k:'+k+'}')}
  if(l.radius!=null&&l.radius!=='')o.push(':root{--mi-r:'+clamp(num(l.radius,10),0,48)+'px}'+CARDS+',.mi-bg-ph{border-radius:var(--mi-r)!important}');
  // buttons
  var bt=[],bd=num(b.radius,-1);
  if(bd>=0)bt.push('border-radius:'+bd+'px!important');if(b.upper)bt.push('text-transform:uppercase!important;letter-spacing:.08em!important');if(b.weight)bt.push('font-weight:'+num(b.weight,600)+'!important');
  if(b.size)bt.push('font-size:'+num(b.size,14)+'px!important');if(b.padX)bt.push('padding-left:'+num(b.padX,22)+'px!important;padding-right:'+num(b.padX,22)+'px!important');
  if(b.shadow)bt.push('box-shadow:0 10px 30px rgba(0,0,0,.28)!important');
  if(bt.length)o.push(BTNS+'{'+bt.join(';')+'}');
  var pb='.button.primary,.topbar .discord';
  if(b.style==='solid')o.push(pb+'{background:var(--cyan)!important;color:#032039!important;border-color:var(--cyan)!important}.button.primary:hover{filter:brightness(1.1)}');
  if(b.style==='outline')o.push(pb+'{background:transparent!important;border:2px solid var(--cyan)!important;color:var(--cyan)!important}.button.primary:hover{background:var(--cyan)!important;color:#032039!important}');
  if(b.style==='gradient')o.push(pb+'{background:linear-gradient(135deg,var(--cyan),var(--sand))!important;color:#031827!important;border-color:transparent!important}');
  if(b.style==='glass')o.push(pb+'{background:rgba(255,255,255,.09)!important;backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.28)!important;color:#fff!important}');
  if(isColor(b.color))o.push(pb+'{background:'+b.color+'!important;border-color:'+b.color+'!important}');
  if(isColor(b.textColor))o.push(pb+'{color:'+b.textColor+'!important}');
  if(b.hover&&b.hover!=='none')o.push('body{--mi-bh:1}.button:hover{'+({lift:'transform:translateY(-3px)',glow:'box-shadow:0 0 0 4px rgba(101,234,255,.16),0 12px 34px rgba(101,234,255,.35)!important',scale:'transform:scale(1.06)'}[b.hover]||'')+'}'+(b.hover==='shine'?'.button{position:relative;overflow:hidden}.button:before{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(-120%);transition:transform .6s}.button:hover:before{transform:translateX(120%)}':''));
  // cards
  var cs=[],base=cd.style;
  var bg=isColor(cd.bg)?cd.bg:null,op=cd.bgOpacity!=null&&cd.bgOpacity!==''?clamp(num(cd.bgOpacity,84),0,100)/100:null;
  if(base==='solid')cs.push('background:'+(bg?rgba(bg,op==null?1:op):'#0a2236')+'!important;backdrop-filter:none!important');
  else if(base==='outline')cs.push('background:transparent!important;border:1px solid var(--cyan)!important');
  else if(base==='elevated')cs.push('background:'+(bg?rgba(bg,op==null?1:op):'#0b2740')+'!important;box-shadow:0 24px 60px rgba(0,0,0,.45)!important;border-color:transparent!important');
  else if(base==='gradient')cs.push('background:linear-gradient(150deg,color-mix(in srgb,var(--cyan) 18%,transparent),rgba(var(--surface),.92))!important');
  else if(base==='frosted')cs.push('background:rgba(255,255,255,.07)!important;backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3)');
  else if(bg||op!=null)cs.push('background:'+(bg?rgba(bg,op==null?.84:op):'rgba(3,28,49,'+op+')')+'!important');
  if(cd.blur!=null&&cd.blur!==''&&base!=='solid')cs.push('backdrop-filter:blur('+clamp(num(cd.blur,0),0,40)+'px)!important;-webkit-backdrop-filter:blur('+clamp(num(cd.blur,0),0,40)+'px)!important');
  if(cd.borderW!=null&&cd.borderW!=='')cs.push('border-width:'+clamp(num(cd.borderW,1),0,6)+'px!important;border-style:solid!important');
  if(isColor(cd.borderColor)||cd.borderOpacity!=null&&cd.borderOpacity!==''){cs.push('border-color:'+rgba(isColor(cd.borderColor)&&cd.borderColor[0]==='#'?cd.borderColor:'#69e5ff',clamp(num(cd.borderOpacity,14),0,100)/100)+'!important')}
  var SH={none:'none',soft:'0 8px 24px rgba(0,0,0,.18)',medium:'0 18px 44px rgba(0,0,0,.32)',strong:'0 30px 80px rgba(0,0,0,.5)',glow:'0 0 0 1px rgba(101,234,255,.18),0 0 38px rgba(101,234,255,.22)'};
  if(cd.shadow&&SH[cd.shadow])cs.push('box-shadow:'+SH[cd.shadow]+'!important');
  if(cd.pad!=null&&cd.pad!=='')cs.push('padding:'+clamp(num(cd.pad,24),8,64)+'px!important');
  if(cs.length)o.push(CARDS+'{'+cs.join(';')+'}');
  if(cd.hover&&cd.hover!=='none')o.push(CARDS.split(',').map(function(s){return s+'{transition:transform .3s,box-shadow .3s,border-color .3s}'}).join('')+CARDS.split(',').map(function(s){return s+':hover'}).join(',')+'{'+({lift:'transform:translateY(-6px);box-shadow:0 24px 50px rgba(0,0,0,.35)!important',glow:'box-shadow:0 0 0 1px var(--cyan),0 0 34px rgba(101,234,255,.28)!important',tilt:'transform:perspective(900px) rotateX(2deg) rotateY(-3deg) translateY(-3px)',border:'border-color:var(--cyan)!important'}[cd.hover]||'')+'}');
  // nav
  var nt=[];
  if(nv.style==='solid')nt.push('background:'+(isColor(nv.bg)?nv.bg:'#021220')+'!important;backdrop-filter:none!important');
  else if(nv.style==='transparent')nt.push('background:transparent!important;border-bottom-color:transparent!important;backdrop-filter:none!important');
  else if(nv.style==='floating')nt.push('background:rgba(2,18,34,.72)!important;width:min(1180px,94vw);margin:14px auto 0;border-radius:99px;border:1px solid rgba(103,230,255,.2)!important;padding:0 28px!important');
  else if(isColor(nv.bg))nt.push('background:'+rgba(nv.bg,nv.bgOpacity!=null&&nv.bgOpacity!==''?clamp(num(nv.bgOpacity,72),0,100)/100:.72)+'!important');
  if(nv.blur!=null&&nv.blur!==''&&nv.style!=='solid'&&nv.style!=='transparent')nt.push('backdrop-filter:blur('+clamp(num(nv.blur,12),0,40)+'px)!important;-webkit-backdrop-filter:blur('+clamp(num(nv.blur,12),0,40)+'px)!important');
  if(nv.height)nt.push('height:'+clamp(num(nv.height,74),48,120)+'px!important');
  if(nv.sticky===false)nt.push('position:relative!important');
  if(nt.length)o.push('.topbar{'+nt.join(';')+'}');
  var ls=[];if(nv.weight)ls.push('font-weight:'+num(nv.weight,500)+'!important');if(nv.upper)ls.push('text-transform:uppercase!important;letter-spacing:.07em!important;font-size:12px!important');if(nv.size)ls.push('font-size:'+num(nv.size,14)+'px!important');
  if(ls.length)o.push('.topbar nav a{'+ls.join(';')+'}');
  if(nv.align==='center')o.push('.topbar nav{margin:0 auto!important}');if(nv.align==='right')o.push('.topbar nav{margin-left:auto!important}');
  // footer
  if(isColor(ft.bg))o.push('footer{background:'+rgba(ft.bg,ft.bgOpacity!=null&&ft.bgOpacity!==''?clamp(num(ft.bgOpacity,92),0,100)/100:.92)+'!important}');
  // global background
  var g=d.bg||{};
  if(g.type==='color'&&isColor(g.color))o.push('.gradient-bg{background:'+g.color+'!important}.gradient-bg:before{display:none}');
  if(g.type==='gradient'&&gradCSS(g.grad))o.push('.gradient-bg{background:'+gradCSS(g.grad)+'!important'+(g.animated?';background-size:300% 300%!important;animation:miGrad '+clamp(num(g.speed,16),3,60)+'s ease infinite':'')+'}.gradient-bg:before{'+(g.glow===false?'display:none':'opacity:.7')+'}');
  if(g.type==='image'&&g.image)o.push('.gradient-bg{background:url("'+safeUrl(g.image).replace(/"/g,'%22')+'") '+num(g.posX,50)+'% '+num(g.posY,50)+'%/'+(g.size||'cover')+' no-repeat!important}.gradient-bg:before{'+(g.glow?'':'display:none')+'}');
  if(g.type!=='none'&&g.overlayOpacity>0&&isColor(g.overlayColor))o.push('.gradient-bg>.mi-gov{position:absolute;inset:0;background:'+g.overlayColor+';opacity:'+clamp(num(g.overlayOpacity,0),0,100)/100+'}');
  if(g.grain===false)o.push('.gradient-bg:after{display:none}');
  if(g.glow===false&&g.type!=='gradient'&&g.type!=='image')o.push('.gradient-bg:before{display:none}');
  // effects
  if(fx.smooth===false)o.push('html{scroll-behavior:auto}');
  if(fx.transition==='fade')o.push('@view-transition{navigation:auto}@keyframes miVo{to{opacity:0}}@keyframes miVi{from{opacity:0}}::view-transition-old(root){animation:.28s ease both miVo}::view-transition-new(root){animation:.4s ease both miVi}');
  if(fx.transition==='slide')o.push('@view-transition{navigation:auto}@keyframes miVo{to{opacity:0;transform:translateY(-14px)}}@keyframes miVi{from{opacity:0;transform:translateY(18px)}}::view-transition-old(root){animation:.25s ease both miVo}::view-transition-new(root){animation:.4s cubic-bezier(.2,.7,.2,1) both miVi}');
  if(isColor(fx.selection))o.push('::selection{background:'+fx.selection+'}');
  return o.join('\n');
}
function applyDesign(c){
  var d=c.design,css=designCSS(d),href=fontLink(d);
  var st=D.getElementById('miDesign');if(!st){st=D.createElement('style');st.id='miDesign'}
  st.textContent=css;D.head.appendChild(st); // keep after theme style
  var lk=D.getElementById('miFonts');
  if(href){if(!lk){lk=D.createElement('link');lk.id='miFonts';lk.rel='stylesheet';D.head.appendChild(lk)}if(lk.getAttribute('href')!==href)lk.setAttribute('href',href)}else if(lk)lk.remove();
  D.body.classList.toggle('mi-motion-ok',(c.animations&&c.animations.reduced)==='never');
  var nv=(d&&d.nav)||{},cls=['mi-nav-'+(nv.hover||'default')];
  Array.prototype.slice.call(D.body.classList).forEach(function(k){if(/^mi-nav-/.test(k))D.body.classList.remove(k)});D.body.classList.add(cls[0]);
  // global background video / overlay
  var gb=D.querySelector('.gradient-bg');
  if(gb){Array.prototype.forEach.call(gb.querySelectorAll('.mi-gv,.mi-gov'),function(x){x.remove()});var g=(d&&d.bg)||{};
    if(g.type==='video'&&g.video){var v=h('video',{class:'mi-gv',muted:true,loop:true,playsinline:true,src:safeUrl(g.video),poster:g.poster?safeUrl(g.poster):null});v.muted=true;if(!REDUCED())v.autoplay=true;gb.prepend(v);if(!REDUCED())v.play&&v.play().catch(function(){})}
    if(g.type&&g.type!=='none'&&num(g.overlayOpacity,0)>0&&isColor(g.overlayColor))gb.append(h('div',{class:'mi-gov'}))}
  // scroll progress bar
  var pb=D.getElementById('miProg');
  if(d&&d.fx&&d.fx.progress){if(!pb){pb=h('div',{id:'miProg','aria-hidden':'true'});D.body.append(pb)}}else if(pb)pb.remove();
  if(!PREVIEW)try{localStorage.setItem('mirage-studio-css',JSON.stringify({css:css,href:href,cls:cls[0]}))}catch(e){}
}
W.addEventListener('scroll',function(){var pb=D.getElementById('miProg');if(pb){var m=D.documentElement.scrollHeight-W.innerHeight;pb.style.transform='scaleX('+(m>0?clamp(W.scrollY/m,0,1):0)+')'}},{passive:true});

/* ---------- navigation / footer / seo ---------- */
function pageUrl(p){return'/'+String(p.slug||'').replace(/^\/|\/$/g,'')+'/'}
function pageLive(p){return stateOf(p)==='live'||(DRAFTS&&(stateOf(p)==='draft'||stateOf(p)==='scheduled'))}
function applyNav(c){
  var n=c.navigation,bar=D.querySelector('.topbar');if(!n||!bar)return;
  var nav=bar.querySelector('nav');
  if(n.brand&&(n.brand.line1||n.brand.line2)){var sp=bar.querySelector('.brand span');if(sp){sp.textContent='';sp.append(h('b',{text:n.brand.line1||''}),h('small',{text:n.brand.line2||''}))}}
  var path=location.pathname.replace(/index\.html$/,'');
  var pages=c.pages||[];
  if(nav&&Array.isArray(n.items)){
    nav.textContent='';
    n.items.forEach(function(it){
      if(!it||it.visible===false||it.hide||!it.label)return;
      if(it.pageId){var pg=pages.filter(function(p){return p.id===it.pageId})[0];if(!pg||!pageLive(pg))return}
      var url=it.pageId?pageUrl(pages.filter(function(p){return p.id===it.pageId})[0]):it.url;
      var a=h('a',{href:safeUrl(url),text:it.label});if(it.newTab){a.target='_blank';a.rel='noopener'}
      var u=String(url||'');if((u==='/'&&path==='/')||(u!=='/'&&u!=='#'&&path.indexOf(u)===0)){a.className='active';a.setAttribute('aria-current','page')}
      nav.append(a)});
  }
  var cta=bar.querySelector('.discord');
  if(n.cta&&cta){if(n.cta.show===false)cta.style.display='none';else{cta.style.display='';if(n.cta.label)cta.textContent=n.cta.label;if(n.cta.url)cta.setAttribute('href',safeUrl(n.cta.url))}}
}
function applyFooter(c){
  var f=c.footer,ft=D.querySelector('footer');if(!f||!ft)return;
  var fa=ft.querySelector('.footer-actions');
  if(fa&&Array.isArray(f.links)&&f.links.length){fa.textContent='';f.links.forEach(function(l){if(!l||!l.label||l.hide)return;var a=h('a',{href:safeUrl(l.url),text:l.label});if(l.cookie)a.setAttribute('data-cookie-settings','');if(l.newTab){a.target='_blank';a.rel='noopener'}fa.append(a)})}
  var br=ft.querySelector('.footer-brand');
  if(br){var im=br.querySelector('img');if(f.showBrand===false)br.style.display='none';else br.style.display='';if(im&&f.logo)im.setAttribute('src',safeUrl(f.logo));
    var tg=br.querySelector('.mi-ftag');if(tg)tg.remove();if(f.tagline)br.append(h('p',{class:'mi-ftag',text:f.tagline}))}
  Array.prototype.forEach.call(ft.querySelectorAll('.mi-fcol'),function(x){x.remove()});
  (f.columns||[]).forEach(function(col){if(!col||col.hide)return;var d=h('div',{class:'mi-fcol'},h('b',{text:col.title||''}));(col.links||[]).forEach(function(l){if(l&&l.label)d.append(h('a',{href:safeUrl(l.url),text:l.label}))});var after=ft.querySelector('.official-emails')||ft.lastElementChild;after.before(d)});
  ft.dataset.align=f.align||'';
}
var SEOKEY={'/':'home','/info/':'info','/events/':'events','/forms/':'forms','/status/':'status','/updates/':'updates','/wiki/':'wiki','/support/':'support','/legal/':'legal'};
function setMeta(sel,attr,val){if(val==null||val==='')return;var m=D.head.querySelector(sel);if(!m){m=D.createElement('meta');var parts=sel.match(/\[(\w+:?\w*)="([^"]+)"\]/);if(parts)m.setAttribute(parts[1],parts[2]);D.head.append(m)}m.setAttribute(attr,val)}
function applySeo(c,page){
  var s=c.seo||{},key=page?null:SEOKEY[location.pathname.replace(/index\.html$/,'')];
  var o=page?mix(page.seo,{}):(s.pages&&s.pages[key])||{};if(!page&&!key&&!s.siteName)return;
  var tpl=s.titleTemplate||'%s',base=s.canonicalBase||location.origin;
  var title=o.title||(page&&page.title)||null;
  if(title){var full=title.indexOf('|')===-1&&tpl.indexOf('%s')>-1&&key!=='home'?tpl.replace('%s',title):title;D.title=full;setMeta('meta[property="og:title"]','content',o.ogTitle||full);setMeta('meta[name="twitter:title"]','content',o.ogTitle||full)}
  var desc=o.description||(page&&page.description)||(key==='home'?s.description:null);
  if(desc){setMeta('meta[name="description"]','content',desc);setMeta('meta[property="og:description"]','content',desc);setMeta('meta[name="twitter:description"]','content',desc)}
  var img=o.image||s.image;if(img){var u=/^https?:/.test(img)?img:base.replace(/\/$/,'')+'/'+img.replace(/^\//,'');setMeta('meta[property="og:image"]','content',u);setMeta('meta[name="twitter:image"]','content',u)}
  if(s.siteName)setMeta('meta[property="og:site_name"]','content',s.siteName);
  if(s.twitterCard)setMeta('meta[name="twitter:card"]','content',s.twitterCard);
  var robots=(o.noindex||(page&&stateOf(page)!=='live'))?'noindex, nofollow':null;if(robots)setMeta('meta[name="robots"]','content',robots);else if(page){var r=D.head.querySelector('meta[name="robots"]');if(r)r.remove()}
  if(o.canonical||page){var cl=D.head.querySelector('link[rel="canonical"]');if(!cl){cl=D.createElement('link');cl.rel='canonical';D.head.append(cl)}cl.href=o.canonical||(base.replace(/\/$/,'')+(page?pageUrl(page):location.pathname))}
  if(s.jsonLd&&s.jsonLd.name){var ld=D.head.querySelector('script[type="application/ld+json"]');if(ld)try{var j=JSON.parse(ld.textContent);j.name=s.jsonLd.name;if(s.jsonLd.logo)j.logo=s.jsonLd.logo;if(s.jsonLd.sameAs&&s.jsonLd.sameAs.length)j.sameAs=s.jsonLd.sameAs;ld.textContent=JSON.stringify(j)}catch(e){}}
}

/* ---------- collections on built-in pages ---------- */
function applyCollections(c){
  var ul=D.querySelector('.update-list');
  if(ul&&c.updates&&Array.isArray(c.updates.items)){
    ul.textContent='';
    c.updates.items.filter(isLive).forEach(function(u,i){var k='updates.items.'+c.updates.items.indexOf(u);
      var card=h('article',{class:'update-card'},h('time',{text:u.date||''}),h('h2',mix({text:u.title||''},EDIT?{'data-ep':k+'.title'}:null)));
      if(u.image)card.append(h('img',{class:'mi-card-img',src:safeUrl(u.image),alt:'',loading:'lazy'}));
      card.append(h('div',{class:'mi-prose',html:md(u.body)}));
      if(u.link)card.append(h('a',{class:'button secondary',href:safeUrl(u.link),text:u.linkLabel||'Read more ↗'}));
      ul.append(card)});
  }
}

/* ---------- page assembly ---------- */
function eachSection(list,pathBase,c,fn){(list||[]).forEach(function(s,i){fn(s,pathBase+'.'+i)})}
function renderHome(c){
  var main=D.querySelector('main');if(!main||!D.querySelector('main > section.hero'))return false;
  var list=(c.home&&c.home.sections)||null;if(!list)return true;
  Array.prototype.forEach.call(main.querySelectorAll(':scope > [data-mi-custom]'),function(x){x.remove()});
  var order=[],seen={};
  list.forEach(function(sec,i){
    var path='home.sections.'+i;
    if(sec.type==='builtin'){var b=BUILTIN[sec.ref],node=b&&main.querySelector(b.sel)||(b&&D.querySelector(b.sel));if(!node)return;seen[sec.ref]=1;chrome(node,sec,false,c);order.push(node)}
    else{var n=buildSection(sec,{path:path},c);n.dataset.miCustom='1';order.push(n)}
  });
  // built-ins the list doesn't mention stay hidden only if the list was deliberately saved without them
  Object.keys(BUILTIN).forEach(function(k){if(!seen[k]){var n=D.querySelector(BUILTIN[k].sel);if(n)n.classList.add('mi-gone')}});
  order.forEach(function(n){main.appendChild(n)});
  var legacy=main.querySelector('#info');
  return true;
}
function pageBg(c,bg){
  var old=D.getElementById('miPageBg');if(old)old.remove();
  var b=makeBg(bg);if(!b)return;b.id='miPageBg';b.classList.add('mi-pagebg');D.body.prepend(b);
}
function renderCustomPage(c,id){
  var pages=c.pages||[],idx=-1;pages.forEach(function(p,i){if(p.id===id)idx=i});
  var main=D.querySelector('main#miPage')||D.querySelector('main');if(!main)return;
  var p=pages[idx];main.textContent='';main.classList.add('mi-page');
  if(!p||!(pageLive(p))){
    main.append(h('section',{class:'mi-404'},h('h1',{text:p?'Coming soon':'Page not found'}),h('p',{text:p?'This page isn’t available yet.':'We couldn’t find that page.'}),h('a',{class:'button primary',href:'/',text:'Back to home'})));
    return;
  }
  var L=p.layout||{};
  main.dataset.width=L.width||'';
  D.body.classList.toggle('mi-nonav',L.showNav===false);D.body.classList.toggle('mi-nofoot',L.showFooter===false);
  pageBg(c,L.bg);
  (p.sections||[]).forEach(function(sec,i){main.append(buildSection(sec,{path:'pages.'+idx+'.sections.'+i},c))});
  applySeo(c,p);
}
function pageId(){
  var m=D.querySelector('main[data-mi-page]');return Q.get('page')||(m&&m.getAttribute('data-mi-page'))||null;
}
function render(c){
  C=c;FX.length=0;
  Array.prototype.forEach.call(D.querySelectorAll('.mi-pre,.mi-go'),function(e){e.classList.remove('mi-pre','mi-go')});
  var comp=Q.get('component');
  try{applyDesign(c)}catch(e){console.error(e)}
  try{applyNav(c)}catch(e){console.error(e)}
  try{applyFooter(c)}catch(e){console.error(e)}
  var pid=pageId(),isHome=false;
  try{
    if(comp&&COMP[comp]){var main=D.querySelector('main');main.textContent='';main.className='mi-page';main.append(buildSection({id:'demo',type:comp,props:(function(){try{return JSON.parse(localStorage.getItem('mirage-comp-demo'))||{}}catch(e){return{}}})()},{path:''},c));return}
    if(pid)renderCustomPage(c,pid);else{isHome=renderHome(c);var hm=c.home;if(isHome){pageBg(c,hm&&hm.bg);if(hm&&hm.seoApply!==false)applySeo(c,null)}else applySeo(c,null);}
  }catch(e){console.error(e)}
  try{applyCollections(c)}catch(e){console.error(e)}
  try{heroExtras(c)}catch(e){console.error(e)}
  try{applyTexts(c)}catch(e){}
  if(EDIT)editMode();
  onScroll();
}
function applyTexts(c){
  if(!EDIT&&!(W.__miLive))return;
  Array.prototype.forEach.call(D.querySelectorAll('[data-c]'),function(n){var v=get(c,n.dataset.c);if(typeof v==='string'&&v!==''&&n.textContent!==v&&!n._miEditing)n.textContent=v});
  if(typeof W.applyTheme==='function'&&typeof W.pickTheme==='function'){try{W.applyTheme(W.pickTheme(c.theme,c.themeSchedule));applyDesign(c)}catch(e){}}
}
/* built-in hero extras: second button, button link, animated title */
function heroExtras(c){
  var sec=((c.home&&c.home.sections)||[]).filter(function(s){return s.type==='builtin'&&s.ref==='hero'})[0];
  var hero=D.querySelector('main > section.hero');if(!hero||!sec)return;var p=sec.props||{};
  var act=hero.querySelector('.hero-actions'),b1=act&&act.querySelector('a.button.primary');
  Array.prototype.forEach.call(hero.querySelectorAll('.mi-extra'),function(x){x.remove()});
  if(b1){if(p.buttonUrl)b1.setAttribute('href',safeUrl(p.buttonUrl));if(p.buttonStyle&&BTN[p.buttonStyle]){b1.className='button '+BTN[p.buttonStyle]}
    if(p.button2Label){var b2=h('a',{class:'button mi-extra '+(BTN[p.button2Style]||'secondary'),href:safeUrl(p.button2Url||'#'),text:p.button2Label});act.append(b2)}}
  if(p.align)hero.dataset.align=p.align;else delete hero.dataset.align;
  var h1=hero.querySelector('h1');if(h1&&p.titleFx&&p.titleFx!=='none'&&!h1._miFx){h1._miFx=1;var sp=h1.querySelectorAll('[data-c]');Array.prototype.forEach.call(sp,function(s){if((p.titleFx==='gradient'||p.titleFx==='shimmer')&&s.getAttribute('data-c')==='hero.titleLine2')return;textFx(s,p.titleFx)})}
  if(h1&&(!p.titleFx||p.titleFx==='none')){h1.classList.remove('mi-fx-grad','mi-fx-shim')}
}

/* ---------- visual editor mode (inside the admin iframe) ---------- */
var SEL=null,editBooted=false;
function post(m){try{parent.postMessage(Object.assign({mi:'ve'},m),location.origin)}catch(e){}}
function editMode(){
  D.body.classList.add('mi-edit');
  if(!editBooted){editBooted=true;bootEdit()}
  var cur=D.querySelector('[data-mi-sec="'+SEL+'"]');Array.prototype.forEach.call(D.querySelectorAll('.mi-sel'),function(x){x.classList.remove('mi-sel')});if(cur)cur.classList.add('mi-sel');
  placeBars();
}
function secNodes(){return Array.prototype.slice.call(D.querySelectorAll('main [data-mi-sec]')).filter(function(n){return n.parentNode===D.querySelector('main')})}
function placeBars(){
  Array.prototype.forEach.call(D.querySelectorAll('.mi-tb,.mi-add'),function(x){x.remove()});
  var ns=secNodes();
  ns.forEach(function(n,i){
    var tb=h('div',{class:'mi-tb'},h('button',{type:'button',class:'mi-grip',title:'Drag to reorder','data-a':'drag',text:'⠿'}),h('span',{class:'mi-tn',text:n.dataset.miName||n.dataset.miSec}),
      h('button',{type:'button','data-a':'up',title:'Move up',text:'↑'}),h('button',{type:'button','data-a':'down',title:'Move down',text:'↓'}),h('button',{type:'button','data-a':'dup',title:'Duplicate',text:'⧉'}),h('button',{type:'button','data-a':'hide',title:'Hide / show',text:'◐'}),h('button',{type:'button','data-a':'del',title:'Delete',text:'✕'}));
    tb.dataset.id=n.dataset.miSec;n.append(tb);
    var ad=h('button',{type:'button',class:'mi-add','data-i':i,title:'Add a section here'},h('span',{text:'＋ Add section'}));ad.dataset.id=n.dataset.miSec;n.before(ad);
    if(i===ns.length-1){var ad2=h('button',{type:'button',class:'mi-add','data-i':i+1,title:'Add a section here'},h('span',{text:'＋ Add section'}));n.after(ad2)}
  });
}
function bootEdit(){
  D.addEventListener('click',function(e){
    var a=e.target.closest('.mi-tb button');
    if(a){e.preventDefault();e.stopPropagation();var id=a.parentNode.dataset.id;if(a.dataset.a!=='drag')post({type:'action',action:a.dataset.a,id:id});return}
    var ad=e.target.closest('.mi-add');if(ad){e.preventDefault();post({type:'addAt',index:Number(ad.dataset.i)});return}
    var s=e.target.closest('[data-mi-sec]');
    if(e.target.closest('a,button,summary')){e.preventDefault()}
    if(s){SEL=s.dataset.miSec;Array.prototype.forEach.call(D.querySelectorAll('.mi-sel'),function(x){x.classList.remove('mi-sel')});s.classList.add('mi-sel');post({type:'select',id:SEL})}
  },true);
  // inline text editing
  D.addEventListener('dblclick',function(e){
    var t=e.target.closest('[data-ep],[data-c]');if(!t||t.isContentEditable)return;
    var path=t.getAttribute('data-ep')||('hero.'+t.dataset.c.split('.').slice(1).join('.'));if(t.dataset.c)path=t.dataset.c;
    t.contentEditable='plaintext-only';if(t.contentEditable!=='plaintext-only')t.contentEditable='true';t._miEditing=true;t.classList.add('mi-editing');t.focus();
    var r=D.createRange();r.selectNodeContents(t);var sel=getSelection();sel.removeAllRanges();sel.addRange(r);
    var send=function(){post({type:'text',path:path,value:t.textContent.replace(/\u00a0/g,' ')})};
    var done=function(){t.removeEventListener('input',send);t.removeEventListener('blur',done);t.removeEventListener('keydown',key);t.contentEditable='false';t.classList.remove('mi-editing');t._miEditing=false;send();post({type:'textDone'})};
    var key=function(ev){if(ev.key==='Escape'||(ev.key==='Enter'&&!ev.shiftKey)){ev.preventDefault();t.blur()}};
    t.addEventListener('input',send);t.addEventListener('blur',done);t.addEventListener('keydown',key);
  });
  // drag to reorder (pointer based, works on touch too)
  var drag=null,line=h('div',{class:'mi-dropline'});
  D.addEventListener('pointerdown',function(e){
    var g=e.target.closest('.mi-grip');if(!g)return;e.preventDefault();
    var n=g.closest('[data-mi-sec]');drag={id:n.dataset.miSec,node:n,to:null};n.classList.add('mi-dragging');D.body.append(line);D.body.classList.add('mi-dragmode');
    try{g.setPointerCapture(e.pointerId)}catch(_){}
  });
  D.addEventListener('pointermove',function(e){
    if(!drag)return;var ns=secNodes(),best=0,y=e.clientY,bestY=null;
    ns.forEach(function(n,i){var r=n.getBoundingClientRect();var mid=r.top+r.height/2;if(y>mid)best=i+1;});
    drag.to=best;var ref=ns[best]||ns[ns.length-1],r=ref.getBoundingClientRect();line.style.top=(best>=ns.length?r.bottom:r.top)+'px';line.style.display='block';
    if(e.clientY<80)W.scrollBy(0,-18);else if(e.clientY>W.innerHeight-80)W.scrollBy(0,18);
  });
  var end=function(){
    if(!drag)return;drag.node.classList.remove('mi-dragging');line.remove();D.body.classList.remove('mi-dragmode');
    var ns=secNodes(),from=ns.indexOf(drag.node),to=drag.to;
    if(to!=null&&from>-1&&to!==from&&to!==from+1)post({type:'reorder',id:drag.id,to:to>from?to-1:to});drag=null;
  };
  D.addEventListener('pointerup',end);D.addEventListener('pointercancel',end);
}
W.addEventListener('message',function(e){
  if(e.origin!==location.origin)return;var m=e.data;if(!m||m.mi!=='ve-host')return;
  if(m.type==='content'){W.__miLive=true;render(m.content)}
  if(m.type==='select'){SEL=m.id;editMode();var n=D.querySelector('[data-mi-sec="'+m.id+'"]');if(n&&m.scroll)n.scrollIntoView({behavior:'smooth',block:'center'})}
  if(m.type==='replay')replayAll();
});

/* ---------- message popup (Admin > Message) ---------- */
// The first live message the visitor hasn't closed; closing it brings up the next one.
function liveMessages(list,t){
  return(Array.isArray(list)?list:[]).filter(function(m){
    if(!m||!m.enabled||!(m.title||m.text))return false;
    var a=m.start&&Date.parse(m.start),b=m.end&&Date.parse(m.end);return!(a&&t<a)&&!(b&&t>b)});
}
function msgStore(m){try{return m.show==='once'?localStorage:m.show==='always'?null:sessionStorage}catch(e){return null}}
// Includes the wording, so an edited message is shown again.
function msgKey(m){var s=(m.title||'')+'|'+(m.text||''),n=0;for(var i=0;i<s.length;i++)n=(n*31+s.charCodeAt(i))|0;return'mirage-msg-'+m.id+'-'+n}
function msgSeen(m){try{var s=msgStore(m);return!!(s&&s.getItem(msgKey(m)))}catch(e){return false}}
function showMessage(m,done,test){
  var d=h('dialog',{class:'mm',closedby:'none','aria-label':m.title||'Message'});
  if(!d.showModal)return;
  if(!D.getElementById('mmCss'))D.head.append(h('link',{id:'mmCss',rel:'stylesheet',href:'/assets/message.css'}));
  var col=/^#[0-9a-f]{6}$/i.test(m.color||'')?m.color:'#ffb92e',c=rgbOf(col),a=clamp(num(m.opacity,45),10,100);
  var card=h('div',{class:'mm-card'});
  card.style.setProperty('--mm',col);card.style.setProperty('--mm-a',a+'%');
  // Text colour follows what is seen: the card colour over the dimmed page.
  card.style.setProperty('--mm-ink',(.299*c[0]+.587*c[1]+.114*c[2])*a/100+25*(1-a/100)>140?'#1b1400':'#fff');
  if(m.lights){var l=h('div',{class:'mm-lights','aria-hidden':'true'});for(var i=0;i<12;i++)l.append(h('i'));card.append(l)}
  if(m.icon)card.append(h('div',{class:'mm-icon','aria-hidden':'true',text:m.icon}));
  if(m.title)card.append(h('h2',{text:m.title}));
  if(m.text)card.append(h('p',{text:m.text}));
  var acts=h('div',{class:'mm-actions'});card.append(acts);
  if(m.link)acts.append(h('a',{href:safeUrl(m.link),target:'_blank',rel:'noopener',text:m.linkLabel||'Learn more'}));
  // A preview can always be closed, so the editor never locks itself out.
  var canClose=m.dismissible!==false||test;
  function close(){
    if(!test)try{var s=msgStore(m);if(s)s.setItem(msgKey(m),'1')}catch(e){}
    d.close();d.remove();if(done)done();
  }
  if(canClose){
    var btn=h('button',{type:'button',autofocus:'',text:m.button||'Close'});btn.onclick=close;acts.append(btn);
    d.addEventListener('click',function(e){if(e.target===d)close()});
    d.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  }
  d.addEventListener('cancel',function(e){e.preventDefault()});
  if(m.snow){var sn=h('div',{class:'mm-snow','aria-hidden':'true'});for(var j=0;j<45;j++){var f=h('i'),z=2+Math.random()*4,t=6+Math.random()*8;
    f.style.cssText='left:'+Math.random()*100+'%;width:'+z+'px;height:'+z+'px;opacity:'+(.35+Math.random()*.5)+';animation-duration:'+t+'s;animation-delay:-'+Math.random()*t+'s';sn.append(f)}d.append(sn)}
  d.append(card);D.body.append(d);
  // Wait for the stylesheet so the popup never flashes unstyled.
  var css=D.getElementById('mmCss'),open=function(){if(d.isConnected&&!d.open)d.showModal()};
  if(css.sheet)open();else{css.addEventListener('load',open);css.addEventListener('error',function(){d.remove()})}
}
function runMessages(c){
  // Policy pages stay readable even while a message can't be closed.
  var legal=/^\/legal/.test(location.pathname);
  var q=liveMessages(c.messages,Date.now()).filter(function(m){return!msgSeen(m)&&!(legal&&m.dismissible===false)});
  (function next(){var m=q.shift();if(m)showMessage(m,next)})();
}

/* ---------- boot ---------- */
function setNames(c){ // section names for the edit toolbar
  var all=((c.home&&c.home.sections)||[]).concat((c.pages||[]).reduce(function(a,p){return a.concat(p.sections||[])},[]));
  all.forEach(function(s){var n=D.querySelector('[data-mi-sec="'+s.id+'"]');if(n)n.dataset.miName=s.name||s.type})
}
var _render=render;render=function(c){_render(c);if(EDIT){setNames(c);placeBars()}};
function boot(){
  if(W.MIRAGE_NO_AUTO)return;
  if(PREVIEW){var ps=D.createElement('style');ps.textContent='#policyBanner,.policy-banner{display:none!important}';D.head.appendChild(ps)}
  if(!PREVIEW)try{var k=JSON.parse(localStorage.getItem('mirage-studio-css'));if(k){var st=D.createElement('style');st.id='miDesign';st.textContent=k.css||'';D.head.append(st);if(k.cls)D.body.classList.add(k.cls)}}catch(e){}
  var p=(typeof contentReady!=='undefined')?contentReady:fetch('/content.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).catch(function(){return null});
  p.then(function(c){if(!c)return;render(c);if(!PREVIEW)runMessages(c)});
}
W.MirageStudio={showMessage:showMessage,liveMessages:liveMessages,md:md,stateOf:stateOf,isLive:isLive,ANIMS:ANIMS,EASE:EASE,HOVERS:HOVERS,EFFECTS:EFFECTS,FONTS:Object.keys(FONTS),designCSS:designCSS,gradCSS:gradCSS,fontLink:fontLink,BUILTIN:BUILTIN,COMPONENTS:Object.keys(COMP),DEFAULT_HOME:DEFAULT_HOME,update:function(c){W.__miLive=true;render(c)},replay:replayAll,esc:esc,pageUrl:pageUrl};
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',boot);else boot();
})();

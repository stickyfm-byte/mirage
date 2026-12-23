/* Component library: schema for every section type (drives the inspector, catalog and add-section picker) */
const BTN_STYLES=[["primary","Primary (soft)"],["solid","Solid accent"],["gradient","Gradient"],["glass","Glass"],["secondary","Outline"],["ghost","Ghost / text"]];
const TFX_OPTS=[["","None"],["gradient","Gradient text"],["shimmer","Shimmer"],["split","Letter reveal"],["blur","Word blur reveal"],["typewriter","Typewriter"]];
const HEAD_F=[{k:"eyebrow",l:"Eyebrow label"},{k:"title",l:"Title",help:"Tip: {one|two|three} rotates words"},{k:"subtitle",t:"area",rows:2,l:"Subtitle"},{k:"titleFx",t:"select",l:"Title animation",opts:TFX_OPTS}];
const BTN_F=(k,l)=>({k:k||"buttons",t:"list",l:l||"Buttons",title:"label",max:4,addLabel:"Add button",tpl:{label:"Button",url:"#",style:"primary"},item:[{k:"label",l:"Label"},{k:"url",t:"url",l:"Link (https://… or /page/)"},{k:"style",t:"select",l:"Style",opts:BTN_STYLES},{k:"newTab",t:"toggle",l:"Open in new tab"}]});
const COLS=(d,max)=>({k:"cols",t:"range",l:"Columns",min:1,max:max||6,def:d});
const ANIM_ITEMS={heading:{preset:"fade-up"},items:{preset:"cascade"}};
const CI={
 hero:'<path d="M3 4h18v10H3zM3 18h12M3 21h7"/>',text:'<path d="M4 6h16M4 11h16M4 16h10"/>',split:'<rect x="3" y="4" width="8" height="16" rx="1.5"/><path d="M14 8h7M14 12h7M14 16h5"/>',
 cards:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 gallery:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>',timeline:'<path d="M12 3v18"/><circle cx="12" cy="7" r="2"/><circle cx="12" cy="17" r="2"/><path d="M14 7h6M4 17h6"/>',
 stats:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',faq:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
 testimonials:'<path d="M5 18l-1 3 4-2h9a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v8a3 3 0 0 0 1 2.2z"/>',team:'<circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0M17 4.5a3.5 3.5 0 0 1 0 7M22 21a6 6 0 0 0-4-5.6"/>',
 recruit:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18"/>',downloads:'<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/>',videoshow:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
 announce:'<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8"/>',countdown:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
 map:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',cta:'<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M9 12h6M13 9l3 3-3 3"/>',spacer:'<path d="M12 3v7M9 7l3 3 3-3M12 21v-7M9 17l3-3 3 3M3 12h4M17 12h4"/>',builtin:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/>'
};
const CATALOG={
 hero:{name:"Hero banner",cat:"Layout",desc:"Big headline with text, buttons and an optional image.",
  defaults:()=>({props:{eyebrow:"",title:"Your headline here",text:"A short, friendly introduction to this page or event.",layout:"center",titleFx:"",buttons:[{label:"Get started",url:"#",style:"gradient"},{label:"Learn more",url:"#",style:"secondary"}]},style:{padTop:70,padBottom:70,bg:{type:"gradient",grad:{type:"linear",angle:160,stops:[{c:"#0b3a63",p:0},{c:"#031827",p:100}]},overlayOpacity:0}},anim:{heading:{preset:"blur-in"},text:{preset:"fade-up",delay:150},buttons:{preset:"fade-up",delay:300}}}),
  fields:[{k:"eyebrow",l:"Eyebrow label"},{k:"title",l:"Headline",help:"{one|two} rotates words"},{k:"titleFx",t:"select",l:"Headline animation",opts:TFX_OPTS},{k:"text",t:"area",rows:3,l:"Text"},{k:"layout",t:"seg",l:"Layout",opts:[["center","Centered"],["left","Left"],["split","Split with image"]]},{k:"image",t:"image",l:"Image (split layout)"},{k:"imageAlt",l:"Image description"},BTN_F()],
  elements:[["eyebrow","Eyebrow"],["title","Headline"],["text","Text"],["buttons","Buttons"],["media","Image"]],parts:[["eyebrow","Eyebrow"],["heading","Headline"],["text","Text"],["buttons","Buttons"],["media","Image"]]},
 text:{name:"Rich text",cat:"Content",desc:"A heading and formatted text with Markdown.",
  defaults:()=>({props:{title:"A heading",body:"Write something **great** here.\n\n- Bullet points work\n- So do [links](https://example.com)",columns:1},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"body",t:"md",l:"Content"},{k:"columns",t:"seg",l:"Columns",opts:[[1,"1"],[2,"2"]]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["subtitle","Subtitle"],["text","Text"]],parts:[["heading","Heading"],["text","Text"]]},
 split:{name:"Image + text",cat:"Content",desc:"Text beside a picture, with optional buttons.",
  defaults:()=>({props:{title:"Tell your story",body:"Pair an image with a few lines of text.",imageSide:"right",buttons:[]},style:{},anim:{heading:{preset:"fade-up"},media:{preset:"slide-left"}}}),
  fields:[...HEAD_F,{k:"body",t:"md",l:"Text"},{k:"image",t:"image",l:"Image"},{k:"imageAlt",l:"Image description"},{k:"imageSide",t:"seg",l:"Image side",opts:[["right","Right"],["left","Left"]]},BTN_F()],elements:[["eyebrow","Eyebrow"],["title","Title"],["text","Text"],["buttons","Buttons"],["media","Image"]],parts:[["heading","Heading"],["text","Text"],["buttons","Buttons"],["media","Image"]]},
 cards:{name:"Feature cards",cat:"Content",desc:"A grid of cards with icon, image, text and link.",
  defaults:()=>({props:{title:"Why join us",cols:3,items:[{icon:"⛏️",title:"Build together",text:"Collaborative projects with a friendly team."},{icon:"🎬",title:"Create videos",text:"Original Minecraft content, made with care."},{icon:"🎉",title:"Join events",text:"Regular community events for everyone."}]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,COLS(3),{k:"items",t:"list",l:"Cards",title:"title",addLabel:"Add card",tpl:{icon:"✨",title:"New card",text:""},item:[{k:"icon",l:"Icon (emoji)"},{k:"image",t:"image",l:"Image"},{k:"title",l:"Title"},{k:"text",t:"area",rows:3,l:"Text"},{k:"url",t:"url",l:"Link (optional)"},{k:"linkLabel",l:"Link label"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["subtitle","Subtitle"],["items","Cards"]],parts:[["heading","Heading"],["items","Cards"]]},
 gallery:{name:"Image gallery",cat:"Media",desc:"Grid, masonry or carousel with a lightbox.",
  defaults:()=>({props:{title:"Gallery",layout:"grid",cols:3,ratio:"4:3",lightbox:true,items:[]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"layout",t:"seg",l:"Layout",opts:[["grid","Grid"],["masonry","Masonry"],["carousel","Carousel"]]},COLS(3,5),{k:"ratio",t:"select",l:"Image shape",opts:[["auto","Original"],["1:1","Square"],["4:3","4:3"],["16:9","16:9"],["3:4","Portrait"]]},{k:"lightbox",t:"toggle",l:"Open images full size on click"},{k:"items",t:"list",l:"Images",title:"caption",addLabel:"Add image",multi:"src",tpl:{src:"",alt:"",caption:""},item:[{k:"src",t:"image",l:"Image"},{k:"alt",l:"Alt text (for accessibility)"},{k:"caption",l:"Caption"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["subtitle","Subtitle"],["items","Images"]],parts:[["heading","Heading"],["items","Images"]]},
 timeline:{name:"Timeline",cat:"Content",desc:"Milestones in a vertical, alternating or horizontal line.",
  defaults:()=>({props:{title:"Our journey",layout:"vertical",items:[{date:"2024",title:"The beginning",text:"Where it all started."},{date:"2025",title:"Growing the community",text:"More creators, more events."}]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"layout",t:"seg",l:"Layout",opts:[["vertical","Vertical"],["alternate","Alternating"],["horizontal","Horizontal"]]},{k:"items",t:"list",l:"Milestones",title:"title",addLabel:"Add milestone",tpl:{date:"",title:"Milestone",text:""},item:[{k:"date",l:"Date / label"},{k:"title",l:"Title"},{k:"text",t:"area",rows:2,l:"Text"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Milestones"]],parts:[["heading","Heading"],["items","Milestones"]]},
 stats:{name:"Statistics counters",cat:"Content",desc:"Numbers that count up when scrolled into view.",
  defaults:()=>({props:{title:"Our community in numbers",cols:4,duration:1600,items:[{value:"1200",suffix:"+",label:"Community members"},{value:"50",suffix:"+",label:"Videos"},{value:"24",label:"Events held"},{value:"3",label:"Years running"}]},style:{},anim:{items:{preset:"cascade"}}}),
  fields:[...HEAD_F,COLS(4,6),{k:"duration",t:"range",l:"Count-up duration",min:400,max:5000,step:100,unit:" ms",def:1600},{k:"items",t:"list",l:"Counters",title:"label",addLabel:"Add counter",tpl:{value:"100",prefix:"",suffix:"",label:"Label"},item:[{k:"value",l:"Number"},{k:"prefix",l:"Before (e.g. $)"},{k:"suffix",l:"After (e.g. +, %)"},{k:"decimals",t:"numopt",l:"Decimals",min:0,max:3,ph:"0"},{k:"label",l:"Label"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Counters"]],parts:[["heading","Heading"],["items","Counters"]]},
 faq:{name:"FAQ accordion",cat:"Content",desc:"Collapsible questions and answers.",
  defaults:()=>({props:{title:"Frequently asked questions",single:true,firstOpen:true,items:[{q:"How do I join?",a:"Join our Discord and follow the instructions in the welcome channel."},{q:"Is it free?",a:"Yes, joining is completely free."}]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"single",t:"toggle",l:"Only one open at a time"},{k:"firstOpen",t:"toggle",l:"Open the first question"},{k:"items",t:"list",l:"Questions",title:"q",addLabel:"Add question",tpl:{q:"New question",a:""},item:[{k:"q",l:"Question"},{k:"a",t:"md",l:"Answer"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Questions"]],parts:[["heading","Heading"],["items","Questions"]]},
 testimonials:{name:"Testimonials",cat:"Social",desc:"Quotes from your community, as a grid or carousel.",
  defaults:()=>({props:{title:"What people say",layout:"grid",cols:3,autoplay:true,items:[{quote:"The best community events I have ever been part of.",name:"Player name",role:"Community member"},{quote:"Friendly, creative and always something new.",name:"Another player",role:"Builder"}]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"layout",t:"seg",l:"Layout",opts:[["grid","Grid"],["carousel","Carousel"]]},COLS(3,4),{k:"autoplay",t:"toggle",l:"Auto-advance the carousel"},{k:"items",t:"list",l:"Testimonials",title:"name",addLabel:"Add testimonial",tpl:{quote:"",name:"Name",role:""},item:[{k:"quote",t:"area",rows:3,l:"Quote"},{k:"name",l:"Name"},{k:"role",l:"Role"},{k:"avatar",t:"image",l:"Photo"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Quotes"]],parts:[["heading","Heading"],["items","Quotes"]]},
 team:{name:"Team showcase",cat:"Social",desc:"Show your creators or hand-picked team members.",
  defaults:()=>({props:{title:"Meet the team",source:"creators",cols:4,items:[]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"source",t:"seg",l:"Who to show",opts:[["creators","Site creators"],["manual","Custom list"]]},COLS(4,6),{k:"items",t:"list",l:"Custom members (when “Custom list”)",title:"name",addLabel:"Add member",tpl:{name:"Name",role:"Role",lookup:""},item:[{k:"name",l:"Name"},{k:"role",l:"Role"},{k:"lookup",l:"Minecraft username (for the head)"},{k:"image",t:"image",l:"Or a custom picture"},{k:"url",t:"url",l:"Link"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Members"]],parts:[["heading","Heading"],["items","Members"]]},
 recruit:{name:"Recruitment cards",cat:"Social",desc:"Open roles, pulled from your Applications or written by hand.",
  defaults:()=>({props:{title:"Join the team",source:"forms",cols:3,buttonLabel:"Apply now",items:[]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"source",t:"seg",l:"Roles from",opts:[["forms","Applications"],["manual","Custom list"]]},COLS(3,4),{k:"buttonLabel",l:"Button label"},{k:"items",t:"list",l:"Custom roles (when “Custom list”)",title:"title",addLabel:"Add role",tpl:{title:"Role",text:"",url:"/forms/",status:"open"},item:[{k:"title",l:"Role name"},{k:"text",t:"area",rows:3,l:"Description"},{k:"url",t:"url",l:"Apply link"},{k:"tag",l:"Badge text"},{k:"status",t:"select",l:"Status",opts:[["open","Open"],["closed","Closed"]]}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Role cards"]],parts:[["heading","Heading"],["items","Role cards"]]},
 downloads:{name:"Download buttons",cat:"Media",desc:"Packs, maps and files with size or version badges.",
  defaults:()=>({props:{title:"Downloads",items:[{label:"Resource pack",desc:"Official Mirage textures",url:"#",meta:"v1.0"}]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"items",t:"list",l:"Downloads",title:"label",addLabel:"Add download",tpl:{label:"Download",desc:"",url:"",meta:""},item:[{k:"label",l:"Title"},{k:"desc",l:"Description"},{k:"url",t:"url",l:"File link or upload path"},{k:"file",t:"file",l:"Upload a file",to:"url"},{k:"meta",l:"Badge (size / version)"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Downloads"]],parts:[["heading","Heading"],["items","Downloads"]]},
 videoshow:{name:"Video showcase",cat:"Media",desc:"A featured video or grid with click-to-play (privacy friendly).",
  defaults:()=>({props:{title:"Latest videos",mode:"grid",source:"site",count:3,cols:3,items:[]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"mode",t:"seg",l:"Layout",opts:[["grid","Grid"],["featured","Featured"]]},{k:"source",t:"seg",l:"Videos from",opts:[["site","Your Videos list"],["manual","Custom list"]]},{k:"count",t:"range",l:"How many",min:1,max:12,def:3},COLS(3,4),{k:"items",t:"list",l:"Custom videos (when “Custom list”)",title:"title",addLabel:"Add video",tpl:{id:"",title:""},item:[{k:"id",l:"YouTube link or ID",after:"ytNorm"},{k:"title",l:"Title"}]}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Videos"]],parts:[["heading","Heading"],["items","Videos"],["media","Featured video"]]},
 announce:{name:"Announcements",cat:"Social",desc:"Your latest announcements, automatically.",
  defaults:()=>({props:{title:"Announcements",layout:"list",count:3,showImages:true,empty:"No announcements right now."},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"layout",t:"seg",l:"Layout",opts:[["list","List"],["cards","Cards"]]},{k:"count",t:"range",l:"How many",min:1,max:12,def:3},{k:"showImages",t:"toggle",l:"Show images"},{k:"empty",l:"Text when there are none"},{k:"_go",t:"link",l:"Manage announcements",tab:"announce"}],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Announcements"]],parts:[["heading","Heading"],["items","Announcements"]]},
 countdown:{name:"Countdown timer",cat:"Social",desc:"Count down to an event, launch or deadline.",
  defaults:()=>({props:{title:"Next event starts in",target:new Date(Date.now()+7*864e5).toISOString(),expiredText:"It’s happening now!",hideWhenDone:false,buttons:[]},style:{},anim:ANIM_ITEMS}),
  fields:[...HEAD_F,{k:"target",t:"dt",l:"Counts down to"},{k:"expiredText",l:"Text when finished"},{k:"hideWhenDone",t:"toggle",l:"Hide this section when finished"},BTN_F()],elements:[["eyebrow","Eyebrow"],["title","Title"],["items","Timer"],["buttons","Buttons"]],parts:[["heading","Heading"],["items","Timer"],["buttons","Buttons"]]},
 map:{name:"Interactive map",cat:"Media",desc:"A real-world map, or your Minecraft world map with clickable pins.",
  defaults:()=>({props:{title:"Find us",mode:"image",height:440,image:"",pins:[],lat:51.5072,lon:-0.1276,zoom:12,label:""},style:{},anim:{heading:{preset:"fade-up"},media:{preset:"fade-up"}}}),
  fields:[...HEAD_F,{k:"mode",t:"seg",l:"Map type",opts:[["image","World map image + pins"],["osm","Real-world map"]]},{k:"height",t:"range",l:"Height",min:240,max:800,step:10,unit:"px",def:440},{k:"image",t:"image",l:"Map image (world map type)"},{k:"pins",t:"pins",l:"Pins (click the map to add)"},{k:"lat",t:"num",l:"Latitude (real-world)",step:"any"},{k:"lon",t:"num",l:"Longitude (real-world)",step:"any"},{k:"zoom",t:"range",l:"Zoom (real-world)",min:2,max:18,def:12},{k:"label",l:"Place name (real-world)"}],elements:[["eyebrow","Eyebrow"],["title","Title"],["media","Map"]],parts:[["heading","Heading"],["media","Map"]]},
 cta:{name:"Call to action",cat:"Layout",desc:"A bold prompt with buttons.",
  defaults:()=>({props:{title:"Ready to join?",text:"Come and be part of something special.",variant:"card",buttons:[{label:"Join the Discord",url:"https://discord.gg/mirageevents",style:"gradient"}]},style:{},anim:{heading:{preset:"fade-up"},buttons:{preset:"scale-in",delay:200}}}),
  fields:[{k:"title",l:"Title",help:"{one|two} rotates words"},{k:"titleFx",t:"select",l:"Title animation",opts:TFX_OPTS},{k:"text",t:"area",rows:2,l:"Text"},{k:"variant",t:"seg",l:"Style",opts:[["card","Card"],["banner","Plain"]]},BTN_F()],elements:[["title","Title"],["text","Text"],["buttons","Buttons"]],parts:[["heading","Title"],["text","Text"],["buttons","Buttons"]]},
 spacer:{name:"Spacer / divider",cat:"Layout",desc:"Breathing room, optionally with a line.",
  defaults:()=>({props:{height:60,divider:"none"},style:{},anim:{}}),
  fields:[{k:"height",t:"range",l:"Height",min:0,max:300,unit:"px",def:60},{k:"divider",t:"seg",l:"Divider",opts:[["none","None"],["line","Line"],["gradient","Accent"]]}],elements:[],parts:[]}
};
/* built-in homepage sections: what can be edited, hidden and animated */
const BUILTIN_INFO={
 hero:{name:"Hero",desc:"The main banner with the server panel.",elements:[["tag","Small tag"],["title","Headline"],["text","Intro text"],["buttons","Buttons"],["server","Server panel"]],parts:[["eyebrow","Tag"],["heading","Headline"],["text","Intro text"],["buttons","Buttons"],["media","Server panel"]]},
 videos:{name:"Videos",desc:"A big player with a scrolling filmstrip.",elements:[["eyebrow","Label"],["title","Title"],["stage","Big player"],["rail","Filmstrip"]],parts:[["heading","Heading"],["media","Video rail"]]},
 event:{name:"Next event",desc:"Countdown to your next event. Hidden when nothing is planned.",elements:[["info","Event name and time"],["clock","Countdown"],["button","Buttons"]],parts:[["items","Event name and time"]]},
 join:{name:"Open roles",desc:"Roles people can apply for, from your application form.",elements:[["title","Title"],["text","Text"],["list","Roles"]],parts:[["heading","Heading"],["items","Roles"]]},
 creators:{name:"Creators",desc:"Creator cards.",elements:[["eyebrow","Label"],["title","Title"],["grid","Creator cards"]],parts:[["heading","Heading"],["items","Creator cards"]]},
 status:{name:"System status",desc:"Live status board.",elements:[["eyebrow","Label"],["title","Title"],["button","Button"],["grid","Status tiles"]],parts:[["heading","Heading"],["items","Status tiles"]]},
 info:{name:"Disclaimer & EULA",desc:"Legal summary cards.",elements:[["disclaimer","Disclaimer card"],["eula","EULA card"]],parts:[["items","Cards"]]}
};
const infoOf=sec=>sec.type==="builtin"?{...BUILTIN_INFO[sec.ref],icon:"builtin"}:{...CATALOG[sec.type],icon:sec.type};
const iconOf=sec=>`<svg viewBox="0 0 24 24">${CI[sec.type==="builtin"?"builtin":sec.type]||CI.text}</svg>`;
function newSection(type){
  const c=CATALOG[type];if(!c)return null;const d=c.defaults();
  return normSection({id:sid(),type,name:c.name,props:clone(d.props),style:clone(d.style||{}),anim:clone(d.anim||{})});
}
/* built-in section templates for the Page Builder wizard */
const PAGE_TEMPLATES=[
 {id:"blank",name:"Blank page",desc:"Start from nothing.",sections:[]},
 {id:"landing",name:"Landing page",desc:"Hero, features and a call to action.",sections:["hero","cards","cta"]},
 {id:"about",name:"About / story",desc:"Story, timeline, stats and team.",sections:["split","timeline","stats","team"]},
 {id:"faq",name:"FAQ & help",desc:"Intro text and an accordion.",sections:["text","faq","cta"]},
 {id:"recruit",name:"Recruitment",desc:"Open roles and an FAQ.",sections:["hero","recruit","faq"]},
 {id:"downloads",name:"Downloads",desc:"Packs and files to download.",sections:["text","downloads"]},
 {id:"event",name:"Event page",desc:"Countdown, details and a map.",sections:["hero","countdown","text","map","cta"]}
];
/* built-in section style presets */
const SECTION_PRESETS=[
 {id:"b-tight",name:"Tight",desc:"Less spacing",style:{padTop:30,padBottom:30}},
 {id:"b-airy",name:"Airy",desc:"Generous spacing",style:{padTop:120,padBottom:120}},
 {id:"b-glass",name:"Glass band",desc:"Soft frosted panel",style:{boxed:true,radius:24,padTop:50,padBottom:50,bg:{type:"color",color:"#082d49",overlayOpacity:0}}},
 {id:"b-spot",name:"Spotlight",desc:"Radial glow",style:{padTop:90,padBottom:90,bg:{type:"gradient",grad:{type:"radial",x:50,y:0,stops:[{c:"#0d5c8f",p:0},{c:"#031827",p:70}]},overlayOpacity:0}}},
 {id:"b-sunset",name:"Sunset",desc:"Warm gradient",style:{padTop:90,padBottom:90,bg:{type:"gradient",grad:{type:"linear",angle:160,stops:[{c:"#3b1d4a",p:0},{c:"#8b3a4a",p:55},{c:"#e79a5b",p:100}]},overlayOpacity:20,overlayColor:"#000000"}}}
];

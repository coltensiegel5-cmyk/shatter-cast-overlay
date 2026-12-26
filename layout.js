/* One layout engine for controller preview and OBS overlay. 1280 × 720 reference canvas. */
(function(g){
  const WIDTH=1280, HEIGHT=720, TOP=34, BOTTOM=46, HEADER=20;
  // Keep the previously stored 1080p width units so existing rooms and URLs migrate automatically.
  const displayWidth=s=>Math.max(112,Math.min(432,Math.round(s.cameraWidth/24)*16));
  const storedWidth=w=>Math.max(160,Math.min(640,Math.round(w*1.5)));
  const sourceSites={obs:"",weatherwise:"https://web.weatherwise.app/",weatherfront:"https://app.weatherfront.com/",youtube:"https://www.youtube.com/",roadze:"https://roadze.com/"};
  const sourceNames={obs:"OBS / manual",weatherwise:"WeatherWise • storm chasers",weatherfront:"WeatherFront • storm chasers",youtube:"YouTube • cameras",roadze:"Roadze • cameras"};
  const blankSource=()=>({provider:"obs",mode:"manual",url:""});
  function safeUrl(raw){
    if(typeof raw!=="string"||raw.length>2048||/[\s\\]/.test(raw))return "";
    try{const u=new URL(raw);return u.protocol==="https:"&&u.hostname&&!u.username&&!u.password?u.href:""}catch(e){return ""}
  }
  function youtubeId(raw){
    const safe=safeUrl(raw);if(!safe)return "";
    const u=new URL(safe),h=u.hostname.toLowerCase(),p=u.pathname.split("/").filter(Boolean);
    let id="";
    if(h==="youtu.be")id=p[0]||"";
    else if(["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com","youtube-nocookie.com"].includes(h)){
      if(p[0]==="watch")id=u.searchParams.get("v")||"";
      else if(["live","embed","shorts"].includes(p[0]))id=p[1]||"";
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id)?id:"";
  }
  const defaults=()=>({
    cameraCount:1,cameraLayout:"right",cameraWidth:480,cameraLabels:true,
    sources:Array.from({length:6},blankSource),
    labels:["CAMERA / STORM CHASER","CAMERA 2","CAMERA 3","CAMERA 4","CAMERA 5","CAMERA 6"],
    layers:{topBar:true,bottomBar:true,brand:true,clock:true,topAlert:true,popups:true,counts:true,risk:true,aware:true,wis:true}
  });
  function normalize(s){
    const d=defaults();s=s&&typeof s==="object"?s:{};
    const result={...d,...s,layers:{...d.layers,...s.layers}};
    result.sources=d.sources.map((_,i)=>{
      const v=s.sources?.[i];
      if(!v||!Object.hasOwn(sourceSites,v.provider)||!["manual","youtube","image","video"].includes(v.mode))return blankSource();
      let url=safeUrl(v.url);
      if(v.mode==="youtube")url=youtubeId(url)?"https://www.youtube.com/watch?v="+youtubeId(url):"";
      return {provider:v.provider,mode:v.mode,url};
    });
    return result;
  }
  function boxes(s){
    const n=s.cameraCount;if(!n)return [];
    const W=WIDTH,H=HEIGHT,margin=12,gap=10,head=s.cameraLabels?HEADER:0;
    const top=(s.layers.topBar?TOP:0)+margin;
    const hasBottom=s.layers.bottomBar&&[s.layers.counts,s.layers.risk,s.layers.aware,s.layers.wis].some(Boolean);
    const bottom=H-(hasBottom?BOTTOM:0)-14;
    const cols=s.cameraLayout==="bottom"?n:(n>3?2:1);
    const rows=Math.ceil(n/cols);
    // In a stack, preserve a substantial part of the radar even for larger camera sizes.
    const widthBudget=s.cameraLayout==="bottom"?W-2*margin:Math.min(W-2*margin,Math.floor(W*.62));
    const width=Math.floor(Math.min(displayWidth(s),(widthBudget-(cols-1)*gap)/cols,
      ((bottom-top-(rows-1)*gap)/rows-head)*16/9)/16)*16;
    const w=Math.max(64,width),h=w*9/16;
    const out=[];
    for(let i=0;i<n;i++){
      const col=i%cols,row=Math.floor(i/cols);
      const x=s.cameraLayout==="left"?margin+col*(w+gap):W-margin-w-col*(w+gap);
      const y=bottom-h-row*(h+head+gap);
      out.push({x,y,w,h});
    }
    return out;
  }
  g.ShatterLayout={WIDTH,HEIGHT,TOP,BOTTOM,HEADER,displayWidth,storedWidth,defaults,boxes,normalize,safeUrl,youtubeId,sourceSites,sourceNames};
})(typeof window!=="undefined"?window:globalThis);

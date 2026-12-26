/* One layout engine for controller preview and OBS overlay. 1920 × 1080 reference canvas. */
(function(g){
  const defaults=()=>({
    cameraCount:1,cameraLayout:"right",cameraWidth:480,cameraLabels:true,
    labels:["CAMERA / STORM CHASER","CAMERA 2","CAMERA 3","CAMERA 4","CAMERA 5","CAMERA 6"],
    layers:{topBar:true,bottomBar:true,brand:true,clock:true,topAlert:true,popups:true,counts:true,risk:true,aware:true,wis:true}
  });
  function boxes(s){
    const n=s.cameraCount;if(!n)return [];
    const W=1920,H=1080,margin=16,gap=14,head=s.cameraLabels?26:0;
    const top=(s.layers.topBar?42:0)+margin;
    const hasBottom=s.layers.bottomBar&&[s.layers.counts,s.layers.risk,s.layers.aware,s.layers.wis].some(Boolean);
    const bottom=H-(hasBottom?56:0)-20;
    const cols=s.cameraLayout==="bottom"?n:(n>3?2:1);
    const rows=Math.ceil(n/cols);
    // In a stack, preserve a substantial part of the radar even for larger camera sizes.
    const widthBudget=s.cameraLayout==="bottom"?W-2*margin:Math.min(W-2*margin,Math.floor(W*.62));
    const width=Math.floor(Math.min(s.cameraWidth,(widthBudget-(cols-1)*gap)/cols,
      ((bottom-top-(rows-1)*gap)/rows-head)*16/9)/16)*16;
    const w=Math.max(96,width),h=w*9/16;
    const out=[];
    for(let i=0;i<n;i++){
      const col=i%cols,row=Math.floor(i/cols);
      const x=s.cameraLayout==="left"?margin+col*(w+gap):W-margin-w-col*(w+gap);
      const y=bottom-h-row*(h+head+gap);
      out.push({x,y,w,h});
    }
    return out;
  }
  g.ShatterLayout={defaults,boxes};
})(typeof window!=="undefined"?window:globalThis);

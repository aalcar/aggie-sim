// Front is +Z. The desk and stools can follow a tangent on curved glass.
export function windowBar({box,cyl},x,y,z,w,ry=0){
  const c=Math.cos(ry),s=Math.sin(ry);
  box(w,.094,.69,x,y+1.04,z,'woodLight',{ry,solid:true});
  const n=Math.round(w/1.25);
  for(let i=0;i<n;i++){
    const offset=w*((i+.5)/n-.5),u=x+c*offset,v=z-s*offset;
    box(.055,.98,.52,u+c*.49,y+.51,v-s*.49,'darkMetal',{ry});
    cyl(.23,.21,.095,u-s*.66,y+.71,v-c*.66,'espresso',{segs:10});
    cyl(.043,.085,.69,u-s*.66,y+.35,v-c*.66,'steel',{segs:7});
    cyl(.22,.24,.05,u-s*.66,y+.05,v-c*.66,'darkMetal',{segs:9});
    if(i===0){
      box(.42,.025,.28,u,y+1.11,v,'steel',{ry});
      box(.42,.26,.024,u+s*.14,y+1.24,v+c*.14,'navy',{ry});
    }
  }
}

export function studyTable({box},x,y,z){
  box(3.65,.1,1.35,x,y+.78,z,'woodLight',{solid:true});
  for(const d of [-1,1]){
    box(.12,.73,1.12,x+d*1.55,y+.38,z,'darkMetal');
    for(let i=-1;i<=1;i++){
      const u=x+i*1.13;
      box(.55,.11,.51,u,y+.45,z+d,'darkMetal');
      box(.52,.43,.08,u,y+.72,z+d*1.23,'navy');
      box(.11,.41,.11,u,y+.21,z+d,'steel');
    }
    box(.49,.045,.32,x+d*.75,y+.86,z+d*.3,d>0?'teal':'white');
  }
}

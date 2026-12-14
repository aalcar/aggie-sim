// Full models own both the visible envelope and collision. Attached entrances
// and courtyard furniture still need their survey walls.
export const standaloneCampusModels=new Set([
  446,1256,1192,1324,937,1175,1208,1209,816,817,1006,1053,1054,309,1407,776,578,2878
]);

// UC Davis map photo IDs. Palette, bay spacing and opening proportions are
// visual estimates. Geometry always follows the actual directed wall segment.
const white=0xf2efe7, steel=0x43535a, red=0xad5037;
const finishes={
  195:['arcade',0x924c3a,white],214:['punched',0xd2ad85,0xecd6b4],
  215:['punched',0xd2ad85,0xecd6b4],239:['grid',0xdcb38d,white],
  242:['timber',0x922f26,white],255:['brow',0xede5cf,white],
  288:['arcade',0xd39277,0xeee0c7],426:['core',0x944e39,0xc3bdb2],
  541:['paired',0xd5b88e,0xf0e6cd],583:['slots',0xe0dac7,white],
  584:['slots',0xe3d9c1,red],585:['slots',0xe3d9c1,red],
  586:['theatre',0x3a6f94,0xecaf38],636:['grid',0xbdbbb2,white],
  653:['grove',0xa8b399,white],715:['grove',0xa8b399,white],
  757:['punched',0xe3d9c1,steel],1096:['brow',0xead8b6,red],
  1112:['clock',0xaa563e,white],1129:['arcade',0xded3bd,white],
  1170:['esau',0xe3d9c1,0xb45736]
};

export function facadeProfile(b,palette){
  let finish=finishes[b.campusId];
  if(!finish){
    const {name,use,era,style}=b;
    if(/greenhouse|glasshouse/i.test(name)) finish=['greenhouse',0xc1d4cd,white];
    else if(/\b(tank|tower|shelter|bleachers|canopy|stands|dugout)\b/i.test(name)) finish=['utility',palette.wall,palette.trim];
    else if(/\b(barn|stable|loafing|shed)\b/i.test(name)) finish=['timber',b.photo?palette.wall:0xa54d38,white];
    else if(style==='industrial'||['MEC','STR'].includes(use)||b.height<4)
      finish=['service',palette.wall,0x7c8787];
    else if(style==='dorm'||['STH','RES'].includes(use)) finish=['paired',palette.wall,palette.trim];
    else if(style==='glass'||(era>=2000 && ['LAB','LIB','CLS','OFF'].includes(use)))
      finish=['atrium',palette.wall,style==='brick'?white:steel];
    else if(era && era<1950) finish=['brow',palette.wall,white];
    else if(use==='LAB'||use==='MED') finish=['grid',palette.wall,0xeae6df];
    else if(era>=1950&&era<=1970) finish=['slots',palette.wall,palette.trim];
    else if(use==='CLS'||use==='LIB') finish=['arcade',palette.wall,white];
    else finish=['punched',palette.wall,palette.trim];
  }
  const [kind,wall,trim]=finish;
  return {kind,wall,trim,roof:kind==='greenhouse'?0x9cbdbd:kind==='timber'?0x726e68:palette.roof};
}

// face is a single quad, beam a solid projection. Both are batched into the
// existing chunk buffers. Keep repetitive seams and mullions on quads.
export function campusWall(b,p,len,front,face,beam){
  const {kind,trim}=p,h=b.height;
  if(len<1.4) return;
  face(0,len,0,.28,.035,0x918e85);
  if(kind==='utility') return;
  const door=(s,w,top)=>{
    face(s,w+.27,0,top+.14,.11,steel);
    face(s,w,.05,top,.14,kind==='grove'?0x858e8c:null);
    face(s,w*.73,top*.56,top*.91,.16,0x344952);
    face(s,.065,.04,top,.18,white);
    face(s,w*.36,.95,1.03,.2,white);
  };
  if(kind==='esau'){
    face(0,len,0,.86,.06,trim);
    const bays=Math.floor(len/3.5);
    for(let j=0;j<bays;j++){
      const x=((j+.5)/bays-.5)*len;
      for(let k=0;k<3;k++){
        const y=2.72+k*5.1;
        face(x,2.24,y-1.44,y+1.44,.09,trim);
        face(x,1.86,y-1.27,y+1.27,.11,steel);
        face(x,.065,y-1.27,y+1.27,.13,white);
        face(x,1.85,y+.55,y+.62,.13,white);
      }
    }
    return;
  }
  if(kind==='grove'){
    const eave=h-.48;
    for(let s=.24-len/2;s<len/2;s+=.48) face(s,.038,.25,eave,.048,0x798b76);
    if(len<4) return;
    beam(0,len,.24,1.86,eave,.86,white);
    beam(0,len,.13,.12,eave-.17,1.71,0x6b7974);
    const count=Math.max(1,Math.round(len/7)),span=len/count;
    for(let i=0;i<count;i++){
      const s=(i+.5)*span-len/2;
      beam(s-span*.43,.145,eave,.145,eave/2,1.47,white);
      beam(s-span*.43,.15,.25,1.6,eave-.22,.81,white);
      // Stepped haunch under each walkway rafter.
      for(let k=0;k<3;k++) beam(s-span*.43,.135,.135,.56-k*.13,eave-.4-k*.13,1.24+k*.065,white);
      if(i%3===0) door(s,1.78,2.46);
      else {
        const w=Math.min(3.8,span*.72);
        face(s,w,.86,2.69,.08,white);
        for(let k=-1;k<=1;k++) face(s+k*w/3,w/3-.1,.96,2.6,.12,null);
        beam(s,w+.18,.09,.23,.86,.14,white);
      }
    }
    return;
  }
  if(len<3) return;
  if(kind==='service'||kind==='timber'||kind==='greenhouse'){
    const glass=kind==='greenhouse';
    if(glass) face(0,len-.23,.39,h-.34,.05,0x79a5aa);
    const n=Math.ceil(len/(glass?1.6:2.65));
    for(let i=0;i<n;i++) face((i+.5)*len/n-len/2,.084,.28,h-.23,.08,trim);
    if(glass) face(0,len,h*.53,h*.53+.09,.09,trim);
    if(front && len>5.6 && !glass){
      const top=Math.min(h-.55,4.3);
      face(0,4.5,0,top,.11,steel);
      for(let y=.1;y<top-.28;y+=.29) face(0,4.2,y,y+.26,.14,0xb2b6af);
      beam(0,4.8,.16,.86,top+.05,.36,trim);
    }else if(front) door(0,1.6,2.35);
    return;
  }
  const floors=Math.max(1,Math.min(Math.floor(h/2.55),b.levels||Math.round(h/3.95)));
  const story=(h-.32)/floors;
  const grid=kind==='grid',slots=kind==='slots',arcade=kind==='arcade'||slots;
  const theatre=kind==='theatre',atrium=kind==='atrium'||kind==='clock';
  const n=Math.max(1,Math.round(len/(theatre?6.3:grid?5.3:slots?3.65:4.45)));
  const pitch=len/n,entry=Math.floor(n/2),center=(entry+.5)*pitch-len/2;
  if(len>6 && (grid||kind==='arcade'||kind==='brow'||theatre))
    beam(0,len+.12,.27,1.14,h-.24,.42,theatre?red:trim);
  if(kind==='core'||b.campusId===239){
    if(len<10) return;
    beam(-len*.38,Math.min(len*.2,5),h+.5,.96,h*.5,.36,kind==='core'?trim:p.wall);
  }
  if(theatre && len<12) return;
  if(grid||atrium) for(let j=1;j<floors;j++) beam(0,len,.23,.59,story*j,.22,trim);
  for(let i=0;i<n;i++){
    const s=(i+.5)*pitch-len/2;
    if((kind==='core'||b.campusId===239)&&i*pitch<len*.24) continue;
    if(theatre){
      face(s,pitch*.81,4,h-1.9,.07,trim);
      face(s,pitch*.71,4.3,h-2.23,.09,0x254456);
      for(const d of [-1,1]) face(s+d*pitch*.12,.16,4.3,h-2.2,.12,trim);
      for(let k=-6;k<=6;k++) face(s+k*pitch*.05,.13,h-5.6+Math.abs(k)*.34,h-2.3,.16,red);
      if(!front || i!==entry) {
        face(s,pitch*.82,.19,3.62,.06,null);
        face(s,.105,.19,3.62,.09,red);
      }
      beam(s-pitch*.45,.38,4,.5,2,.77,red);
      continue;
    }
    if(grid) beam(s-pitch*.46,.23,h-.27,.79,h/2,.31,trim);
    if(arcade && len>=8) beam(s-pitch*.45,.29,story,.37,story/2,1.03,trim);
    const lobby=front && (atrium||kind==='brow') && Math.abs(i-entry)<(atrium?2:1);
    const width=pitch*(lobby ? .98 : grid ? .81 : slots ? .53 : kind==='paired' ? .57 : .66);
    for(let j=0;j<floors;j++){
      if(front&&i===entry&&!j) continue;
      const lo=j*story+(lobby ? .13 : story*.27),hi=j*story+Math.min(story*.88,lo-j*story+3.8);
      face(s,width,lo-.09,hi+.09,.055,lobby?steel:trim);
      const panes=grid||lobby?3:2;
      for(let k=0;k<panes;k++) face(s+((k+.5)/panes-.5)*width,width/panes-(slots ? .29 : .105),lo,hi,.085,null);
      if(kind==='brow'&&!lobby) beam(s,width+.29,.18,.74,hi+.13,.29,trim);
      if(!grid&&!lobby) face(s,width+.12,lo-.18,lo-.08,.11,0x8a867b);
    }
  }
  if((arcade||theatre)&&len>=8) beam(0,len,.31,1.62,theatre?4:story,.68,theatre?red:trim);
  if(!front) return;
  const top=Math.min(3.14,story-.29);
  door(center,Math.min(2.61,pitch*.76),top);
  if(!arcade&&!theatre) beam(center,Math.min(len,6),.21,1.98,top+.19,.91,trim);
  if(atrium){
    const w=Math.min(len,pitch*3);
    for(const d of [-1,1]) beam(center+d*(w/2-.19),.39,h,.77,h/2,.32,trim);
    beam(center,w,.44,.8,h-.22,.35,trim);
    if(kind==='clock'){
      beam(center,3.1,3.1,.55,h-1.4,.72,p.wall);
      for(let i=-10;i<=10;i++){
        const y=i*.11;
        face(center,2*Math.sqrt(1.31-y*y),h-1.46+y,h-1.34+y,1.04,white);
      }
      face(center,.09,h-1.42,h-.44,1.08,steel);
      face(center+.33,.68,h-1.44,h-1.34,1.08,steel);
    }
  }
}

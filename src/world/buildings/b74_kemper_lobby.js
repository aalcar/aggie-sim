import {kemperSouth,kemperStep} from '../lobbyShells.js';
import {studyTable,windowBar} from './studyFurniture.js';

export const META={
  id:'B74_KEMPER_LOBBY',slug:'b74_kemper_lobby',name:'John D. Kemper Hall • West Lobby',
  district:'ENGINEERING',campusId:1063,origin:kemperSouth,detailRadius:325,
  architecturalStyle:'Curved curtain wall, teal stair and recessed lounge lighting',
  references:['https://intranet.engineering.ucdavis.edu/kemper-lobby','https://localwiki.org/davis/Kemper_Hall']
};

export function build(kit){
  const {box,sign,cyl}=kit,solid={solid:true};
  box(35.4,.085,8.6,0,-.036,4.22,'concrete');
  box(35.46,.18,17,0,-.052,-8.5,'stuccoTrim');
  box(35.46,.25,17,0,9.71,-8.5,'white');
  box(35.46,9.7,.22,0,4.84,-16.97,'stuccoTrim',solid);
  box(35.46,.23,8.6,0,4.36,-12.72,'white');
  for(const side of [-1,1]){
    box(.18,9.72,17,side*17.66,4.86,-8.5,'stuccoTrim',solid);
    box(8.56,7.8,.32,side*13.45,13.47,0,'stucco');
    for(const y of [11.6,14.5,17.14]) box(8.57,.12,.43,side*13.45,y,.02,'stuccoTrim');
    const door=side*12.26;
    for(let j=0;j<4;j++){
      const x=side*(10.2+2.05*j);

      const jamb=j===1||j===2;
      box(.1,jamb?6.67:9.62,.19,x-1.02*side,jamb?6.28:4.8,0,'teal');
      if(j!==1){
        const shift=j===0?-.31:j===2?.31:0;
        box(2.03-Math.abs(shift)*2,2.94,.05,x+side*shift,1.47,0,'clearGlass',solid);
      }
      box(2.03,6.65,.05,x,6.28,0,'clearGlass');
    }
    for(const d of [-1,1]){
      box(.12,3,.17,door+1.64*d,1.5,0,'teal');
      box(.86,.09,.15,door+2.11*d,1.14,.1,'steel');
    }
    box(.4,9.6,.28,side*17.52,4.8,0,'stuccoTrim');
    for(const y of [2.98,5.16,7.35,9.57]) box(8.51,.13,.2,side*13.45,y,0,'teal');
    box(6.86,.31,2.65,side*12.57,3.31,1.19,'terracotta');
    sign('JOHN D. KEMPER HALL OF ENGINEERING','',6.82,.4,side*12.57,3.32,2.54,{bg:'#932e36',fg:'#fff9e5'});
    box(3,.08,5,door,.016,1,'concrete');
    studyTable(kit,side*7.05,0,-6.34);
    // Furniture groups in the event lounge.
    for(const d of [-1,1]){
      const x=side*8.4+d*3.6;
      box(1.32,.1,.82,x,.45,-12.25,'espresso');
      box(.78,.42,.5,x,.21,-12.25,'wood');
      for(const sense of [-1,1]){
        const z=-12.25+sense*1.42,mat=d*side*sense>0?'terracotta':'ochre';
        box(1,.44,.88,x,.25,z,mat,solid);
        box(1,.7,.2,x,.71,z+sense*.41,mat);
        for(const arm of [-1,1]) box(.12,.16,.84,x+arm*.49,.59,z,'wood');
      }
    }
    box(4.7,1.52,.13,side*8.6,2.16,-16.78,'espresso');
    for(let i=-3;i<=3;i++) box(.46,1.1,.09,side*8.6+i*.62,2.17,-16.67,'bronze');
    box(.6,4.25,.6,side*9.31,2.15,-8.53,'stucco');
  }
  for(let j=-2;j<=2;j++){
    const x=j*6.64;
    for(const d of [-1,1]){
      box(6.62,.1,.18,x,4.16,-12.66+d*3.62,'windowWarm');
      box(.18,.1,7.22,x+d*3.17,4.16,-12.66,'windowWarm');
    }
    box(6.22,.18,6.94,x,4.19,-12.66,'stuccoTrim');
  }
  for(let i=-8;i<=8;i++) for(let j=0;j<4;j++)
    box(.38,.012,.38,i*2,.046,-9.36-j*2,'concreteDark');
  sign('THE BRUCE & MARIE WEST LOBBY','',9.5,.48,0,4.02,-8.56,{ry:Math.PI,bg:'#236565'});
  // Tangents through the surveyed seven-panel bow.
  const arc=[[-9.18,0],[-6.76,1.4],[-4.16,2.36],[-1.42,2.85],[1.36,2.86],[4.1,2.38],[6.72,1.44],[9.18,0]];
  for(let i=1;i<arc.length;i++){
    const [a,b]=arc[i-1],[u,v]=arc[i],w=Math.hypot(u-a,v-b);
    const x=(a+u)/2,z=(b+v)/2,ry=Math.atan2(b-v,u-a);
    box(w,9.64,.052,x,4.82,z,'clearGlass',{ry,solid:true});
    box(.13,14.5,.23,a,7.25,b,'teal',{ry});
    box(w+.1,4.88,.21,x,12.04,z,'teal',{ry});
    box(w+.14,2.97,.43,x,15.9,z,'stucco',{ry});
    for(let j=1;j<=6;j++) box(w+.11,.12,.24,x,j*2.4,z,'teal',{ry});
    for(const y of [14.55,17.18]) box(w+.18,.2,.62,x,y,z,'stuccoTrim',{ry});
    box(w+.22,.17,3,x,9.61,z-1.42,'white',{ry});
    box(w+.22,.14,3,x,-.033,z-1.42,'stuccoTrim',{ry});
    windowBar(kit,x-.55*Math.sin(ry),0,z-.55*Math.cos(ry),w-.05,ry);
  }
  for(let j=0;j<24;j++){
    const t=(j+.5)/24,[x,z,ry]=kemperStep(t),h=(j+1)*.17;
    box(2.42,.18,.43,x,h-.09,z,'stuccoTrim',{ry});
    for(const d of [-1,1]){
      const [u,v]=kemperStep(t,5+d*1.19);
      box(.13,.43,.44,u,h-.15,v,'teal',{ry});
      if(j%2===0) cyl(.04,.04,1.08,u,h+.5,v,'teal',{segs:6});
      for(const y of [.42,.72,1.04]) box(.072,.084,.49,u,h+y,v,'teal',{ry,rx:-Math.atan2(.17,(5+d*1.19)*Math.PI/48)});
    }
  }
  box(7,.24,3.54,-8.5,3.96,-2.23,'concrete');
  for(const z of [-3.94,-.52]){
    box(7,.3,.15,-8.5,4,z,'teal');
    box(7,.08,.08,-8.5,5.1,z,'teal');
    for(let j=0;j<=7;j++) box(.05,1,.05,-5-j,4.61,z,'teal');
  }
  box(.16,3.95,3.54,-12,6,-2.23,'stucco',solid);
  box(.13,2.65,1.8,-11.88,5.41,-2.23,'wood');
  kit.interact({id:'WEST_LOBBY',lx:3.8,lz:-10,radius:2.15,effect:'SHOWCASE',
    label:'Press E · West Lobby',title:'Kemper Hall',subtitle:'College of Engineering',
    toast:'Take the curved staircase for a view across the engineering courtyard.'});
}

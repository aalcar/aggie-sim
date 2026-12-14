const solid={solid:true};
export function fitness(kit){
  const {box,cyl,sign}=kit;
  box(63,.07,32,-1,.09,33,'concreteDark');
  for(const x of [-26,-16,-6,4,14,24]){
    box(.34,8.8,.34,x,4.4,31,'white',solid);
    for(const z of [24,38,45]){
      cyl(.035,.035,1.65,x,7.64,z,'steel',{segs:6});
      kit.ring(1.73,1.89,x,6.81,z,'white',{rx:-Math.PI/2});
    }
  }
  for(const z of [23,37]) for(let i=0;i<7;i++){
    const x=-26+i*5,active=i===6 && z===23;
    box(3.73,.13,5,x,.17,z,'woodLight');
    box(2.65,.045,1.21,x,.25,z+1.63,'darkMetal');
    box(2.34,.15,.14,x,2.67,z-.72,'gold');
    for(const d of [-1,1]){
      box(.14,2.52,.14,x+d*1.01,1.47,z-.72,'darkMetal',solid);
      box(.16,.15,1.9,x+d*1.01,2.68,z,'gold');
      box(.14,2.52,.14,x+d*1.01,1.47,z+.72,'darkMetal',solid);
      for(let k=0;k<3;k++) cyl(.27,.27,.19,x+d*1.23,.63+k*.64,z-.71,['navy','pubGreen','hotRed'][k],{rz:Math.PI/2,segs:12});
    }
    const bar=cyl(.032,.032,2.96,x,1.49,z+.66,'steel',{rz:Math.PI/2,dynamic:active});
    const plates=[-1,1].map(d=>cyl(.28,.28,.25,x+d*1.21,1.49,z+.66,'navy',{rz:Math.PI/2,dynamic:active}));
    if(active){
      kit.interact({id:'ARC_LIFT',lx:x,lz:z+2,radius:2.4,effect:'SHOWCASE',cooldownMs:4700,
        label:'Press E · Start a set',title:'Strength training',subtitle:'Three reps',toast:'Three controlled reps on the platform.'});
      kit.animate(({activeZone,activeBoost})=>{
        const h=1.49+(activeZone==='ARC_LIFT'?.74*Math.sin(3*Math.PI*activeBoost)**2:0);
        bar.setPos(x,h,z+.66);
        plates.forEach((p,j)=>p.setPos(x+(2*j-1)*1.21,h,z+.66));
      });
    }
  }
  sign('STRENGTH','PLATFORMS   •   FREE WEIGHTS',10,1.75,-10,5,49.58,{ry:Math.PI});
  for(let j=0;j<10;j++){
    const x=9+j*2.38;
    for(const z of [21,27,34]){
      box(1.12,.32,2.31,x,.36,z,'steel',solid);
      box(.87,.04,2.12,x,.53,z,'darkMetal');
      for(const d of [-1,1]){
        box(.084,1.22,.11,x+.49*d,1,z-.8,'darkMetal');
        box(.087,.084,1.16,x+.49*d,1.36,z-.35,'steel');
      }
      box(1,.58,.18,x,1.57,z-.86,'darkMetal',{rx:-.27});
      box(.77,.37,.18,x,1.58,z-.81,'teal',{rx:-.27});
    }
    box(.67,.17,1.44,x,.25,43,'darkMetal',solid);
    cyl(.42,.42,.19,x,.73,42.65,'steel',{rz:Math.PI/2});
    box(.12,.91,.13,x,.77,43.31,'steel');
    box(.31,.13,.38,x,1.22,43.31,'darkMetal');
    box(.72,.12,.1,x,1.31,42.56,'darkMetal');
  }
  kit.interact({id:'ARC_CARDIO',lx:18,lz:24,radius:2.25,effect:'SPEED_SURGE',
    label:'Hold E · Sprint interval',holdDurationMs:1100,title:'Cardio interval',subtitle:'ARC',
    toast:'Sprint boost earned on the treadmill.',surgeSeconds:8,surgeSpeed:11});
  // Crag beside the link to the four-court hall.
  box(12,.38,7,-16.6,.24,7,'navy');
  for(let i=-2;i<=2;i++){
    const x=-16.6+i*2.32,h=9.8-Math.abs(i);
    box(2.38,h,1.15,x,h/2,4.8,i%2?'sandstone':'concrete',solid);
    for(let k=0;k<12;k++){
      const dx=.78*Math.sin(i*7+k*4);
      kit.sphere(.16,x+dx,.81+k*(h-1.1)/12,5.38,['teal','gold','navy','hotRed'][(k+i+4)%4]);
    }
    cyl(.023,.023,h,x,h/2,5.88,'white',{segs:6});
  }
  box(12,.26,2.5,-16.6,9.92,4.76,'steel',solid);
  kit.interact({id:'ARC_CLIMB',lx:-16.6,lz:7.42,radius:2.5,effect:'ELEVATOR',holdDurationMs:1800,
    label:'Hold E · Climb the wall',title:'Summit',subtitle:'ARC climbing wall',toast:'You topped out! Press E to descend.',
    teleportWorld:{x:-898.6,z:-105.24,y:10.11}});
  kit.interact({id:'ARC_DESCEND',lx:-16.6,ly:10.14,lz:4.76,radius:2.4,yRadius:1.8,effect:'ELEVATOR',
    label:'Press E · Descend',title:'Belay',subtitle:'Back to the mats',toast:'Back on the climbing mat.',
    teleportWorld:{x:-898.6,z:-102.58,y:.55}});
}

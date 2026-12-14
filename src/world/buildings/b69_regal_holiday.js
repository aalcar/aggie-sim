export const META={
  id:'B69_REGAL_HOLIDAY',slug:'b69_regal_holiday',name:'Regal Davis Holiday and 1st & F Garage',
  district:'DOWNTOWN_DAVIS',campusId:null,origin:{x:815.1,z:-62.1,yaw:.215},detailRadius:390,
  architecturalStyle:'Exposed concrete theater and parking decks with red pipe rails',
  references:['https://www.regmovies.com/theatres/regal-davis-holiday-1814',
    'https://davisdowntown.com/parking/',
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=38.54236,-121.73968&heading=255']
};
export function build(kit){
  const {box,sign}=kit,solid={solid:true},east=Math.PI/2;
  // Recessed cinema under the upper decks, open north drive and corner stair.
  box(40.2,8.82,45,-1.94,4.41,1.33,'concrete',solid);
  box(45.8,.12,60.3,0,.016,0,'concreteDark');
  box(4.65,.12,61,25.2,.019,0,'concrete');
  box(50.9,.13,4.25,2.5,.016,32.3,'concrete');
  for(let j=0;j<14;j++) box(4.59,.012,.03,25.2,.082,-29+j*4.5,'concreteDark');
  for(const z of [-13,14]){
    box(.63,.16,3,24.35,.57,z,'wood');
    box(.09,.49,3,24.06,.86,z,'wood');
    for(const d of [-1,1]) box(.58,.42,.13,24.34,.31,z+d*1.22,'steel');
  }
  for(const y of [9,12.42]){
    box(45.9,.49,60.5,0,y,0,'concrete',solid);
    for(let i=-4;i<=4;i++) box(45.8,.43,.45,0,y-.41,i*6,'concrete');
    for(const d of [-1,1]){
      box(46,.82,.38,0,y+.58,d*30,'concrete');
      box(.38,.82,60,d*22.76,y+.58,0,'concrete');
      box(45.97,.17,.28,0,y+1.09,d*30.1,'hotRed');
      box(.28,.17,60.1,d*22.87,y+1.09,0,'hotRed');
      for(let j=0;j<=17;j++) box(5.4,.025,.108,17*d,y+.26,-26+j*3,'white');
    }
  }
  for(const d of [-1,1]){
    for(let i=-4;i<=4;i++) box(1.05,13.69,1.02,d*22.46,6.84,i*7.42,'concrete',solid);
    for(let i=-2;i<=2;i++) box(1.06,13.69,1.07,i*7.5,6.84,d*29.67,'concrete',solid);
    box(.31,.31,51,d*22.39,4.83,3.82,'hotRed');
    box(44.8,.31,.31,0,4.83,29.72*d,'hotRed');
  }
  // Open stairs on First Street with alternating flights and landings.
  for(let j=0;j<4;j++){
    const d=j%2?1:-1,z=26.4+d*1.24;
    for(let i=0;i<13;i++) box(.55,.19,2.22,15+d*(i-6)*.5,j*2.25+(i+.5)*2.25/13,z,'concrete');
    box(1.8,.22,4.65,15+d*4.05,(j+1)*2.25,26.4,'concrete');
    box(7,.11,.1,15,j*2.25+2.06,z+1.1*d,'hotRed',{rz:d*.335});
    for(let k=-5;k<=5;k++) box(.05,.96,.06,15+k*.55,j*2.25+1.6+d*k*.19,z+1.1*d,'hotRed');
  }
  for(let i=-4;i<=4;i++){
    box(.13,3.17,1.54,18.26,1.65,i*1.64,'hotRed');
    box(.11,2.8,1.36,18.38,1.7,i*1.64,'teal');
    box(.078,.09,1.32,18.48,1.22,i*1.64,'steel');
  }
  box(4.9,.31,15,20.48,3.55,0,'hotRed');
  const red={bg:'#48242a',fg:'#ff6645',border:'#f0af69',ry:east};
  sign('REGAL','DAVIS HOLIDAY',11.8,2.64,22.99,5.36,0,red);
  sign('PARKING','1ST & F',6.4,1.86,23.06,6.8,-25.77,red);
  sign('P','',1.48,1.7,23.09,3.1,-22.35,{ry:east});
  for(const d of [-1,1]) for(let i=0;i<4;i++){
    const z=d*(9+i*3.9);
    box(.17,2.32,1.72,18.24,2.14,z,'darkMetal');
    box(.11,2.03,1.43,18.38,2.14,z,['navy','ochre','teal','brick'][i]);
    box(.1,.78,.86,18.46,2.38,z,i%2?'gold':'copper',{rx:.4});
    box(.1,.15,1.16,18.51,1.53,z,'white');
    box(1.87,.12,1.22,20.3,8.4,z,'windowWarm');
  }
  for(let i=0;i<7;i++){
    const z=-21+i*6;
    for(const d of [-1,1]){
      box(4.48,.8,1.91,17*d,13.21,z,'steel');
      box(2.6,.65,1.72,17*d,13.9,z,'teal');
    }
  }
  kit.interact({id:'REGAL_MARQUEE',lx:20.5,lz:0,radius:3.3,effect:'SHOWCASE',
    label:'Press E · Regal Davis Holiday',title:'Regal Davis Holiday',subtitle:'101 F Street',
    toast:'The cinema and the First & F garage share a single building.'});
}

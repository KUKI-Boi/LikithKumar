import * as T from 'three';

const sea = -1.65;
const tau = 2 * Math.PI;
const ivory = 0xffefcb, chalk = 0xfffbec, iron = 0x263f44, glass = 0x366d78;
const red = 0xd84d31, oxide = 0x9f3827, tile = 0xec7846, brass = 0xf4b548;
const marine = 0x20737a, mint = 0x76bfb1, pine = 0x235e54, leaf = 0x548969;
const timber = 0x975c3f, planks = 0xcb9261, slate = 0x606961;

// Bake the painted pieces of each rigid assembly into a single draw call.
const cube = new T.BoxGeometry();
const stone = new T.DodecahedronGeometry(1);
const up = new T.Vector3(0, 1, 0);
const material = new T.MeshStandardMaterial({
  vertexColors: true, flatShading: true, side: T.DoubleSide, roughness: .87
});

class Assembly {
  xyz = [];
  rgb = [];

  triangle(color, a, b, c) {
    this.xyz.push(...a, ...b, ...c);
    const {r,g,b: blue} = new T.Color(color);
    for (let i = 0; i < 3; i++) this.rgb.push(r,g,blue);
  }

  quad(color, a, b, c, d) {
    this.triangle(color,a,b,c);
    this.triangle(color,c,d,a);
  }

  place(shape, color, center, size, rotation) {
    const transform = new T.Matrix4().compose(center, rotation, size);
    const vertex = new T.Vector3();
    const {r,g,b} = new T.Color(color);
    const count = shape.index ? shape.index.count : shape.attributes.position.count;
    for (let i = 0; i < count; i++) {
      const index = shape.index ? shape.index.getX(i) : i;
      vertex.fromBufferAttribute(shape.attributes.position,index).applyMatrix4(transform);
      this.xyz.push(vertex.x,vertex.y,vertex.z);
      this.rgb.push(r,g,b);
    }
  }

  box(x,y,z,w,h,d,color,yaw = 0) {
    this.place(cube,color,new T.Vector3(x,y,z),new T.Vector3(w,h,d),
      new T.Quaternion().setFromAxisAngle(up,yaw));
  }

  beam(start,end,width,color,depth = width) {
    const a = new T.Vector3(...start), b = new T.Vector3(...end);
    const delta = b.clone().sub(a);
    const size = new T.Vector3(width,delta.length(),depth);
    const rotation = new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    this.place(cube,color,a.lerp(b,.5),size,rotation);
  }

  drum(x,y,z,top,bottom,h,color,n = 12) {
    const base = y-h/2, cap = y+h/2;
    for (let i=0;i<n;i++) {
      const a = i*tau/n, b = (i+1)*tau/n;
      const lowA = [x+bottom*Math.sin(a),base,z+bottom*Math.cos(a)];
      const lowB = [x+bottom*Math.sin(b),base,z+bottom*Math.cos(b)];
      const highA = [x+top*Math.sin(a),cap,z+top*Math.cos(a)];
      const highB = [x+top*Math.sin(b),cap,z+top*Math.cos(b)];
      this.triangle(color,lowA,lowB,highA);
      if (top > 0) {
        this.triangle(color,highA,lowB,highB);
        this.triangle(color,[x,cap,z],highA,highB);
      }
    }
  }

  mesh(scene, name, shadows = true) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry,material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = shadows;
    scene.add(mesh);
    return mesh;
  }
}

function lifebuoy(model,x,y,z,radius) {
  function point(angle,r) {
    return [x+r*Math.cos(angle),y+r*Math.sin(angle),z];
  }
  for (let i=0;i<16;i++) {
    const a = i*tau/16, b = (i+1)*tau/16;
    model.quad(i%4===0 ? chalk : red,point(a,radius),point(b,radius),
      point(b,radius*.58),point(a,radius*.58));
  }
}

function balcony(model,x,y,z,radius,count) {
  function point(i,h) {
    return [x+Math.sin(i*tau/count)*radius,y+h,z+Math.cos(i*tau/count)*radius];
  }
  for (let i=0;i<count;i++) {
    model.beam(point(i,0),point(i,.61),.05,iron);
    for(const h of [.22,.61]) model.beam(point(i,h),point(i+1,h),.047,iron);
  }
}

function observatory(model) {
  const x = -21, z = -7;
  model.drum(x,.18,z,3.15,3.35,.36,slate,20);
  model.drum(x,1.47,z,2.98,2.98,2.34,ivory,20);
  model.drum(x,2.62,z,3.08,3.08,.24,red,20);
  model.drum(x,3.06,z,2.98,2.98,.77,glass,20);
  model.drum(x,3.47,z,3.33,3.33,.17,ivory,20);
  model.drum(x,3.63,z,2.66,2.66,.32,iron,20);
  balcony(model,x,3.54,z,3.27,20);
  for (let i=0;i<20;i++) {
    const a=i*tau/20;
    model.box(x+2.98*Math.sin(a),3.06,z+2.98*Math.cos(a),.092,.79,.12,ivory,a);
    if (i%2===0 && i!==0) {
      model.box(x+3*Math.sin(a),1.54,z+3*Math.cos(a),.8,1.18,.11,marine,a);
      model.box(x+3.07*Math.sin(a),1.54,z+3.07*Math.cos(a),.07,1.15,.06,ivory,a);
      model.box(x+3.07*Math.sin(a),1.54,z+3.07*Math.cos(a),.8,.08,.06,ivory,a);
    }
  }
  model.box(x,1.22,-4.03,1.35,2.16,.19,marine);
  model.box(x,1.62,-3.91,.91,.68,.08,glass);
  model.box(x,2.42,-3.79,1.87,.16,.76,red);
  for (let i=0;i<3;i++) model.box(x,.05+i*.1,-3.42-i*.21,1.74,.1,.46,slate);

  // Copper dome with an open shutter and a brass telescope.
  const heading = .77;
  function onDome(theta, angle, radius = 2.58) {
    return [
      x+Math.sin(heading+angle)*Math.cos(theta)*radius,
      3.74+Math.sin(theta)*radius,
      z+Math.cos(heading+angle)*Math.cos(theta)*radius
    ];
  }
  const panels = [marine,0x368987,0x409590,0x318281];
  for (let i=0;i<24;i++) {
    const a = i*tau/24, b = (i+1)*tau/24;
    const color = i===0 || i===23 ? iron : panels[i%4];
    for (let j=0;j<6;j++) {
      const low = j*tau/24, high = (j+1)*tau/24;
      model.quad(color,onDome(low,a),onDome(low,b),onDome(high,b),onDome(high,a));
      if (i===1 || i===23) model.beam(onDome(low,a),onDome(high,a),.105,mint);
    }
  }
  const barrel = length => onDome(.65,0,length);
  model.beam(barrel(2.05),barrel(4.5),.72,ivory);
  for (const length of [2.8,3.9,4.48]) model.beam(barrel(length-.16),barrel(length),.84,brass);
  model.beam(barrel(4.49),barrel(4.56),.62,iron);
}

function gable(model,x,z,width,depth,y,rise) {
  for (const sign of [-1,1]) {
    const end = z+sign*depth/2;
    model.triangle(red,[x-width/2,y,end],[x,y+rise,end],[x+width/2,y,end]);
    const eave = x+sign*(width/2+.25);
    const far = z-depth/2-.33, near = z+depth/2+.33;
    model.quad(red,[x,y+rise,far],[x,y+rise,near],[eave,y-.09,near],[eave,y-.09,far]);
    model.beam([x,y+rise,near],[eave,y-.09,near],.18,ivory);
    model.beam([eave,y-.09,far],[eave,y-.09,near],.16,oxide);
    for(let i=0;i<=10;i++) {
      const line = far+i*(near-far)/10;
      model.beam([x,y+rise+.02,line],[eave,y-.07,line],.052,tile);
    }
  }
  model.box(x,y+rise+.035,z,.19,.16,depth+.87,oxide);
}

function boathouse(model) {
  // Raised boat shed with an open front bay and its own covered side workshop.
  const front = -4.3;
  model.box(0,.1,-7,7.12,.2,5.8,slate);
  model.box(-.93,1.89,-7.15,4.84,3.42,5.22,iron);
  for (const x of [-2.88,1.02]) {
    model.box(x,1.9,-7,.94,3.66,5.4,marine);
    for (let i=-1;i<=1;i++) model.box(x+i*.24,1.92,front,.045,3.46,.04,mint);
    for (const d of [-.43,.43]) model.box(x+d,1.92,front+.035,.13,3.6,.12,ivory);
  }
  model.box(-.93,3.52,-7,4.84,.44,5.42,marine);
  model.box(-.93,3.29,front+.05,4.84,.18,.19,ivory);
  model.box(-.93,3.73,front+.04,4.88,.14,.17,ivory);
  gable(model,-.93,-7,4.84,5.4,3.74,1.67);
  model.box(-.93,4.35,front+.018,.91,.72,.12,ivory);
  model.box(-.93,4.35,front+.09,.77,.57,.051,glass);
  model.box(-.93,4.35,front+.14,.07,.59,.05,ivory);
  model.box(-.93,4.35,front+.14,.78,.07,.05,ivory);
  lifebuoy(model,-2.86,1.74,front+.17,.38);

  // Tender on cradles inside the bay.
  for (const s of [-1,1]) {
    const x = -.93+s*1.17;
    model.beam([-.93,.29,-4.07],[x,1.35,-4.07],.15,timber);
    model.quad(red,[-.93,.57,-3.66],[x,1.35,-4.77],[x,1.66,-4.77],[-.93,1.86,-3.66]);
    model.beam([x,1.66,-4.77],[-.93,1.86,-3.66],.12,ivory);
    model.beam([x,1.34,-4.76],[-.93,1.54,-3.65],.11,marine);
  }
  model.box(-.93,1.97,-4.5,1.26,.6,.36,ivory);
  model.box(-.93,2.05,-4.3,.99,.29,.08,glass);
  model.box(-.93,2.31,-4.53,1.49,.1,.76,marine);
  model.box(-.93,2.56,-4.45,.075,.49,.08,iron);
  model.box(-.93,2.84,-4.45,.2,.14,.16,brass);

  model.box(2.48,1.49,-7.02,1.97,2.7,5.27,ivory);
  model.box(2.48,1.29,-4.36,1.04,2.21,.14,marine);
  model.box(2.48,1.74,-4.28,.78,.76,.06,glass);
  model.box(2.48,2.59,-4.17,1.67,.12,.97,red);
  for (const z of [-5.43,-7.11,-8.79]) {
    model.box(3.49,1.67,z,.11,1.4,1.28,marine);
    model.box(3.55,1.67,z,.08,1.21,1.09,glass);
    model.box(3.61,1.67,z,.07,1.21,.08,ivory);
    model.box(3.61,1.67,z,.07,.08,1.11,ivory);
    model.box(3.61,.96,z,.24,.1,1.37,timber);
  }
  model.quad(oxide,[1.45,3.52,-9.87],[1.45,3.52,-4.1],[3.78,2.78,-4.1],[3.78,2.78,-9.87]);
  model.box(3.77,2.76,-6.98,.12,.15,5.87,tile);
  for (let i=0;i<9;i++) {
    const z = -4.13-i*.71;
    model.beam([1.47,3.54,z],[3.78,2.8,z],.055,tile);
  }
  model.box(1.91,3.69,-8.41,.59,2,.62,ivory);
  model.box(1.91,4.71,-8.41,.69,.19,.72,red);
  model.box(1.91,4.86,-8.41,.55,.12,.55,iron);
  // Square glazed cupola with a small pennant.
  model.box(-.93,5.47,-7.75,1.04,1.36,1.04,ivory);
  for (const s of [-1,1]) {
    model.box(-.93+s*.53,5.8,-7.75,.05,.48,.78,glass);
    model.box(-.93,5.8,-7.75+s*.53,.78,.48,.05,glass);
  }
  model.drum(-.93,6.39,-7.75,0,.97,.55,red,4);
  model.beam([-.93,6.6,-7.75],[-.93,7.53,-7.75],.064,iron);
  model.triangle(brass,[-.93,7.5,-7.75],[-.93,7.09,-7.75],[.18,7.27,-7.83]);
}

function lighthouse(model) {
  const x = 21, z = -7;
  model.drum(x,.22,z,2.46,2.66,.44,slate,16);
  for (let i=0;i<5;i++) {
    const r = 2.26-i*.237;
    model.drum(x,1.27+i*1.7,z,r-.237,r,1.7,i%2 ? red : ivory,16);
    if (i>0) {
      const a = (i-2)*.44;
      model.box(x+(r-.12)*Math.sin(a),1.27+i*1.7,z+(r-.12)*Math.cos(a),.37,.73,.15,iron,a);
    }
  }
  model.box(x,1.41,-4.97,1.05,2.08,.43,marine);
  model.box(x,2.46,-4.99,1.44,.19,.72,iron);
  model.box(x,.14,-4.29,1.68,.28,1.1,slate);
  model.box(x,.34,-4.64,1.51,.22,.79,slate);
  model.drum(x,8.97,z,1.79,1.1,.44,ivory,16);
  model.drum(x,9.27,z,1.82,1.82,.18,iron,16);
  balcony(model,x,9.35,z,1.74,16);
  model.drum(x,9.57,z,1.04,1.12,.44,red,12);
  model.drum(x,10.42,z,.91,.91,1.33,0xffdb87,12);
  for (let i=0;i<12;i++) {
    const a = tau*i/12;
    model.box(x+.92*Math.sin(a),10.41,z+.92*Math.cos(a),.07,1.33,.07,iron);
  }
  model.drum(x,11.07,z,1.21,1.21,.16,iron);
  model.drum(x,11.57,z,.19,1.26,.91,red);
  model.drum(x,12.42,z,.046,.06,1.01,iron,6);
  model.drum(x,12.95,z,.1,.16,.21,brass,8);
}

function evergreen(model,x,y,z,h) {
  model.drum(x,y+h*.21,z,h*.025,h*.042,h*.42,timber,6);
  model.drum(x,y+h*.43,z,0,h*.268,h*.52,pine,7);
  model.drum(x,y+h*.62,z,0,h*.222,h*.48,0x347761,7);
  model.drum(x,y+h*.8,z,0,h*.16,h*.4,leaf,7);
}

function boulder(model,x,y,z,r,angle) {
  const rotation = new T.Quaternion().setFromEuler(new T.Euler(angle,.5*angle,1));
  model.place(stone,angle>3 ? slate : 0x8b9380,new T.Vector3(x,y,z),
    new T.Vector3(r,.79*r,1.17*r),rotation);
}

function quay(model,x) {
  model.box(x,-1.31,-7,13.06,.66,12.07,0x657665);
  model.box(x,-.12,-7,13.13,.21,12.15,0xd4ae81);
  for (const s of [-1,1]) {
    for (const z of [-2.2,-5.3,-8.4,-11.5]) {
      model.drum(x+s*6.6,-.81,z,.15,.16,2.08,timber,8);
      model.drum(x+s*6.6,.17,z,.17,.17,.1,ivory,8);
    }
    const offset = s*x > 0 ? 1.3 : 0;
    evergreen(model,x+s*4.64,0,-10.91,4.74+offset);
    evergreen(model,x+s*5.66,0,-8.66,3.25+offset);
    evergreen(model,x+s*3.01,0,-11.98,2.69);
    for (let i=0;i<6;i++) {
      const z = -8-i*.87;
      boulder(model,x+s*(5.21+.32*Math.cos(i)),.02,z,.46+i*.05,2.65*i);
    }
    // Bed of sea grass and low flowering tufts along the back edge.
    model.box(x+s*4.72,.03,-10.16,3.19,.08,4.89,0x8aa663);
    for (let i=0;i<7;i++) {
      const dx = x+s*(3.82+.35*Math.sin(i*11));
      model.drum(dx,.21,-8.46-.54*i,.04,.32,.46,leaf,6);
      model.drum(dx,.45,-8.46-.54*i,.12,.13,.13,i%2 ? tile : brass,6);
    }
  }
}

function pier(model,x,z,length) {
  for(let i=0;i<length;i++) model.box(x,-.67,z+i*.45,1.65,.19,.42,i%2 ? planks : 0xd39a68);
  for(const sign of [-1,1]) {
    const side = x+sign*.73;
    model.box(side,-.84,z+length*.225-.2,.16,.2,length*.45,timber);
    for(let i=0;i<length;i+=4) {
      model.drum(side,-1.02,z+i*.45,.108,.14,1.5,timber,7);
      model.drum(side,-.3,z+i*.45,.11,.11,.11,ivory,7);
    }
  }
}

function offshore(model) {
  for (let i=0;i<13;i++) {
    const x = -82+i*10.83;
    const z = -39 + Math.sin(i*8.12)*9;
    const r = 3.8+2.64*Math.cos(i*1.4);
    const h = 1.45+r*.29;
    model.drum(x,sea+h*.43,z,r*.72,r*1.18,h,slate,9);
    model.drum(x,sea+h*.92,z,r*.52,r*.76,h*.26,leaf,9);
    for (let j=0;j<6;j++) {
      const a = j*tau/6;
      evergreen(model,x+.41*r*Math.sin(a),sea+h,z+.42*r*Math.cos(a),2.65+r*.7*Math.sin(i+j)**2);
      boulder(model,x+r*Math.sin(a),sea,z+r*Math.cos(a),.5+.69*Math.cos(i*j)**2,a);
    }
  }
  for (let i=0;i<110;i++) {
    const x = Math.sin(i*12.15)*61;
    const z = Math.cos(i*2.49)*31;
    if (z<-13 || z>6 || Math.abs(x)>30) {
      model.box(x,sea+.018,z,.43+1.9*Math.sin(i)**2,.016,.048+i%3*.022,0xa0d5c8,.08);
    }
  }
}

function sailboat(scene,x,z,yaw,size,color) {
  const boat = new Assembly();
  for (const s of [-1,1]) {
    const edge = [[s*.66,.2,-1.72],[s*.77,.24,.59],[0,.51,2.2]];
    for (let i=1;i<edge.length;i++) {
      const a = edge[i-1], b = edge[i];
      boat.quad(color,a,b,[b[0]*.55,-.25,b[2]*.88],[a[0]*.55,-.25,a[2]*.88]);
      boat.beam(a,b,.09,ivory);
    }
    boat.triangle(planks,edge[0],edge[1],[0,.24,-1.72]);
    boat.triangle(planks,edge[1],edge[2],[0,.24,-1.72]);
  }
  boat.box(0,.08,-1.71,1.34,.32,.09,color);
  boat.box(0,.48,-.66,1.08,.49,1.43,ivory);
  boat.box(0,.65,-.66,1.13,.17,1.47,glass);
  boat.box(0,.78,-.66,1.21,.09,1.58,ivory);
  boat.beam([0,.3,.15],[0,4.98,.15],.077,timber);
  boat.triangle(chalk,[0,4.8,.09],[-.31,1.23,-1.86],[0,1.21,.09]);
  boat.triangle(ivory,[0,4.29,.21],[.39,.79,1.98],[0,.79,.21]);
  boat.triangle(color,[0,5,.15],[0,4.61,.15],[0,4.78,-.78]);
  const mesh = boat.mesh(scene,'Moored sailboat');
  mesh.position.set(x,sea,z);
  mesh.rotation.y = yaw;
  mesh.scale.setScalar(size);
  return mesh;
}

function gulls(scene) {
  const birds = new Assembly();
  for(const [x,y,z] of [[0,0,0],[-1.16,.45,-1.18],[1.21,.12,-1.92]]) {
    for(const s of [-1,1]) {
      birds.triangle(chalk,[x,y,z+.19],[x,y,z-.19],[x+s*.51,y+.17,z]);
      birds.triangle(chalk,[x+s*.28,y+.09,z],[x+s*.51,y+.17,z],[x+s*.81,y+.08,z-.17]);
    }
  }
  return birds.mesh(scene,'Gulls',false);
}

export function createScenery(scene) {
  const harbor = new Assembly();
  for (const x of [-21,0,21]) quay(harbor,x);
  observatory(harbor);
  boathouse(harbor);
  lighthouse(harbor);
  harbor.box(0,-1.35,2,59.08,.65,7.1,0x657665);
  harbor.box(0,-.17,2,59.12,.28,7.16,0xcaa173);
  for(let x=-28;x<=28;x+=3) {
    harbor.box(x,-1,5.63,.23,1.95,.21,timber);
    harbor.box(x,-.24,5.65,.25,.17,.24,iron);
  }
  pier(harbor,-10.5,-7.05,13);
  pier(harbor,10.5,-7.05,13);
  pier(harbor,-14,5.65,9);
  pier(harbor,15.5,5.65,9);
  harbor.mesh(scene,'Tide Station');
  const islands = new Assembly();
  offshore(islands);
  islands.mesh(scene,'Outer reefs',false);

  const boats = [
    sailboat(scene,-8.77,-5.31,-.04,.84,red),
    sailboat(scene,12.16,-5.05,.06,.8,marine),
    sailboat(scene,-14,-19.5,-1.05,1.35,marine),
    sailboat(scene,4,-20.3,.87,1.13,red),
    sailboat(scene,25,-16,-1.1,.94,red)
  ];
  const flock = gulls(scene);
  return elapsed => {
    for(const [i,boat] of boats.entries()) {
      boat.position.y = sea+.066*Math.sin(elapsed*1.52+i*4);
      boat.rotation.z = .047*Math.sin(elapsed*1.26+i);
      boat.rotation.x = .022*Math.cos(elapsed*1.12+i);
    }
    const phase = elapsed*.108;
    flock.position.set(24*Math.sin(phase),5.5+Math.sin(phase*4),-15+6*Math.cos(phase));
    flock.rotation.y = Math.atan2(24*Math.cos(phase),-6*Math.sin(phase));
    flock.rotation.z = .17*Math.cos(phase*4);
  };
}


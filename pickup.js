import * as T from 'three';
import { createWheel } from './wheel.js';

// The side elevation is our drafting grid. The axle centers are 310 px apart.
// Points are [distance from centerline, row, column], in the reference's pixels.
export const tireRadius = .33;
const scale = tireRadius / 48;
const wheelRow = 270;
const wheelColumns = [842, 1152];
const midColumn = 997;
const trackRadius = 103;
export const rideHeight = .31 - 16 / (4 * 38);
export const wheelLocations = wheelColumns.flatMap(z =>
  [-1, 1].map(side => [side * trackRadius * scale, (z - midColumn) * scale])
);

const paint = 0xf98b3e;
const shoulder = 0xff9f53;
const lower = 0xe37b38;
const seam = 0x9f5027;
const black = 0x202022;
const tube = 0x303032;
const steel = 0x505053;
const lens = 0xfff2c6;
const sides = [-1, 1];
const point = ([x, y, z]) => new T.Vector3(x, wheelRow - y, z - midColumn);

// Bake the fixed details together so even the small hardware costs only a
// few draw calls per truck. The four moving wheels have independent pivots.
function buildBody() {
  const shell = new T.Group();
  const solid = new T.MeshStandardMaterial({
    side: T.DoubleSide, vertexColors: true, roughness: .68, metalness: .04
  });
  const glass = new T.MeshStandardMaterial({
    side: T.DoubleSide, transparent: true, opacity: .52, roughness: .32,
    color: 0x5c606a, depthWrite: false
  });
  const lit = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .61, emissive: 0xffe8af, emissiveIntensity: .20
  });
  lit.name = "Pickup lamps";
  const batches = new Map();
  function add(geo, color, material = solid) {
    if (!batches.has(material)) batches.set(material, { positions: [], normals: [], colors: [], painted: [] });
    const batch = batches.get(material);
    const { position, normal } = geo.attributes;
    const rgb = new T.Color(color);
    const count = geo.index ? geo.index.count : position.count;
    for (let i = 0; i < count; i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      batch.positions.push(position.getX(j), position.getY(j), position.getZ(j));
      batch.normals.push(normal.getX(j), normal.getY(j), normal.getZ(j));
      // Darken recessed lower bodywork and the underside of the sills.
      let shade = 1;
      if (color === paint) shade = .77 + .23*T.MathUtils.smoothstep(position.getY(j),14,99);
      if (color === black || color === tube) shade = .50 + .50*T.MathUtils.smoothstep(position.getY(j),0,90);
      batch.painted.push([paint,shoulder,lower].includes(color)?1:0);
      batch.colors.push(rgb.r*shade, rgb.g*shade, rgb.b*shade);
    }
    geo.dispose();
  }
  function face(color, corners, material) {
    const geo = new T.BufferGeometry().setFromPoints(corners.map(point));
    const indices = [];
    for (let i = 2; i < corners.length; i++) indices.push(0, i - 1, i);
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(geo, color, material);
  }
  function block(color, center, w, h, d) {
    add(new T.BoxGeometry(w, h, d).translate(...point(center).toArray()), color);
  }
  function rod(color, radius, start, end, segments = 10, material = solid, endRadius = radius) {
    const a = point(start), b = point(end);
    const direction = b.clone().sub(a);
    const geo = new T.CylinderGeometry(endRadius, radius, direction.length(), segments);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), direction.normalize()));
    geo.translate(...a.lerp(b, .5).toArray());
    add(geo, color, material);
  }
  function pipe(color, radius, path) {
    for (let i = 1; i < path.length; i++) {
      rod(color, radius, path[i - 1], path[i]);
      if (i < path.length - 1) {
        const ball = new T.SphereGeometry(radius, 8, 6);
        add(ball.translate(...point(path[i]).toArray()), color);
      }
    }
  }
  // Join corresponding edges of successive cross-sections.
  function strip(color, left, right) {
    for (let i = 1; i < left.length; i++) {
      face(color, [left[i - 1], left[i], right[i], right[i - 1]]);
    }
  }
  function cross(width, y, z) {
    return [[-width,y,z], [width,y,z]];
  }
  function span(color, rows) {
    const edges = rows.map(row => cross(...row));
    strip(color, edges.map(e => e[0]), edges.map(e => e[1]));
  }
  function inset(corners, fraction) {
    const center = [0,1,2].map(axis => corners.reduce((sum,p) => sum + p[axis], 0) / corners.length);
    return corners.map(p => p.map((n,i) => n + (center[i] - n) * fraction));
  }
  function windowPane(corners, rim) {
    const inside = inset(corners, rim);
    strip(tube, [...corners,corners[0]], [...inside,inside[0]]);
    face(0xffffff, inside, glass);
  }

  // Frame, axles and the dark inner wheel wells.
  block(black,[0,251,1000],115,25,430);
  block(tube,[0,261,1001],124,9,189);
  block(black,[0,241,1220],158,15,31);
  block(tube,[0,236,985],145,26,210);
  for (const z of wheelColumns) {
    rod(black,6,[-99,270,z],[99,270,z]);
    rod(black,16,[0,270,z-12],[0,270,z+12],10);
    block(black,[0,232,z],125,66,102);
    for (const s of sides) {
      rod(black,6,[s*77,194,z],[s*77,266,z]);
      rod(tube,4,[s*36,279,z],[s*88,268,z]);
      for (let y=202; y<231; y+=5) rod(0x903f21,8,[s*77,y,z],[s*77,y+2.6,z]);
    }
  }

  // Sloping hood, recessed vent, crease lines and amber corner lights.
  span(paint,[[99,180,774],[97,175,785],[91,163,903],[90,160,910]]);
  const hoodRow = z => 175 - (z-785)*12/118;
  face(black,[[-24,hoodRow(845)-.6,845],[24,hoodRow(845)-.6,845],
              [27,hoodRow(878)-.6,878],[-27,hoodRow(878)-.6,878]]);
  for (let z=848; z<878; z+=5) rod(steel,1,[-23,hoodRow(z)-1,z],[23,hoodRow(z)-1,z]);
  for (const s of sides) {
    pipe(seam,1.15,[[s*88,178,783],[s*88,174,789],[s*82,163,897]]);
    pipe(shoulder,1.35,[[s*86,178,783],[s*86,174,789],[s*80,163,897]]);
    block(0x8e5227,[s*106,200,795],3,11,21);
    block(0xffb648,[s*108,200,795],2,7,17);
  }

  // The cab is hollow. Separate panes reveal the seats and mirror from either end.
  block(black,[0,180,983],169,31,144);
  block(0x363539,[0,157,925],166,10,36);
  for (const s of sides) {
    block(0x292a2e,[s*45,160,1031],47,33,13);
    rod(black,3,[s*45,151,1032],[s*45,135,1032]);
    block(0x37373b,[s*45,139,1032],29,19,12);
    block(0x39393b,[s*78,161,982],7,12,139);
  }
  const steering = new T.TorusGeometry(13,2.2,6,18);
  add(steering.rotateX(-.55).translate(...point([-46,154,947]).toArray()), black);
  block(black,[0,123,959],28,8,4);
  rod(tube,1.7,[0,109,963],[0,122,959]);
  span(paint,[[90,164,903],[90,158,907]]);
  span(paint,[[78,111,950],[76,105,956],
              [72,102,963],[72,102,1059],[76,105,1066],[79,110,1069]]);
  // Leave the windshield opening clear between the sill and the header.
  for (const s of sides) {
    face(paint,[[s*90,158,907],[s*78,111,950],[s*72,111,950],[s*83,158,907]]);
    face(paint,[[s*79,110,1069],[s*94,158,1087],[s*84,158,1087],[s*71,110,1069]]);
  }
  windowPane([[-84,159,905],[84,159,905],[73,111,949],[-73,111,949]],.17);
  span(paint,[[79,110,1069],[80,113,1070]]);
  windowPane([[-72,112,1070],[72,112,1070],[85,155,1086],[-85,155,1086]],.16);
  span(paint,[[93,154,1086],[96,160,1089],[96,217,1089]]);
  for (const s of sides) {
    pipe(black,1.6,[[s*15,161,903],[s*28,157,906],[s*69,157,906]]);
    rod(steel,.8,[s*15,160,902],[s*66,156,904]);
  }

  for (const s of sides) {
    const side = (x, y, z) => [s*x, y, z];
    const atCab = (y,z) => side(78 + (y-106)*.30,y,z);
    const outline = [atCab(166,905),atCab(106,955),atCab(106,1067),atCab(158,1087)];
    const opening = [atCab(165,919),atCab(116,964),atCab(116,1041),atCab(159,1038)];
    strip(paint,[...outline,outline[0]],[...opening,opening[0]]);
    windowPane(opening,.10);
    face(shoulder,[side(72,102,963),side(72,102,1059),outline[2],outline[1]]);
    face(paint,[side(72,102,963),outline[1],side(78,111,950),side(76,105,956)]);
    face(paint,[side(72,102,1059),side(76,105,1066),side(79,110,1069),outline[2]]);
    face(paint,[outline[1],side(78,111,950),side(90,158,907),outline[0]]);
    face(paint,[outline[2],side(79,110,1069),side(94,158,1087),outline[3]]);
    face(shoulder,[outline[0],outline[3],side(107,177,1088),side(107,182,905)]);
    // Each wheel opening follows the polygonal flare in the side drawing.
    const front = [[771,231],[781,233],[793,211],[803,202],[838,196],[869,199],[884,206],[898,222],[907,255]];
    const rear = [[1080,255],[1091,224],[1108,204],[1122,197],[1150,195],[1188,200],[1199,216],[1206,237],[1243,229]];
    for (const [index,arch] of [front,rear].entries()) {
      const path = arch.map(([z,y]) => side(106,y,z));
      const belt = arch.map(([z]) => side(index ? 104 : 107,index ? 177 : 190-(z-771)*.06,z));
      const top = arch.map(([z]) => {
        if (index) return side(86,157+(z-1080)*.01,z);
        if (z===771) return side(99,180,774);
        if (z===781) return side(97,175,785);
        return side(97-(z-785)*6/118,hoodRow(z),z);
      });
      strip(paint,path,belt);
      strip(shoulder,belt,top);
      const border = path.slice(index ? 0 : 1,index ? -1 : undefined);
      const inside = border.map(([,y,z]) => side(105,y+6,z+(wheelColumns[index]-z)*.055));
      const lip = border.map(([,y,z]) => side(117,y+2,z));
      strip(tube,border,lip);
      strip(black,lip,inside);
      strip(black,inside,inside.map(([,y,z]) => side(58,y,z)));
      face(0x101012,inside.map(([,y,z]) => side(58,y,z)));
    }
    face(lower,[side(106,231,771),side(106,233,781),side(97,246,780),side(106,216,770)]);
    face(black,[side(98,230,772),side(98,229,789),side(90,253,799),side(90,266,780),side(89,260,767)]);
    face(paint,[side(106,216,770),side(107,190,771),side(99,180,774),side(106,190,770)]);
    face(paint,[side(86,159,1243),side(104,177,1243),side(106,229,1243),side(98,232,1246),side(98,159,1246)]);
    face(paint,[side(86,157,1080),side(104,177,1080),side(107,177,1088),outline[3]]);
    face(lower,[side(106,237,1206),side(106,229,1243),side(98,232,1246),side(82,242,1205)]);
    face(black,[side(82,242,1205),side(98,232,1246),side(77,252,1232),side(73,255,1206)]);
    face(paint,[side(107,182,905),side(107,177,1088),side(106,255,1080),side(106,255,907)]);
    face(lower,[side(106,255,907),side(106,255,1080),side(98,261,1082),side(98,261,908)]);
    pipe(seam,.52,[side(96,166,912),side(108,182,913),side(107,246,915),side(107,249,918),side(107,249,1045),
                    side(107,245,1048),side(108,177,1049),side(94,158,1048),side(80,111,1049),side(80,111,963)]);
    block(black,side(109,187,1027),5,6,30);
    block(steel,side(112,186,1027),3,3,20);
    pipe(tube,2.3,[side(95,169,919),side(113,169,929),side(115,161,935)]);
    block(tube,side(113,156,938),16,27,9);
    block(0x929294,side(113,156,943),12,22,2);
    for (const offset of [-3,3]) rod(steel,1,side(113+offset,152,933),side(113+offset,164,933));
    rod(tube,4,side(107,261,907),side(107,261,1084));
    pipe(black,2.4,[side(103,264,910),side(110,274,918),side(110,274,969),side(103,264,978)]);
    block(steel,side(108,272,942),14,2,44);
  }

  // Lined bed, tailgate and the paired diagonal tubes at the back of the cab.
  block(black,[0,204,1160],184,12,148);
  for(let x=-75;x<=75;x+=15) block(0x303032,[x,197,1160],10,3,142);
  for(const s of sides) {
    block(lower,[s*80,180,1163],12,42,153);
    block(shoulder,[s*80,158,1163],13,5,153);
    pipe(tube,3.7,[[s*81,162,1091],[s*64,112,1079],[s*64,112,1136],[s*82,166,1219]]);
    for (const d of [0,1]) {
      // Clear the outer lip of the bed before bending in over the cargo floor.
      pipe(tube,4.3,[[s*111,261,1064+d*13],[s*(112+d*4),206,1085+d*10],
                     [s*109,178,1113+d*16],[s*92,156,1136+d*20],[s*(60+d*7),115+d*13,1177+d*12]]);
    }
  }
  rod(tube,3.8,[-64,112,1079],[64,112,1079]);
  block(paint,[0,195,1239],196,74,14);
  block(shoulder,[0,163,1241],191,10,14);
  block(lower,[0,192,1246],138,36,2);
  block(paint,[0,191,1248],126,27,2);
  block(tube,[0,180,1251],21,6,4);
  block(steel,[0,177,1251],20,2,4);
  block(0xc7c3b6,[0,226,1249],35,15,4);
  for (const s of sides) {
    block(tube,[s*83,191,1249],16,32,5);
    block(0xad2f24,[s*83,186,1252],12,18,3);
    block(0xd44930,[s*83,181,1254],12,6,1);
    block(0xb5ae9d,[s*83,200,1252],12,8,3);
    pipe(black,4,[[s*92,217,1253],[s*92,234,1250],[s*88,234,1227]]);
    pipe(tube,4,[[s*101,217,1241],[s*96,217,1255],[s*43,217,1255],[s*25,237,1250],[0,237,1250]]);
  }
  rod(steel,7,[65,248,1180],[65,251,1243]);
  rod(black,5,[65,251,1243],[65,251,1244]);

  // Recessed grille, lights, tubular brush guard and tow eyes.
  span(paint,[[99,180,774],[106,190,770],[106,216,770],[97,246,780]]);
  block(black,[0,211,766],74,64,9);
  block(tube,[0,181,764],74,4,9);
  for(let y=183;y<=241;y+=6) block(tube,[0,y,760],69,3,6);
  for (const s of sides) {
    block(0x624b35,[s*74,199,769],51,25,5);
    block(black,[s*74,199,766],47,19,3);
    for(let i=-1;i<=1;i++) {
      const x=s*(74+i*15);
      rod(0xb09864,7.5,[x,199,766],[x,199,764]);
      rod(0xded6ae,6.6,[x,199,764],[x,199,762],12,lit,5.3);
      rod(lens,5.3,[x,199,762],[x,199,761],12,lit,4.6);
    }
    for(const y of [220,231]) {
      pipe(tube,3.6,[[s*34,y,761],[s*101,y,761],[s*108,y,767],[s*108,y,782]]);
    }
    pipe(black,4.2,[[s*39,173,761],[s*34,223,757],[s*29,261,765],[s*29,265,785]]);
    for(const x of [58,82]) rod(tube,2.3,[s*x,230,764],[s*x,255,773]);
    face(tube,[[s*33,248,778],[s*97,248,779],[s*93,268,785],[s*34,276,780]]);
    face(black,[[s*33,248,778],[s*34,276,780],[s*34,260,806],[s*33,241,802]]);
    const hook = new T.TorusGeometry(5,1.8,6,12);
    add(hook.translate(...point([s*20,257,766]).toArray()),steel);
    block(black,[s*20,251,768],6,8,7);
  }
  block(black,[0,259,786],154,10,29);
  block(tube,[0,267,790],65,17,20);
  pipe(black,2.3,[[-57,103,970],[-51,91,970],[51,91,970],[57,103,970]]);
  for (const x of [-38,-13,13,38]) {
    rod(tube,5,[x,90,978],[x,90,965],12,solid,11.5);
    rod(black,11.5,[x,90,965],[x,90,962],14);
    rod(0xc6a571,9.6,[x,90,962],[x,90,961],14);
    rod(0xcebd97,8.5,[x,90,961],[x,90,959],14,lit,7.7);
    rod(lens,7.7,[x,90,959],[x,90,957],14,lit,5.8);
    rod(0xfffdef,2.6,[x-2,88,957],[x-2,88,956.5],10,lit);
    rod(black,2.5,[x,98,970],[x,103,970]);
  }

  for (const [material, data] of batches) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));
    geo.setAttribute('painted',new T.Uint8BufferAttribute(data.painted,1));
    const part = new T.Mesh(geo, material);
    part.castShadow = part.receiveShadow = material === solid;
    shell.add(part);
  }
  shell.scale.setScalar(scale);
  shell.position.y = -rideHeight;
  return shell;
}

const bodyModel = buildBody();

export function makeWheel() {
  const wheel = createWheel();
  wheel.scale.setScalar(scale);
  return wheel;
}

export function makeTruck(withWheels = false) {
  const truck = new T.Group();
  truck.name = "Original orange pickup";
  truck.add(bodyModel.clone());
  if (withWheels) {
    for (const [x,z] of wheelLocations) {
      const wheel = makeWheel();
      wheel.position.set(x,-rideHeight,z);
      truck.add(wheel);
    }
  }
  return truck;
}

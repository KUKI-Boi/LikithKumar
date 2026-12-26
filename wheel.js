import * as T from 'three';

// Reference units: 48 from axle to tread and 20 from center to sidewall.
const rubber = new T.Color(0x343434);
const shoulder = new T.Color(0x2c2c2c);
const grooves = new T.Color(0x191919);
const paint = new T.Color(0xed7532);
const lip = new T.Color(0xff9550);
const recess = new T.Color(0x9d4824);
const steel = new T.Color(0x414041);
const turn = Math.PI * 2;

function buildWheel() {
  const positions = [];
  const colors = [];

  // Mirroring the winding along with the axle keeps both rim faces visible.
  for (const side of [-1, 1]) {
    function point(x, radius, angle) {
      return [side * x, radius * Math.cos(angle), radius * Math.sin(angle)];
    }

    function triangle(color, a, b, c) {
      if (side > 0) positions.push(...a, ...b, ...c);
      else positions.push(...a, ...c, ...b);
      for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
    }

    function quad(color, a, b, c, d) {
      triangle(color, a, b, c);
      triangle(color, a, c, d);
    }

    // Revolve a sequence of [axial offset, radius] pairs around the X axis.
    function profile(color, points, steps = 32, centerY = 0, centerZ = 0) {
      function vertex(pair, angle) {
        const [x, y, z] = point(...pair, angle);
        return [x, y + centerY, z + centerZ];
      }
      for (let i = 0; i < steps; i++) {
        const start = turn * i / steps;
        const end = turn * (i + 1) / steps;
        for (let j = 1; j < points.length; j++) {
          const inner = points[j - 1];
          const outer = points[j];
          const a = vertex(inner, start);
          const b = vertex(outer, start);
          const c = vertex(outer, end);
          triangle(color, a, b, c);
          if (inner[1] > 0) triangle(color, a, c, vertex(inner, end));
        }
      }
    }

    profile(grooves, [[17, 20], [18, 22], [18, 23]]);
    profile(rubber, [[18, 23], [19, 25], [20, 31], [20, 36], [19, 40], [17, 43]]);
    profile(grooves, [[17, 43], [13, 45.5], [0, 45.5]]);

    // Offset the shoulder blocks half a pitch from the center chevrons.
    const pitch = turn / 28;
    function treadBlock(angle, x1, x2, r1, r2, slope) {
      const width = pitch * .78;
      const top = [
        point(x1, r1, angle), point(x1, r1, angle + width),
        point(x2, r2, angle + slope + width), point(x2, r2, angle + slope)
      ];
      const base = [
        point(x1, r1 - 4, angle), point(x1, r1 - 4, angle + width),
        point(x2, r2 - 4, angle + slope + width), point(x2, r2 - 4, angle + slope)
      ];
      quad(shoulder, ...top);
      for (let i = 0; i < 4; i++) {
        const next = (i + 1) % 4;
        quad(grooves, top[i], base[i], base[next], top[next]);
      }
    }
    for (let i = 0; i < 28; i++) {
      treadBlock(i * pitch, .4, 8.7, 48, 47.6, .087);
      treadBlock((i + .5) * pitch, 9.3, 18.9, 47.6, 43.2, -.043);
    }

    // The recessed disc shows through the eight openings in the stamped rim.
    profile(grooves, [[8, 0], [8, 17], [13, 17]]);
    profile(recess, [[13, 16], [17.5, 17.4]]);
    profile(paint, [[17.5, 17.4], [18.5, 18], [18.5, 20]]);
    profile(lip, [[18.5, 20], [18, 21], [17, 21]]);
    profile(paint, [[15, 6], [15, 10.5], [13, 11]]);
    for (let i = 0; i < 8; i++) {
      const a = turn * i / 8;
      const left = point(13, 11, a - .19);
      const right = point(13, 11, a + .19);
      const outerLeft = point(13, 16.5, a - .125);
      const outerRight = point(13, 16.5, a + .125);
      quad(paint, left, outerLeft, outerRight, right);
      quad(recess, left, point(10, 11, a - .19), point(10, 16.5, a - .125), outerLeft);
      quad(recess, outerRight, point(10, 16.5, a + .125), point(10, 11, a + .19), right);
    }
    profile(steel, [[18.7, 0], [18.7, 5.2], [18, 6.2]], 12);
    profile(grooves, [[18, 6.2], [15, 6.2]], 12);
    for (let i = 0; i < 6; i++) {
      const angle = turn * i / 6;
      profile(grooves, [[16.5, 0], [16.5, 1.2], [15, 1.2]], 6,
        8.1 * Math.cos(angle), 8.1 * Math.sin(angle));
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const wheelGeometry = buildWheel();
const wheelMaterial = new T.MeshStandardMaterial({vertexColors: true, roughness: .82});

export function createWheel() {
  const wheel = new T.Mesh(wheelGeometry, wheelMaterial);
  wheel.castShadow = wheel.receiveShadow = true;
  return wheel;
}

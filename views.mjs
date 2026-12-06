// Whole-cube rotation views, derived from 3D facelet coordinates.
// Facelet index = face*9 + row*3 + col, faces U,R,F,D,L,B as pictured in cube.mjs's net.
// A view rotates the cube in space, then relabels colours so the centres sit on their own
// faces again: a conjugation in the cubie group, mapping face turns to face turns.
const FACES = 'URFDLB';
const FACE_NORMALS = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
function faceletPos(face, r, c) {
  switch (face) {
    case 0: return [c-1, 1, r-1];      // U: rows B->F, cols L->R
    case 1: return [1, 1-r, 1-c];      // R: cols F->B
    case 2: return [c-1, 1-r, 1];      // F
    case 3: return [c-1, -1, 1-r];     // D: rows F->B
    case 4: return [-1, 1-r, c-1];     // L: cols B->F
    case 5: return [1-c, 1-r, -1];     // B: cols R->L
  }
}
const key = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX = new Map();
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
  INDEX.set(key(faceletPos(f, r, c), FACE_NORMALS[f]), f * 9 + r * 3 + c);

/** Build {perm, faceMap} for a rotation R on (x,y,z). perm: rotatedString[j] = originalString[perm[j]]. */
export function makeRotation(R) {
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const src = f * 9 + r * 3 + c;
    const dst = INDEX.get(key(R(faceletPos(f, r, c)), R(FACE_NORMALS[f])));
    perm[dst] = src;
  }
  const faceMap = FACE_NORMALS.map(n => {
    const rn = R(n);
    return FACE_NORMALS.findIndex(m => m[0] === rn[0] && m[1] === rn[1] && m[2] === rn[2]);
  });
  return { perm, faceMap };
}
export const ROT_X = makeRotation(([x, y, z]) => [x, -z, y]);   // U/D axis -> F/B axis
export const ROT_Z = makeRotation(([x, y, z]) => [-y, x, z]);   // U/D axis -> L/R axis
/** The view of facelet string s under rotation rot: permute, then relabel letters by faceMap. */
export function applyView(s, rot) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) out[j] = FACES[rot.faceMap[FACES.indexOf(s[rot.perm[j]])]];
  return out.join('');
}
/** Map a move number through a rotation's face map (power unchanged: proper rotations preserve chirality). */
export const mapMove = (m, faceMap) => faceMap[(m / 3) | 0] * 3 + (m % 3);
/** Inverse of a move number. */
export const invMove = (m) => ((m / 3) | 0) * 3 + (m % 3 === 1 ? 1 : 2 - (m % 3));
/** The inverse cube in cubie form. */
export function invCube(Cube, c) {
  const o = new Cube();
  for (let i = 0; i < 8; i++) { o.cp[c.cp[i]] = i; o.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { o.ep[c.ep[i]] = i; o.eo[c.ep[i]] = c.eo[i]; }
  return o;
}

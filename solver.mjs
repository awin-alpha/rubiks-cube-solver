// Multi-view two-phase solver: the kit baseline's search (twophase.mjs), driven over six
// views of the cube (three rotation axes x normal/inverse), each view's search continuing
// past its first solution under a fixed node budget. Node budgets only: no clock is read,
// so two runs of this program on the same set answer byte for byte the same.
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROT_X, ROT_Z, applyView, mapMove, invMove, invCube } from './views.mjs';

const VIEWS = [
  { rot: null, inv: false },
  { rot: ROT_X, inv: false },
  { rot: ROT_Z, inv: false },
  { rot: null, inv: true },
  { rot: ROT_X, inv: true },
  { rot: ROT_Z, inv: true },
];

function invFaceMap(faceMap) {
  const inv = new Array(6);
  for (let f = 0; f < 6; f++) inv[faceMap[f]] = f;
  return inv;
}

/** The cube a view solves, from the facelet string of the original. */
function viewCube(facelets, view) {
  let c = Cube.fromFacelets(facelets);
  if (c === null) return null;
  if (view.inv) c = invCube(Cube, c);
  if (view.rot) {
    const s = applyView(c.toFacelets(), view.rot);
    c = Cube.fromFacelets(s);
  }
  return c;
}

/** Map a view's solution back to moves on the original cube. */
function mapBack(moves, view) {
  let out = moves.slice();
  if (view.rot) {
    const inv = invFaceMap(view.rot.faceMap);
    out = out.map((m) => mapMove(m, inv));
  }
  if (view.inv) out = out.reverse().map(invMove);
  return out;
}

/** Merge adjacent turns of one face (powers add mod 4); repeat until stable. */
export function simplify(moves) {
  let ms = moves.slice();
  for (;;) {
    const out = [];
    let changed = false;
    for (const m of ms) {
      const f = (m / 3) | 0, p = m % 3;
      const last = out[out.length - 1];
      if (last !== undefined && ((last / 3) | 0) === f) {
        const q = ((last % 3) + 1) + (p + 1); // quarter turns 2..6
        out.pop();
        const r = q % 4;
        if (r !== 0) out.push(f * 3 + (r - 1));
        changed = true;
      } else out.push(m);
    }
    ms = out;
    if (!changed) return ms;
  }
}

/**
 * Solve one cube. quickNodes: per-view budget for a first solution; deepNodes: per-view
 * budget for the continued search, spent on the views whose first solution was shortest
 * (all of them, while the budget lasts). Returns the shortest verified move list found.
 */
export function solveCube(facelets, { quickNodes = 700000, deepNodes = 8000000, deepTotal = 24000000 } = {}) {
  initTables();
  const original = Cube.fromFacelets(facelets);
  if (original === null) return null;
  let best = null;
  const consider = (moves) => {
    if (moves === null) return;
    const cand = simplify(moves);
    const check = original.clone().apply(cand);
    if (check.isSolved() && (best === null || cand.length < best.length)) best = cand;
  };
  const firsts = [];
  for (const view of VIEWS) {
    const vc = viewCube(facelets, view);
    if (vc === null) continue;
    const r = solve(vc, { maxLength: 22, nodes: quickNodes, first: true });
    if (r.moves) {
      const back = mapBack(r.moves, view);
      firsts.push({ view, len: back.length });
      consider(back);
    } else firsts.push({ view, len: Infinity });
  }
  if (best === null) {
    // No view found a solution within the quick budget: spend a deep budget on view one.
    const vc = viewCube(facelets, VIEWS[0]);
    const r = solve(vc, { maxLength: 22, nodes: deepNodes * 2 });
    if (r.moves) consider(mapBack(r.moves, VIEWS[0]));
    return best;
  }
  // Deepen: shortest-first views first, under one shared node budget per cube, so the
  // whole set keeps its wall however the searches go.
  firsts.sort((a, b) => a.len - b.len);
  let left = deepTotal;
  for (const { view } of firsts) {
    if (best.length <= 14 || left <= 0) break;
    const vc = viewCube(facelets, view);
    const r = solve(vc, { maxLength: best.length - 1, nodes: Math.min(deepNodes, left) });
    left -= r.nodes;
    if (r.moves) consider(mapBack(r.moves, view));
  }
  return best;
}

export { moveName };

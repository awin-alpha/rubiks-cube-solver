# Rubik's Cube solver — rubiks-cube-solver-01-run-20261206

A multi-view two-phase solver. `main.ts` answers every instance of the set:
for each scrambled cube it runs the two-phase search (Herbert Kociemba's
algorithm as cubejs implements it; see NOTICE) over six views of the cube —
three rotation axes, each normal and inverse — first for a quick solution,
then, under a shared node budget, for shorter ones, and writes the shortest
solution it finds. All budgets count search nodes, never the clock, so the
program is deterministic: two runs on the same set answer identically.

Files: `main.ts` (driver), `solver.mjs` (view search), `views.mjs`
(rotation/inverse views), `cube.mjs` + `twophase.mjs` (the cube model and
two-phase tables/search, from the kit's house baseline, MIT).

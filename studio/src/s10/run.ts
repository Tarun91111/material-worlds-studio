// Beats 16 and 17 in one take: the wall sinks, 32 globes stand behind it; they light up on the three phrases; the Orb jumps down and draws the app icon.
import * as THREE from "three";
import type { V3, World } from "../kit/engine";
import type { Live } from "../film/segment";
import { PAPER_MOOD } from "../kit/moods";
import { ballGeo, group, mat, ORB_SKIN, paperSweep, RAD } from "../kit/parts";
import { orbActor } from "../film/orb";
import { scene } from "../a/common";
import { makeShelf } from "../s7/shelf"; import { boardY } from "../s7/layout";
import { phone9 } from "../s9/screen"; import { STAGE, toWorld, wallShift, worldCam as cam9 } from "../s9/moves";
import { makeArrow, makeIcon, makeName } from "./icon";
import { A, cam10, clock, ease, faceOrb, size, glow, LIT, mix, MID, orange, orbAt, phoneAway, room, SH, squash, STILL, turnOrb, wallUp, worldCam } from "./moves";

/** the small lamps only fill: no glint of them, or every globe would show nine white dots (same trick as the kit's dome light). Only this part's page is changed. */
const quietLamps = () => {
  const C = THREE.ShaderChunk as unknown as Record<string, string>; if (C.lights_fragment_begin.includes("lampSpec")) return;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/(getPointLightInfo\( pointLight[\s\S]*?)(RE_Direct\([^;]*;)/, `$1
		{ vec3 lampSpec = reflectedLight.directSpecular;
		#ifdef USE_CLEARCOAT
		vec3 lampCoat = clearcoatSpecularDirect;
		#endif
		$2
		reflectedLight.directSpecular = lampSpec;
		#ifdef USE_CLEARCOAT
		clearcoatSpecularDirect = lampCoat;
		#endif
		}`);
  if (!C.lights_fragment_begin.includes("lampSpec")) throw new Error("lamp patch missed");
};
export const run10 = (): Live => {
  quietLamps();
  const stage = group(); stage.applyMatrix4(STAGE); const near = paperSweep(undefined, 60, 60), far = paperSweep(undefined, 60, 60); far.position.set(40, -0.02, -42);
  const world: World = { scene: scene(near, far, stage), cam: cam9(A), mood: { ...PAPER_MOOD, key: { ...PAPER_MOOD.key }, dome: { ...PAPER_MOOD.dome }, shadow: { at: [0, 1.5, 0], area: 12 } } };
  const ph = phone9(), slide = group(ph.obj), orb = orbActor(), body = group(orb.obj), ball = new THREE.Mesh(ballGeo(RAD, 2, 1, 128), mat("#ff6c00", { ...ORB_SKIN, clearcoat: 0.5, envMapIntensity: 0.45 })); ball.castShadow = ball.receiveShadow = true; body.add(ball);
  const S = makeShelf(); S.obj.position.set(...SH); const icon = makeIcon(), name = makeName(), arrow = makeArrow(); stage.add(slide, body, S.obj, icon.obj, name.obj, arrow.obj);
  // what stands inside the globes has its own little lamp: it goes up and down with the globe
  const lamps = S.globes.map((g) => { const m = new Set<THREE.MeshPhysicalMaterial>(); g.inside.traverse((o) => { const q = (o as THREE.Mesh).material; for (const x of (Array.isArray(q) ? q : q ? [q] : []) as THREE.MeshPhysicalMaterial[]) if (x.userData.lamp) m.add(x); }); return [...m].map((x) => ({ x, i: x.emissiveIntensity })); });
  // light from the globes on wood, floor and Orb: one lamp for every four, in front of them
  const spill = [0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => { const l = new THREE.PointLight("#ffd9a0", 0, 13, 1.6); l.position.set(SH[0] + (c - 1.5) * 7, boardY(r * 2 + 1) - 0.1, SH[2] + 3.4); stage.add(l); const four = S.globes.map((g, i) => ({ g, i })).filter(({ g }) => Math.abs(g.at[0] - (c - 1.5) * 7) < 3.5 && Math.abs(g.at[1] - (boardY(r * 2 + 1))) < 4).map((x) => x.i); return { l, four }; }));
  const torch = new THREE.PointLight("#fff0dc", 0, 3.4, 1.5); stage.add(torch); // a small light that goes with the Orb while the room is dark
  const K0 = PAPER_MOOD.key.dir, turn = new THREE.Matrix4().extractRotation(STAGE), K1 = new THREE.Vector3(-0.62, 1, -0.6).applyMatrix4(turn).toArray() as V3, Q = new THREE.Quaternion();
  const update = (t0: number, d: number): World => {
    const t = Math.min(t0, STILL), v = cam10(t), up = wallUp(t), gone = ease(t, 110.98, 111.06), shelfOn = t > A && t < 117.95;
    near.visible = d >= gone; near.position.z = wallShift(t); near.scale.y = Math.max(1e-3, up);
    ph.pose(Math.min(t, 110.7), d); const w = phoneAway(t); slide.position.set(w.x + SH[0] * (1 - Math.cos(w.lean)), 1.68 * Math.sin(w.lean) - SH[0] * Math.sin(w.lean), 0); /* it leans on its own foot */ slide.rotation.z = w.lean; slide.visible = t < 111.95;
    const o = orbAt(t), s = squash(t), z = size(t); body.position.set(o[0], o[1] + 0.5 * (z - 1) - 0.5 * z * s * 1.6, o[2]); body.scale.set(z * (1 + s * 0.8), z * (1 - s * 1.6), z * (1 + s * 0.8)); torch.position.set(o[0] - 0.8, o[1] + 1.1, o[2] + 1.9); torch.intensity = 5 * (1 - room(t)); turnOrb(t, Q); orb.obj.quaternion.copy(Q); orb.face(faceOrb(t)); const k = orange(t); orb.obj.visible = d >= k; ball.visible = d < k;
    S.obj.visible = shelfOn; const dim = 1 - room(t);
    S.globes.forEach((g, i) => { const l = glow(i, t); if (shelfOn) g.update(clock(i, t), [v[0] - SH[0] - g.at[0], v[1] - g.at[1], v[2] - SH[2] - g.at[2]].map((x) => x / 1.6) as V3); g.light(mix(mix(0.8, 0.3, dim), 1.2, l)); for (const m of lamps[i]) m.x.emissiveIntensity = m.i * mix(mix(1, 0.4, dim), 1.75, l); });
    for (const p of spill) p.l.intensity = (shelfOn ? 1 : 0) * 11 * (p.four.reduce((a, i) => a + glow(i, t), 0) / 4) * (1 - ease(t, 116.6, 117.5));
    icon.update(t); name.update(t); arrow.update(t);
    // light: turned down for the shelf; for the last picture the key comes from the picture's upper left
    const M = world.mood, r = room(t), e = ease(t, 116.5, 117.7); M.key.i = PAPER_MOOD.key.i * mix(0.13, 1, r); M.dome.i = PAPER_MOOD.dome.i * mix(0.2, 1, r); M.key.dir = [mix(K0[0], K1[0], e), 1, mix(K0[2], K1[2], e)]; world.scene.environmentIntensity = PAPER_MOOD.env.i * mix(0.4, 1, r); M.vignette = mix(mix(0.14, 0.42, 1 - r), 0.12, e);
    const h = ease(t, 110.65, 111.2), f = ease(t, 111.5, 112.3), g = ease(t, 116.3, 116.9), c = (a: number[], b: number[], x: number) => a.map((q, i) => mix(q, b[i], x));
    const box = c(c(c([v[3] + 0.3, 1.5, -0.3, 9.4], [33, 4, -20, 30], h), [33, 7, SH[2] + 4, 21], f), [33, 1, mix(-22, MID[2], ease(t, 116.7, 117.4)), 22], g); if (t < 110.65) { const v0 = cam10(t); box[0] = v0[3] + 0.3; box[3] = Math.max(8.5, Math.min(14, Math.hypot(v0[0] - v0[3], v0[1] - v0[4], v0[2] - v0[5]) * 0.536 * 1.22)); }
    M.shadow = { at: toWorld([box[0], box[1], box[2]]), area: box[3] }; world.cam = worldCam(t); return world;
  };
  void LIT; return { update };
};

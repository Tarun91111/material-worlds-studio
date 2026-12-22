// Where the Spotify marble rests in part 1's jar at 33.07 s (read from the bake, without drawing anything).
import * as THREE from "three";
import type { V3 } from "../kit/engine";
import { readBake } from "../film/bake";
import BAKE from "../s1/jar.json";
/** ball 2 of the bake: APPS[1] in s1/jar.ts */
export const MARBLE_I = 1;
const o = new THREE.Object3D(); readBake(BAKE).at(MARBLE_I + 1, 33.07, o);
export const MARBLE = o.position.toArray() as V3;

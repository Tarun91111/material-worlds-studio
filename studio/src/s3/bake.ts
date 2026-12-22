// Finds the gumball storm (src/s3/storm.json). Run: sh src/s3/bake.sh. Needed again when the Orb's or the camera's way in the machine changes.
import { makeStorm } from "./candy";
let best = makeStorm(0, 0, 1); const t0 = Date.now(); for (let s = 1; Date.now() - t0 < 25000; s++) { const l = makeStorm(120000, 90, s); if (l.length > best.length) best = l; }
console.error("storm balls:", best.length); console.log(JSON.stringify(best));

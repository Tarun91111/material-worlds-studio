import type { World } from "../kit/engine";
import { billiard } from "./billiard";
import { gears } from "./gears";
import { gumballs } from "./gumballs";
import { ice } from "./ice";
import { lava } from "./lava";
import { clink, grid, jarPhone, silence, trapdoor, tremble } from "./paper";
import { pinball } from "./pinball";

/** Storyboard A in story order. The still id becomes the file name (- turns into _). */
export const STILLS_A: Record<string, () => World> = {
  "01-grid": grid, "02-tremble": tremble, "R1-trapdoor": trapdoor, "R2-pinball": pinball, "R3-gears": gears, "R4-break": billiard,
  "R5-ice": ice, "R6-lava": lava, "R7-gumballs": gumballs, "R8-silence": silence, "R9-clink": clink, "04-jar-phone": jarPhone,
};

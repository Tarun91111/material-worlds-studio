import React from "react";
import { Composition, Still } from "remotion";
import { Shot } from "./kit/Shot";
import type { World } from "./kit/engine";
import { STILLS_A } from "./a";
import { Film, frames } from "./film/Film";
import { SEGMENTS } from "./film/segments";

// one component per still, made once, because Remotion cannot pass functions as props
const wrap = (build: () => World): React.FC<{ samples?: number; bench?: number[] }> => ({ samples, bench }) => <Shot build={build} samples={samples} bench={bench} />;
const A = Object.entries(STILLS_A).map(([id, build]) => ({ id, C: wrap(build) }));
const WIDE: [number, number] = [1920, 1080];
type P = { samples?: number; px?: number; first?: number; pick?: number[] };
const F = SEGMENTS.map((seg) => ({ seg, id: seg.id.replaceAll("_", "-"), C: (({ samples, pick }) => <Film seg={seg} samples={samples} pick={pick} />) as React.FC<P> }));
export const Root: React.FC = () => <>
  {A.map(({ id, C }) => <Still key={id} id={id} component={C} width={1920} height={1080} defaultProps={{}} />)}
  {F.map(({ seg, id, C }) => <Composition key={id} id={id} component={C} width={(seg.size ?? WIDE)[0]} height={(seg.size ?? WIDE)[1]} fps={30} durationInFrames={frames(seg).end - frames(seg).first} defaultProps={{} as P}
    calculateMetadata={({ props }: { props: P }) => ({ width: Math.round(((seg.size ?? WIDE)[0] / 2) * (props.px ?? 1)) * 2, height: Math.round(((seg.size ?? WIDE)[1] / 2) * (props.px ?? 1)) * 2, props: { ...props, first: frames(seg).first } })} />)}
</>;

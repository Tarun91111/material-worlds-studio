import type { Segment } from "./segment";
import { S1 } from "../s1";
import { S2 } from "../s2";
import { S3 } from "../s3";
import { S5 } from "../s5";
import { S6 } from "../s6";
import { S7 } from "../s7";
import { S8 } from "../s8";
import { S9 } from "../s9";
import { S10 } from "../s10";
import { SHORT } from "../short";
import { PORTAL_TEST, TEST } from "./test";
/** Every part adds its list here. */
export const SEGMENTS: Segment[] = [TEST, PORTAL_TEST, ...S1, ...S2, ...S3, ...S5, ...S6, ...S7, ...S8, ...S9, ...S10, ...SHORT];

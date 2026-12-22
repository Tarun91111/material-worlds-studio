// Who is in the crowd and where. Pure data, shared by the bake and the scene.
import type { V3 } from "../kit/engine";
export const SEVEN = ["calculator", "calendar", "camera", "chrome", "claude", "clock", "contacts"] as const;
export const OTHERS = ["whatsapp", "spotify", "gmail", "reddit", "maps", "firefox", "photos", "telegram", "youtube", "brave", "instagram", "settings", "messages", "play", "ytmusic", "phone"] as const;
export const N7 = 7, slot = (j: number): V3 => [-3.92 + j * 1.16, 0.5, 3.0 - 0.02 * (j - 3) ** 2];
/** first the seven, at the front so that nobody stands in their way, then the others: loose places round the phone */
export const HOME: [number, number][] = [[-5.7, 1.45], [-4.4, 1.55], [-3.2, 1.15], [-2.45, 0.1], [2.6, 0.75], [3.75, 1.1], [4.95, 0.95],
  [-6.95, 0.7], [-5.9, 0.25], [3.7, -0.3], [-3.6, -0.15], [4.8, -0.25], [-5.3, -0.95], [-4.1, -1.25], [-2.8, -1.35], [6.95, 0.6], [5.95, 0.0], [-4.75, 0.35], [2.55, -1.5], [6.6, -1.15], [5.4, -1.35], [4.15, -1.5], [-6.5, -0.9]];

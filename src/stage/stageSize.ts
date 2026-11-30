/** The virtual stage every screen is laid out on. The real canvas scales it to fit the window. */
export const STAGE_WIDTH = 1280
export const STAGE_HEIGHT = 720

/** Largest scale at which the 16:9 stage fits inside the given box. */
export function fitScale(boxWidth: number, boxHeight: number): number {
  return Math.min(boxWidth / STAGE_WIDTH, boxHeight / STAGE_HEIGHT)
}

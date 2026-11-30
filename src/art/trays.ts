import type { Rgb } from './pixels'

/**
 * Tile trays: the racks every player's tiles stand in, one color for all four seats. Each venue's
 * kit starts on one (VENUES in venues.ts), and a player can swap it per venue (src/game/kits.ts).
 * Plum (anodized purple, like the family's real racks) is the Home Game's.
 */
export interface Tray {
  id: string
  name: string
  /** The flat top of the ledge and the back wall's top edge. */
  top: Rgb
  /** The front faces. */
  face: Rgb
  /** Edges and shadowed faces. */
  dark: Rgb
  /** A glint along the top edge (and the screw heads). */
  lit: Rgb
}

export const TRAYS: readonly Tray[] = [
  { id: 'plum', name: 'Plum', top: 0x8b3a8c, face: 0x6b2070, dark: 0x40104a, lit: 0xb468b2 },
  { id: 'walnut', name: 'Walnut', top: 0x9a6439, face: 0x6b3f24, dark: 0x3e2416, lit: 0xb87a4a },
  { id: 'bamboo', name: 'Bamboo', top: 0xecd08e, face: 0xd6b06a, dark: 0x9c7a3e, lit: 0xf8e6b8 },
  { id: 'lacquer', name: 'Black lacquer', top: 0x3a3442, face: 0x221e27, dark: 0x0e0c10, lit: 0xc9a24a },
  { id: 'navy', name: 'Navy', top: 0x3e5a9a, face: 0x253f78, dark: 0x13244a, lit: 0x7a96d0 },
  { id: 'mint', name: 'Mint', top: 0x9fe0c4, face: 0x5fb896, dark: 0x2f7a5e, lit: 0xd4f5e6 },
  { id: 'coral', name: 'Coral', top: 0xff9a8a, face: 0xe5685a, dark: 0x9c3a30, lit: 0xffc8bc },
  { id: 'pearl', name: 'Pearl', top: 0xfaf6ee, face: 0xddd6c8, dark: 0x9a9284, lit: 0xffffff },
  // Western red cedar, warmer and redder than the walnut: Rainier Lodge's rack.
  { id: 'cedar', name: 'Cedar', top: 0xc8784a, face: 0x9e5233, dark: 0x5c2c1a, lit: 0xe8a472 },
]

/** The tray with this id, or Plum for an unknown one. */
export function trayById(id: string): Tray {
  return TRAYS.find((t) => t.id === id) ?? TRAYS[0]
}

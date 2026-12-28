import type { Species } from './catalog'

// Rings of foliage around the trunk, from skirt to leader. Distances are in canopy radii.
type Ring = [fans: number, reach: number, lift: number, size: number, tone: number]
type Form = {
  palette: number[]
  depth: number
  rings: Ring[]
}

export const forms: Record<Species, Form> = {
  generic: {
    palette: [0x165642, 0x216b47, 0x358247, 0x529940, 0x77ad3d, 0x98bf43, 0xbdd64e, 0xdae66b],
    depth: 1,
    rings: [
      [10, 0.58, -0.08, 0.37, 2],
      [5, 0.36, 0.33, 0.41, 3],
      [1, 0, 0.58, 0.41, 5],
    ],
  },
  trembesi: {
    palette: [0x154944, 0x16624c, 0x247957, 0x418e55, 0x64a750, 0x8aba58, 0xb3ce61, 0xd7e988],
    depth: 0.62,
    rings: [
      [12, 0.64, -0.07, 0.32, 2],
      [8, 0.45, 0.09, 0.35, 3],
      [3, 0.16, 0.18, 0.37, 4],
    ],
  },
  ketapang: {
    palette: [0x494128, 0xb04f2f, 0xde7932, 0x687f37, 0x8ea538, 0xaebb47, 0xccd25b, 0xe7e87e],
    depth: 0.55,
    rings: [
      [10, 0.63, -0.43, 0.33, 1],
      [8, 0.47, 0.08, 0.31, 3],
      [5, 0.22, 0.55, 0.34, 4],
    ],
  },
  tabebuya: {
    palette: [0x524438, 0x7f5160, 0xac5071, 0xd96690, 0xef89aa, 0xffacc7, 0xffcad7, 0xffebe8],
    depth: 1.08,
    rings: [
      [8, 0.58, -0.2, 0.36, 2],
      [6, 0.42, 0.21, 0.36, 3],
      [4, 0.2, 0.59, 0.36, 4],
      [1, 0, 0.89, 0.29, 5],
    ],
  },
  angsana: {
    palette: [0x315236, 0x496e33, 0x718837, 0x94a735, 0xb5ba34, 0xe8bf33, 0xffdc3c, 0xffef86],
    depth: 1.25,
    rings: [
      [12, 0.71, -0.35, 0.23, 2],
      [8, 0.52, 0.03, 0.39, 3],
      [5, 0.31, 0.36, 0.4, 4],
      [1, 0, 0.56, 0.38, 5],
    ],
  },
  mangga: {
    palette: [0x153c31, 0x17523c, 0x1b6746, 0x258351, 0x409356, 0x6aaa4b, 0x97c062, 0xc0d778],
    depth: 1.18,
    rings: [
      [7, 0.5, -0.23, 0.42, 1],
      [7, 0.49, 0.17, 0.41, 2],
      [4, 0.24, 0.49, 0.42, 4],
    ],
  },
  'pucuk-merah': {
    palette: [0x174438, 0x286445, 0x43804a, 0x69984a, 0x94ad4c, 0xcc3f31, 0xf4673d, 0xff9962],
    depth: 1.35,
    rings: [
      [8, 0.54, -0.46, 0.36, 1],
      [7, 0.43, 0.03, 0.39, 2],
      [5, 0.31, 0.51, 0.34, 3],
      [2, 0.1, 0.94, 0.3, 5],
    ],
  },
}

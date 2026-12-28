import { campus, initial, type Campus } from '../engine/model'
import type { Copy, District } from './types'

const text = (en: string, id: string): Copy => ({ en, id })
interface Block {
  name: Copy
  task: Copy
  zoneNames: Copy[]
  origin: [number, number]
  roofs: [number, number, number, number, number][]
  prefixes: string | string[]
  counts: number[][]
  times?: string[]
  objective?: District['objective']
  date: string
  year: number
  budget: number
}

// The clinic entrance faces the market road from its south side.
export function isClinic(districtIndex: number, buildingIndex: number) {
  return districtIndex === 4 && buildingIndex === 1
}

// A tile is 60 × 48 m. All tile geometry is translated once, never in the scoring loop.
const blocks: Block[] = [
  {
    name: text('Schoolyard', 'Halaman sekolah'),
    task: text(
      'Five trees, three busy places. Can you beat the row by the canteen?',
      'Lima pohon, tiga tempat ramai. Bisa mengalahkan barisan di kantin?',
    ),
    zoneNames: [text('Gate', 'Gerbang'), text('Canteen', 'Kantin'), text('Pick-up', 'Jemput')],
    origin: [0, 0],
    roofs: [],
    prefixes: 'GKJ',
    counts: initial.observations.map((o) => o.students),
    date: initial.date,
    year: 10,
    budget: 5,
  },
  {
    name: text('Sports grounds', 'Kompleks olahraga'),
    task: text(
      'The stands fill up after class. Follow the afternoon shadows before you plant.',
      'Tribun penuh usai sekolah. Perhatikan arah bayangan sore sebelum menanam.',
    ),
    zoneNames: [text('Parking', 'Parkir'), text('Field', 'Lapangan'), text('Stands', 'Tribun')],
    origin: [60, 0],
    roofs: [
      [3, 12, 10, 19, 6],
      [47, 26, 10, 12, 5],
    ],
    prefixes: 'PFT',
    counts: [
      [45, 25, 10],
      [55, 65, 25],
      [45, 40, 95],
    ],
    date: '2026-07-26',
    year: 8,
    budget: 5,
  },
  {
    name: text('School route', 'Jalan sekolah'),
    task: text(
      'December sun, four trees. Shelter the bus queue and the crossing as the sun turns south.',
      'Empat pohon di bulan Desember. Naungi antrean bus dan penyeberang saat matahari condong ke selatan.',
    ),
    zoneNames: [text('Bus stop', 'Halte'), text('Crossing', 'Penyeberangan'), text('Sidewalk', 'Trotoar')],
    origin: [0, -48],
    roofs: [
      [1, 3, 8, 12, 5],
      [49, 32, 9, 12, 7],
    ],
    prefixes: 'BCS',
    counts: [
      [80, 45, 20],
      [20, 55, 35],
      [55, 25, 70],
    ],
    date: '2026-12-21',
    year: 8,
    budget: 4,
  },
  {
    name: text('Neighbourhood', 'Permukiman'),
    task: text(
      'Homes cast long shadows. Find the gaps where a younger canopy still makes a difference.',
      'Bayangan rumah panjang. Cari celah yang masih bisa dinaungi tajuk muda.',
    ),
    zoneNames: [text('Homes', 'Rumah'), text('Play area', 'Area bermain'), text('Courtyard', 'Pelataran')],
    origin: [60, -48],
    roofs: [3, 47].flatMap((e) =>
      [4, 19, 34].map((n) => [e, n, 10, 9, 5] as [number, number, number, number, number]),
    ),
    prefixes: 'HRD',
    counts: [
      [48, 15, 25],
      [20, 55, 60],
      [18, 75, 45],
    ],
    date: '2026-05-09',
    year: 7,
    budget: 4,
  },
  {
    name: text('Market district', 'Pusat kecamatan'),
    task: text(
      'Shoppers arrive early, patients wait at noon. Keep every public space in the plan.',
      'Pasar ramai pagi hari. Pasien menunggu saat siang. Perhatikan semua ruang publik.',
    ),
    zoneNames: [text('Market', 'Pasar'), text('Clinic', 'Klinik'), text('Square', 'Alun-alun')],
    origin: [-60, -48],
    roofs: [
      [2, 4, 8, 11, 5],
      [42, 3, 14, 9, 7],
      [3, 33, 8, 10, 8],
      [44, 32, 13, 12, 6],
    ],
    prefixes: 'MQA',
    counts: [
      [97, 20, 18],
      [30, 95, 25],
      [15, 32, 77],
    ],
    date: '2026-11-25',
    year: 7,
    budget: 4,
  },
  {
    name: text('City centre', 'Pusat kota'),
    task: text(
      'Three trees left between high-rises. Avoid shade that buildings already provide.',
      'Tersisa tiga pohon di antara gedung tinggi. Hindari tempat yang sudah dinaungi gedung.',
    ),
    zoneNames: [text('Station', 'Stasiun'), text('City park', 'Taman'), text('Library', 'Perpustakaan')],
    origin: [-60, 0],
    roofs: [
      [2, 4, 11, 12, 15],
      [4, 26, 10, 16, 10],
      [46, 6, 10, 12, 13],
      [47, 28, 11, 12, 18],
    ],
    prefixes: 'UVW',
    counts: [
      [120, 30, 20],
      [32, 95, 68],
      [55, 50, 95],
    ],
    date: '2026-05-11',
    year: 7,
    budget: 3,
  },
  {
    name: text('Hospital', 'Rumah sakit'),
    task: text(
      'Patients walk between wards all day. Protect their route, especially at the noon changeover.',
      'Pasien berpindah antarbangsal sepanjang hari. Naungi jalur mereka, terutama saat pergantian siang.',
    ),
    zoneNames: [text('Ambulance bay', 'Area ambulans'), text('Patient route', 'Jalur pasien'), text('Garden', 'Kebun')],
    origin: [-60, 48],
    roofs: [
      [2, 4, 12, 28, 12],
      [4, 35, 10, 9, 6],
      [46, 14, 12, 28, 10],
    ],
    prefixes: ['HA', 'HP', 'HG'],
    counts: [
      [40, 52, 10],
      [20, 128, 30],
      [28, 80, 65],
    ],
    date: '2026-06-04',
    year: 8,
    budget: 4,
    objective: {
      goal: 'route',
      label: text('Patient route shade', 'Teduh jalur pasien'),
      rule: text(
        'Only the patient route counts, weighted by the number of people using it at each observation.',
        'Hanya keteduhan jalur pasien yang dihitung, dibobot menurut jumlah pengguna di tiap pengamatan.',
      ),
      blocked: [],
      clock: 1,
      efficient: 12.5,
      schedule: 62,
    },
  },
  {
    name: text('Bus terminal', 'Terminal bus'),
    task: text(
      'Arrivals peak at 08:30 and departures at 15:00. Cover both queues as the sun moves.',
      'Kedatangan memuncak pukul 08.30 dan keberangkatan pukul 15.00. Naungi kedua antrean.',
    ),
    zoneNames: [text('Arrivals', 'Kedatangan'), text('Transfers', 'Transit'), text('Departures', 'Keberangkatan')],
    origin: [0, 48],
    roofs: [
      [2, 4, 11, 40, 5],
      [47, 4, 11, 15, 6],
      [47, 29, 11, 15, 6],
    ],
    prefixes: ['TA', 'TT', 'TD'],
    counts: [
      [184, 34, 22],
      [38, 92, 40],
      [26, 43, 178],
    ],
    times: ['08:30', '12:00', '15:00'],
    date: '2026-06-16',
    year: 9,
    budget: 4,
    objective: {
      goal: 'rush',
      label: text('Weaker rush hour', 'Jam sibuk paling terik'),
      rule: text(
        'Compare shade at Arrivals at 08:30 with Departures at 15:00. The lower percentage is your score.',
        'Bandingkan keteduhan di Kedatangan pukul 08.30 dan Keberangkatan pukul 15.00. Persentase terendah menjadi skor.',
      ),
      blocked: [],
      clock: 0,
      efficient: 11,
      schedule: 37,
    },
  },
  {
    name: text('Industrial estate', 'Kawasan industri'),
    task: text(
      'Freight lanes close IF2, IF5, IL3, IL4 and IW2. Find room for three trees near the shifts.',
      'Jalur angkut menutup IF2, IF5, IL3, IL4, dan IW2. Tempatkan tiga pohon untuk pekerja.',
    ),
    zoneNames: [text('Factory gate', 'Gerbang pabrik'), text('Loading bay', 'Area muat'), text('Workshop', 'Bengkel')],
    origin: [60, 48],
    roofs: [
      [2, 3, 12, 18, 8],
      [2, 28, 12, 16, 9],
      [46, 4, 12, 40, 11],
    ],
    prefixes: ['IF', 'IL', 'IW'],
    counts: [
      [152, 47, 38],
      [35, 142, 58],
      [48, 60, 162],
    ],
    date: '2026-05-23',
    year: 8,
    budget: 3,
    objective: {
      goal: 'day',
      label: text('Shift schedule shade', 'Teduh sesuai jam kerja'),
      rule: text(
        'Maximize shade across all three work areas, weighted by the number of workers at each observation. Closed plots cannot be planted.',
        'Maksimalkan keteduhan tiga area kerja, dibobot menurut jumlah pekerja di tiap pengamatan. Titik tertutup tidak bisa ditanami.',
      ),
      blocked: ['IF2', 'IF5', 'IL3', 'IL4', 'IW2'],
      clock: 2,
      efficient: 5.7,
    },
  },
  {
    name: text('Metropolis', 'Metropolitan'),
    task: text(
      'The last four trees must reach people still in the sun. All 30 zones count.',
      'Empat pohon terakhir harus menaungi orang yang masih terpapar matahari. Semua 30 zona dihitung.',
    ),
    zoneNames: [text('Civic plaza', 'Plaza kota'), text('Transit hub', 'Pusat transit'), text('Promenade', 'Jalur pejalan')],
    origin: [120, 0],
    roofs: [
      [2, 3, 11, 13, 17],
      [3, 28, 11, 16, 14],
      [46, 5, 12, 17, 12],
      [47, 31, 11, 13, 19],
    ],
    prefixes: ['MC', 'MT', 'MP'],
    counts: [
      [165, 112, 58],
      [116, 172, 125],
      [80, 127, 185],
    ],
    date: '2026-06-21',
    year: 8,
    budget: 4,
    objective: {
      goal: 'city',
      label: text('City exposure sheltered', 'Paparan kota yang dinaungi'),
      rule: text(
        'Of the person-minutes left in the sun across 30 zones after buildings and earlier trees, what percentage do these four trees shade? The baseline uses your own city on this date.',
        'Dari menit-orang yang masih terpapar matahari di 30 zona setelah gedung dan pohon lama dihitung, berapa persen yang dinaungi empat pohon ini? Acuannya adalah kotamu pada tanggal ini.',
      ),
      blocked: [],
      clock: 1,
      efficient: 1.75,
    },
  },
]

function tile(b: Block, index: number): Campus {
  if (!index) return campus
  const [east, north] = b.origin
  const south = index === 2 || index === 4
  const zones = campus.zones.map((z, i) => ({
    ...z,
    id: b.prefixes[i],
    e: east + (south ? (i === 1 ? 24 : 12) : z.e),
    n: north + z.n,
  }))
  return {
    ...campus,
    zones,
    candidates: zones.flatMap((z) =>
      Array.from({ length: 6 }, (_, j) => ({
        id: z.id + (j + 1),
        e: z.e + 2 + 4 * j,
        n: z.n + (south ? -1 : 5),
      })),
    ),
    buildings: b.roofs.map(([e, n, width, depth, height]) => ({
      e: e + east,
      n: n + north,
      width,
      depth,
      height,
    })),
  }
}

export const districts: District[] = blocks.map((b, index) => ({
  index,
  e: b.origin[0],
  n: b.origin[1],
  name: b.name,
  task: b.task,
  zoneNames: b.zoneNames,
  site: tile(b, index),
  observations: initial.observations.map((o, i) => ({ ...o, time: b.times?.[i] ?? o.time, students: b.counts[i] })),
  objective: b.objective,
  date: b.date,
  year: b.year,
  budget: b.budget,
  target: [55, 32.9, 24.2, 34.7, 31.4, 53.25, 80, 45, 54, 6][index],
}))

export function objectiveFor(d: District) {
  return d.challenge ?? d.objective
}

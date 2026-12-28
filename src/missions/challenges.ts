import { districts } from './districts'
import type { Copy, District } from './types'

const text = (en: string, id: string): Copy => ({ en, id })
const [school, sports, route, homes, market, city, hospital, terminal, industry, metro] = districts

// These variants keep tile coordinates and IDs, including closed sites so both maps can mark them.
export const challenges: District[] = [
  {
    ...school,
    task: text(
      'Pipe repairs close K3. Use five trees to shade three busy school zones.',
      'Perbaikan pipa menutup K3. Naungi tiga zona ramai sekolah dengan lima pohon.',
    ),
    target: 55,
    challenge: {
      goal: 'day',
      label: text('School day shade', 'Teduh sepanjang hari sekolah'),
      rule: text(
        'The school score weights shade in all three zones by attendance at each observation.',
        'Skor sekolah membobot keteduhan di tiga zona menurut jumlah orang di tiap pengamatan.',
      ),
      blocked: ['K3'],
      clock: 1,
      efficient: 6.25,
    },
  },
  {
    ...sports,
    observations: [
      ...sports.observations.slice(0, 2),
      { time: '15:30', students: [30, 25, 150], minutes: 30 },
    ],
    task: text(
      'Kickoff moves to 15:30. Shade the stands for 150 spectators when the whistle blows.',
      'Laga mundur ke 15.30. Naungi tribun untuk 150 penonton saat pertandingan dimulai.',
    ),
    target: 60,
    challenge: {
      goal: 'match',
      label: text('Stands at 15:30', 'Tribun pukul 15.30'),
      rule: text(
        'Only the fraction of the stands shaded at kickoff counts. Other places still contribute to the city.',
        'Hanya persentase tribun yang teduh saat laga dimulai yang dinilai. Tempat lain tetap masuk skor kota.',
      ),
      blocked: [],
      clock: 2,
      efficient: 13.5,
      schedule: 33,
    },
  },
  {
    ...route,
    task: text(
      'The walking club leaves at noon. Join the shadows along the 24 m sidewalk without gaps.',
      'Klub jalan kaki berangkat pukul 12.00. Sambungkan bayangan di trotoar 24 m tanpa celah.',
    ),
    target: 60,
    challenge: {
      goal: 'walk',
      label: text('Longest shaded stretch', 'Jalur teduh terpanjang'),
      rule: text(
        'At noon, both central rows must be shaded across a 1 m lane. The longest unbroken run of half-metre steps divided by 24 m is your score.',
        'Pukul 12.00, kedua baris tengah jalur selebar 1 m harus teduh. Skor ialah deret langkah setengah meter terpanjang tanpa celah dibagi 24 m.',
      ),
      blocked: [],
      clock: 1,
      efficient: 16.5,
      schedule: 18.5,
    },
  },
  {
    ...homes,
    budget: 3,
    task: text(
      'The nursery cuts your budget from four trees to three. Keep the play area shaded when children visit.',
      'Jatah bibit turun dari empat menjadi tiga. Naungi area bermain saat anak-anak datang.',
    ),
    target: 48,
    challenge: {
      goal: 'play',
      label: text('Play area shade', 'Teduh area bermain'),
      rule: text(
        'Only shade in the play area counts, weighted by the number of children at each observation.',
        'Hanya keteduhan area bermain yang dinilai, dibobot menurut jumlah anak di tiap pengamatan.',
      ),
      blocked: [],
      clock: 2,
      efficient: 15,
      schedule: 29,
    },
  },
  {
    ...market,
    task: text(
      'A mobile clinic occupies Q4. Balance shade for the market, clinic and square.',
      'Klinik keliling menempati Q4. Ratakan keteduhan pasar, klinik, dan alun-alun.',
    ),
    target: 22,
    challenge: {
      goal: 'fair',
      label: text('Least shaded zone', 'Zona paling minim teduh'),
      rule: text(
        'Your score is the lowest of the three schedule-weighted percentages. Improve the weakest place first.',
        'Skor memakai persentase teduh berbobot jadwal yang terendah dari tiga zona. Dahulukan zona terlemah.',
      ),
      blocked: ['Q4'],
      clock: 1,
      efficient: 6.5,
      schedule: 29,
    },
  },
  {
    ...city,
    site: {
      ...city.site,
      buildings: [...city.site.buildings, { e: city.e + 3, n: city.n + 17, width: 10, depth: 8, height: 19 }],
    },
    task: text(
      'A new 19 m tower west of the park needs a water main at V3. Shade the gaps between buildings.',
      'Menara baru 19 m di barat taman butuh pipa di V3. Naungi celah antargedung.',
    ),
    target: 20,
    challenge: {
      goal: 'tower',
      label: text('Exposed time sheltered', 'Waktu terik yang dinaungi'),
      rule: text(
        'Of the person-minutes left in the sun before planting, what share do your three trees shade? Overlap with buildings earns nothing.',
        'Dari menit-orang yang terpapar matahari sebelum penanaman, berapa persen yang kini teduh? Bayangan yang berimpit dengan gedung tidak menambah skor.',
      ),
      blocked: ['V3'],
      clock: 2,
      efficient: 7,
    },
  },
  {
    ...hospital,
    task: text(
      'A ramp takes HP3. Keep the patient route shaded for both noon transfers and afternoon visits.',
      'Jalur landai menutup HP3. Naungi jalur pasien saat perpindahan siang dan kunjungan sore.',
    ),
    target: 72,
    challenge: {
      goal: 'patients',
      label: text('Two patient transfers', 'Dua waktu kunjungan'),
      rule: text(
        'The lower of the two patient route shade percentages at 12:00 and 15:00 counts. The ramp stays clear.',
        'Skor memakai persentase keteduhan jalur pasien yang lebih rendah pada pukul 12.00 dan 15.00. Jalur landai harus kosong.',
      ),
      blocked: ['HP3'],
      clock: 2,
      efficient: 19,
      schedule: 61,
    },
  },
  {
    ...terminal,
    observations: [
      { time: '09:00', students: [216, 32, 27], minutes: 30 },
      terminal.observations[1],
      { time: '15:30', students: [30, 47, 232], minutes: 30 },
    ],
    task: text(
      'Delays push the queues to 09:00 and 15:30. A shuttle closes TA4 and TD2.',
      'Antrean mundur ke pukul 09.00 dan 15.30. Bus pengumpan menutup TA4 dan TD2.',
    ),
    target: 44,
    challenge: {
      goal: 'rush',
      label: text('Delayed rush hours', 'Jam sibuk tertunda'),
      rule: text(
        'The smaller shaded share of the arrivals queue at 09:00 and departures queue at 15:30 sets the score.',
        'Skor memakai persentase teduh yang lebih kecil antara antrean kedatangan pukul 09.00 dan keberangkatan pukul 15.30.',
      ),
      blocked: ['TA4', 'TD2'],
      clock: 2,
      efficient: 11,
      schedule: 37,
    },
  },
  {
    ...industry,
    task: text(
      'Repairs close three more plots. Share three trees across shifts without leaving one work area behind.',
      'Perbaikan menutup tiga titik lagi. Bagi tiga pohon untuk semua giliran tanpa mengabaikan satu area kerja.',
    ),
    target: 40,
    challenge: {
      goal: 'fair',
      label: text('Least shaded work area', 'Area kerja paling terik'),
      rule: text(
        'The lowest schedule shade of the three work areas sets your score. Freight lanes and repair sites must stay clear.',
        'Keteduhan sesuai jadwal yang terendah dari tiga area kerja menjadi skor. Jalur angkut dan area perbaikan harus kosong.',
      ),
      blocked: [...industry.objective!.blocked, 'IF4', 'IL1', 'IW4'],
      clock: 1,
      efficient: 7,
    },
  },
  {
    ...metro,
    observations: [{ ...metro.observations[0], time: '08:30' }, ...metro.observations.slice(1)],
    task: text(
      'Balance all three times across 30 zones. Improve the share of exposed person-time sheltered even at your weakest hour.',
      'Seimbangkan tiga waktu di 30 zona. Tambah porsi waktu terpapar yang dinaungi, bahkan pada jam terlemah.',
    ),
    target: 5,
    challenge: {
      goal: 'balance',
      label: text('Citywide balance', 'Pemerataan seluruh kota'),
      rule: text(
        'At each observation, divide new shaded person-minutes by person-minutes still exposed before planting, across all 30 zones. The lowest of the three percentages counts.',
        'Di tiap pengamatan, bagi tambahan menit-orang teduh dengan menit-orang terpapar sebelum penanaman di 30 zona. Persentase terendah dari tiga waktu menjadi skor.',
      ),
      blocked: [],
      clock: 0,
      efficient: 1.7,
    },
  },
]

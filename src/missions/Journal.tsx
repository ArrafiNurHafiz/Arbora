import { Check, ChevronRight, LockKeyhole, MapPinned, Sprout, Star, Trees, Trophy } from 'lucide-react'
import { Dialog } from '../ui/Dialogs'
import { type Lang, type Text } from '../ui/state'
import { achievementFor, type Progress, type Rating } from './progress'
import { challenges } from './challenges'
import { districts } from './world'
import { objectiveFor } from './districts'
import type { District, World } from './types'
import { number, type Entries } from './records'

export function Stars({ count }: { count: number }) {
  return (
    <span className="earned" aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <Star key={n} fill={n <= count ? 'currentColor' : 'none'} />
      ))}
    </span>
  )
}
export function Trail({
  entries,
  stages,
  trophies,
  switchMode,
  lang,
  t,
  close,
  restart,
}: {
  entries: Entries
  stages: District[]
  trophies: Progress['trophies']
  switchMode: () => void
  lang: Lang
  t: Text
  close: () => void
  restart: () => void
}) {
  const challenge = !!stages[0].challenge
  const earned = stages.map(
    (_, i) => entries[i]?.achievement.earned || trophies?.some((p) => p.length === i + 1),
  )
  return (
    <Dialog title={t('Your journey', 'Perjalananmu')} close={close} t={t}>
      <div className="mission-modes" role="group" aria-label={t('Journey mode', 'Mode perjalanan')}>
        <button aria-pressed={!challenge} disabled={!challenge} onClick={switchMode}>
          {t('Standard', 'Biasa')}
        </button>
        <button aria-pressed={challenge} disabled={challenge} onClick={switchMode}>
          <Trophy /> {t('Challenges', 'Tantangan')}
        </button>
      </div>
      <p>
        {t(
          'Challenges change the rules in each district. The two journeys save separately.',
          'Tantangan mengubah aturan di tiap kawasan. Kedua perjalanan tersimpan terpisah.',
        )}
      </p>
      <details className="mission-achievements">
        <summary>
          {t('Achievements', 'Pencapaian')} · {earned.filter(Boolean).length} / {stages.length}
        </summary>
        <small>
          {t(
            'Finish each district with at least this much schedule shade. Awards survive a restart.',
            'Tuntaskan tiap kawasan dengan keteduhan sesuai jadwal minimal berikut. Pencapaian tetap tersimpan saat mulai lagi.',
          )}
        </small>
        {stages.map((d, i) => {
          const goal = achievementFor(d)
          const result = entries[i]?.achievement
          return (
            <div key={d.index} data-earned={!!earned[i]}>
              {earned[i] ? <Trophy /> : <LockKeyhole />}
              <div>
                <b>{goal.name[lang]}</b>
                <small>
                  {d.name[lang]} · {goal.measure[lang]} ≥ {number(goal.target, lang)}%
                </small>
              </div>
              <span>
                {earned[i] ? t('Earned', 'Diraih') : t('Locked', 'Terkunci')}
                {result && (result.earned || !earned[i]) && <small>{number(result.value, lang)}%</small>}
              </span>
            </div>
          )
        })}
      </details>
      <div className="mission-trail">
        {stages.map((d, i) => {
          const entry = entries[i]
          const objective = objectiveFor(d)
          return (
            <div key={d.name.en} aria-current={i === entries.length ? 'step' : undefined}>
              {entry ? <Check /> : i === entries.length ? <MapPinned /> : <LockKeyhole />}
              <div>
                <b>
                  {i + 1}. {d.name[lang]}
                </b>
                {objective && (
                  <small>
                    {objective.label[lang]} · {number(d.target, lang)}%
                  </small>
                )}
                <small>
                  {entry
                    ? entry.trees.map((c) => c.id).join(' · ')
                    : i === entries.length
                      ? t('In progress', 'Sedang dimainkan')
                      : t('Locked', 'Terkunci')}
                </small>
              </div>
              {entry ? (
                <span>
                  {number(entry.score, lang)}% · {entry.stars}/3 <Star />
                </span>
              ) : (
                <span>
                  {d.budget} <Sprout />
                </span>
              )}
            </div>
          )
        })}
      </div>
      <p>
        {t(
          'Each time the map expands, previous trees stay planted. Older canopies advance two illustrative years per step, up to year 10. Dates are separate sun samples, not a timeline.',
          'Setiap peta meluas, pohon lama tetap di tempatnya. Ukuran tajuk bertambah dua tahun ilustratif per tahap, maksimal tahun ke-10. Tanggal adalah sampel matahari terpisah, bukan urutan tahun.',
        )}
      </p>
      <button className="toggle" onClick={restart}>
        {t('New campaign', 'Mulai misi baru')}
      </button>
    </Dialog>
  )
}
export function Briefing({
  world,
  rating,
  t,
  lang,
  close,
}: {
  world: World
  rating: Rating
  t: Text
  lang: Lang
  close: () => void
}) {
  const d = world.active
  const objective = objectiveFor(d)
  return (
    <Dialog title={t('Field guide', 'Panduan lapangan')} t={t} close={close}>
      <p>
        {t(
          'Tap a site to plant. Tap it again to remove. Use every seedling and reach the mission target. Hints never edit your plan.',
          'Ketuk titik untuk menanam, ketuk lagi untuk mencabut. Gunakan semua bibit dan capai target misi. Petunjuk tidak mengubah rencana.',
        )}
      </p>
      {objective && (
        <>
          <h3>
            {objective.label[lang]} · {number(d.target, lang)}%
          </h3>
          <p>{objective.rule[lang]}</p>
          {objective.blocked.length > 0 && (
            <small>
              {t('Closed sites', 'Titik ditutup')}: {objective.blocked.join(', ')}
            </small>
          )}
        </>
      )}
      <h3>{t('People per observation', 'Orang per pengamatan')}</h3>
      <table className="mission-schedule">
        <thead>
          <tr>
            <th>WIB</th>
            {d.zoneNames.map((z) => (
              <th key={z.en}>{z[lang]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.observations.map((o) => (
            <tr key={o.time}>
              <th>{o.time}</th>
              {o.students.map((n, i) => (
                <td key={d.site.zones[i].id}>{n}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          'Schedule shade weights shaded area by people × minutes (30 min each). It estimates shaded person-time if people spread evenly, not unique people. The clock changes the view, not the score.',
          'Keteduhan sesuai jadwal dibobot menurut orang × menit (masing-masing 30 menit). Ini memperkirakan porsi waktu orang yang teduh bila tersebar merata, bukan orang unik. Jam mengubah tampilan, bukan skor.',
        )}
      </p>
      {d.index > 0 && (
        <p>
          {t(
            'The city uses each district’s morning, noon and afternoon attendance at this mission’s times. Each earlier tree still casts a shadow.',
            'Kota memakai jumlah orang pagi, siang, dan sore tiap kawasan pada jam misi ini. Setiap pohon lama masih menghasilkan bayangan.',
          )}
        </p>
      )}
      <h3>{t('How to earn stars', 'Cara meraih bintang')}</h3>
      <StarRules {...{ world, rating, t, lang }} />
      <h3>{t('Canopy model', 'Model tajuk')}</h3>
      <p>
        {t(
          `Year ${d.year} · radius ${number(world.profile.radius, lang)} m · centre ${number(world.profile.height, lang)} m high. Each crown is an opaque horizontal disk. Grid cells are 0.5 m wide; overlapping shadows count once.`,
          `Tahun ${d.year} · radius ${number(world.profile.radius, lang)} m · tinggi pusat ${number(world.profile.height, lang)} m. Tajuk adalah cakram mendatar opak. Sel grid selebar 0,5 m; bayangan berimpit dihitung sekali.`,
        )}
      </p>
      <p>
        {t(
          'Synthetic places. Yogyakarta sets the sun. The teal grid is measured; 3D shadows and growth are illustrative. No temperature or survival forecast. Survey the site before planting.',
          'Kawasan sintetis. Acuan matahari Yogyakarta. Grid hijau biru diukur; bayangan 3D dan pertumbuhan hanya ilustrasi. Bukan prediksi suhu atau keberhasilan tumbuh. Survei sebelum menanam.',
        )}
      </p>
    </Dialog>
  )
}
function StarRules({ world, rating: r, t, lang }: { world: World; rating: Rating; t: Text; lang: Lang }) {
  const { target } = world.active
  const objective = objectiveFor(world.active)
  const schedule = t('Schedule shade', 'Teduh sesuai jadwal')
  const labels = [
    objective?.label[lang] ?? schedule,
    t('Gain per tree (pp)', 'Kenaikan per pohon (poin)'),
    objective?.schedule ? schedule : t('Least shaded zone', 'Zona paling minim teduh'),
  ]
  return (
    <div className="star-rules">
      {[target, r.efficient, objective?.schedule ?? r.fair].map((goal, i) => (
        <div key={labels[i]}>
          <Star fill={r.badges[i] ? 'currentColor' : 'none'} />
          <span>{labels[i]}</span>
          <b>
            {number([r.score, r.gain, objective?.schedule ? r.local : r.floor][i], lang)} /{' '}
            {number(goal, lang)}
            {i === 1 ? '' : '%'}
          </b>
        </div>
      ))}
    </div>
  )
}
export function Success({
  world,
  rating,
  t,
  lang,
  close,
  next,
}: {
  world: World
  rating: Rating
  t: Text
  lang: Lang
  close: () => void
  next: () => void
}) {
  const upcoming = (world.active.challenge ? challenges : districts)[world.active.index + 1]
  const award = rating.achievement
  return (
    <Dialog title={t('Target reached', 'Target tercapai')} t={t} close={close}>
      <div className="award">
        <Stars count={rating.stars} />
        <b>{rating.stars} / 3</b>
      </div>
      <h3>
        {world.active.name[lang]} · {number(rating.score, lang)}%
      </h3>
      <p>
        {t(
          `Your new trees add ${number(rating.minutes - rating.base.minutes, lang, 0)} shaded person-minutes across the three observations.`,
          `Pohon barumu menambah ${number(rating.minutes - rating.base.minutes, lang, 0)} menit-orang teduh pada tiga pengamatan.`,
        )}
      </p>
      <StarRules {...{ world, rating, t, lang }} />
      {award.earned && (
        <div className="mission-medal">
          <Trophy />
          <div>
            <b>{award.name[lang]}</b>
            <small>
              {t('Schedule shade', 'Teduh sesuai jadwal')} · {award.measure[lang]} {number(award.value, lang)}
              % ≥ {number(award.target, lang)}%
            </small>
          </div>
        </div>
      )}
      <p>
        <Trees />{' '}
        {upcoming
          ? t(
              `Next: ${upcoming.name.en}. These trees will stay here.`,
              `Berikutnya: ${upcoming.name.id}. Pohon ini akan menetap.`,
            )
          : t(
              'All ten districts are ready. See the city your choices shaped.',
              'Sepuluh kawasan sudah siap. Lihat kota hasil pilihanmu.',
            )}
      </p>
      {upcoming?.challenge && <p>{upcoming.task[lang]}</p>}
      <button className="primary" onClick={next}>
        {upcoming ? t('Expand area', 'Perluas kawasan') : t('View city', 'Lihat kota')}
        <ChevronRight />
      </button>
      <button className="quiet revise" onClick={close}>
        {t('Keep editing', 'Lanjut mengedit')}
      </button>
    </Dialog>
  )
}

import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { Dialog } from '../ui/Dialogs'
import type { Lang, Text } from '../ui/state'
import { plantName, plantProfile, speciesIds, type Species } from './catalog'
import { Foliage } from './Foliage'
import './guide.css'

const notes = {
  trembesi: {
    latin: 'Samanea saman',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3106',
    fact: (t: Text) =>
      t(
        'In open ground, low branches spread into a wide umbrella. The leaflets fold up at dusk or under cloudy skies.',
        'Di lahan terbuka, cabang rendah melebar seperti payung. Anak daunnya mengatup saat senja atau mendung.',
      ),
  },
  ketapang: {
    latin: 'Terminalia catappa',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3181',
    fact: (t: Text) =>
      t(
        'This coastal tree spreads sideways in distinct tiers. Leaves cluster at the tips of twigs and turn red before falling.',
        'Tajuk pohon pantai ini melebar bertingkat. Daunnya berkelompok di ujung ranting dan memerah sebelum gugur.',
      ),
  },
  tabebuya: {
    latin: 'Tabebuia rosea',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3171',
    fact: (t: Text) =>
      t(
        'A medium to large tree with a conical crown, often seen in parks. Heavy rain after a dry spell can trigger pink or white blooms.',
        'Pohon sedang hingga besar ini bertajuk kerucut dan sering dijumpai di taman. Hujan lebat setelah kemarau dapat memicu bunga merah muda atau putih.',
      ),
  },
  angsana: {
    latin: 'Pterocarpus indicus',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3093',
    fact: (t: Text) =>
      t(
        'Drooping branches form a broad dome above the street. The bright yellow flowers often last just one day.',
        'Cabangnya menjuntai membentuk kubah lebar di atas jalan. Bunga kuning cerahnya sering kali hanya bertahan sehari.',
      ),
  },
  mangga: {
    latin: 'Mangifera indica',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3013',
    fact: (t: Text) =>
      t(
        'Look for the broad, dense, rounded crown in parks and open gardens. Long leaves hang down from the branches.',
        'Di taman dan kebun terbuka, kenali mangga dari tajuknya yang lebar, rapat, dan membulat. Daun panjangnya menggantung dari cabang.',
      ),
  },
  'pucuk-merah': {
    latin: 'Syzygium myrtifolium',
    url: 'https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3156',
    fact: (t: Text) =>
      t(
        'This bushy tree can also form a dense hedge along a garden edge. New leaves emerge red, then turn brownish red and finally green.',
        'Pohon rimbun ini juga bisa membentuk pagar rapat di tepi taman. Daun muda berwarna merah, lalu merah kecokelatan, dan akhirnya hijau.',
      ),
  },
}

function Portrait({ species }: { species: Species }) {
  const scale =
    species === 'trembesi' ? 2.15 : species === 'pucuk-merah' ? 1.04 : species === 'tabebuya' ? 1.2 : 1.4
  return (
    <svg className="plant-portrait" viewBox="0 0 400 180" aria-hidden="true">
      <circle cx="304" cy="55" r="31" fill="#ffd483" />
      <path d="M61 40q7-2 10 5q2-7 10-6m9-12q4-1 7 4q2-5 7-5" fill="none" stroke="#638374" strokeWidth="2" />
      <path d="M-200 165Q34 106 105 134T278 132T600 156V180H-200Z" fill="#c6dcad" />
      <path d="M-200 162Q95 146 201 150T600 141V180H-200Z" fill="#a4c783" />
      <ellipse cx="200" cy="161" rx={scale * 48} ry="7" fill="#598253" opacity=".55" />
      <path d="M184 163Q198 154 195 124L198 68H202L205 124Q203 154 216 163Z" fill="#754630" />
      <path d="M192 162Q203 149 199 84L203 122Q202 151 207 162Z" fill="#ae7444" />
      <path
        d="M200 129Q192 98 164 94M200 120Q221 98 235 96M200 98L178 70M200 100L222 68"
        fill="none"
        stroke="#805236"
        strokeWidth="4"
      />
      <g transform={`translate(200 95) scale(${scale})`}>
        <Foliage species={species} side />
      </g>
      <path d="M91 161l-5-7 7 4 3-8 1 9 8-3-5 6M282 169l-4-6 6 2 3-7 1 8 6-2-4 5" fill="#56854e" />
    </svg>
  )
}

function Dimensions({ species, year, lang, t }: { species: Species; year: number; lang: Lang; t: Text }) {
  const years = [1, year > 1 && year < 10 ? year : 5, 10]
  const samples = years.map((age) => plantProfile(age, species))
  return (
    <div className="plant-model">
      <table>
        <caption>{t(`Illustrative model · Year ${year}`, `Model ilustratif · Tahun ${year}`)}</caption>
        <thead>
          <tr>
            <th scope="col">{t('Year', 'Tahun')}</th>
            {years.map((age) => (
              <th scope="col" key={age} aria-current={age === year}>
                {age}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(['radius', 'height'] as const).map((key) => (
            <tr key={key}>
              <th scope="row">
                {key === 'radius'
                  ? t('Canopy radius', 'Radius tajuk')
                  : t('Canopy centre height', 'Tinggi pusat tajuk')}
              </th>
              {samples.map((p, i) => (
                <td key={years[i]} className={years[i] === year ? 'plant-current' : undefined}>
                  {p[key].toLocaleString(lang, { maximumFractionDigits: 2 })} m
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          'These sizes are for calculating shade, not predicting real growth.',
          'Ukuran ini untuk menghitung keteduhan, bukan memprediksi pertumbuhan nyata.',
        )}
      </p>
    </div>
  )
}

type GuideProps = {
  lang: Lang
  year: number
  species: Species
  choose: (id: Species) => void
  close: () => void
}

export default function Guide({ lang, year, species, choose, close }: GuideProps) {
  const t: Text = (en, id) => (lang === 'en' ? en : id)
  const [draft, select] = useState(species)
  const note = draft === 'generic' ? null : notes[draft]
  const name = plantName(draft, lang)
  const localName = plantName(draft, 'id')
  return (
    <Dialog title={t('Plant guide', 'Ensiklopedia tanaman')} t={t} close={close}>
      <div className="plant-guide">
        <fieldset aria-label={t('Tree profile', 'Profil pohon')}>
          {speciesIds.map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="species"
                value={id}
                checked={draft === id}
                onChange={() => select(id)}
              />
              <span>
                {plantName(id, lang)}
                <small>{id === 'generic' ? t('Default profile', 'Profil bawaan') : notes[id].latin}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <section aria-live="polite" aria-atomic="true">
          <Portrait species={draft} />
          <h3>
            {name}
            {note && name !== localName && <span lang="id"> · {localName}</span>}
          </h3>
          {note ? (
            <>
              <i>{note.latin}</i>
              <p>{note.fact(t)}</p>
              <a href={note.url} target="_blank" rel="noopener noreferrer">
                {t('Source', 'Sumber')}: NParks Flora &amp; Fauna Web <ExternalLink aria-hidden="true" />
              </a>
            </>
          ) : (
            <p>
              {t(
                'The default tree represents no particular species. Try another profile to see how canopy width and height change the shade on your school plan.',
                'Pohon bawaan tidak mewakili spesies tertentu. Coba profil lain untuk melihat pengaruh lebar dan tinggi tajuk terhadap keteduhan di denah sekolah.',
              )}
            </p>
          )}
          <Dimensions species={draft} year={year} lang={lang} t={t} />
          <button
            className="primary"
            onClick={(event) => {
              event.currentTarget.closest('dialog')?.close()
              choose(draft)
            }}
          >
            {t('Apply to all school trees', 'Terapkan ke semua pohon sekolah')}
          </button>
        </section>
      </div>
    </Dialog>
  )
}

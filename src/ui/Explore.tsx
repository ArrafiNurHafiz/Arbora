import { useEffect, type ReactNode } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Trees,
  ChevronRight,
  DraftingCompass,
  Leaf,
  MapPinned,
  Route,
  Sprout,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Dialog } from './Dialogs'
import type { Text } from './state'
import type { useAmbience } from './ambience'
import './explore.css'

interface MenuProps {
  t: Text
  missions: boolean
  audio: ReturnType<typeof useAmbience>
  open: (
    item: 'editor' | 'lesson' | 'guide' | 'tour' | 'free' | 'missions' | 'help' | 'calendar' | 'ecosystem',
  ) => void
  close: () => void
}
export function Explore({ t, missions, audio, open, close }: MenuProps) {
  const sound = t('Ambient sound', 'Suara alam')
  function link(action: Parameters<MenuProps['open']>[0], icon: ReactNode, label: string, hint: string) {
    return (
      <button aria-label={label} onClick={() => open(action)}>
        {icon}
        <span>
          <b>{label}</b>
          <small>{hint}</small>
        </span>
        <ChevronRight />
      </button>
    )
  }
  return (
    <Dialog title={t('Explore ARBORA', 'Jelajahi ARBORA')} t={t} close={close}>
      <div className="discover">
        {!missions &&
          link(
            'lesson',
            <Sprout />,
            t('One-tree lesson', 'Latihan satu pohon'),
            t(
              'Try a lunchtime puzzle without changing your plan.',
              'Uji pilihan saat istirahat tanpa mengubah rencanamu.',
            ),
          )}
        {missions
          ? link(
              'free',
              <MapPinned />,
              t('School planner', 'Perencana sekolah'),
              t(
                'Test species, compare plans and take a tour.',
                'Coba jenis pohon, bandingkan rencana dan ikuti tur.',
              ),
            )
          : link(
              'missions',
              <Route />,
              t('City missions', 'Misi kota'),
              t(
                'Grow from one school to ten districts.',
                'Mulai di sekolah, lanjutkan hingga sepuluh kawasan.',
              ),
            )}
        {!missions &&
          link(
            'calendar',
            <CalendarDays />,
            t('Shade calendar', 'Kalender teduh'),
            t(
              'Compare one date with twelve monthly samples.',
              'Bandingkan satu tanggal dengan 12 sampel bulanan.',
            ),
          )}
        {!missions &&
          link(
            'ecosystem',
            <Trees />,
            t('Ecosystem', 'Ekosistem'),
            t(
              'Mix six species with a limited planting budget.',
              'Padukan enam jenis pohon dengan anggaran terbatas.',
            ),
          )}
        {link(
          'editor',
          <DraftingCompass />,
          t('Draw my school', 'Gambar sekolah saya'),
          t(
            'Trace a local plan and check shade in the field.',
            'Jiplak denah lokal dan periksa teduh di lapangan.',
          ),
        )}
        {!missions &&
          link(
            'guide',
            <Leaf />,
            t('Plant guide', 'Ensiklopedia tanaman'),
            t(
              'Compare six trees and try a canopy in the planner.',
              'Kenali enam tanaman dan coba tajuknya di sekolah.',
            ),
          )}
        {!missions &&
          link(
            'tour',
            <MapPinned />,
            t('School tour', 'Tur sekolah'),
            t('Follow the sun from arrival to pick-up.', 'Ikuti matahari dari jam masuk hingga pulang.'),
          )}
        <button aria-label={sound} aria-pressed={audio.state === 'on'} onClick={audio.toggle}>
          {audio.state === 'on' ? <Volume2 /> : <VolumeX />}
          <span>
            <b>{sound}</b>
            <small role="status">
              {audio.state === 'error'
                ? t('Audio unavailable. Tap to retry.', 'Audio tidak tersedia. Ketuk untuk mencoba lagi.')
                : t(
                    'Wind and birds. Stops when you leave the tab.',
                    'Angin dan burung. Berhenti saat pindah tab.',
                  )}
            </small>
          </span>
          <b>{audio.state === 'on' ? t('On', 'Aktif') : t('Off', 'Mati')}</b>
        </button>
      </div>
      {!missions && (
        <button className="link" onClick={() => open('help')}>
          {t('How it works', 'Cara kerja')}
          <ArrowUpRight />
        </button>
      )}
    </Dialog>
  )
}

export function Tour({
  step,
  label,
  reduced,
  move,
  t,
}: {
  step: number
  label: string
  reduced: boolean
  move: (value: number | null) => void
  t: Text
}) {
  const next = step === 2 ? null : step + 1
  useEffect(() => {
    function stop(e: KeyboardEvent) {
      if (e.key === 'Escape') move(null)
    }
    function hidden() {
      if (document.hidden) move(null)
    }
    document.addEventListener('keydown', stop)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      document.removeEventListener('keydown', stop)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [move])
  useEffect(() => {
    if (reduced) return
    const timer = window.setTimeout(() => move(next), 5200)
    return () => window.clearTimeout(timer)
  }, [move, reduced, next])
  return (
    <div className="school-tour">
      <b role="status">
        {step + 1}/3 · {label}
      </b>
      {next !== null && (
        <button className="icon" aria-label={t('Next stop', 'Lanjut')} onClick={() => move(next)}>
          <ChevronRight />
        </button>
      )}
      <button className="icon" aria-label={t('End tour', 'Akhiri tur')} onClick={() => move(null)}>
        <X />
      </button>
    </div>
  )
}

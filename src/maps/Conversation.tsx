import { useEffect, useRef, useState } from 'react'
import { Hand, MessageCircleMore, Sun, Trophy, X } from 'lucide-react'
import { names, percent, type Lang, type Text } from '../ui/state'
import { exchanges, friends, richestShade } from './friends'
import type { LifeClock } from './lifeClock'
import './conversation.css'

interface Chat {
  zone: number
  lang: Lang
  time: string
  coverage: number[]
  life: LifeClock
  close: () => void
}

export function TalkButton({ zone, lang, talk }: { zone: number; lang: Lang; talk: (zone: number) => void }) {
  return (
    <button
      className="talk-button"
      aria-haspopup="dialog"
      aria-label={lang === 'id' ? 'Ngobrol dengan teman' : 'Talk to friends'}
      onClick={() => talk(zone)}
    >
      <MessageCircleMore />
      {lang === 'id' ? 'Ngobrol' : 'Talk'}
    </button>
  )
}

export function Conversation({ zone, lang, time, coverage, life, close }: Chat) {
  const ref = useRef<HTMLDialogElement>(null)
  const [topic, choose] = useState<'hello' | 'wave' | 'shade' | 'quiz'>('hello')
  const [answer, pick] = useState<number | null>(null)
  const t: Text = (en, id) => (lang === 'id' ? id : en)
  const labels = names[lang]
  const [a, b] = friends[zone]
  const lines = exchanges(zone, t)
  const best = richestShade(coverage)
  const winners = best.map((i) => labels[i]).join(' / ')
  const value = (i: number) => percent(coverage[i] * 100, lang)
  const correct = answer !== null && best.includes(answer)
  const challenge = topic === 'quiz' && best.length > 0
  const wave = t('Wave hello', 'Sapa teman')
  const shade = t('How much shade?', 'Seberapa teduh?')
  const quiz = t('Shade challenge', 'Tantangan teduh')
  const [first, second] =
    topic === 'hello'
      ? lines
      : topic === 'wave'
        ? [
            t('Hi! Come join us.', 'Hai! Gabung sini, yuk.'),
            [
              t(
                'We’re looking for a spot to wait by the gate.',
                'Kami lagi cari tempat menunggu di gerbang.',
              ),
              t('Help us find a shady lunch spot?', 'Bantu kami cari tempat makan yang teduh, yuk?'),
              t('Want to wait for the bus with us?', 'Mau menunggu bus bareng kami?'),
            ][zone],
          ]
        : !best.length
          ? [
              t(
                'None of the three areas has shade right now.',
                'Ketiga area belum mendapat bayangan saat ini.',
              ),
              t(
                'Try a different time or move a tree, then come back!',
                'Coba ganti jam atau pindahkan pohon, lalu kembali ke sini!',
              ),
            ]
          : topic === 'shade'
            ? [
                t(
                  `At ${time}, ${value(zone)} of the ${labels[zone]} area is shaded.`,
                  `Pukul ${time}, ${value(zone)} area ${labels[zone]} teduh.`,
                ),
                best.includes(zone)
                  ? t(
                      'We’re already in one of the shadiest areas!',
                      'Kita sudah di salah satu area paling teduh!',
                    )
                  : t(
                      `Let’s try ${winners} instead. It has ${value(best[0])} shade.`,
                      `Coba ke ${winners}, yuk. Di sana ${value(best[0])} teduh.`,
                    ),
              ]
            : [
                t(
                  `Where can we find the most shade at ${time}?`,
                  `Pukul ${time}, area mana yang paling teduh?`,
                ),
                answer === null
                  ? t('Pick a place. We’ll check the map.', 'Pilih tempatnya. Kita cek di peta.')
                  : correct
                    ? t(
                        `Right! ${labels[answer]} has ${value(answer)} shade.`,
                        `Betul! ${labels[answer]} teduh ${value(answer)}.`,
                      )
                    : t(
                        `${labels[answer]} has ${value(answer)} shade. ${winners} has ${value(best[0])}. Try again?`,
                        `${labels[answer]} teduh ${value(answer)}. Di ${winners} ${value(best[0])}. Coba lagi?`,
                      ),
              ]
  useEffect(() => {
    ref.current?.showModal()
    life.talk(zone)
    return () => life.talk(null)
  }, [life, zone])
  return (
    <dialog className="friend-chat" ref={ref} onClose={close} aria-labelledby="chat-title">
      <header>
        <div>
          <h2 id="chat-title">
            {a} &amp; {b}
          </h2>
          <small>
            {labels[zone]} · {time} WIB
          </small>
        </div>
        <button
          className="icon"
          aria-label={t('End conversation', 'Akhiri obrolan')}
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </header>
      <div role="status" aria-atomic="true">
        {topic !== 'hello' && (
          <div className="my-reply">
            {topic === 'wave' ? wave : topic === 'shade' ? shade : answer === null ? quiz : labels[answer]}
          </div>
        )}
        <p>
          <b>{a}</b>
          {first}
        </p>
        <p>
          <b>{b}</b>
          {second}
        </p>
      </div>
      <div className="chat-choices">
        {challenge ? (
          <>
            {labels.map((label, i) => (
              <button key={label} aria-pressed={answer === i} onClick={() => pick(i)}>
                {label}
              </button>
            ))}
            <button onClick={() => choose('hello')}>{t('Back to chat', 'Kembali ngobrol')}</button>
          </>
        ) : (
          <>
            <button aria-pressed={topic === 'wave'} onClick={() => choose('wave')}>
              <Hand />
              {wave}
            </button>
            <button aria-pressed={topic === 'shade'} onClick={() => choose('shade')}>
              <Sun />
              {shade}
            </button>
            <button
              aria-pressed={topic === 'quiz'}
              onClick={() => {
                pick(null)
                choose('quiz')
              }}
            >
              <Trophy />
              {quiz}
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}

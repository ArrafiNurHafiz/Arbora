import type { Species } from './catalog'
import { forms } from './forms'

// Draw the same whorls as the 3D tree, seen from above on the plan or from the side in the guide.
export function Foliage({ species, side = false }: { species: Species; side?: boolean }) {
  const { palette, depth, rings } = forms[species]
  const colors = palette.map((hex) => `#${hex.toString(16)}`)
  return rings.map(([fans, reach, lift, size, tone], tier) => (
    <g key={tier}>
      {Array.from({ length: fans }, (_, i) => {
        const angle = (i * 2 * Math.PI) / fans + tier * 0.53
        const x = Math.cos(angle) * reach * 50
        const n = Math.sin(angle) * reach * 50
        const y = side ? -lift * 50 + n * 0.08 : n
        const rotation = side ? Math.sin(i * 5) * 8 : angle * (180 / Math.PI)
        const color = tone + (i % 3 === 1 ? 1 : 0)
        const scale = size * (5 + Math.sin(angle * 3) * 0.36)
        return (
          <g
            key={i}
            transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale} ${side ? scale * depth : scale})`}
          >
            <path
              fill={colors[Math.max(0, tone - 2)]}
              d="M-9-1Q-8-8 0-7Q9-9 10 0Q11 6 5 7Q2 12-4 8Q-12 8-9-1"
            />
            <path
              fill={colors[color]}
              d="M-10-2Q-10-6-6-6Q-5-11 0-9Q6-11 7-6Q12-5 9 1Q9 6 3 5Q1 9-4 6Q-12 7-10-2"
            />
            <path
              fill={colors[color + 1]}
              d="M-10-2Q-11-6-6-7Q-5-11 0-9Q6-11 7-6Q12-4 7-1Q2-3 1 1Q-3-2-6 1Z"
            />
            <path fill={colors[Math.min(7, tone + 3)]} d="M-7-4Q-6-8-3-7Q-3-4-7-4M0-4Q3-9 7-5Q5-3 0-4" />
          </g>
        )
      })}
    </g>
  ))
}

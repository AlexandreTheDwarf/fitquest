import { Check } from "lucide-react"
import { isPressArt, type Exercise, type PressArt } from "../domain/model"

// Plateforme vue depuis le siège. Les deux chaussures reposent entièrement sur le plateau.
export function Footplate({ art }: { art: PressArt }) {
  const high = art === "press-high" || art === "press-high-wide" || art === "press-high-close"
  const height = high ? 32 : art === "press-low-close" ? 63 : 48
  const close = art.endsWith("-close")
  const wide = art === "press-wide" || art === "press-high-wide"
  return (
    <g>
      <rect x="2" y="5" width="116" height="90" rx="12" fill="#14132b" stroke="#9382c4" strokeWidth="2" />
      <rect x="5" y="4" width="110" height="86" rx="9" fill="#302b50" stroke="#b09adc" strokeWidth="1.5" />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M11 ${11 + i * 8}H109`} stroke="#463e69" strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M60 7V87M8 47H112" stroke="#c1abd8" strokeWidth="1" strokeDasharray="3 3" opacity=".8" />
      <path d="M56 11L60 7L64 11" stroke="#ffe0a6" strokeWidth="2" fill="none" strokeLinecap="round" />
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${60 + side * (wide ? 34 : close ? 10 : 19)} ${height}) scale(${side} 1) rotate(${wide ? 12 : close ? 0 : 5})`}
        >
          <path
            d="M-5 17Q-7 14 -6 9Q-3 4 -8 -7Q-12 -22 2 -21Q11 -20 10 -7Q10 -2 6 6Q6 10 5 16Q2 22 -5 17Z"
            fill="#79efda"
            stroke="#122d46"
            strokeWidth="2"
          />
          <path
            d="M-5 -14Q1 -12 7 -14M-5 -9Q1 -7 7 -9M-4 -4Q1 -2 6 -4M-3 9Q1 11 4 9"
            fill="none"
            stroke="#267975"
            strokeWidth="1.6"
          />
        </g>
      ))}
    </g>
  )
}

// Une seule vue de profil pour les quatre placements, avec la plateforme en vis-à-vis.
export function PressDrawing({ art }: { art: PressArt }) {
  return (
    <>
      <g transform="translate(-10 2) scale(.93)">
        <path
          d="M25 121H197M32 120L179 13M65 120L203 20M69 118L39 78"
          fill="none"
          stroke="#b4a7e6"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M20 70L66 104L87 98M132 20L174 80"
          fill="none"
          stroke="#9264fc"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path d="M73 91L37 65" stroke="#ff7899" strokeWidth="16" strokeLinecap="round" />
        <circle cx="23" cy="54" r="10" fill="#ffcc99" />
        <path d="M14 59Q10 41 30 45L21 50L19 62Z" fill="#72346b" />
        <path
          d="M73 91L105 51L144 51"
          stroke="#70dbce"
          strokeWidth="13"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M149 62L133 39" stroke="#fff4e8" strokeWidth="9" strokeLinecap="round" />
        <path d="M38 66L61 81L88 89" stroke="#ffcc99" strokeWidth="7" strokeLinecap="round" fill="none" />
        <circle cx="171" cy="49" r="17" fill="#392f60" stroke="#b4a7e6" strokeWidth="4" />
        <circle cx="171" cy="49" r="5" fill="#9264fc" />
      </g>
      <g transform="translate(193 18)">
        <Footplate art={art} />
      </g>
    </>
  )
}
type Props = { positions: Exercise[]; excluded: string[]; toggle: (id: string) => void }
export function PressSelector({ positions, excluded, toggle }: Props) {
  const active = positions.filter((e) => !excluded.includes(e.id))
  const total = active.reduce((count, e) => count + e.sets, 0)
  return (
    <section className="panel press-choice stack">
      <div>
        <span className="eyebrow">Presse inclinée · vue du siège</span>
        <h2>Choisis tes placements</h2>
        <p>Pieds à plat et genoux détendus. Décoche les positions qui te gênent.</p>
      </div>
      <div className="grid2">
        {positions.map((e) => {
          if (!isPressArt(e.art)) return null
          const included = !excluded.includes(e.id)
          return (
            <button key={e.id} aria-pressed={included} onClick={() => toggle(e.id)}>
              <span className="choice-mark">{included && <Check size={14} />}</span>
              <svg viewBox="0 0 120 98" aria-hidden="true">
                <Footplate art={e.art} />
              </svg>
              <b>{e.name.replace(/^Presse · /, "")}</b>
              <small>
                {e.sets} × {e.reps} rép.{e.optional && " · option"}
              </small>
            </button>
          )
        })}
      </div>
      <div>
        <strong aria-live="polite">
          {total ? total + " série" + (total > 1 ? "s" : "") + " à la presse" : "Sans presse"}
        </strong>
        <small>
          Pieds joints, sans forcer le contact. Un seul placement suffit si tu préfères. Fais vérifier le
          dossier et les sécurités en salle. Change de position uniquement une fois le chariot verrouillé.
        </small>
      </div>
    </section>
  )
}

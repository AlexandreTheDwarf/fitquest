import { isPressArt, type Exercise } from "../domain/model"
import { PressDrawing } from "./Press"

// Dessins vectoriels originaux. Les silhouettes indiquent l’orientation du matériel.
const frame = "#b4a7e6",
  pad = "#9264fc",
  skin = "#ffcc99",
  shoe = "#fff4e8",
  leg = "#70dbce",
  shirt = "#ff7899"
function Beam({ d, color = frame, w = 6 }: { d: string; color?: string; w?: number }) {
  return (
    <path d={d} stroke={color} fill="none" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  )
}
function Head({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={skin} />
      <path d={`M${x - 7} ${y + 6}a10 10 0 1 1 16 -10l-12 1z`} fill="#552e72" />
      <circle cx={x - 9} cy={y - 6} r="5" fill="#552e72" />
    </g>
  )
}
function Stack({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-11" y="13" width="22" height="106" rx="8" fill="#302b53" stroke={frame} strokeWidth="4" />
      <Beam d="M-5 24V110M5 24V110" w={2} />
      <Beam d="M0 24V90" w={2} color={shoe} />
      {Array.from({ length: 8 }, (_, i) => (
        <Beam key={i} d={`M-7 ${73 + i * 5}h14`} w={4} color={i === 3 ? skin : pad} />
      ))}
      <circle cy={21} r="5" fill={frame} />
    </g>
  )
}
function Seat() {
  return (
    <>
      <Beam d="M49 120H128M87 119V80L65 74 53 33" />
      <Beam d="M74 81H107M87 88V98" w={9} color="#67529a" />
      <circle cx="87" cy="93" r="3" fill={skin} />
      <Beam d="M59 37L67 65M72 76H109" color={pad} w={11} />
    </>
  )
}
function Seated({ arms = "M77 40L91 61 108 69", legs = "M80 66L116 69 125 111", feet = "M124 112L137 112" }) {
  return (
    <>
      <Beam d={legs} color={leg} w={11} />
      <Beam d={feet} color={shoe} w={7} />
      <Beam d="M80 65L74 39" color={shirt} w={16} />
      <Head x={76} y={21} />
      <Beam d={arms} color={skin} w={6} />
    </>
  )
}
function Drawing({ art }: { art: Exercise["art"] }) {
  switch (art) {
    case "treadmill":
      return (
        <>
          <Beam d="M35 116H181L165 41M175 59H134" w={8} />
          <Beam d="M32 110H177" color="#777097" w={11} />
          <Beam d="M45 106H166" color={pad} w={4} />
          <Beam d="M157 47L171 29" color="#6e52b9" w={14} />
          <Beam d="M155 41L164 30" w={5} color={leg} />
          <Beam d="M94 61L116 76 132 99M94 61L83 79 58 92" color={leg} w={10} />
          <Beam d="M131 100h11M58 90l5 8" color={shoe} />
          <Beam d="M94 60L98 33" color={shirt} w={15} />
          <Head x={100} y={17} />
          <Beam d="M97 34L79 48 89 60M101 35L114 50 130 40" color={skin} />
        </>
      )
    case "bike":
      return (
        <>
          <Beam d="M49 120H173M61 120L95 95 76 56M96 95L154 106 164 119M144 94L159 37 148 24M61 57H86" />
          <circle cx="127" cy="94" r="22" fill="#524181" stroke={frame} strokeWidth="5" />
          <circle cx="127" cy="94" r="12" fill={pad} />
          <Beam d="M105 75L89 108" w={4} />
          <Beam d="M75 48L95 68 89 106M75 48L114 52 105 76" color={leg} w={10} />
          <Beam d="M86 108h12M102 77h12" color={shoe} />
          <Beam d="M75 48L102 24" color={shirt} w={15} />
          <Head x={112} y={13} />
          <Beam d="M100 23L125 43 154 33" color={skin} />
        </>
      )
    case "glute-bridge":
      return (
        <>
          <Beam d="M22 112H200" color={pad} w={8} />
          <Head x={41} y={97} />
          <Beam d="M59 98L109 74" color={shirt} w={17} />
          <Beam d="M108 74L142 49 164 102" color={leg} w={14} />
          <Beam d="M57 100L105 104" color={skin} />
          <Beam d="M163 104H180" color={shoe} w={8} />
          <Beam d="M103 54V29M93 39L103 29 113 39" color={leg} w={4} />
        </>
      )
    case "glute-kickback":
      return (
        <>
          <Stack x={181} />
          <Beam d="M75 64 48 52l5 11M48 52l12 -3" w={4} color={leg} />
          <Beam d="M151 120H204M181 109L45 80" w={3} />
          <circle cx="170" cy="108" r="6" fill={pad} />
          <Beam d="M94 65L107 115M94 65L42 78" color={leg} w={11} />
          <Beam d="M40 77L44 92M107 117H119" color={shoe} w={7} />
          <Beam d="M51 71L54 82" color={pad} w={8} />
          <Beam d="M94 65L124 36" color={shirt} w={17} />
          <Head x={137} y={23} />
          <Beam d="M125 38L148 51 171 43" color={skin} />
        </>
      )
    case "hip-abductor":
      return (
        <>
          <Stack x={171} />
          <Beam d="M31 120H190M90 120V42M42 96L90 64 138 96" />
          <rect x="68" y="26" width="44" height="54" rx="10" fill={pad} />
          <Beam d="M90 35V65" color={shirt} w={23} />
          <Head x={90} y={14} />
          <Beam d="M79 34L65 48 58 72M101 34L115 48 122 72" color={skin} />
          <Beam d="M83 64L49 79 48 109M97 64L131 79 132 109" color={leg} w={12} />
          <Beam d="M37 110H49M132 110H143" color={shoe} w={7} />
          <Beam d="M36 67L36 89M144 67V89" color={pad} w={10} />
          <Beam d="M48 51H21L28 44M21 51L28 58M132 51H159L152 44M159 51L152 58" color={leg} w={3} />
        </>
      )
    case "leg-press":
      return (
        <>
          <Beam d="M98 37 124 17l-13 -1M124 17l-2 12" w={4} color={leg} />
          <Beam d="M29 119H201M36 119L177 15M62 119L196 20M67 119L35 65" />
          <Beam d="M29 64L59 102 81 99M135 25L171 78" color={pad} w={11} />
          <Beam d="M72 91L43 66" color={shirt} w={16} />
          <Head x={34} y={51} />
          <Beam d="M73 91L102 51 145 52" color={leg} w={13} />
          <Beam d="M147 57L137 41" color={shoe} w={9} />
          <Beam d="M45 68L64 85 88 89" color={skin} />
          <circle cx="166" cy="50" r="17" fill="#392f60" stroke={frame} strokeWidth="4" />
          <circle cx="166" cy="50" r="5" fill={pad} />
        </>
      )
    case "leg-curl":
    case "leg-extension": {
      const curl = art === "leg-curl"
      return (
        <>
          <Stack x={33} />
          <Seat />
          <Beam d="M35 120H173L119 72" />
          <Seated
            legs={curl ? "M79 66L120 70 154 96" : "M79 66L120 70 130 109"}
            feet={curl ? "M152 95l12 -6" : "M131 111l12 -4"}
          />
          <Beam d={curl ? "M120 70L140 97" : "M120 70L140 99"} w={5} />
          <circle cx="120" cy="70" r="6" fill={pad} />
          <circle cx="140" cy={curl ? 100 : 99} r="9" stroke={frame} strokeWidth="2" fill={pad} />
          {curl ? (
            <>
              <Beam d="M104 57H125" w={9} color={pad} />
              <Beam d="M180 96L162 112H175M162 112V101" color={leg} w={4} />
            </>
          ) : (
            <Beam d="M164 95L180 78V90M180 78H168" color={leg} w={4} />
          )}
        </>
      )
    }
    case "chest-press-machine":
      return (
        <>
          <Stack x={31} />
          <Seat />
          <Beam d="M32 120H176M41 23L58 9H153L139 52H122" />
          <Seated arms="M74 39L97 53 123 43" />
          <Beam d="M133 41h30m-8 -8 8 8 -8 8" w={4} color={leg} />
          <Beam d="M123 36V53" color={pad} w={8} />
        </>
      )
    case "seated-row":
      return (
        <>
          <Stack x={189} />
          <Beam d="M35 120H190M69 120V85M156 120L172 78M186 61L121 57" w={5} />
          <Beam d="M48 78H103" color={pad} w={11} />
          <Seated legs="M78 67L124 71 158 97" feet="M157 99L163 84" arms="M74 39L90 58 118 57" />
          <Beam d="M148 42h-30m8 -8 -8 8 8 8" w={4} color={leg} />
          <Beam d="M120 48V66" color={pad} w={7} />
        </>
      )
    case "lat-pulldown":
      return (
        <>
          <Stack x={170} />
          <Beam d="M57 120H190M103 120V78M170 19L161 8H100V26" />
          <Beam d="M79 76H124" color={pad} w={10} />
          <Beam d="M65 31L81 24H119L135 31" w={5} />
          <Beam d="M100 67L79 77 79 113M100 67L121 77 121 113" color={leg} w={10} />
          <Beam d="M100 67V47" color={shirt} w={19} />
          <Head x={100} y={34} />
          <Beam d="M93 47L74 49 68 30M107 47L126 49 132 30" color={skin} />
          <Beam d="M44 21v29m-8 -8 8 8 8 -8" w={4} color={leg} />
          <Beam d="M69 67H131" color={pad} w={9} />
          <Beam d="M70 115H79M121 115H130" color={shoe} />
        </>
      )
    case "calf-raise":
      return (
        <>
          <Beam d="M145 120V42H180M134 120H190" />
          <Beam d="M82 61L86 103 102 115" w={12} color={leg} />
          <Beam d="M85 105L101 116H110" w={8} color={shoe} />
          <Beam d="M82 62L82 35" w={16} color={shirt} />
          <Head x={84} y={17} />
          <Beam d="M84 34L113 48 146 42" color={skin} />
          <Beam d="M57 100V74M49 82L57 74 65 82" color={leg} w={4} />
        </>
      )
    case "seated-curl":
      return (
        <>
          <Seat />
          <Seated arms="M74 39L78 62 101 34" />
          <Beam d="M89 25L114 43" w={5} />
          <Beam d="M83 31L93 18M108 51L119 36" w={10} color={pad} />
          <Beam d="M138 58L136 36M130 45L136 36 144 44" color={leg} w={4} />
        </>
      )
    case "triceps-pushdown":
      return (
        <>
          <Stack x={174} />
          <Beam d="M174 21L125 12 118 68" w={3} />
          <Beam d="M149 63v30m-8 -8 8 8 8 -8" w={4} color={leg} />
          <Beam d="M119 67L104 81M119 67L132 81" w={6} color={pad} />
          <Beam d="M86 66L77 114M88 66L103 114" color={leg} w={10} />
          <Beam d="M77 116h12M103 116h13" color={shoe} w={7} />
          <Beam d="M85 63L87 33" w={16} color={shirt} />
          <Head x={89} y={16} />
          <Beam d="M89 34L90 57 107 78M94 34L103 55 130 78" color={skin} />
        </>
      )
    case "free":
      return (
        <g transform="rotate(-25 110 65)">
          <Beam d="M40 65H180" w={12} />
          <Beam d="M56 42V88M164 42V88" w={17} color={leg} />
          <Beam d="M76 32V98M144 32V98" w={17} color={pad} />
        </g>
      )
  }
}
export function ExerciseVisual({ exercise: e }: { exercise: Exercise }) {
  if (isPressArt(e.art) && !e.photo)
    return (
      <svg
        className="visual"
        role="img"
        aria-label={"Illustration · " + e.name + " · plateforme vue depuis le siège"}
        viewBox="0 0 316 136"
      >
        <PressDrawing art={e.art} />
      </svg>
    )
  if (e.photo) return <img className="visual" src={e.photo} alt={e.name} />
  return (
    <svg className="visual" role="img" aria-label={"Illustration · " + e.name} viewBox="0 0 220 136">
      <ellipse cx="110" cy="121" rx="98" ry="6" fill="#120f26" opacity=".65" />
      <Drawing art={e.art} />
    </svg>
  )
}

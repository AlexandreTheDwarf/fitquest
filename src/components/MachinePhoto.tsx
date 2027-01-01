import { useRef } from "react"
import { Expand, X } from "lucide-react"
import { isPressArt, type Exercise } from "../domain/model"

const photos = {
  "hip-abductor": ["Hip_abductor_machine.jpg", "Teemeah"],
  "leg-press": ["Leg_press_machine.jpg", "Teemeah"],
  "lat-pulldown": ["Lat_pulldown_machine_20180112.jpg", "Santeri Viinamäki"],
  "leg-extension": ["Leg_Extension.jpg", "Aliva Sahoo"],
  treadmill: ["Treadmill-gym.jpg", "GhoziSeptiandri"],
} as const

export function MachinePhoto({ exercise }: { exercise: Exercise }) {
  const ref = useRef<HTMLDialogElement>(null)
  const art = isPressArt(exercise.art) ? "leg-press" : exercise.art
  if (exercise.photo || !Object.prototype.hasOwnProperty.call(photos, art)) return null
  const [file, author] = photos[art as keyof typeof photos]
  const src = import.meta.env.BASE_URL + "machines/" + file
  return (
    <>
      <button
        className="photo-open"
        aria-label="Agrandir la photo de la machine"
        onClick={() => ref.current?.showModal()}
      >
        <img src={src} alt="" />
        Photo <Expand size={16} />
      </button>
      <dialog ref={ref} aria-label={"Photo · " + exercise.name}>
        <div className="stack">
          <div className="row">
            <h2 className="grow">{exercise.name}</h2>
            <button aria-label="Fermer la photo" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </div>
          <img src={src} alt={"Exemple de machine · " + exercise.name} />
          <small>Le modèle de ta salle peut varier. Demande une démonstration pour les réglages.</small>
          <small>
            Photo © {author} ·{" "}
            <a
              href={"https://commons.wikimedia.org/wiki/File:" + file}
              target="_blank"
              rel="noopener noreferrer"
            >
              Wikimedia Commons
            </a>{" "}
            ·{" "}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              lang="en"
            >
              CC BY-SA 4.0
            </a>{" "}
            · miniature sans retouche.
          </small>
        </div>
      </dialog>
    </>
  )
}

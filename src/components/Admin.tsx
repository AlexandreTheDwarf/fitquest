import { useRef, useEffect, useState, type FormEvent, type ReactNode } from "react"
import { ArrowUp, ArrowDown, Trash2, Pencil, Plus, X } from "lucide-react"
import {
  artNames,
  oldPressNames,
  exerciseSchema,
  planSchema,
  rewardSchema,
  uid,
  type Exercise,
  type Plan,
  type Reward,
  type State,
  type Update,
} from "../domain/model"
import { planIntro, starterExercises } from "../domain/catalog"
import { move, removeExercise, upsert } from "../domain/admin"
import { ExerciseVisual } from "./ExerciseVisual"
import { WalkEditor } from "./WalkEditor"
import { isStrengthWalk, parseWalk, totalMinutes, type WalkForm } from "../domain/walk"

type Props = { data: State; update: Update; pending: boolean; error: string }
type Section = "exercises" | "plans" | "rewards"
const labels = { exercises: "Exercices", plans: "Programmes", rewards: "Récompenses" }
const addLabel = {
  exercises: "Ajouter un exercice",
  plans: "Créer un programme",
  rewards: "Ajouter une récompense",
}
const field = (form: FormData, key: string) => String(form.get(key) ?? "").trim()

function Editor({
  children,
  name,
  onSave,
  cancel,
}: {
  children: ReactNode
  name: string
  onSave: (f: FormData) => boolean
  cancel: () => void
}) {
  const [invalid, setInvalid] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setInvalid(!onSave(new FormData(event.currentTarget)))
  }
  return (
    <form className="stack" onSubmit={submit}>
      <label>
        Nom
        <input required name="name" defaultValue={name} maxLength={200} />
      </label>
      {children}
      {invalid && <p role="alert">Vérifie les champs et ajoute au moins un exercice à chaque programme.</p>}
      <div className="editor-actions">
        <button className="primary" type="submit">
          Enregistrer
        </button>
        <button type="button" onClick={cancel}>
          Annuler
        </button>
      </div>
    </form>
  )
}
type Actions = { cancel: () => void; submit: (v: Exercise | Reward | Plan) => void }
function PlanEditor({ item, data, submit, cancel }: { item?: Plan; data: State } & Actions) {
  const [ids, set] = useState(item?.exerciseIds ?? [])
  return (
    <Editor
      name={item?.name ?? ""}
      cancel={cancel}
      onSave={(form) => {
        const result = planSchema.safeParse({
          id: item?.id ?? uid(),
          name: field(form, "name"),
          duration: field(form, "duration") || "Durée libre",
          description: field(form, "description"),
          exerciseIds: ids,
        })
        if (result.success) submit(result.data)
        return result.success
      }}
    >
      <label>
        Description
        <textarea name="description" maxLength={2000} defaultValue={item && planIntro(item)} />
      </label>
      <label>
        Durée indicative
        <input name="duration" maxLength={120} defaultValue={item?.duration} placeholder="Durée libre" />
      </label>
      <h3>Ordre des exercices</h3>
      {ids.map((id, i) => (
        <div className="row order-item" key={id}>
          <span className="grow">
            {i + 1}. {data.exercises.find((e) => e.id === id)?.name}
          </span>
          <button
            type="button"
            aria-label={"Monter l’exercice " + (i + 1)}
            disabled={i === 0}
            onClick={() => set(move(ids, i, i - 1))}
          >
            <ArrowUp />
          </button>
          <button
            type="button"
            aria-label={"Descendre l’exercice " + (i + 1)}
            disabled={i === ids.length - 1}
            onClick={() => set(move(ids, i, i + 1))}
          >
            <ArrowDown />
          </button>
          <button
            type="button"
            aria-label={"Retirer l’exercice " + (i + 1)}
            onClick={() => set(ids.filter((k) => k !== id))}
          >
            <X />
          </button>
        </div>
      ))}
      {data.exercises.length ? (
        <label>
          Ajouter au programme
          <select
            value=""
            disabled={ids.length >= 100}
            onChange={(event) => set([...ids, event.target.value])}
          >
            <option value="" disabled>
              Choisir un exercice
            </option>
            {data.exercises
              .filter((e) => !ids.includes(e.id))
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </select>
        </label>
      ) : (
        <p>Crée d’abord un exercice.</p>
      )}
      <small>
        Modifie séries, répétitions et repos dans la fiche de chaque exercice. Ces valeurs s’appliquent à tous
        les programmes.
      </small>
    </Editor>
  )
}
function RewardEditor({ item, submit, cancel }: { item?: Reward } & Actions) {
  return (
    <Editor
      name={item?.name ?? ""}
      cancel={cancel}
      onSave={(form) => {
        const result = rewardSchema.safeParse({
          id: item?.id ?? uid(),
          name: field(form, "name"),
          description: field(form, "description"),
          cost: Number(form.get("cost")),
        })
        if (result.success) submit(result.data)
        return result.success
      }}
    >
      <label>
        Coût en pièces
        <input
          type="number"
          inputMode="numeric"
          name="cost"
          required
          min={1}
          max={10000000}
          defaultValue={item?.cost ?? 300}
        />
      </label>
      <label>
        Description
        <textarea name="description" maxLength={2000} defaultValue={item?.description} />
      </label>
    </Editor>
  )
}
async function resizePhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error()
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    const canvas = document.createElement("canvas")
    const ratio = Math.min(1, 640 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(ratio * image.naturalWidth))
    canvas.height = Math.max(1, Math.round(ratio * image.naturalHeight))
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
    const photo = canvas.toDataURL("image/jpeg", 0.76)
    if (photo.length > 400000) throw Error()
    return photo
  } finally {
    URL.revokeObjectURL(url)
  }
}
const blank: Exercise = {
  id: "new",
  name: "Exercice",
  english: "",
  art: "free",
  cardio: false,
  area: "",
  icon: "🏋️",
  setup: "",
  note: "",
  alternative: "",
  optional: false,
  rest: 60,
  reps: 10,
  sets: 2,
}
function ExerciseEditor({ item, submit, cancel }: { item?: Exercise } & Actions) {
  const e = item ?? blank
  const [cardio, setCardio] = useState(e.cardio)
  const [art, setArt] = useState(e.art)
  const [walkForm, setWalkForm] = useState<WalkForm>()
  const target = isStrengthWalk({ ...e, art, cardio })
  const [photo, setPhoto] = useState(e.photo)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  return (
    <Editor
      name={item?.name ?? ""}
      cancel={cancel}
      onSave={(form) => {
        if (busy) return false
        const preset = target && walkForm ? parseWalk(walkForm) : undefined
        if (preset === null) return false
        const result = exerciseSchema.safeParse({
          id: item?.id ?? uid(),
          name: field(form, "name"),
          area: field(form, "area"),
          english: field(form, "english"),
          setup: field(form, "setup"),
          note: field(form, "note"),
          alternative: field(form, "alternative"),
          icon: e.icon,
          cardio,
          art,
          walk: cardio && art === "treadmill" ? (preset ?? e.walk) : undefined,
          photo,
          optional: form.has("optional"),
          reps: target ? (preset ? totalMinutes(preset) : e.reps) : Number(form.get("reps")),
          sets: cardio ? 1 : Number(form.get("sets")),
          rest: cardio ? e.rest : Number(form.get("rest")),
        })
        if (result.success) submit(result.data)
        return result.success
      }}
    >
      <label>
        Nom anglais
        <input required name="english" maxLength={200} defaultValue={e.english} />
      </label>
      <label>
        Zone travaillée
        <input required name="area" maxLength={200} defaultValue={e.area} />
      </label>
      <label className="inline">
        <input type="checkbox" checked={cardio} onChange={() => setCardio(!cardio)} />
        Cardio
      </label>
      {target ? (
        <WalkEditor exercise={{ ...e, art, cardio }} form={walkForm} change={setWalkForm} compact={false} />
      ) : (
        <div className="grid2">
          {!cardio && (
            <label>
              Séries
              <input required type="number" name="sets" min="1" max="100" defaultValue={e.sets} />
            </label>
          )}
          <label>
            {cardio ? "Repère (min)" : "Répétitions"}
            <input required type="number" name="reps" min="1" max="9999" defaultValue={e.reps} />
          </label>
          {!cardio && (
            <label>
              Repos (s)
              <input required type="number" name="rest" min="0" max="3600" defaultValue={e.rest} />
            </label>
          )}
        </div>
      )}
      <label className="inline">
        <input type="checkbox" name="optional" defaultChecked={e.optional} />
        Étape facultative
      </label>
      <label>
        Réglage
        <textarea name="setup" required maxLength={2000} defaultValue={e.setup} />
      </label>
      <label>
        Utilisation
        <textarea name="note" required maxLength={2000} defaultValue={e.note} />
      </label>
      <label>
        Alternative
        <input name="alternative" required maxLength={2000} defaultValue={e.alternative} />
      </label>
      <label>
        Illustration locale
        <select
          disabled={!!photo}
          value={art}
          onChange={(event) => setArt(event.target.value as Exercise["art"])}
        >
          {artNames.map((k) => (
            <option value={k} key={k}>
              {starterExercises.find((e) => e.id === k)?.name ??
                oldPressNames[k as keyof typeof oldPressNames] ??
                "Haltère"}
            </option>
          ))}
        </select>
      </label>
      <ExerciseVisual exercise={{ ...e, art, photo }} />
      {photo && (
        <button type="button" onClick={() => setPhoto(undefined)}>
          Retirer la photo
        </button>
      )}
      <label>
        Ma propre photo
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (!file) return
            setBusy(true)
            setError(false)
            try {
              setPhoto(await resizePhoto(file))
            } catch {
              setError(true)
            } finally {
              setBusy(false)
            }
          }}
        />
      </label>
      <small>
        Uniquement une photo dont tu détiens les droits. Elle reste sur l’appareil et figure dans tes exports
        JSON.
      </small>
      {busy && <small>Préparation de la photo…</small>}
      {error && (
        <p role="alert">
          Image illisible ou trop volumineuse. Essaie un fichier JPEG, PNG ou WebP de moins de 12 Mo.
        </p>
      )}
    </Editor>
  )
}
export function Admin({ data, update, pending, error }: Props) {
  const panel = useRef<HTMLElement>(null)
  const [filter, setFilter] = useState("")
  const [section, change] = useState<Section>("plans")
  const [editing, edit] = useState<string | null>(null)
  const [status, setStatus] = useState("")
  useEffect(() => {
    if (editing || status) panel.current?.scrollIntoView({ block: "start" })
  }, [editing, status])
  const clean = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
  const items = data[section].filter((item) => clean(item.name).includes(clean(filter)))
  function submit(item: Exercise | Reward | Plan) {
    update((state) => {
      if ("exerciseIds" in item) return { ...state, plans: upsert(state.plans, item) }
      if ("cost" in item) return { ...state, rewards: upsert(state.rewards, item) }
      return { ...state, exercises: upsert(state.exercises, item) }
    })
    setFilter("")
    setStatus("Modifications enregistrées · " + item.name)
    edit(null)
  }
  function remove(id: string, name: string) {
    const linked = section === "exercises" ? data.plans.filter((p) => p.exerciseIds.includes(id)) : []
    const detail = linked.length
      ? " L’exercice sera retiré de " +
        linked.map((p) => p.name).join(", ") +
        ". Tout programme vide sera supprimé."
      : ""
    if (
      !confirm(
        "Supprimer « " + name + " » ?" + detail + " L’historique et la séance ouverte restent inchangés.",
      )
    )
      return
    update((s) =>
      section === "exercises"
        ? removeExercise(s, id)
        : { ...s, [section]: s[section].filter((item) => item.id !== id) },
    )
    setFilter("")
    setStatus("Suppression effectuée.")
  }
  const actions = { submit, cancel: () => edit(null) }
  return (
    <section ref={panel} id="gestion" className="panel stack admin">
      <h2>Administration</h2>
      {!editing ? (
        <>
          <label>
            Gérer
            <select
              value={section}
              onChange={(event) => {
                setFilter("")
                change(event.target.value as Section)
                setStatus("")
              }}
            >
              {Object.entries(labels).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="primary" onClick={() => edit("new")}>
            <Plus />
            {addLabel[section]}
          </button>
          {status && (
            <small className={error ? "unsaved" : "saved"} role="status">
              {error ? "Enregistrement impossible. Exporte ta copie." : pending ? "Enregistrement…" : status}
            </small>
          )}
          {data[section].length > 5 && (
            <label>
              Filtrer la liste
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Nom à rechercher"
              />
            </label>
          )}
          {!items.length && (
            <small>
              {filter ? "Aucun résultat pour ce nom." : "Liste vide. Tu peux ajouter un premier élément."}
            </small>
          )}
          {items.map((item) => (
            <div key={item.id} className="row">
              {"art" in item && (
                <span className="admin-visual" aria-hidden="true">
                  <ExerciseVisual exercise={item} />
                </span>
              )}
              <span className="grow">
                {item.name}
                {"art" in item && (
                  <small>
                    {isStrengthWalk(item) && item.walk?.guided
                      ? totalMinutes(item.walk) + " min"
                      : item.cardio
                        ? item.reps + " min"
                        : item.sets + " × " + item.reps + " · " + item.rest + " s"}
                  </small>
                )}
                {"exerciseIds" in item && (
                  <small>
                    {item.exerciseIds.length} étape{item.exerciseIds.length > 1 ? "s" : ""}
                  </small>
                )}
                {"cost" in item && <small>{item.cost} pièces</small>}
              </span>
              <button aria-label={"Modifier " + item.name} onClick={() => edit(item.id)}>
                <Pencil />
              </button>
              <button
                className="danger-icon"
                aria-label={"Supprimer " + item.name}
                onClick={() => remove(item.id, item.name)}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      ) : (
        <>
          {section === "plans" && (
            <PlanEditor item={data.plans.find((p) => p.id === editing)} data={data} {...actions} />
          )}
          {section === "exercises" && (
            <ExerciseEditor item={data.exercises.find((e) => e.id === editing)} {...actions} />
          )}
          {section === "rewards" && (
            <RewardEditor item={data.rewards.find((r) => r.id === editing)} {...actions} />
          )}
        </>
      )}
    </section>
  )
}

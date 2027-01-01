import { useEffect, useRef, useState } from "react"
import { Bell, BellOff, SkipForward, Sun } from "lucide-react"
import type { Draft, Step, Walk } from "../domain/model"
import { elapsed, fmt } from "../domain/workout"
import { guideTime, instruction, phaseAt, frenchNumber } from "../domain/walk"
import { clearWalkAlert, notificationSupport, requestWalkAlerts, showWalkAlert } from "../services/walkAlerts"
import { useClock } from "../services/useClock"

// Reste monté même lorsqu’on consulte le bilan ou le profil pendant la séance.
export function WalkAlerts({ draft, show }: { draft: Draft; show: boolean }) {
  const step = draft.steps[draft.index]
  const walk = step.exercise.walk!
  const now = useClock()
  const { index } = phaseAt(walk, guideTime(step, step.ms + elapsed(draft, now)))
  const previous = useRef(index)
  const [delivery, setDelivery] = useState<"sent" | "failed">()
  const paused = draft.since === null
  const enabled = step.notify && !paused
  const message = instruction(walk, index)
  useEffect(() => {
    if (paused || index === previous.current) return
    previous.current = index
    if (!enabled) return
    let current = true
    setDelivery(undefined)
    void showWalkAlert(message, () => current).then(
      () => {
        if (current) setDelivery("sent")
      },
      () => {
        if (current) setDelivery("failed")
      },
    )
    return () => {
      current = false
    }
  }, [index, paused, enabled, message])
  useEffect(() => {
    if (enabled) {
      setDelivery(undefined)
      return () => {
        void clearWalkAlert().catch(() => {})
      }
    }
  }, [enabled])
  return (
    <>
      {show && !paused && (
        <p className="note" role="status">
          Tapis · {message}
        </p>
      )}
      {enabled && delivery === "sent" && (
        <span className="visually-hidden" role="status">
          Alerte transmise au navigateur
        </span>
      )}
      {enabled && delivery === "failed" && (
        <small role="alert">
          Notification indisponible. Garde FitQuest au premier plan pour lire les paliers.
        </small>
      )}
    </>
  )
}

function ScreenLight({ paused }: { paused: boolean }) {
  const [on, setOn] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!on || paused) return
    let lock: WakeLockSentinel | undefined
    let live = true
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request("screen")
        if (!live) {
          void next.release()
          return
        }
        lock = next
        setError(false)
      } catch {
        if (live) setError(true)
      }
    }
    void acquire()
    document.addEventListener("visibilitychange", acquire)
    return () => {
      live = false
      document.removeEventListener("visibilitychange", acquire)
      void lock?.release().catch(() => {})
    }
  }, [on, paused])
  if (!("wakeLock" in navigator)) return null
  return (
    <>
      <button aria-pressed={on} onClick={() => setOn(!on)}>
        <Sun />
        Garder l’écran allumé
      </button>
      {on && error && <small>Le téléphone ne permet pas de garder l’écran allumé.</small>}
    </>
  )
}

type Props = {
  step: Step
  walk: Walk
  liveMs: number
  paused: boolean
  skip: (index: number) => void
  stop: () => void
  toggle: (value: boolean) => void
}
export function WalkGuide({ step, walk, liveMs, paused, skip, stop, toggle }: Props) {
  const phase = phaseAt(walk, guideTime(step, liveMs))
  const { stage, index, remaining } = phase
  const next = walk.stages[index + 1]
  const [pending, setPending] = useState(false)
  const [denied, setDenied] = useState(false)
  async function allow() {
    if (step.notify) {
      toggle(false)
      return
    }
    setPending(true)
    try {
      const permitted = await requestWalkAlerts()
      setDenied(!permitted)
      if (permitted) toggle(true)
    } catch {
      setDenied(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <section className="walk-live stack">
      <div className="row">
        <span className="eyebrow grow">
          {!stage ? "Marche libre" : "Palier " + (index + 1) + " / " + walk.stages.length}
        </span>
        {stage && <strong aria-label="Temps restant">{fmt(remaining)}</strong>}
      </div>
      {stage && (
        <>
          <div className="walk-progress" aria-hidden="true">
            {walk.stages.map((s, i) => (
              <div style={{ flex: s.minutes }} key={i}>
                <div
                  style={{
                    width:
                      (i < index ? 100 : i > index ? 0 : 100 * (1 - remaining / (stage.minutes * 60))) + "%",
                  }}
                />
              </div>
            ))}
          </div>
          <div className="grid2 walk-targets">
            <div>
              <small>Vitesse</small>
              <b>
                {frenchNumber(stage.speed)} <span>km/h</span>
              </b>
            </div>
            <div>
              <small>Pente</small>
              <b>
                {frenchNumber(stage.incline)} <span>%</span>
              </b>
            </div>
          </div>
        </>
      )}
      <div role="status" aria-atomic="true" className="walk-cue">
        {instruction(walk, index)}
      </div>
      {stage && (
        <>
          <small>
            {next
              ? "Ensuite · " +
                next.minutes +
                " min à " +
                frenchNumber(next.speed) +
                " km/h · pente " +
                frenchNumber(next.incline) +
                " %"
              : "Ensuite · fin des paliers, marche libre"}
          </small>
          <small>
            {index === 0 && "Attache le clip de sécurité et démarre lentement. "}Règle le tapis toi-même selon
            ton confort. Tu peux ralentir à tout moment.
          </small>
          <div className="row wrap">
            {next && (
              <button disabled={paused} className="grow" onClick={() => skip(index)}>
                <SkipForward />
                Palier suivant
              </button>
            )}
            <button className="grow" onClick={stop}>
              Marche libre
            </button>
          </div>
          {notificationSupport() && (
            <button aria-pressed={!!step.notify} disabled={pending} onClick={() => void allow()}>
              {step.notify ? <BellOff /> : <Bell />}
              {step.notify ? "Couper les notifications" : "Activer les notifications"}
            </button>
          )}
          {denied && (
            <small role="alert">
              Notifications indisponibles ou refusées. Les indications à l’écran restent actives.
            </small>
          )}
          <ScreenLight paused={paused} />
          <small>
            Garde FitQuest visible. Le téléphone peut suspendre les alertes en arrière-plan ou écran
            verrouillé.
          </small>
        </>
      )}
    </section>
  )
}

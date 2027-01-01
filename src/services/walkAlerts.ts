const tag = "fitquest-walk"
export const notificationSupport = () =>
  window.isSecureContext &&
  "serviceWorker" in navigator &&
  "Notification" in window &&
  typeof Notification.requestPermission === "function" &&
  typeof ServiceWorkerRegistration !== "undefined" &&
  typeof ServiceWorkerRegistration.prototype.showNotification === "function"

export async function requestWalkAlerts() {
  if (!notificationSupport()) return false
  const allowed =
    Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission
  if (allowed !== "granted") return false
  const registration = await navigator.serviceWorker.getRegistration()
  return !!registration?.active
}

// Les alertes partagent une étiquette. La fermeture déclenchée par la pause
// doit se terminer avant l'affichage du palier suivant, même si la lecture est lente.
let pending = Promise.resolve()
function serialize(action: () => Promise<void>) {
  const operation = pending.then(action)
  pending = operation.catch(() => {})
  return operation
}

export function showWalkAlert(message: string, stillCurrent: () => boolean) {
  return serialize(async () => {
    if (!stillCurrent()) return
    if (!notificationSupport() || Notification.permission !== "granted") throw new Error()
    const reg = await navigator.serviceWorker.getRegistration()
    if (!reg?.active) throw new Error()
    if (!stillCurrent()) return
    await reg.showNotification("FitQuest · Tapis de marche", {
      body: message,
      tag,
      renotify: true,
      icon: import.meta.env.BASE_URL + "icon-192.png",
      timestamp: Date.now(),
    } as NotificationOptions)
  })
}
export function clearWalkAlert() {
  return serialize(async () => {
    if (!notificationSupport() || Notification.permission !== "granted") return
    const reg = await navigator.serviceWorker.getRegistration()
    const notifications = await reg?.getNotifications({ tag })
    notifications?.forEach((n) => n.close())
  })
}

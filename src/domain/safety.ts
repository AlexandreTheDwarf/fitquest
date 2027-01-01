import { isPressArt, type Exercise } from "./model"

const precautions: Partial<Record<Exercise["art"], string>> = {
  treadmill: "Attache le clip d’arrêt et réduis la vitesse avant de descendre.",
  bike: "Bloque la selle et vérifie que tes pieds tiennent bien sur les pédales.",
  "hip-abductor": "Limite l’ouverture à une amplitude confortable, sans à-coups.",
  "glute-bridge": "Arrête la montée avant que le bas du dos ne se creuse.",
  "glute-kickback": "Vérifie la sangle avant de commencer. Garde le bassin de face.",
  "leg-curl": "Garde le bassin sur le siège. Le rouleau ne doit pas appuyer sur le talon.",
  "leg-extension": "Ne force pas en fin de mouvement et garde les hanches en appui.",
  "seated-row": "Évite d’arrondir le dos pour aller chercher la poignée.",
  "chest-press-machine": "Ne laisse pas les poignées emmener tes coudes loin derrière toi.",
  "lat-pulldown": "Garde la barre devant toi, jamais derrière la nuque.",
  "calf-raise": "Vérifie la stabilité de l’appui avant de lever les talons.",
  "seated-curl": "Garde les poignets dans le prolongement des avant-bras.",
  "triceps-pushdown": "Garde le buste stable, sans pousser avec le dos.",
}
export function safety(art: Exercise["art"]) {
  if (isPressArt(art) || art === "leg-press")
    return "Verrouille le chariot avant de déplacer les pieds. Garde les talons en appui."
  return precautions[art] ?? "Fais vérifier le mouvement en salle et arrête en cas de douleur."
}

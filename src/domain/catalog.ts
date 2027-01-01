import { pressArts, type PressArt, type Exercise, type Plan, type Reward, type State } from "./model"
// Libellés déjà enregistrés dans les sauvegardes. Seuls ces textes de départ
// sont actualisés à l’affichage, sans modifier les programmes de l’utilisatrice.
export const oldIntros = {
  glutes: "Marche en option, presse, abducteurs, pont fessier et extension de hanche à la poulie.",
  legs: "Commence par la presse classique. Travaille ensuite l’arrière puis l’avant des cuisses, avec les mollets en option.",
}
export function planIntro(plan: Plan) {
  const { id, description } = plan
  if (
    (id === "glutes" || id === "legs") &&
    description === oldIntros[id] &&
    plan.exerciseIds[0] === "treadmill-warmup"
  )
    return workoutPlans.find((p) => p.id === id)!.description
  return description
}
const workoutPlans: Plan[] = [
  {
    id: "glutes",
    name: "Fessiers",
    duration: "35–45 min",
    description: "Après la marche, retrouve la presse, les abducteurs, le pont fessier et la poulie.",
    exerciseIds: [
      "treadmill-warmup",
      ...pressArts,
      "hip-abductor",
      "glute-bridge",
      "glute-kickback",
      "treadmill-cooldown",
    ],
  },
  {
    id: "legs",
    name: "Jambes",
    duration: "30–40 min",
    description:
      "Après la marche, passe à la presse classique puis travaille l’arrière et l’avant des cuisses. Les mollets sont en option.",
    exerciseIds: [
      "treadmill-warmup",
      "leg-press",
      "leg-curl",
      "leg-extension",
      "calf-raise",
      "treadmill-cooldown",
    ],
  },
  {
    id: "upper",
    name: "Haut du corps",
    duration: "30–40 min",
    description:
      "Une poussée et deux tirages pour la poitrine et le dos. Pour finir, choisis si tu veux travailler les biceps et les triceps.",
    exerciseIds: [
      "treadmill-warmup",
      "chest-press-machine",
      "seated-row",
      "lat-pulldown",
      "seated-curl",
      "triceps-pushdown",
      "treadmill-cooldown",
    ],
  },
  {
    id: "cardio",
    name: "Cardio",
    duration: "Durée libre",
    description:
      "Sur tapis ou vélo, commence tranquillement, puis choisis une allure qui te permet de parler. Ralentis avant de t’arrêter.",
    exerciseIds: ["treadmill"],
  },
]

const starterRewards: Reward[] = [
  { id: "cinema", name: "Soirée cinéma", cost: 1000, description: "Une sortie ciné bien méritée 🍿" },
  { id: "brunch", name: "Brunch plaisir", cost: 700, description: "Un moment gourmand ensemble." },
  {
    id: "selfcare",
    name: "Pause cocooning",
    cost: 450,
    description: "Une petite attention rien que pour toi.",
  },
]
function machine(
  id: Exercise["art"],
  name: string,
  english: string,
  area: string,
  setup: string,
  note: string,
  alternative: string,
  reps = 10,
  sets = 2,
): Exercise {
  return {
    id,
    art: id,
    name,
    english,
    area,
    setup,
    note,
    alternative,
    reps,
    sets,
    cardio: false,
    optional: false,
    rest: 60,
    icon: "🏋️",
  }
}
const treadmill: Exercise = {
  ...machine(
    "treadmill",
    "Tapis de marche",
    "Treadmill",
    "Cardio · jambes",
    "Attache le clip de sécurité et démarre à très faible vitesse, tapis à plat.",
    "Marche à une allure qui te permet de parler. Ralentis avant de descendre.",
    "Vélo d’appartement",
    10,
    1,
  ),
  cardio: true,
}
function press(id: PressArt, placement: string, english: string, setup: string, reps: number): Exercise {
  return {
    ...machine(
      id,
      "Presse · " + placement,
      english,
      "Fessiers · cuisses",
      setup,
      "Garde les pieds à plat, le dos et le bassin en appui. Les genoux suivent les pointes des pieds. Pousse sans bloquer les genoux. Freine le retour et arrête la descente avant que le bassin ne bascule.",
      "Garde ton placement habituel ou passe au pont fessier.",
      reps,
      1,
    ),
    rest: 90,
    optional: id === "press-high-close",
  }
}
export const additions: Exercise[] = [
  press(
    "press-low-close",
    "pieds joints en bas",
    "Leg press · low narrow stance",
    "Rapproche les pieds légèrement sous le milieu du plateau. Les talons restent bien sur la plateforme, loin du bord. Si un talon se soulève, remonte les pieds ou passe cette position.",
    10,
  ),
  press(
    "press-wide",
    "pieds écartés au centre",
    "Leg press · wider stance",
    "À mi-hauteur, écarte légèrement les pieds au-delà de la largeur de hanches. Laisse les pointes s’ouvrir naturellement.",
    8,
  ),
  press(
    "press-mid-close",
    "pieds joints au milieu",
    "Leg press · middle narrow stance",
    "Place les deux pieds côte à côte au milieu de la plateforme. Laisse un petit espace si besoin, sans forcer les genoux vers l’intérieur.",
    10,
  ),
  press(
    "press-high-close",
    "pieds joints en haut",
    "Leg press · high narrow stance",
    "Place tes pieds côte à côte un peu au-dessus du milieu. Laisse de la place au-dessus des pointes et garde les talons en appui.",
    8,
  ),
  {
    ...machine(
      "calf-raise",
      "Mollets debout avec appui",
      "Supported calf raise",
      "Mollets",
      "Debout sur un sol plat, tiens un support fixe à deux mains et garde les pieds à largeur de hanches.",
      "Monte doucement sur la pointe des pieds puis repose les talons sans rebond.",
      "Élévations des talons assise sur un banc stable",
      12,
    ),
    optional: true,
  },
  {
    ...machine(
      "seated-curl",
      "Flexion des bras assise",
      "Seated dumbbell curl",
      "Biceps · avant-bras",
      "Assieds-toi sur un banc avec dossier, pieds au sol. Garde les coudes près des côtes.",
      "Plie les coudes, paumes vers le haut, sans balancer le buste. Redescends lentement.",
      "Machine à biceps assise",
    ),
    optional: true,
  },
  {
    ...machine(
      "triceps-pushdown",
      "Extension des bras à la poulie",
      "Cable triceps pushdown",
      "Triceps",
      "Face à la poulie haute, prends la corde, coudes près du corps et épaules relâchées.",
      "Descends les mains vers les cuisses sans avancer les épaules. Laisse les avant-bras remonter doucement.",
      "Machine à triceps assise",
    ),
    optional: true,
  },
]
export const starterExercises: Exercise[] = [
  { ...treadmill, id: "treadmill-warmup", name: "Échauffement sur tapis", optional: true, reps: 5 },
  machine(
    "hip-abductor",
    "Machine abducteurs",
    "Hip abduction machine",
    "Fessiers",
    "Règle l’ouverture sans forcer. Place les coussins à l’extérieur des genoux, dos au dossier.",
    "Écarte doucement les cuisses puis freine le retour.",
    "Abduction de hanche debout avec appui",
    12,
  ),
  machine(
    "glute-bridge",
    "Pont fessier",
    "Glute bridge",
    "Fessiers · arrière des cuisses",
    "Sur un tapis, allonge-toi sur le dos, genoux pliés et pieds à plat.",
    "Soulève le bassin sans cambrer le dos puis redescends doucement.",
    "Machine abducteurs",
    12,
  ),
  machine(
    "glute-kickback",
    "Extension de hanche à la poulie",
    "Cable kickback",
    "Fessiers",
    "Place la poulie en bas et attache la sangle à la cheville. Tiens le support.",
    "Recule une jambe sans élan ni cambrure. Répète de chaque côté.",
    "Extension de hanche debout sans câble",
  ),
  machine(
    "leg-press",
    "Presse à jambes",
    "Leg press",
    "Cuisses · fessiers",
    "Ajuste le siège pour garder tout le dos en appui. Pieds à plat sur la plateforme.",
    "Pousse sans verrouiller les genoux. Reviens avant que le bassin ne se décolle.",
    "Assis-debout sur banc stable",
    10,
    3,
  ),
  machine(
    "leg-curl",
    "Flexion des jambes",
    "Seated leg curl",
    "Arrière des cuisses",
    "Aligne les genoux avec le pivot. Le rouleau passe derrière les chevilles, la cale sur les cuisses.",
    "Ramène les talons sous le siège et relâche lentement.",
    "Flexion du genou debout avec appui",
  ),
  machine(
    "leg-extension",
    "Extension des jambes",
    "Leg extension",
    "Avant des cuisses",
    "Aligne le pivot avec les genoux et règle le rouleau devant le bas des tibias.",
    "Tends doucement les jambes sans bloquer les genoux puis redescends.",
    "Assis-debout sur banc stable",
  ),
  machine(
    "chest-press-machine",
    "Développé guidé",
    "Chest press",
    "Pectoraux · triceps",
    "Règle le siège pour que les poignées soient à hauteur de poitrine, dos en appui.",
    "Pousse devant toi sans bloquer les coudes puis reviens lentement.",
    "Pompes contre un mur",
  ),
  machine(
    "seated-row",
    "Tirage horizontal",
    "Seated cable row",
    "Dos · biceps",
    "Assieds-toi face à la poulie, pieds en appui et genoux légèrement pliés.",
    "Tire la poignée vers le ventre, coudes proches du corps, sans basculer le buste.",
    "Tirage assis à l’élastique",
  ),
  machine(
    "lat-pulldown",
    "Tirage vertical",
    "Lat pulldown",
    "Dos · biceps",
    "Règle la cale sur les cuisses et saisis la barre un peu plus large que les épaules.",
    "Descends la barre devant toi vers le haut de la poitrine sans élan. Contrôle la remontée.",
    "Tirage horizontal",
  ),
  {
    ...treadmill,
    id: "treadmill-cooldown",
    name: "Retour au calme sur tapis",
    optional: true,
    reps: 5,
    note: "Marche doucement et ralentis progressivement avant de t’arrêter.",
  },
  treadmill,
  {
    ...machine(
      "bike",
      "Vélo d’appartement",
      "Stationary bike",
      "Cardio · jambes",
      "Ajuste la selle pour garder le genou légèrement plié en bas du pédalage.",
      "Pédale à une allure confortable, épaules détendues.",
      "Tapis de marche",
      8,
      1,
    ),
    cardio: true,
  },
  ...additions,
]
export const initial: State = {
  totalXp: 0,
  coins: 0,
  sessions: [],
  legacy: [],
  exercises: starterExercises,
  plans: workoutPlans,
  rewards: starterRewards,
  redeemed: [],
  active: null,
  profile: { name: "Championne", avatar: "renard", title: "Aventurière", motion: true },
}

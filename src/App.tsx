import { useEffect, useMemo, useState } from "react";
import {
  Activity, Award, Check, Clock3, Dumbbell, Gift, History, Home, Pause,
  Play, Plus, RotateCcw, Settings, ShoppingBag, Sparkles, Timer, Trash2, Trophy, Download, Upload
} from "lucide-react";

type Exercise = {
  id: string; name: string; area: string; sets: number; reps: number;
  note: string; icon: string;
};
type Session = {
  id: string; date: string; exercise: string; sets: number; reps: number;
  xp: number; duration: number; weights?: (number | null)[]; completedSets?: number; actualReps?: number[]; exerciseId?: string; plan?: string; cardioMinutes?: number;
};
type Reward = { id: string; name: string; cost: number; description: string };
type RedeemedReward = { id: string; name: string; cost: number; date: string };
type State = {
  totalXp: number; coins: number; sessions: Session[];
  exercises: Exercise[]; rewards: Reward[]; redeemed: RedeemedReward[];
};

const starterExercises: Exercise[] = [
  { id: "leg-press", name: "Presse à jambes", area: "Jambes", sets: 3, reps: 10, note: "Amplitude confortable, mouvement contrôlé.", icon: "🦵" },
  { id: "chest-press", name: "Chest press", area: "Haut du corps", sets: 2, reps: 10, note: "Épaules détendues, charge adaptée.", icon: "💪" },
  { id: "seated-row", name: "Tirage horizontal", area: "Dos", sets: 2, reps: 10, note: "Garder une position confortable et maîtrisée.", icon: "🧲" },
  { id: "abductor", name: "Abducteurs", area: "Fessiers", sets: 2, reps: 12, note: "Petit mouvement maîtrisé, sans forcer.", icon: "🍑" },
  { id: "bike", name: "Vélo", area: "Cardio", sets: 1, reps: 8, note: "8 minutes à allure facile.", icon: "🚴" },
  { id: "treadmill-warmup", name: "Tapis de marche — échauffement", area: "Cardio", sets: 1, reps: 5, note: "Marche facile, tapis à plat, vitesse confortable. Utilise le clip de sécurité.", icon: "🚶" },
  { id: "treadmill-cooldown", name: "Tapis de marche — retour au calme", area: "Cardio", sets: 1, reps: 5, note: "Facultatif : marche douce, ralentis progressivement.", icon: "🚶" },
  { id: "treadmill", name: "Tapis de marche", area: "Cardio", sets: 1, reps: 15, note: "Repère : 10 à 15 minutes si confortable. Tapis à plat au départ, allure permettant de parler, aucune obligation de courir. Utilise le clip de sécurité.", icon: "🚶" },
  { id: "glute-bridge", name: "Pont fessier", area: "Fessiers", sets: 2, reps: 12, note: "Mouvement contrôlé, sans cambrer.", icon: "🍑" },
  { id: "hip-abductor", name: "Machine abducteurs", area: "Fessiers", sets: 2, reps: 12, note: "Charge légère au départ, amplitude confortable.", icon: "🍑" },
  { id: "glute-kickback", name: "Kickback à la poulie", area: "Fessiers", sets: 2, reps: 10, note: "De chaque côté, sans élan.", icon: "🦵" },
  { id: "leg-curl", name: "Leg curl", area: "Jambes", sets: 2, reps: 10, note: "Mouvement lent et maîtrisé.", icon: "🦵" },
  { id: "leg-extension", name: "Leg extension", area: "Jambes", sets: 2, reps: 10, note: "Charge facile, sans verrouiller brutalement les genoux.", icon: "🦵" },
  { id: "chest-press-machine", name: "Chest press guidée", area: "Haut du corps", sets: 2, reps: 10, note: "Réglage confortable, épaules relâchées.", icon: "💪" },
  { id: "lat-pulldown", name: "Tirage vertical", area: "Haut du corps", sets: 2, reps: 10, note: "Tirer sans à-coups, buste stable.", icon: "💪" }
];
type VisualGuide = { file: string; author: string; license: string; image?: string; guide?: string; authorUrl?: string };
const treadmillGuide: VisualGuide = { file: "Treadmill-gym.jpg", author: "GhoziSeptiandri", license: "CC BY-SA 4.0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Treadmill-gym.jpg/330px-Treadmill-gym.jpg" };
const visualGuides: Record<string, VisualGuide> = {
  "treadmill": treadmillGuide, "treadmill-warmup": treadmillGuide, "treadmill-cooldown": treadmillGuide,
  "glute-bridge": { file: "Glute-bridge.png", author: "Marianne Gilbak", license: "CC BY-SA 4.0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Glute-bridge.png/500px-Glute-bridge.png" },
  "hip-abductor": { file: "Hip_abductor_machine.jpg", author: "Teemeah", license: "CC BY-SA 4.0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Hip_abductor_machine.jpg/500px-Hip_abductor_machine.jpg" },
  "glute-kickback": { file: "One_legged_cable_kickback_1.svg", author: "Everkinetic", license: "CC BY-SA 3.0", guide: "https://commons.wikimedia.org/wiki/File:One_legged_cable_kickback_2.svg" },
  "leg-press": { file: "Leg_press_machine.jpg", author: "Teemeah", license: "CC BY-SA 4.0", guide: "https://www.basic-fit.com/fr-be/accueil-chaleureux" },
  "leg-curl": { file: "Lying_leg_curl_machine_1.svg", author: "Everkinetic", license: "CC BY-SA 3.0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Lying_leg_curl_machine_1.svg/330px-Lying_leg_curl_machine_1.svg.png", guide: "https://commons.wikimedia.org/wiki/File:Muscle_Strengthening_at_the_Gym_-_Leg_Curl.webm" },
  "leg-extension": { file: "Leg_Extension.jpg", author: "Aliva Sahoo", license: "CC BY-SA 4.0" },
  "chest-press-machine": { file: "Muscle_Strengthening_at_the_Gym_-_Chest_Press.webm", author: "CDC", license: "Domaine public", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Muscle_Strengthening_at_the_Gym_-_Chest_Press.webm/250px-Muscle_Strengthening_at_the_Gym_-_Chest_Press.webm.jpg", guide: "https://commons.wikimedia.org/wiki/File:Muscle_Strengthening_at_the_Gym_-_Chest_Press.webm" },
  "seated-row": { file: "Woman_using_a_seated_cable_row_machine_at_the_gym.jpg", author: "Miguel Angel Omaña Rojas", license: "CC0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0a/Woman_using_a_seated_cable_row_machine_at_the_gym.jpg/330px-Woman_using_a_seated_cable_row_machine_at_the_gym.jpg" },
  "lat-pulldown": { file: "Lat_pulldown_machine_20180112.jpg", author: "Santeri Viinamäki", license: "CC BY-SA 4.0", image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Lat_pulldown_machine_20180112.jpg/500px-Lat_pulldown_machine_20180112.jpg" }
};
function ExerciseVisual({ id }: { id: string }) {
  const visual = visualGuides[id];
  const [failed, setFailed] = useState(false);
  if (!visual) return null;
  const source = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(visual.file);
  const licenseUrl = visual.license === "CC0" ? "https://creativecommons.org/publicdomain/zero/1.0/" : visual.license === "CC BY-SA 3.0" ? "https://creativecommons.org/licenses/by-sa/3.0/" : visual.license === "CC BY-SA 4.0" ? "https://creativecommons.org/licenses/by-sa/4.0/" : source;
  return <div style={{margin:"10px 0",fontSize:12,lineHeight:1.5}}>
    {visual.image && !failed && <a href={source} target="_blank" rel="noopener noreferrer"><img src={visual.image} alt="Repère visuel de la machine ou de l'exercice" loading="lazy" onError={() => setFailed(true)} style={{display:"block",width:"100%",maxHeight:190,objectFit:"contain",background:"#eee",borderRadius:10}}/></a>}
    <a href={source} target="_blank" rel="noopener noreferrer" style={{color:"#c8b3ff",display:"inline-block",padding:"7px 0"}}>📷 Voir le repère visuel ↗</a>
    {visual.guide && <><br/><a href={visual.guide} target="_blank" rel="noopener noreferrer" style={{color:"#c8b3ff"}}>Voir le guide / mouvement ↗</a></>}
    <small style={{display:"block",color:"#b9afcc"}}>{visual.author} · <a href={licenseUrl} target="_blank" rel="noopener noreferrer" style={{color:"inherit"}}>{visual.license}</a> · Wikimedia Commons</small>
  </div>;
}
const workoutPlans = [
  { id: "glutes", name: "Fessiers", emoji: "🍑", duration: "30–40 min", description: "Une séance douce pour découvrir les mouvements.", exerciseIds: ["treadmill-warmup", "hip-abductor", "glute-bridge", "glute-kickback", "treadmill-cooldown"] },
  { id: "legs", name: "Jambes", emoji: "🦵", duration: "30–40 min", description: "Renforcement guidé, à charge confortable.", exerciseIds: ["treadmill-warmup", "leg-press", "leg-curl", "leg-extension", "treadmill-cooldown"] },
  { id: "upper", name: "Haut du corps", emoji: "💪", duration: "25–35 min", description: "Un parcours simple sur machines guidées.", exerciseIds: ["treadmill-warmup", "chest-press-machine", "seated-row", "lat-pulldown", "treadmill-cooldown"] },
  { id: "cardio", name: "Cardio — tapis de marche", emoji: "💗", duration: "10–15 min", description: "Marcher à une allure confortable, sans obligation de courir.", exerciseIds: ["treadmill"] }
];

const starterRewards: Reward[] = [
  { id: "cinema", name: "Soirée cinéma", cost: 1000, description: "Une sortie ciné bien méritée 🍿" },
  { id: "brunch", name: "Brunch plaisir", cost: 700, description: "Un moment gourmand ensemble." },
  { id: "selfcare", name: "Pause cocooning", cost: 450, description: "Une petite attention rien que pour toi." }
];
const initial: State = {
  totalXp: 0, coins: 0, sessions: [], exercises: starterExercises,
  rewards: starterRewards, redeemed: []
};
const uid = () => Math.random().toString(36).slice(2, 10);

function isValidState(value: unknown): value is State {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<State>;
  return Number.isFinite(candidate.totalXp) && Number.isFinite(candidate.coins)
    && Array.isArray(candidate.sessions) && Array.isArray(candidate.exercises)
    && Array.isArray(candidate.rewards) && Array.isArray(candidate.redeemed);
}
// Preserve existing custom exercises and add new built-in exercises after updates.
function mergeExercises(saved: Exercise[]): Exercise[] {
  return [...saved, ...starterExercises.filter(exercise => !saved.some(item => item.id === exercise.id))];
}
const readState = (): State => {
  try {
    const raw = localStorage.getItem("fitquest-state");
    if (!raw) return initial;
    const saved = JSON.parse(raw);
    const legacyXp = Number(saved.xp ?? 0);
    return {
      totalXp: Number(saved.totalXp ?? legacyXp),
      coins: Number(saved.coins ?? legacyXp),
      sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
      exercises: Array.isArray(saved.exercises) ? mergeExercises(saved.exercises) : starterExercises,
      rewards: Array.isArray(saved.rewards) ? saved.rewards : starterRewards,
      redeemed: Array.isArray(saved.redeemed) && saved.redeemed.every((item: unknown) => typeof item !== "string")
        ? saved.redeemed : []
    };
  } catch {
    return initial;
  }
};

export default function App() {
  const [data, setData] = useState<State>(readState);
  const [tab, setTab] = useState("home");
  const [active, setActive] = useState<Exercise | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [completedSets, setCompletedSets] = useState<boolean[]>([]);
  const [setWeights, setSetWeights] = useState<string[]>([]);
  const [setReps, setSetReps] = useState<string[]>([]);
  const [finishedExercises, setFinishedExercises] = useState<string[]>([]);
  const [planXp, setPlanXp] = useState(0);
  const [summary, setSummary] = useState("");
  const [storageError, setStorageError] = useState(false);
  const plan = workoutPlans.find(item => item.id === selectedPlan);
  const planExercises = (plan?.exerciseIds ?? []).map(id => data.exercises.find(item => item.id === id)).filter((item): item is Exercise => Boolean(item));
  const isCardio = active?.area === "Cardio";
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [restRemaining, setRestRemaining] = useState(60);
  const [restRunning, setRestRunning] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [newReward, setNewReward] = useState({ name: "", cost: "300", description: "" });
  const [newExercise, setNewExercise] = useState({ name: "", area: "", sets: "2", reps: "10", note: "" });

  useEffect(() => {
    try { localStorage.setItem("fitquest-state", JSON.stringify(data)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [data]);
  useEffect(() => {
    if (!running) return;
    const start = Date.now() - elapsed * 1000;
    const id = window.setInterval(() => setElapsed(Math.max(0, Math.floor((Date.now() - start) / 1000))), 250);
    return () => window.clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (!restRunning) return;
    const deadline = Date.now() + restRemaining * 1000;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRestRemaining(remaining);
      if (remaining === 0) { window.clearInterval(id); setRestRunning(false); }
    }, 250);
    return () => window.clearInterval(id);
  }, [restRunning]);

  const level = Math.floor(data.totalXp / 250) + 1;
  const progress = (data.totalXp % 250) / 250 * 100;
  const fmt = (seconds: number) =>
    `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const badges = useMemo(() => [
    { name: "Premier pas", detail: "Enregistrer une première activité", unlocked: data.sessions.length >= 1, icon: "🌱" },
    { name: "Régularité", detail: "Terminer 5 activités", unlocked: data.sessions.length >= 5, icon: "🔥" },
    { name: "Exploratrice", detail: "Tester 3 machines différentes", unlocked: new Set(data.sessions.map(s => s.exercise)).size >= 3, icon: "🧭" },
    { name: "Niveau 5", detail: "Atteindre le niveau 5", unlocked: level >= 5, icon: "👑" }
  ], [data.sessions, level]);

  function startExercise(exercise: Exercise) {
    if (active && !window.confirm("Changer d'exercice ? Les séries non enregistrées seront perdues.")) return;
    setActive(exercise);
    setCompletedSets(Array(exercise.sets).fill(false));
    setSetWeights(Array(exercise.sets).fill(""));
    setSetReps(Array(exercise.sets).fill(String(exercise.reps)));
    setElapsed(0); setRunning(true); setRestRunning(false); setRestRemaining(60);
    window.requestAnimationFrame(() => document.getElementById("exercise-timer")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function finishPlan() {
    if (active) return;
    setSummary(`${plan?.name ?? "Séance"} : ${finishedExercises.length}/${planExercises.length} exercices enregistrés · +${planXp} XP et pièces.`);
    setSelectedPlan(null); setFinishedExercises([]); setPlanXp(0);
    setRunning(false); setRestRunning(false);
  }
  function logExercise(exercise: Exercise) {
    if (finishedExercises.includes(exercise.id)) return;
    const cardio = exercise.area === "Cardio";
    const done = cardio ? (elapsed > 0 ? 1 : 0) : completedSets.filter(Boolean).length;
    if (done === 0) return;
    const indices = completedSets.flatMap((checked, i) => checked ? [i] : []);
    if (!cardio && indices.some(i => !Number.isInteger(Number(setReps[i])) || Number(setReps[i]) < 1 || (setWeights[i]?.trim() !== "" && (!Number.isFinite(Number(setWeights[i])) || Number(setWeights[i]) < 0)))) {
      window.alert("Vérifie les répétitions et les charges des séries validées."); return;
    }
    const earned = 25 + done * 10;
    const weights = cardio ? undefined : indices.map(i => setWeights[i]?.trim() ? Number(setWeights[i]) : null);
    const actualReps = cardio ? undefined : indices.map(i => Number(setReps[i]));
    setData(current => ({
      ...current,
      totalXp: current.totalXp + earned,
      coins: current.coins + earned,
      sessions: [{
        id: uid(), date: new Date().toISOString(), exercise: exercise.name,
        sets: done, reps: exercise.reps, xp: earned, duration: elapsed,
        weights, actualReps, completedSets: done, exerciseId: exercise.id, plan: plan?.name,
        cardioMinutes: cardio ? elapsed / 60 : undefined
      }, ...current.sessions]
    }));
    setFinishedExercises(current => [...current, exercise.id]);
    setPlanXp(current => current + earned);
    setActive(null);
    setCompletedSets([]);
    setSetWeights([]);
    setElapsed(0);
    setRunning(false);
    setRestRunning(false);
    setRestRemaining(60);
  }
  function addReward() {
    if (!newReward.name.trim() || Number(newReward.cost) <= 0) return;
    setData(current => ({
      ...current,
      rewards: [...current.rewards, {
        id: uid(), name: newReward.name.trim(), cost: Number(newReward.cost),
        description: newReward.description.trim()
      }]
    }));
    setNewReward({ name: "", cost: "300", description: "" });
  }
  function addExercise() {
    if (!newExercise.name.trim() || !newExercise.area.trim()) return;
    const sets = Number(newExercise.sets);
    const reps = Number(newExercise.reps);
    if (!Number.isInteger(sets) || sets < 1 || !Number.isInteger(reps) || reps < 1) return;
    setData(current => ({
      ...current,
      exercises: [...current.exercises, {
        id: uid(), name: newExercise.name.trim(), area: newExercise.area.trim(),
        sets, reps, note: newExercise.note.trim() || "À adapter selon ton confort.", icon: "🏋️"
      }]
    }));
    setNewExercise({ name: "", area: "", sets: "2", reps: "10", note: "" });
  }
  function exportBackup() {
    const backup = { app: "FitQuest", schemaVersion: 1, exportedAt: new Date().toISOString(), data };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fitquest-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file?: File) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const imported = parsed?.app === "FitQuest" ? parsed.data : parsed;
      if (!isValidState(imported)) throw new Error("Format de sauvegarde invalide");
      if (!window.confirm("Restaurer cette sauvegarde remplacera la progression actuellement enregistrée sur ce téléphone. Continuer ?")) return;
      setData({ totalXp: Math.max(0, Number(imported.totalXp)), coins: Math.max(0, Number(imported.coins)), sessions: imported.sessions, exercises: mergeExercises(imported.exercises), rewards: imported.rewards, redeemed: imported.redeemed });
      window.alert("Sauvegarde restaurée avec succès !");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Impossible de lire cette sauvegarde.");
    }
  }

  function redeem(reward: Reward) {
    if (data.coins < reward.cost) return;
    setData(current => ({
      ...current,
      coins: current.coins - reward.cost,
      redeemed: [{ id: uid(), name: reward.name, cost: reward.cost, date: new Date().toISOString() }, ...current.redeemed]
    }));
  }

  const nav = [
    { id: "home", label: "Accueil", icon: Home },
    { id: "workout", label: "Séance", icon: Dumbbell },
    { id: "rewards", label: "Boutique", icon: ShoppingBag },
    { id: "history", label: "Historique", icon: History },
    { id: "badges", label: "Trophées", icon: Trophy }
  ];

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">✦</div><div><b>FitQuest</b><small>TON AVENTURE COMMENCE ICI</small></div></div>
      <div className="profile"><div className="avatar">🦊</div><div><b>Ma championne</b><small>Niveau {level} · Aventurière</small></div></div>
      <nav>{nav.map(item => <button key={item.id} className={tab === item.id ? "nav-item selected" : "nav-item"} onClick={() => setTab(item.id)}><item.icon size={18}/>{item.label}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="level-mini"><span>Progression</span><b>{data.totalXp} XP</b><div className="progress"><i style={{ width: progress + "%" }}/></div><small>{Math.round(progress)}% vers le niveau {level + 1}</small></div>
        <button className="nav-item" onClick={() => setAdmin(value => !value)}><Settings size={18}/>{admin ? "Quitter admin" : "Administration"}</button>
      </div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div><span className="eyebrow">TON ESPACE PERSONNEL</span><h1>{tab === "home" ? "Prête pour une nouvelle quête ?" : nav.find(item => item.id === tab)?.label || "FitQuest"}</h1></div>
        <div className="top-actions"><span className="streak">✦ {data.totalXp} XP</span><button className="icon-button admin-toggle" onClick={() => setAdmin(value => !value)} aria-label="Administration"><Settings size={17}/></button><div className="avatar small">🦊</div></div>
      </header>

      {storageError && <p role="alert" className="gentle-note">La sauvegarde locale a échoué. Exporte ta progression depuis les paramètres avant de fermer FitQuest.</p>}
      {tab === "home" && <section className="page">
        <div className="hero"><div className="hero-copy"><span className="pill"><Sparkles size={13}/> TA PROCHAINE AVENTURE</span><h2>Chaque petit pas<br/>te rend plus forte.</h2><p>Pas besoin d'être parfaite. Juste avancer à ton rythme, une séance après l'autre.</p><button className="primary" onClick={() => setTab("workout")}>Lancer une séance <span>→</span></button></div><div className="hero-art"><div className="orb">⚔️</div><div className="hero-star s1">✦</div><div className="hero-star s2">✧</div><div className="hero-caption">LEVEL UP<br/><b>YOUR LIFE</b></div></div></div>
        <div className="stats">
          <div className="stat-card"><div className="stat-icon purple"><Award/></div><span>NIVEAU ACTUEL</span><strong>{level}</strong><small>Continue comme ça !</small></div>
          <div className="stat-card"><div className="stat-icon orange"><Sparkles/></div><span>EXPÉRIENCE TOTALE</span><strong>{data.totalXp} <em>XP</em></strong><small>{250 - data.totalXp % 250} XP avant le prochain niveau</small></div>
          <div className="stat-card"><div className="stat-icon pink"><Activity/></div><span>ACTIVITÉS</span><strong>{data.sessions.length}</strong><small>Chaque effort compte</small></div>
        </div>
        <div className="content-grid">
          <div className="panel"><div className="panel-heading"><div><span className="eyebrow">REPRENDRE L'AVENTURE</span><h3>Séances guidées</h3></div><button className="text-button" onClick={() => setTab("workout")}>Tout voir →</button></div>
            <div className="exercise-list">{workoutPlans.map(item => <button className="exercise-row outline" style={{width:"100%",textAlign:"left"}} key={item.id} onClick={() => { if (!selectedPlan) { setSelectedPlan(item.id); setSummary(""); } setTab("workout"); }}><div className="exercise-emoji">{item.emoji}</div><div className="exercise-info"><b>{item.name}</b><small>{item.exerciseIds.length} exercices</small></div><span>→</span></button>)}</div>
          </div>
          <div className="panel level-panel"><div className="panel-heading"><div><span className="eyebrow">TA PROGRESSION</span><h3>Chemin de l'héroïne</h3></div><span className="level-icon">🏆</span></div><div className="level-number">Niveau <b>{level}</b></div><div className="progress large"><i style={{ width: progress + "%" }}/></div><div className="progress-label"><span>{data.totalXp % 250} / 250 XP</span><span>Niveau {level + 1}</span></div><div className="next-reward"><span>🎁</span><div><b>Prochain palier</b><small>Continue tes quêtes pour gagner des récompenses.</small></div></div></div>
        </div>
      </section>}

      {tab === "workout" && <section className="page">
        <div className="section-intro"><span className="eyebrow">TON PROGRAMME DU JOUR</span><h2>{selectedPlan ? workoutPlans.find(plan => plan.id === selectedPlan)?.name : "Quelle aventure aujourd'hui ?"}</h2><p>{selectedPlan ? "Voici les exercices prévus. Les photos sont des exemples : les modèles peuvent varier. Fais-toi montrer les réglages en salle. Échauffement et retour au calme facultatifs selon ton confort." : "Choisis une séance préparée pour toi : les machines et les répétitions seront déjà organisées."}</p></div>
        <div className="workout-layout">
          <div className="panel">
            {summary && <p role="status" className="gentle-note">🏆 {summary}</p>}
            {!selectedPlan ? <>
              <div className="panel-heading"><div><span className="eyebrow">SÉANCES GUIDÉES</span><h3>Choisir une séance</h3></div><span className="count">{workoutPlans.length} programmes</span></div>
              <div className="plan-grid">{workoutPlans.map(plan => <button className="plan-card" key={plan.id} onClick={() => { setSelectedPlan(plan.id); setSummary(""); }}><span className="plan-emoji">{plan.emoji}</span><b>{plan.name}</b><small>{plan.description}</small><span className="plan-duration">{plan.duration} · {plan.exerciseIds.length} exercices</span><span className="plan-open">Voir la séance →</span></button>)}</div>
            </> : <>
              <div className="panel-heading"><div><span className="eyebrow">TA SÉANCE</span><h3>{workoutPlans.find(plan => plan.id === selectedPlan)?.emoji} {workoutPlans.find(plan => plan.id === selectedPlan)?.name}</h3></div><button className="text-button" onClick={() => { if (active && !window.confirm("Quitter cet exercice sans enregistrer les séries en cours ?")) return; setActive(null); setSelectedPlan(null); setFinishedExercises([]); setPlanXp(0); setRunning(false); setRestRunning(false); }}>← Toutes les séances</button></div>
              {planExercises.map((exercise, index) => <div className="machine-card" key={exercise.id}><div className="machine-icon">{index + 1}</div><div className="machine-detail"><b>{exercise.name}</b><small>{exercise.area === "Cardio" ? `Durée libre · repère : ${exercise.reps} min` : `${exercise.sets} séries · ${exercise.reps} répétitions prévues`}</small><p>{exercise.note}</p><ExerciseVisual id={exercise.id}/></div><button className="outline small-btn" disabled={finishedExercises.includes(exercise.id) || active?.id === exercise.id} onClick={() => startExercise(exercise)}>{finishedExercises.includes(exercise.id) ? "✓ Fait" : active?.id === exercise.id ? "En cours" : "Démarrer"}</button></div>)}
              <p className="gentle-note">{finishedExercises.length}/{planExercises.length} exercices enregistrés · {planXp} XP</p>
              <button className="complete-button" disabled={Boolean(active) || finishedExercises.length === 0} onClick={finishPlan}><Check size={16}/> Terminer la séance{finishedExercises.length < planExercises.length ? " (même partielle)" : ""}</button>
            </>}
            {admin && <div className="admin-list"><small>Catalogue complet : {data.exercises.length} exercices disponibles.</small></div>}
          </div>
          <div className="panel timer-panel" id="exercise-timer" style={{scrollMarginTop:16}}>
            <div className="timer-heading"><Timer/><span>CHRONOMÈTRE DE SÉANCE</span></div><div className="timer-display">{fmt(elapsed)}</div><p>Prends le temps qu'il te faut.</p>
            <div className="timer-actions"><button className="primary" onClick={() => setRunning(value => !value)}>{running ? <Pause size={16}/> : <Play size={16}/>} {running ? "Pause" : "Démarrer"}</button><button className="icon-button" onClick={() => { setElapsed(0); setRunning(false); }} aria-label="Réinitialiser"><RotateCcw size={17}/></button></div>
            {active && <div className="active-quest">
              <span className="eyebrow">EXERCICE EN COURS</span><b>{active.name}</b><ExerciseVisual key={active.id} id={active.id}/><small>{isCardio ? "Durée libre, à ton rythme" : `${active.reps} répétitions prévues par série · charge libre`}</small>
              {!isCardio && <><div className="set-tracker">{Array.from({ length: active.sets }, (_, index) => <div className={completedSets[index] ? "set-row set-done" : "set-row"} key={index}>
                <span className="set-number">Série {index + 1}<label className="weight-field"><input aria-label={`Répétitions série ${index + 1}`} type="number" min="1" step="1" inputMode="numeric" value={setReps[index] ?? ""} onChange={event => setSetReps(values => values.map((value, i) => i === index ? event.target.value : value))}/><small>reps</small></label></span>
                <label className="weight-field"><input aria-label={`Charge série ${index + 1} en kg`} type="number" min="0" step="any" inputMode="decimal" placeholder="kg" value={setWeights[index] ?? ""} onChange={event => setSetWeights(values => values.map((value, i) => i === index ? event.target.value : value))}/><small>kg</small></label>
                <button className="set-check" onClick={() => setCompletedSets(values => values.map((value, i) => i === index ? !value : value))}>{completedSets[index] ? "✓ Faite" : "Valider"}</button>
              </div>)}</div>
              <div className="rest-presets"><span>Repos entre les séries</span><button className="outline" onClick={() => { setRestRemaining(60); setRestRunning(true); }}>60 s</button><button className="outline" onClick={() => { setRestRemaining(90); setRestRunning(true); }}>90 s</button></div></>}
              <button className="complete-button" disabled={isCardio ? elapsed < 1 : !completedSets.some(Boolean)} onClick={() => logExercise(active)}><Check size={16}/> {isCardio ? "Enregistrer mon cardio" : `Enregistrer ${completedSets.filter(Boolean).length}/${active.sets} séries`} · XP</button>
            </div>}
            <div className="rest-box"><div><span className="eyebrow">TEMPS DE REPOS</span><strong>{fmt(restRemaining)}</strong></div><div className="timer-actions"><button className="outline" onClick={() => { setRestRemaining(60); setRestRunning(false); }}>60 sec</button><button className="outline" onClick={() => { setRestRemaining(90); setRestRunning(false); }}>90 sec</button><button className="icon-button" onClick={() => setRestRunning(value => !value)} aria-label="Démarrer ou mettre en pause le repos">{restRunning ? <Pause size={15}/> : <Play size={15}/>}</button></div></div>
            <div className="gentle-note">💜 <span>Ton corps donne le tempo. Les séances sont des exemples, pas des prescriptions. Les charges et les durées sont libres. Les images servent à identifier le matériel, pas à remplacer une démonstration. En cas de douleur au dos, demande conseil à un professionnel de santé avant de suivre un programme. Arrête tout mouvement qui provoque ou augmente une douleur.</span></div>
          </div>
        </div>
        {admin && <div className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">ADMINISTRATION</span><h3>Ajouter une machine / un exercice</h3></div><Settings/></div>
          <div className="admin-form exercise-form"><input placeholder="Nom (ex. Leg curl)" value={newExercise.name} onChange={event => setNewExercise(value => ({ ...value, name: event.target.value }))}/><input placeholder="Zone (ex. Jambes)" value={newExercise.area} onChange={event => setNewExercise(value => ({ ...value, area: event.target.value }))}/><input type="number" min="1" placeholder="Séries" value={newExercise.sets} onChange={event => setNewExercise(value => ({ ...value, sets: event.target.value }))}/><input type="number" min="1" placeholder="Répétitions" value={newExercise.reps} onChange={event => setNewExercise(value => ({ ...value, reps: event.target.value }))}/><input placeholder="Note / consigne" value={newExercise.note} onChange={event => setNewExercise(value => ({ ...value, note: event.target.value }))}/><button className="primary" onClick={addExercise}><Plus size={16}/> Ajouter</button></div>
        </div>}
      </section>}

      {tab === "rewards" && <section className="page">
        <div className="section-intro"><span className="eyebrow">LA BOUTIQUE DES RÉCOMPENSES</span><h2>Tu l'as bien mérité ✨</h2><p>Échange tes pièces contre de jolis moments à célébrer.</p></div>
        <div className="wallet"><div><span>TON PORTE-MONNAIE</span><strong>✦ {data.coins} pièces</strong></div><small>Les récompenses sont à valider ensemble dans la vraie vie.</small></div>
        <div className="reward-grid">{data.rewards.map((reward, index) => <div className="reward-card" key={reward.id}><div className="reward-art">{["🍿","🥐","🧸","🎀","🌷"][index % 5]}</div><div className="reward-body"><span className="eyebrow">RÉCOMPENSE</span><h3>{reward.name}</h3><p>{reward.description}</p><div className="reward-footer"><b>✦ {reward.cost} pièces</b><button className="primary compact" disabled={data.coins < reward.cost} onClick={() => redeem(reward)}>Échanger</button></div></div></div>)}</div>
        {data.redeemed.length > 0 && <div className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">SOUVENIRS</span><h3>Récompenses débloquées</h3></div><Gift/></div>{data.redeemed.map(item => <div className="history-row" key={item.id}><div className="history-icon">🎁</div><div><b>{item.name}</b><small>{new Date(item.date).toLocaleString("fr-BE")}</small></div><span className="xp-tag">-{item.cost} pièces</span></div>)}</div>}
        {admin && <div className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">ADMINISTRATION</span><h3>Ajouter une récompense</h3></div><Settings/></div>
          <div className="admin-form"><input placeholder="Nom de la récompense" value={newReward.name} onChange={event => setNewReward(value => ({ ...value, name: event.target.value }))}/><input type="number" min="1" placeholder="Coût en pièces" value={newReward.cost} onChange={event => setNewReward(value => ({ ...value, cost: event.target.value }))}/><input placeholder="Description" value={newReward.description} onChange={event => setNewReward(value => ({ ...value, description: event.target.value }))}/><button className="primary" onClick={addReward}><Plus size={16}/> Ajouter</button></div>
          <div className="admin-list">{data.rewards.map(reward => <div key={reward.id}><span>{reward.name} · {reward.cost} pièces</span><button className="delete-button" onClick={() => setData(current => ({ ...current, rewards: current.rewards.filter(item => item.id !== reward.id) }))} aria-label={"Supprimer " + reward.name}><Trash2 size={15}/></button></div>)}</div>
        </div>}
      </section>}

      {tab === "history" && <section className="page"><div className="section-intro"><span className="eyebrow">TES VICTOIRES</span><h2>Le chemin déjà parcouru</h2><p>Chaque entrée est une preuve que tu avances.</p></div><div className="panel">
        {data.sessions.length === 0 ? <div className="empty"><History size={36}/><h3>Ton histoire commence ici</h3><p>Ta première activité apparaîtra après ta première quête.</p><button className="primary" onClick={() => setTab("workout")}>Faire ma première séance</button></div> : data.sessions.map(session => <div className="history-row" key={session.id}><div className="history-icon"><Dumbbell/></div><div><b>{session.exercise}</b><small>{new Date(session.date).toLocaleString("fr-BE")} · {session.cardioMinutes !== undefined ? "Cardio" : `${session.sets} séries · ${session.actualReps?.join(" / ") ?? session.reps} reps`} · {fmt(session.duration || 0)}{session.plan ? ` · ${session.plan}` : ""}</small>{Array.isArray(session.weights) && session.weights.length > 0 && <small>Charges : {session.weights.map(w => w === null ? "non renseignée" : `${w} kg`).join(" / ")}</small>}</div><span className="xp-tag">+{session.xp} XP</span></div>)}
      </div></section>}

      {tab === "badges" && <section className="page"><div className="section-intro"><span className="eyebrow">COLLECTION</span><h2>Les trophées de l'aventurière</h2><p>Ils se débloquent naturellement au fil de tes séances.</p></div><div className="badge-grid">{badges.map(badge => <div className={badge.unlocked ? "badge-card unlocked" : "badge-card locked"} key={badge.name}><div className="badge-art">{badge.icon}</div><div><b>{badge.name}</b><small>{badge.detail}</small><span>{badge.unlocked ? "✓ DÉBLOQUÉ" : "À DÉBLOQUER"}</span></div></div>)}</div></section>}
      {admin && <section className="page backup-panel panel">
        <div className="panel-heading"><div><span className="eyebrow">SÉCURITÉ DES DONNÉES</span><h3>Sauvegarde de la progression</h3></div><Settings size={19}/></div>
        <p className="backup-copy">La progression est enregistrée sur ce navigateur. Fais une sauvegarde régulièrement, surtout avant de changer de téléphone.</p>
        <div className="backup-actions"><button className="primary" onClick={exportBackup}><Download size={16}/> Exporter ma sauvegarde</button>
          <label className="outline backup-import"><Upload size={15}/> Restaurer une sauvegarde<input type="file" accept=".json,application/json" onChange={event => { void importBackup(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label></div>
        <small className="backup-warning">Important : une restauration remplace les données de ce téléphone. Exporte d'abord une copie si tu veux conserver la progression actuelle.</small>
      </section>}
      <footer>FITQUEST · FAIT AVEC 💜 POUR AVANCER À TON RYTHME</footer>
    </main>
  </div>;
}

import { useEffect, useMemo, useState } from "react";
import { Activity, Award, Clock3, Dumbbell, Gift, History, Home, Plus, Settings, ShoppingBag, Sparkles, Timer, Trash2, Trophy, Check, Play, Pause, RotateCcw } from "lucide-react";

type Exercise = { id: string; name: string; area: string; sets: number; reps: number; note: string };
type Session = { id: string; date: string; exercise: string; sets: number; reps: number; xp: number };
type Reward = { id: string; name: string; cost: number; description: string };
type State = { xp: number; sessions: Session[]; rewards: Reward[]; redeemed: string[] };

const starterExercises: Exercise[] = [
  { id: "leg-press", name: "Presse à jambes", area: "Jambes", sets: 3, reps: 10, note: "Mouvement contrôlé, amplitude confortable." },
  { id: "chest-press", name: "Chest press", area: "Haut du corps", sets: 2, reps: 10, note: "Épaules détendues, sans forcer." },
  { id: "seated-row", name: "Tirage horizontal", area: "Dos", sets: 2, reps: 10, note: "Dos neutre, charge légère au départ." },
  { id: "abductor", name: "Abducteurs", area: "Fessiers", sets: 2, reps: 12, note: "Petit mouvement maîtrisé." },
  { id: "bike", name: "Vélo", area: "Cardio", sets: 1, reps: 8, note: "8 minutes à allure facile." }
];
const initial: State = {
  xp: 0, sessions: [],
  rewards: [
    { id: "cinema", name: "Soirée cinéma", cost: 1000, description: "Une sortie ciné bien méritée 🍿" },
    { id: "brunch", name: "Brunch plaisir", cost: 700, description: "Un moment gourmand ensemble." },
    { id: "selfcare", name: "Pause cocooning", cost: 450, description: "Une petite attention rien que pour toi." }
  ],
  redeemed: []
};
const readState = (): State => {
  try { const saved = localStorage.getItem("fitquest-state"); return saved ? { ...initial, ...JSON.parse(saved) } : initial; }
  catch { return initial; }
};
const uid = () => Math.random().toString(36).slice(2, 10);

export default function App() {
  const [data, setData] = useState<State>(readState);
  const [tab, setTab] = useState("home");
  const [active, setActive] = useState<Exercise | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [newReward, setNewReward] = useState({ name: "", cost: "300", description: "" });
  const [admin, setAdmin] = useState(false);
  useEffect(() => { localStorage.setItem("fitquest-state", JSON.stringify(data)); }, [data]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const level = Math.floor(data.xp / 250) + 1;
  const progress = (data.xp % 250) / 250 * 100;
  const fmt = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const badges = useMemo(() => [
    { name: "Premier pas", detail: "Enregistrer une première activité", unlocked: data.sessions.length >= 1, icon: "🌱" },
    { name: "Régularité", detail: "Terminer 5 activités", unlocked: data.sessions.length >= 5, icon: "🔥" },
    { name: "Exploratrice", detail: "Tester 3 machines différentes", unlocked: new Set(data.sessions.map(s => s.exercise)).size >= 3, icon: "🧭" },
    { name: "Niveau 5", detail: "Atteindre le niveau 5", unlocked: level >= 5, icon: "👑" }
  ], [data.sessions, level]);
  function logExercise(exercise: Exercise) {
    const xp = 35 + exercise.sets * 5;
    setData(d => ({ ...d, xp: d.xp + xp, sessions: [{ id: uid(), date: new Date().toISOString(), exercise: exercise.name, sets: exercise.sets, reps: exercise.reps, xp }, ...d.sessions] }));
    setActive(null); setElapsed(0); setRunning(false);
  }
  function addReward() {
    if (!newReward.name.trim() || Number(newReward.cost) <= 0) return;
    setData(d => ({ ...d, rewards: [...d.rewards, { id: uid(), name: newReward.name.trim(), cost: Number(newReward.cost), description: newReward.description.trim() }] }));
    setNewReward({ name: "", cost: "300", description: "" });
  }
  const nav = [{ id: "home", label: "Accueil", icon: Home }, { id: "workout", label: "Séance", icon: Dumbbell }, { id: "rewards", label: "Boutique", icon: ShoppingBag }, { id: "history", label: "Historique", icon: History }, { id: "badges", label: "Trophées", icon: Trophy }];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">✦</div><div><b>FitQuest</b><small>TON AVENTURE COMMENCE ICI</small></div></div>
      <div className="profile"><div className="avatar">🦊</div><div><b>Ma championne</b><small>Niveau {level} · Aventurière</small></div></div>
      <nav>{nav.map(item => <button key={item.id} className={tab === item.id ? "nav-item selected" : "nav-item"} onClick={() => { setTab(item.id); setActive(null); }}><item.icon size={18}/>{item.label}</button>)}</nav>
      <div className="sidebar-bottom"><div className="level-mini"><span>Progression</span><b>{data.xp} XP</b><div className="progress"><i style={{ width: progress + "%" }}/></div><small>{Math.round(progress)}% vers le niveau {level + 1}</small></div><button className="nav-item" onClick={() => setAdmin(v => !v)}><Settings size={18}/>{admin ? "Quitter admin" : "Administration"}</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">TON ESPACE PERSONNEL</span><h1>{tab === "home" ? "Prête pour une nouvelle quête ?" : nav.find(n => n.id === tab)?.label || "FitQuest"}</h1></div><div className="top-actions"><span className="streak">✦ {data.xp} XP</span><div className="avatar small">🦊</div></div></header>
      {tab === "home" && <section className="page">
        <div className="hero"><div className="hero-copy"><span className="pill"><Sparkles size={13}/> TA PROCHAINE AVENTURE</span><h2>Chaque petit pas<br/>te rend plus forte.</h2><p>Pas besoin d'être parfaite. Juste avancer à ton rythme, une séance après l'autre.</p><button className="primary" onClick={() => setTab("workout")}>Lancer une séance <span>→</span></button></div><div className="hero-art"><div className="orb">⚔️</div><div className="hero-star s1">✦</div><div className="hero-star s2">✧</div><div className="hero-caption">LEVEL UP<br/><b>YOUR LIFE</b></div></div></div>
        <div className="stats"><div className="stat-card"><div className="stat-icon purple"><Award/></div><span>NIVEAU ACTUEL</span><strong>{level}</strong><small>Continue comme ça !</small></div><div className="stat-card"><div className="stat-icon orange"><Sparkles/></div><span>EXPÉRIENCE</span><strong>{data.xp} <em>XP</em></strong><small>{250 - data.xp % 250} XP avant le prochain niveau</small></div><div className="stat-card"><div className="stat-icon pink"><Activity/></div><span>ACTIVITÉS</span><strong>{data.sessions.length}</strong><small>Chaque effort compte</small></div></div>
        <div className="content-grid"><div className="panel"><div className="panel-heading"><div><span className="eyebrow">REPRENDRE L'AVENTURE</span><h3>Machines & exercices</h3></div><button className="text-button" onClick={() => setTab("workout")}>Tout voir →</button></div><div className="exercise-list">{starterExercises.slice(0, 4).map((e, i) => <div className="exercise-row" key={e.id}><div className="exercise-emoji">{["🦵","💪","🧲","🍑"][i]}</div><div className="exercise-info"><b>{e.name}</b><small>{e.area} · {e.sets} séries × {e.reps} reps</small></div><span className="xp-tag">+{35 + e.sets * 5} XP</span></div>)}</div></div><div className="panel level-panel"><div className="panel-heading"><div><span className="eyebrow">TA PROGRESSION</span><h3>Chemin de l'héroïne</h3></div><span className="level-icon">🏆</span></div><div className="level-number">Niveau <b>{level}</b></div><div className="progress large"><i style={{ width: progress + "%" }}/></div><div className="progress-label"><span>{data.xp % 250} / 250 XP</span><span>Niveau {level + 1}</span></div><div className="next-reward"><span>🎁</span><div><b>Prochain palier</b><small>Continue tes quêtes pour gagner des récompenses.</small></div></div></div></div>
      </section>}
      {tab === "workout" && <section className="page"><div className="section-intro"><span className="eyebrow">À TON RYTHME</span><h2>Choisis ta quête du jour</h2><p>Commence léger, prends ton temps et privilégie toujours le confort du mouvement.</p></div><div className="workout-layout"><div className="panel"><div className="panel-heading"><div><span className="eyebrow">PROGRAMME</span><h3>Machines disponibles</h3></div><span className="count">{starterExercises.length} exercices</span></div>{starterExercises.map((e, i) => <div className="machine-card" key={e.id}><div className="machine-icon">{["🦵","💪","🧲","🍑","🚴"][i]}</div><div className="machine-detail"><b>{e.name}</b><small>{e.area} · {e.sets} séries · {e.reps} répétitions</small><p>{e.note}</p></div><button className="outline small-btn" onClick={() => { setActive(e); setElapsed(0); setRunning(false); }}>Démarrer</button></div>)}</div><div className="panel timer-panel"><div className="timer-heading"><Timer/><span>CHRONOMÈTRE</span></div><div className="timer-display">{fmt(elapsed)}</div><p>Prends le temps qu'il te faut.</p><div className="timer-actions"><button className="primary" onClick={() => setRunning(v => !v)}>{running ? <Pause size={16}/> : <Play size={16}/>} {running ? "Pause" : "Démarrer"}</button><button className="icon-button" onClick={() => { setElapsed(0); setRunning(false); }} aria-label="Réinitialiser"><RotateCcw size={17}/></button></div>{active && <div className="active-quest"><span className="eyebrow">QUÊTE EN COURS</span><b>{active.name}</b><small>{active.sets} séries · {active.reps} reps</small><button className="complete-button" onClick={() => logExercise(active)}><Check size={16}/> Terminer · gagner {35 + active.sets * 5} XP</button></div>}<div className="gentle-note">💜 <span>Ton corps donne le tempo. Si un mouvement provoque ou augmente une douleur, arrête-le et demande conseil à un professionnel de santé.</span></div></div></div></section>}
      {tab === "rewards" && <section className="page"><div className="section-intro"><span className="eyebrow">LA BOUTIQUE DES RÉCOMPENSES</span><h2>Tu l'as bien mérité ✨</h2><p>Échange tes XP contre de jolis moments à célébrer.</p></div><div className="wallet"><div><span>TON PORTE-MONNAIE</span><strong>✦ {data.xp} XP</strong></div><small>Les récompenses sont à valider ensemble dans la vraie vie.</small></div><div className="reward-grid">{data.rewards.map((r, i) => <div className="reward-card" key={r.id}><div className="reward-art">{["🍿","🥐","🧸","🎀","🌷"][i % 5]}</div><div className="reward-body"><span className="eyebrow">RÉCOMPENSE</span><h3>{r.name}</h3><p>{r.description}</p><div className="reward-footer"><b>✦ {r.cost} XP</b><button className="primary compact" disabled={data.xp < r.cost} onClick={() => setData(d => ({ ...d, xp: d.xp - r.cost, redeemed: [...d.redeemed, r.id] }))}>Échanger</button></div></div></div>)}</div>{admin && <div className="panel admin-panel"><div className="panel-heading"><div><span className="eyebrow">ADMINISTRATION</span><h3>Ajouter une récompense</h3></div><Settings/></div><div className="admin-form"><input placeholder="Nom de la récompense" value={newReward.name} onChange={e => setNewReward(v => ({ ...v, name: e.target.value }))}/><input type="number" min="1" placeholder="Coût en XP" value={newReward.cost} onChange={e => setNewReward(v => ({ ...v, cost: e.target.value }))}/><input placeholder="Description" value={newReward.description} onChange={e => setNewReward(v => ({ ...v, description: e.target.value }))}/><button className="primary" onClick={addReward}><Plus size={16}/> Ajouter</button></div><div className="admin-list">{data.rewards.map(r => <div key={r.id}><span>{r.name} · {r.cost} XP</span><button className="delete-button" onClick={() => setData(d => ({ ...d, rewards: d.rewards.filter(x => x.id !== r.id) }))}><Trash2 size={15}/></button></div>)}</div></div>}</section>}
      {tab === "history" && <section className="page"><div className="section-intro"><span className="eyebrow">TES VICTOIRES</span><h2>Le chemin déjà parcouru</h2><p>Chaque entrée est une preuve que tu avances.</p></div><div className="panel">{data.sessions.length === 0 ? <div className="empty"><History size={36}/><h3>Ton histoire commence ici</h3><p>Ta première activité apparaîtra après ta première quête.</p><button className="primary" onClick={() => setTab("workout")}>Faire ma première séance</button></div> : data.sessions.map(s => <div className="history-row" key={s.id}><div className="history-icon"><Dumbbell/></div><div><b>{s.exercise}</b><small>{new Date(s.date).toLocaleString("fr-BE")} · {s.sets} séries × {s.reps}</small></div><span className="xp-tag">+{s.xp} XP</span></div>)}</div></section>}
      {tab === "badges" && <section className="page"><div className="section-intro"><span className="eyebrow">COLLECTION</span><h2>Les trophées de l'aventurière</h2><p>Ils se débloquent naturellement au fil de tes séances.</p></div><div className="badge-grid">{badges.map(b => <div className={b.unlocked ? "badge-card unlocked" : "badge-card locked"} key={b.name}><div className="badge-art">{b.icon}</div><div><b>{b.name}</b><small>{b.detail}</small><span>{b.unlocked ? "✓ DÉBLOQUÉ" : "À DÉBLOQUER"}</span></div></div>)}</div></section>}
      <footer>FITQUEST · FAIT AVEC 💜 POUR AVANCER À TON RYTHME</footer>
    </main>
  </div>;
}
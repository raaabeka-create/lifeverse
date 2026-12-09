"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BookOpen, Briefcase, Heart, Sparkles, User, Wallet, Cloud, CheckCircle2, LogOut, RotateCcw } from "lucide-react";
import { AGE_GROUPS, advanceYear, chooseEvent, createBirthProfile, createLife, getAgeGroupForAge, getLifeStage, getAvailableActions, getLifeAssessment, normaliseLife, performAction } from "@/lib/game/engine";
import { createClient } from "@/lib/supabase/client";
import type { AgeGroupId, BirthProfile, LifeState, StatName } from "@/lib/game/types";

const STORAGE_KEY = "lifeverse.active-life.v1";
const DRAFT_KEY = "lifeverse.onboarding-draft.v1";
const statLabels: { key: StatName; label: string; icon: typeof Heart }[] = [
  { key: "health", label: "Health", icon: Activity },
  { key: "happiness", label: "Happiness", icon: Heart },
  { key: "intelligence", label: "Intelligence", icon: BookOpen },
  { key: "looks", label: "Appearance", icon: Sparkles },
  { key: "discipline", label: "Discipline", icon: Briefcase }
];
const money = (value: number) => new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 0 }).format(value);

type OnboardingDraft = { name: string; origin: string; ageGroup: AgeGroupId; birthRolls: number[] };
type CloudLife = {
  id: string; name: string; origin: string; age: number; age_group?: AgeGroupId | null; birth_profile?: BirthProfile | null;
  birth_year: number; current_year: number; occupation: string; education: string; money: number;
  stats: LifeState["stats"]; relationships: number; reputation: number; history: string[]; is_alive: boolean; simulation_state?: LifeState | null;
};

export default function LifeSimulator() {
  const supabase = useMemo(() => createClient(), []);
  const [life, setLife] = useState<LifeState | null>(null);
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("Ghana");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<AgeGroupId>("early_childhood");
  const [birthRolls, setBirthRolls] = useState<number[]>([]);
  const [birthRollOpen, setBirthRollOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cloudSaved, setCloudSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [worldClock, setWorldClock] = useState({ minutes: 8 * 60, day: 1 });
  const [clockSpeed, setClockSpeed] = useState(1);
  const [clockPaused, setClockPaused] = useState(false);
  useEffect(() => {
    if (!life || clockPaused) return;
    const timer = window.setInterval(() => {
      setWorldClock(current => {
        const total = current.minutes + clockSpeed;
        return total >= 24 * 60 ? { minutes: total % (24 * 60), day: current.day + 1 } : { ...current, minutes: total };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [life?.id, clockPaused, clockSpeed]);
  const worldTime = useMemo(() => {
    const hour = Math.floor(worldClock.minutes / 60);
    const minute = worldClock.minutes % 60;
    return { display: `${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}`, period: hour >= 6 && hour < 18 ? "DAYLIGHT" : "NIGHT" };
  }, [worldClock.minutes]);
  const stage = useMemo(() => life ? getLifeStage(life.age).replaceAll("_", " ") : "", [life]);
  const availableActions = useMemo(() => life ? getAvailableActions(life) : [], [life]);
  const assessment = useMemo(() => life ? getLifeAssessment(life) : null, [life]);
  const selectedGroup = AGE_GROUPS.find(group => group.id === selectedAgeGroup) ?? AGE_GROUPS[0];
  const birthProfile = useMemo<BirthProfile | null>(() => birthRolls.length === 5 ? createBirthProfile(birthRolls) : null, [birthRolls]);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { setLife(normaliseLife(JSON.parse(raw) as LifeState)); }
      catch { window.localStorage.removeItem(STORAGE_KEY); }
    }
    const draft = window.localStorage.getItem(DRAFT_KEY);
    if (draft) {
      try {
        const saved = JSON.parse(draft) as OnboardingDraft;
        setName(saved.name ?? "");
        setOrigin(saved.origin ?? "Ghana");
        setSelectedAgeGroup(AGE_GROUPS.some(group => group.id === saved.ageGroup) ? saved.ageGroup : "early_childhood");
        const validRolls = Array.isArray(saved.birthRolls)
          ? saved.birthRolls.filter(value => Number.isInteger(value) && value >= 1 && value <= 6).slice(0, 5)
          : [];
        setBirthRolls(validRolls);
        if (validRolls.length) setBirthRollOpen(true);
      } catch { window.localStorage.removeItem(DRAFT_KEY); }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (life) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(life));
  }, [life]);

  useEffect(() => {
    if (!hydrated || life) return;
    const draft: OnboardingDraft = { name, origin, ageGroup: selectedAgeGroup, birthRolls };
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [hydrated, life, name, origin, selectedAgeGroup, birthRolls]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setUserEmail(data.user?.email ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUserEmail(session?.user?.email ?? null);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, [supabase]);

  async function sendMagicLink() {
    if (!supabase) { setNotice("Add your Supabase URL and publishable/anon key to .env.local first."); return; }
    if (!email.trim()) { setNotice("Enter your email address first."); return; }
    setBusy(true); setNotice("");
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } });
    setNotice(error ? error.message : "Sign-in link sent. Check your email, then return to this page.");
    setBusy(false);
  }

  async function loadCloudLife() {
    if (!supabase) return;
    setBusy(true); setNotice("");
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setNotice("Sign in before loading a cloud save."); setBusy(false); return; }
    const { data, error } = await supabase.from("lives").select("*").eq("user_id", userData.user.id).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (error) setNotice(error.message);
    else if (!data) setNotice("No cloud save found yet. Create a life and choose Save to cloud.");
    else {
      const row = data as CloudLife;
      const restored = row.simulation_state?.id ? normaliseLife(row.simulation_state) : normaliseLife({
        id: row.id, name: row.name, origin: row.origin ?? "Ghana", age: row.age,
        ageGroup: row.age_group ?? getAgeGroupForAge(row.age), birthProfile: row.birth_profile ?? null,
        birthYear: row.birth_year, year: row.current_year, occupation: row.occupation, education: row.education,
        money: Number(row.money), stats: row.stats, relationships: row.relationships, reputation: row.reputation,
        history: row.history ?? [], pendingEvent: null, isAlive: row.is_alive
      } as LifeState);
      setLife(restored);
      setCloudSaved(true); setNotice("Your latest cloud save has been loaded.");
    }
    setBusy(false);
  }

  async function saveCloudLife() {
    if (!supabase || !life) return;
    setBusy(true); setNotice("");
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setNotice("Sign in before saving to the cloud."); setBusy(false); return; }
    const payload = {
      user_id: userData.user.id, name: life.name, origin: life.origin, age: life.age, age_group: life.ageGroup,
      birth_profile: life.birthProfile, birth_year: life.birthYear, current_year: life.year,
      occupation: life.occupation, education: life.education, money: life.money, stats: life.stats,
      relationships: life.relationships, reputation: life.reputation, history: life.history, is_alive: life.isAlive,
      simulation_state: life
    };
    const { data: existing } = await supabase.from("lives").select("id").eq("user_id", userData.user.id).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const result = existing?.id
      ? await supabase.from("lives").update(payload).eq("id", existing.id).select("id").single()
      : await supabase.from("lives").insert(payload).select("id").single();
    if (result.error) setNotice(result.error.message);
    else { setCloudSaved(true); setNotice("Cloud save updated successfully."); }
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserEmail(null); setCloudSaved(false); setNotice("Signed out. Your local save remains on this device.");
  }

  function beginLife() {
    if (!name.trim()) { setNotice("Enter a name for your character first."); return; }
    if (selectedAgeGroup === "early_childhood") {
      setBirthRollOpen(true);
      return;
    }
    const nextLife = createLife(name, origin, selectedAgeGroup);
    setLife(nextLife);
    window.localStorage.removeItem(DRAFT_KEY);
    setNotice("Your new life has begun. Progress saves automatically on this device.");
  }

  function rollBirthDie() {
    if (birthRolls.length >= 5) return;
    setBirthRolls(current => current.length >= 5 ? current : [...current, Math.floor(Math.random() * 6) + 1]);
  }

  function confirmBirth() {
    if (!birthProfile) return;
    const nextLife = createLife(name, origin, "early_childhood", birthProfile);
    setLife(nextLife);
    setBirthRollOpen(false);
    window.localStorage.removeItem(DRAFT_KEY);
    setNotice("Your birth story is set. Your five rolls are now part of this life.");
  }

  function advanceWithTransition() {
    if (!life || !life.isAlive || life.pendingEvent || advancing) return;
    setAdvancing(true);
    window.setTimeout(() => {
      setLife(current => current ? advanceYear(current) : current);
      setAdvancing(false);
    }, 950);
  }

  if (!hydrated) return (
    <main className="life-loading min-h-screen flex items-center justify-center px-6">
      <div className="text-center"><div className="loading-orbit mx-auto"><span>✨</span></div><p className="mt-6 text-sm font-bold tracking-[.22em] text-[#7555d9]">LIFEVERSE</p><p className="mt-2 text-sm text-stone-500">Preparing your world…</p></div>
    </main>
  );

  if (!life) return (
    <main className="life-welcome min-h-screen px-4 py-8 md:px-6 md:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 flex items-center justify-between">
          <div className="text-xl font-black tracking-[.2em]">LIFEVERSE<span className="text-moss">.</span></div>
          <span className="rounded-full border border-line px-4 py-2 text-xs text-stone-500">EARLY ACCESS · 0.1</span>
        </header>
        <div className="grid gap-10 lg:grid-cols-[.85fr_1.15fr] lg:items-start">
          <section className="pt-3">
            <p className="mb-5 text-xs font-bold tracking-[.25em] text-moss">A LIFE IN YOUR HANDS</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-6xl">Every choice creates a different life.</h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-stone-600">Choose where your story begins. Your starting age shapes the experiences, relationships and opportunities waiting for you.</p>
            <div className="welcome-art mt-8"><div className="welcome-art-shade" /><div className="welcome-art-content"><span className="welcome-art-kicker">✨ A WORLD OF POSSIBILITIES</span><h2>Big dreams.<br />Unexpected turns.</h2><p>Build a life that is unmistakably yours.</p><div className="welcome-art-tags"><span>Explore</span><span>Connect</span><span>Thrive</span></div></div><div className="welcome-art-orbit">✦</div></div>
          </section>
          <section className="create-card rounded-3xl border border-line bg-white p-5 shadow-soft md:p-7">
            <div className="mb-5 flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf2eb] text-moss"><User /></div><div><h2 className="text-2xl font-semibold">🌟 Create your life</h2><p className="mt-1 text-sm text-stone-500">First, choose the chapter you want to begin in.</p></div></div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">Your character&apos;s name</label>
            <input value={name} onChange={event => setName(event.target.value)} maxLength={32} placeholder="Enter a name" className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-moss" />
            <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-stone-500">Birthplace</label>
            <select value={origin} onChange={event => setOrigin(event.target.value)} className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-moss"><option>Ghana</option><option>Nigeria</option><option>Kenya</option><option>United Kingdom</option><option>United States</option><option>Canada</option></select>
            <div className="mt-6 flex items-center justify-between gap-3"><label className="text-xs font-bold uppercase tracking-wider text-stone-500">Choose your starting age group</label><span className="text-xs text-stone-400">Select a tab</span></div>
            <div className="age-tabs mt-3 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Starting age group">
              {AGE_GROUPS.map(group => <button key={group.id} type="button" role="tab" aria-selected={selectedAgeGroup === group.id} onClick={() => setSelectedAgeGroup(group.id)} className={`age-tab shrink-0 rounded-xl border px-3 py-3 text-left transition ${selectedAgeGroup === group.id ? "age-tab-active" : "border-line bg-white hover:bg-paper"}`}>
                <span className="block text-2xl">{group.emoji}</span><span className="mt-1 block text-xs font-bold">{group.label}</span><span className="mt-1 block text-[10px] opacity-70">{group.range}</span>
              </button>)}
            </div>
            <div className="mt-3 rounded-2xl bg-[#f7f4ff] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-[#5e42bd]"><span className="text-xl">{selectedGroup.emoji}</span>{selectedGroup.label} · starts at age {selectedGroup.startingAge}</div><p className="mt-1 text-sm leading-6 text-stone-600">{selectedGroup.description}</p>{selectedAgeGroup === "early_childhood" && <p className="mt-2 text-xs font-semibold text-[#7555d9]">🎲 Your life begins with five permanent birth rolls. No rerolls.</p>}</div>
            <button onClick={beginLife} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-4 font-semibold text-white transition hover:bg-moss">{selectedAgeGroup === "early_childhood" ? "🎲 Begin birth roll" : "Begin your life"} <ArrowRight size={18} /></button>
            <p className="mt-3 text-center text-xs text-stone-400">A new story. A thousand possibilities.</p>
            {notice && <p className="mt-3 text-center text-xs text-stone-500">{notice}</p>}
            <div className="mt-6 border-t border-line pt-5"><p className="text-xs font-bold uppercase tracking-wider text-stone-500">Already have an account?</p><p className="mt-1 text-xs leading-5 text-stone-500">You can sign in after creating a life to save it to the cloud.</p></div>
          </section>
        </div>
      </div>
      {birthRollOpen && <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#211b48]/80 p-3 backdrop-blur-md sm:p-6"><div className="birth-roll-card my-auto w-full max-w-xl rounded-3xl bg-white p-5 shadow-2xl md:p-8">
        <div className="text-center"><div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0eaff] text-4xl">🎲</div><p className="mt-4 text-xs font-bold uppercase tracking-[.2em] text-[#7555d9]">Your story begins</p><h2 className="mt-2 text-3xl font-bold text-[#30245f]">The birth roll</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-stone-600">Five rolls of a six-sided die will shape your family, financial background, siblings, caregiver and birth health. Each roll is final.</p></div>
        <div className="mt-7 grid grid-cols-5 gap-2">{["Family","Finances","Siblings","Caregiver","Health"].map((label,index) => <div key={label} className={`rounded-xl border p-2 text-center ${birthRolls[index] ? "border-[#7555d9] bg-[#f5f1ff]" : "border-line bg-paper"}`}><div className="text-[10px] font-bold text-stone-500">{label}</div><div className="mt-2 text-2xl font-black text-[#5e42bd]">{birthRolls[index] ?? "—"}</div><div className="text-[9px] text-stone-400">{birthRolls[index] ? "Locked" : "Pending"}</div></div>)}</div>
        {birthProfile && <div className="mt-6 rounded-2xl border border-[#e4dcff] bg-[#faf8ff] p-4"><h3 className="font-bold text-[#30245f]">✨ Your starting circumstances</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{[{label:"Family",value:birthProfile.familyStructure},{label:"Finances",value:birthProfile.financialBackground},{label:"Siblings",value:birthProfile.siblings},{label:"Caregiver",value:birthProfile.caregiverPersonality},{label:"Birth health",value:birthProfile.birthHealth}].map(item => <div key={item.label}><p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{item.label}</p><p className="mt-1 text-sm font-semibold text-stone-700">{item.value}</p></div>)}</div></div>}
        {!birthProfile && <div className="mt-6 rounded-2xl bg-paper p-4 text-center"><div className="text-4xl">{birthRolls.length ? "🎲" : "👶"}</div><p className="mt-2 text-sm font-semibold text-[#30245f]">{birthRolls.length} of 5 rolls completed</p><p className="mt-1 text-xs text-stone-500">{birthRolls.length === 0 ? "Tap the button to roll your first die." : "Your results are locked. Continue with the next roll."}</p></div>}
        <div className="mt-6 flex flex-col gap-2 sm:flex-row"><button onClick={rollBirthDie} disabled={birthRolls.length >= 5} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#7555d9] px-5 py-3.5 font-semibold text-white transition hover:bg-[#5e42bd] disabled:cursor-not-allowed disabled:opacity-40">{birthRolls.length < 5 ? `🎲 Roll die ${birthRolls.length + 1} of 5` : "All five rolls complete"}</button><button onClick={() => setBirthRollOpen(false)} className="rounded-xl border border-line px-5 py-3.5 text-sm font-semibold text-stone-500">Close</button></div>
        {birthProfile && <button onClick={confirmBirth} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16a889] px-5 py-4 font-bold text-white transition hover:bg-[#128b73]">Confirm birth and enter LIFEVERSE <ArrowRight size={18} /></button>}
        <p className="mt-4 text-center text-[11px] leading-5 text-stone-400">There are no rerolls. Your five results will be saved with this life and remain unchanged.</p>
      </div></div>}
    </main>
  );

  return (
    <main className="life-dashboard min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="text-lg font-black tracking-[.2em]">LIFEVERSE<span className="text-moss">.</span></div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-2xl bg-[#28264b] px-4 py-2 text-white shadow-lg"><div className="flex items-center gap-2 text-[10px] font-bold tracking-[.18em] text-white/55"><span className={clockPaused ? "h-2 w-2 rounded-full bg-amber-400" : "h-2 w-2 animate-pulse rounded-full bg-emerald-400"} /> WORLD CLOCK · {worldTime.period}</div><div className="mt-0.5 flex items-baseline gap-2"><span className="font-mono text-2xl font-black tabular-nums">{worldTime.display}</span><span className="text-[10px] text-white/55">DAY {worldClock.day}</span></div></div>
            <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm text-stone-500 shadow-sm"><span className="h-2 w-2 rounded-full bg-moss" /> {life.year} · AGE {life.age}</div>
          </div>
        </header>
        <div className="world-scene mb-6 flex items-end rounded-3xl p-6 text-white md:p-8"><div><span className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">✨ YOUR STORY, YOUR WORLD</span><h2 className="mt-3 text-2xl font-bold md:text-3xl">Every year brings a new possibility.</h2><p className="mt-2 max-w-xl text-sm text-white/80">Explore, learn, build relationships and shape the life you want.</p></div></div>
        <section className="world-hud mb-6 rounded-3xl p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-black tracking-[.2em] text-[#777895]">🎮 PLAYER STATUS</p><h2 className="text-lg font-black text-[#302b62]">Live character HUD</h2></div><div className="flex items-center gap-2"><label htmlFor="clock-speed" className="text-xs font-bold text-[#777895]">TIME SPEED</label><span className="rounded-lg bg-[#7957e8] px-2 py-1 text-xs font-black text-white">{clockSpeed}×</span><button type="button" onClick={() => setClockPaused(value => !value)} className="rounded-xl bg-[#28264b] px-3 py-2 text-xs font-bold text-white">{clockPaused ? "▶ Resume" : "Ⅱ Pause"}</button></div></div>
          <div className="mt-3 flex items-center gap-3"><input id="clock-speed" aria-label="World clock speed" type="range" min="1" max="10" step="1" value={clockSpeed} onChange={event => setClockSpeed(Number(event.target.value))} className="world-speed-slider min-w-0 flex-1" /><span className="w-14 text-right text-xs font-bold text-[#5e42bd]">{clockSpeed} min/s</span></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatusBar label="❤️ Health" value={life.stats.health} color="coral" />
            <StatusBar label="😊 Happiness" value={life.stats.happiness} color="pink" />
            <StatusBar label="⚡ Energy" value={life.needs.energy} color="yellow" />
            <StatusBar label="🧠 Stress" value={life.needs.stress} color="blue" inverse />
            <StatusBar label="🍲 Hunger" value={life.needs.hunger} color="orange" inverse />
            <StatusBar label="🧼 Hygiene" value={life.needs.hygiene} color="mint" />
            <StatusBar label="🫂 Social" value={life.needs.social} color="purple" />
            <StatusBar label="🎯 Purpose" value={life.needs.purpose} color="blue" />
          </div>
          <p className="mt-3 text-[10px] text-[#9293ad]">The world clock runs in real time. Your age and life events still advance through the yearly progression control.</p>
        </section>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="space-y-6">
            <div className="life-profile rounded-3xl bg-ink p-7 text-white md:p-10">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#b9cbbd]">{stage} · {life.occupation}</p>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl font-semibold">{life.name}</h1><p className="mt-2 text-sm text-white/55">Age {life.age} · Born {life.birthYear} · {life.education}</p></div><div className="rounded-2xl bg-white/10 px-5 py-3"><div className="text-xs text-white/55">Net cash</div><div className="mt-1 text-xl font-semibold">{money(life.money)}</div></div></div>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label="Relationships" value={`${life.relationships}/100`} /><Metric label="Reputation" value={`${life.reputation}/100`} /><Metric label="Age" value={`${life.age} years`} /><Metric label="Year" value={String(life.year)} /></div>
            </div>
            {life.birthProfile && <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><div className="mb-4 flex items-center gap-2"><span className="text-2xl">🍼</span><div><p className="text-xs font-bold uppercase tracking-wider text-stone-400">YOUR BIRTH STORY</p><h2 className="text-xl font-semibold">The circumstances you were born into</h2></div></div><div className="grid gap-4 sm:grid-cols-2">{[{label:"Family",value:life.birthProfile.familyStructure},{label:"Financial background",value:life.birthProfile.financialBackground},{label:"Siblings",value:life.birthProfile.siblings},{label:"Caregiver personality",value:life.birthProfile.caregiverPersonality},{label:"Birth health",value:life.birthProfile.birthHealth}].map(item => <InfoRow key={item.label} label={item.label} value={item.value} />)}</div><p className="mt-4 text-xs text-stone-400">Birth dice: {life.birthProfile.diceRolls.join(" · ")} · Permanent results</p></div>}
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-stone-400">📊 YOUR ATTRIBUTES</p><h2 className="mt-1 text-xl font-semibold">Personal stats</h2></div><span className="text-xs text-stone-400">Updated yearly</span></div><div className="grid gap-5 sm:grid-cols-2">{statLabels.map(({ key, label, icon: Icon }) => <div key={key}><div className="mb-2 flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-stone-600"><Icon size={16} />{label}</span><strong>{life.stats[key]}</strong></div><div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-moss transition-all" style={{ width: `${life.stats[key]}%` }} /></div></div>)}</div></div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-stone-400">🎮 TAKE CONTROL</p><h2 className="mt-1 text-xl font-semibold">Life actions</h2><p className="mt-1 text-sm text-stone-500">Every action costs time, changes attributes and can succeed or fail.</p></div><div className="rounded-2xl bg-[#f1edff] px-4 py-3 text-center"><div className="text-xs text-[#7555d9]">Action points</div><div className="text-2xl font-black text-[#5e42bd]">{life.actionPoints}/3</div></div></div>
              {life.lastAction && <p className="mt-4 rounded-xl bg-[#f7f4ff] p-3 text-sm text-[#5e42bd]">Latest action: {life.lastAction}</p>}
              {life.actionPoints === 0 && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">You have used all actions this year. Advance time to refresh them.</p>}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">{availableActions.map(item => <button key={item.id} type="button" onClick={() => setLife(current => current ? performAction(current,item.id) : current)} className="rounded-2xl border border-line bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-[#7957e8] hover:bg-[#faf8ff]"><div className="flex items-start justify-between gap-2"><span className="text-2xl">{item.emoji}</span><span className="rounded-full bg-[#f1edff] px-2 py-1 text-[10px] font-bold uppercase text-[#7555d9]">{item.category}</span></div><div className="mt-2 font-semibold text-stone-800">{item.label}</div><p className="mt-1 text-xs leading-5 text-stone-500">{item.description}</p><div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-stone-500"><span>⏳ {item.actionPointCost} action point</span><span>💰 GH₵{item.cashCost}</span></div></button>)}</div>
            </div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><p className="text-xs font-bold uppercase tracking-wider text-stone-400">🧠 NEEDS & DEVELOPMENT</p><h2 className="mt-1 text-xl font-semibold">Your internal systems</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">{Object.entries(life.needs).map(([key,value]) => <div key={key}><div className="mb-1 flex justify-between text-xs capitalize text-stone-500"><span>{key}</span><strong>{value}</strong></div><div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-[#4e8df5]" style={{width:String(value)+"%"}} /></div></div>)}</div>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{Object.entries(life.skills).map(([key,value]) => <div key={key} className="rounded-xl bg-[#f5f3ff] p-3"><div className="text-[10px] capitalize text-stone-500">{key}</div><div className="mt-1 text-lg font-bold text-[#5e42bd]">{Math.round(value)}</div></div>)}</div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-[#eefaf5] p-3 text-sm"><strong>💰 Financial position</strong><p className="mt-1 text-xs text-stone-600">Savings: {money(life.economy.savings)} · Debt: {money(life.economy.debt)}</p><p className="text-xs text-stone-600">Monthly income: {money(life.economy.monthlyIncome)} · Expenses: {money(life.economy.monthlyExpenses)}</p><p className="text-xs text-stone-600">Credit score: {life.economy.creditScore}</p></div><div className="rounded-xl bg-[#fff6e9] p-3 text-sm"><strong>👨‍👩‍👧 Family & assets</strong><p className="mt-1 text-xs text-stone-600">Partner: {life.family.partner ?? "None"} · Children: {life.family.children}</p><p className="text-xs text-stone-600">Assets: {life.assets.length} · Conditions: {life.conditions.length}</p><p className="text-xs text-stone-600">Traits: {life.traits.join(", ") || "Still developing"}</p></div></div>
            </div>
            {assessment && <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><p className="text-xs font-bold uppercase tracking-wider text-stone-400">🧭 PERSONAL SWOT ANALYSIS</p><h2 className="mt-1 text-xl font-semibold">Strengths, weaknesses, opportunities & threats</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{[{title:"💪 Strengths",items:assessment.strengths,color:"bg-[#eefaf5]"},{title:"🧩 Weaknesses",items:assessment.weaknesses,color:"bg-[#fff1f2]"},{title:"🚀 Opportunities",items:assessment.opportunities,color:"bg-[#eff5ff]"},{title:"⚠️ Threats",items:assessment.threats,color:"bg-[#fff7e9]"}].map(group => <div key={group.title} className={"rounded-xl p-4 "+group.color}><strong className="text-sm">{group.title}</strong><ul className="mt-2 space-y-1">{group.items.map(item => <li key={item} className="text-xs leading-5 text-stone-600">• {item}</li>)}</ul></div>)}</div></div>}<div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><div className="mb-5 flex items-center gap-2"><Sparkles className="text-moss" size={18} /><h2 className="text-xl font-semibold">📖 Your story so far</h2></div><div className="space-y-3">{[...life.history].reverse().slice(0, 8).map((entry, index) => <div key={`${entry}-${index}`} className="flex gap-3 border-b border-line pb-3 last:border-0"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-moss" /><p className="text-sm leading-6 text-stone-600">{entry}</p></div>)}</div></div>
          </section>
          <aside className="space-y-5">
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><div className="flex items-center gap-2"><Wallet size={18} className="text-moss" /><h2 className="font-semibold">🧭 Life dashboard</h2></div><div className="mt-5 space-y-4 text-sm"><InfoRow label="Career" value={life.occupation} /><InfoRow label="Education" value={life.education} /><InfoRow label="Cash" value={money(life.money)} /><InfoRow label="Home" value={life.origin} /><InfoRow label="Starting chapter" value={AGE_GROUPS.find(group => group.id === life.ageGroup)?.label ?? "Life"} /></div></div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><p className="text-xs font-bold uppercase tracking-wider text-stone-400">The next chapter</p><h2 className="mt-2 text-xl font-semibold">🌱 Ready to grow?</h2><p className="mt-2 text-sm leading-6 text-stone-500">Advance one year to see what life brings. Every year can introduce new opportunities and difficult choices.</p><button disabled={!life.isAlive || !!life.pendingEvent} onClick={advanceWithTransition} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-white transition hover:bg-moss disabled:cursor-not-allowed disabled:opacity-40">{advancing ? <><span className="mini-spinner" /> Living through the year…</> : <>Age up one year <ArrowRight size={17} /></>}</button>{!life.isAlive && <p className="mt-3 text-sm text-rose-600">Your life has ended. Your story remains.</p>}</div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-moss"><Cloud size={18} /><span className="text-xs font-bold uppercase tracking-wider">Cloud account</span></div>{userEmail && <button onClick={signOut} title="Sign out" className="text-stone-400 hover:text-ink"><LogOut size={16} /></button>}</div>{userEmail ? <><p className="mt-3 break-all text-sm text-stone-600">Signed in as {userEmail}</p><button disabled={busy} onClick={saveCloudLife} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{cloudSaved ? <CheckCircle2 size={16} /> : <Cloud size={16} />} Save to cloud</button><button disabled={busy} onClick={loadCloudLife} className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink disabled:opacity-50">Load latest cloud save</button></> : <><p className="mt-3 text-sm leading-6 text-stone-500">Sign in with an email link to keep a cloud copy of your life.</p><input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-3 text-sm outline-none focus:border-moss" /><button disabled={busy} onClick={sendMagicLink} className="mt-2 w-full rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Please wait…" : "Email me a sign-in link"}</button></>}{notice && <p className="mt-3 text-xs leading-5 text-stone-500">{notice}</p>}<div className="mt-4 flex items-center gap-2 text-xs text-stone-400">{cloudSaved ? <CheckCircle2 size={14} /> : <Cloud size={14} />} {cloudSaved ? "Cloud copy available" : "Local autosave is active"}</div></div>
            <div className="rounded-3xl bg-[#e9eee7] p-6"><div className="flex items-center gap-2 text-moss"><Sparkles size={18} /><span className="text-xs font-bold uppercase tracking-wider">A living world</span></div><p className="mt-3 text-sm leading-6 text-stone-600">Your decisions affect your wellbeing, relationships and financial future. There is no single correct way to live.</p></div>
            <button onClick={() => { if (window.confirm("Start a completely new life? Your current local life will be replaced.")) { window.localStorage.removeItem(STORAGE_KEY); window.localStorage.removeItem(DRAFT_KEY); setLife(null); setBirthRolls([]); setBirthRollOpen(false); setSelectedAgeGroup("early_childhood"); setName(""); setCloudSaved(false); setNotice(""); } }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 text-sm text-stone-500 hover:bg-white"><RotateCcw size={15} /> Start a new life</button>
          </aside>
        </div>
      </div>
      {life.pendingEvent && <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/65 p-3 backdrop-blur-md sm:items-center"><div className="event-card w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl"><div className="mb-4 inline-flex rounded-2xl bg-gradient-to-br from-[#7555d9]/10 to-[#ff806d]/20 p-3 text-[#7555d9]"><Sparkles /></div><p className="text-xs font-bold uppercase tracking-wider text-moss">A moment in your life · Age {life.age}</p><h2 className="mt-2 text-2xl font-semibold">{life.pendingEvent.title}</h2><p className="mt-3 leading-7 text-stone-600">{life.pendingEvent.description}</p><div className="mt-7 space-y-3">{life.pendingEvent.choices.map(choice => <button key={choice.id} onClick={() => setLife(current => current ? chooseEvent(current, choice.id) : current)} className="w-full rounded-2xl border border-line p-4 text-left transition hover:border-moss hover:bg-[#f7f9f5]"><span className="block font-semibold">{choice.label}</span><span className="mt-1 block text-sm text-stone-500">{choice.description}</span></button>)}</div></div></div>}
      {advancing && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#211b48]/75 p-6 text-white backdrop-blur-md"><div className="text-center"><div className="loading-orbit mx-auto"><span>🌍</span></div><h2 className="mt-7 text-2xl font-bold">A new year unfolds…</h2><p className="mt-2 text-sm text-white/70">Time is moving. Your next chapter is taking shape.</p><div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/20"><div className="loading-progress h-full rounded-full bg-[#ffc95c]" /></div></div></div>}
    </main>
  );
}

function StatusBar({ label, value, color, inverse = false }: { label: string; value: number; color: "coral" | "pink" | "yellow" | "blue" | "orange" | "mint" | "purple"; inverse?: boolean }) {
  const safe = Math.max(0, Math.min(100, value));
  const warning = inverse ? safe >= 70 : safe <= 25;
  return <div className="hud-status"><div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-bold text-[#5f5d83]">{label}</span><span className={warning ? "text-xs font-black text-rose-600" : "text-xs font-black text-[#39346f]"}>{Math.round(safe)}%</span></div><div className="hud-track"><div className={`hud-fill hud-${color}`} style={{ width: `${safe}%` }} /></div></div>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-white/55">{label}</div><div className="mt-1 text-lg font-semibold">{value}</div></div>;
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0"><span className="text-stone-400">{label}</span><span className="max-w-[65%] text-right font-medium text-stone-700">{value}</span></div>;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BookOpen, Briefcase, Heart, Sparkles, User, Cloud, CheckCircle2, LogOut, RotateCcw, Moon, Sun, CalendarDays, GraduationCap, Landmark, Users, History, Zap, ShieldCheck, TrendingUp, ChevronRight } from "lucide-react";
import { AGE_GROUPS, advanceYear, chooseEvent, createBirthProfile, createLife, getAgeGroupForAge, getLifeStage, getAvailableActions, normaliseLife, performAction } from "@/lib/game/engine";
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
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [activeTab, setActiveTab] = useState<"overview" | "activities" | "finances" | "relationships" | "journal">("overview");
  const stage = useMemo(() => life ? getLifeStage(life.age).replaceAll("_", " ") : "", [life]);
  const availableActions = useMemo(() => life ? getAvailableActions(life) : [], [life]);
  const selectedGroup = AGE_GROUPS.find(group => group.id === selectedAgeGroup) ?? AGE_GROUPS[0];
  const birthProfile = useMemo<BirthProfile | null>(() => birthRolls.length === 5 ? createBirthProfile(birthRolls) : null, [birthRolls]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("lifeverse.theme");
    if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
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
    window.localStorage.setItem("lifeverse.theme", theme);
  }, [theme]);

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

  const themeToggle = <button type="button" onClick={() => setTheme(current => current === "light" ? "dark" : "light")} className="theme-toggle inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} aria-pressed={theme === "dark"}>{theme === "light" ? <><Moon size={15} /> Dark</> : <><Sun size={15} /> Light</>}</button>;



  if (!hydrated) return <main className="life-loading">LIFEVERSE</main>;

  if (!life) return (
    <main className={`life-welcome ${theme==="dark"?"theme-dark":""}`}>
      <div className="welcome-shell">
        <header className="simple-header"><div className="brand-mark">LIFEVERSE</div>{themeToggle}</header>
        <section className="welcome-content">
          <p className="eyebrow">A LIFE SIMULATION</p>
          <h1>Every life starts somewhere.</h1>
          <p className="welcome-copy">Create your character and begin your story.</p>
          <div className="simple-form">
            <label className="field-label" htmlFor="character-name">Your name</label>
            <input id="character-name" value={name} onChange={event=>setName(event.target.value)} maxLength={32} placeholder="Enter a name" className="form-control"/>
            <label className="field-label" htmlFor="birthplace">Country</label>
            <select id="birthplace" value={origin} onChange={event=>setOrigin(event.target.value)} className="form-control"><option>Ghana</option><option>Nigeria</option><option>Kenya</option><option>South Africa</option><option>United Kingdom</option><option>United States</option><option>Canada</option></select>
            <label className="field-label">Starting age</label>
            <div className="age-tabs">{AGE_GROUPS.map(group=><button key={group.id} type="button" onClick={()=>setSelectedAgeGroup(group.id)} className={`age-tab ${selectedAgeGroup===group.id?"age-tab-active":""}`}><span>{group.emoji}</span><strong>{group.label}</strong><small>{group.range}</small></button>)}</div>
            <div className="chapter-preview"><strong>{selectedGroup.label}</strong><span>Starting age: {selectedGroup.startingAge}</span><p>{selectedGroup.description}</p></div>
            <button onClick={beginLife} className="primary-button w-full">{selectedAgeGroup==="early_childhood"?"Continue":"Begin life"} <ArrowRight size={16}/></button>
            {notice&&<p className="form-notice">{notice}</p>}
          </div>
        </section>
        <footer className="simple-footer">Your choices shape what happens next.</footer>
      </div>
      {birthRollOpen&&<div className="modal-backdrop"><div className="modal-card"><p className="eyebrow">CHARACTER GENERATION</p><h2>Your birth circumstances</h2><p className="modal-description">Roll five dice to establish your starting circumstances.</p><div className="roll-grid">{["Family","Finances","Siblings","Caregiver","Health"].map((label,index)=><div key={label} className="roll-cell"><small>{label}</small><strong>{birthRolls[index]??"—"}</strong></div>)}</div>{birthProfile&&<p className="birth-result">Your birth profile is ready.</p>}<div className="modal-actions"><button onClick={rollBirthDie} disabled={birthRolls.length>=5} className="primary-button flex-1">{birthRolls.length<5?"Roll next die":"All rolls complete"}</button><button onClick={()=>setBirthRollOpen(false)} className="secondary-button">Close</button></div>{birthProfile&&<button onClick={confirmBirth} className="primary-button w-full mt-3">Begin life</button>}</div></div>}
    </main>
  );

  const tabs = [{id:"overview" as const,label:"Life"},{id:"activities" as const,label:"Actions"},{id:"finances" as const,label:"Money"},{id:"relationships" as const,label:"People"},{id:"journal" as const,label:"History"}];

  return (
    <main className={`life-dashboard ${theme==="dark"?"theme-dark":""}`}>
      <div className="game-shell">
        <header className="simple-header"><div className="brand-mark">LIFEVERSE</div><div className="header-controls"><span>Year {life.year} · Age {life.age}</span>{themeToggle}</div></header>
        <section className="player-line"><div><h1>{life.name}</h1><p>{stage} · {life.origin}</p></div><strong>{money(life.money)}</strong></section>
        <section className="status-line">{[{label:"Health",value:life.stats.health},{label:"Happiness",value:life.stats.happiness},{label:"Energy",value:life.needs.energy},{label:"Stress",value:life.needs.stress}].map(item=><div className="status-item" key={item.label}><div><span>{item.label}</span><b>{Math.round(item.value)}%</b></div><div className="status-track"><i style={{width:`${Math.max(0,Math.min(100,item.value))}%`}}/></div></div>)}</section>
        <nav className="simple-tabs" aria-label="Life sections">{tabs.map(tab=><button key={tab.id} onClick={()=>setActiveTab(tab.id)} className={activeTab===tab.id?"selected":""}>{tab.label}</button>)}</nav>
        <section className="screen-content">
          {activeTab==="overview"&&<>
            <div className="screen-heading"><h2>Life</h2><span>{life.age} years old</span></div>
            <div className="life-summary"><p className="eyebrow">YOUR CURRENT SITUATION</p><p>You are {life.age} years old and currently in the {stage.toLowerCase()} stage of life. Your next decisions will shape the year ahead.</p><div className="summary-facts"><div><small>Occupation</small><strong>{life.occupation}</strong></div><div><small>Education</small><strong>{life.education}</strong></div><div><small>Reputation</small><strong>{life.reputation}/100</strong></div></div></div>
            <div className="screen-heading compact-heading"><h2>Attributes</h2></div>
            <div className="attribute-list">{statLabels.map(({key,label})=><div className="attribute-row" key={key}><span>{label}</span><strong>{Math.round(life.stats[key])}</strong><div className="attribute-track"><i style={{width:`${Math.max(0,Math.min(100,life.stats[key]))}%`}}/></div></div>)}</div>
            <div className="advance-panel"><div><strong>Year {life.year}</strong><p>Ready to see what happens next?</p></div><button disabled={!life.isAlive||!!life.pendingEvent||advancing} onClick={advanceWithTransition} className="primary-button">{advancing?"Advancing…":"Live another year"} <ArrowRight size={16}/></button></div>
            {!life.isAlive&&<p className="death-note">This life has ended. Your story remains in your history.</p>}
          </>}
          {activeTab==="activities"&&<>
            <div className="screen-heading"><div><h2>Actions</h2><span>{life.actionPoints} of 3 remaining</span></div></div>
            {life.lastAction&&<p className="inline-notice">{life.lastAction}</p>}
            {life.actionPoints===0&&<p className="inline-warning">You have used all your actions for this year.</p>}
            <div className="plain-list">{availableActions.map(item=><button key={item.id} disabled={!life.isAlive||life.actionPoints<item.actionPointCost} onClick={()=>setLife(current=>current?performAction(current,item.id):current)}><span className="action-icon">{item.emoji}</span><span className="action-description"><strong>{item.label}</strong><small>{item.description}</small></span><span className="action-cost">{money(item.cashCost)}<small>{item.actionPointCost} AP</small></span><ChevronRight size={15}/></button>)}</div>
          </>}
          {activeTab==="finances"&&<>
            <div className="screen-heading"><h2>Money</h2></div>
            <div className="money-list"><div><span>Cash</span><strong>{money(life.money)}</strong></div><div><span>Savings</span><strong>{money(life.economy.savings)}</strong></div><div><span>Debt</span><strong>{money(life.economy.debt)}</strong></div><div><span>Credit score</span><strong>{life.economy.creditScore}</strong></div><div><span>Monthly income</span><strong>{money(life.economy.monthlyIncome)}</strong></div><div><span>Monthly expenses</span><strong>{money(life.economy.monthlyExpenses)}</strong></div></div>
            <div className="screen-heading compact-heading"><h2>Assets</h2></div>{life.assets.length?<div className="plain-list">{life.assets.map((asset,index)=><div className="plain-row" key={index}><span>{asset.name}</span><strong>{money(asset.value)}</strong></div>)}</div>:<p className="empty-state">You have not acquired any assets.</p>}
          </>}
          {activeTab==="relationships"&&<>
            <div className="screen-heading"><h2>People</h2></div>
            <div className="money-list"><div><span>Relationships</span><strong>{life.relationships}/100</strong></div><div><span>Reputation</span><strong>{life.reputation}/100</strong></div><div><span>Partner</span><strong>{life.family.partner??"None"}</strong></div><div><span>Children</span><strong>{life.family.children}</strong></div></div>
            <div className="screen-heading compact-heading"><h2>Traits</h2></div><div className="trait-list">{life.traits.length?life.traits.map((trait,index)=><span key={index}>{trait}</span>):<p className="empty-state">No defining traits yet.</p>}</div>
            {life.conditions.length>0&&<><div className="screen-heading compact-heading"><h2>Conditions</h2></div><div className="trait-list">{life.conditions.map((condition,index)=><span key={index}>{condition.name} · {condition.severity}</span>)}</div></>}
          </>}
          {activeTab==="journal"&&<>
            <div className="screen-heading"><h2>History</h2><span>{life.history.length} entries</span></div>
            {life.history.length?<div className="history-list">{[...life.history].reverse().map((entry,index)=><p key={index}>{entry}</p>)}</div>:<p className="empty-state">Your life story is just beginning.</p>}
          </>}
        </section>
        <footer className="screen-footer"><span>Progress saved on this device</span><div>{userEmail?<><button onClick={saveCloudLife} disabled={busy}>Save cloud</button><button onClick={loadCloudLife} disabled={busy}>Load</button><button onClick={signOut}>Sign out</button></>:<button onClick={sendMagicLink} disabled={busy}>Cloud save</button>}<button onClick={()=>{if(window.confirm("Start a new life? Your current local life will be replaced.")){window.localStorage.removeItem(STORAGE_KEY);window.localStorage.removeItem(DRAFT_KEY);setLife(null);setBirthRolls([]);setBirthRollOpen(false);setSelectedAgeGroup("early_childhood");setName("");setCloudSaved(false);setNotice("");setActiveTab("overview");}}}>New life</button></div></footer>
        {notice&&<p className="form-notice">{notice}</p>}
      </div>
      {life.pendingEvent&&<div className="modal-backdrop event-backdrop"><div className="modal-card"><p className="eyebrow">A LIFE EVENT · AGE {life.age}</p><h2>{life.pendingEvent.title}</h2><p className="modal-description">{life.pendingEvent.description}</p><div className="event-choices">{life.pendingEvent.choices.map(choice=><button key={choice.id} onClick={()=>setLife(current=>current?chooseEvent(current,choice.id):current)}><strong>{choice.label}</strong><small>{choice.description}</small><ChevronRight size={16}/></button>)}</div></div></div>}
      {advancing&&<div className="advancing-overlay"><div><p className="eyebrow">TIME MOVES FORWARD</p><h2>A new year unfolds…</h2></div></div>}
    </main>
  );

}


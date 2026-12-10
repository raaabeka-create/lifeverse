"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BookOpen, Briefcase, Heart, Sparkles, User, Wallet, Cloud, CheckCircle2, LogOut, RotateCcw, Moon, Sun, CalendarDays, GraduationCap, Landmark, Users, History, Zap, ShieldCheck, TrendingUp, ChevronRight } from "lucide-react";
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


  if (!hydrated) return <main className="life-loading"><div className="loading-orbit">✦</div><strong>LIFEVERSE</strong><p>Preparing your life…</p></main>;

  if (!life) return (
    <main className={`life-welcome ${theme === "dark" ? "theme-dark" : ""}`}>
      <div className="welcome-shell">
        <header className="welcome-header"><div className="brand-mark">LIFEVERSE<span>•</span></div><div className="flex items-center gap-2">{themeToggle}<span className="version-label">LIFE SIM · EARLY ACCESS</span></div></header>
        <div className="welcome-layout">
          <section className="welcome-intro"><p className="eyebrow">A LIFE SIMULATION</p><h1>Start with a life.<br/><em>Make it your own.</em></h1><p className="welcome-lede">Your circumstances are the beginning, not the ending. Make decisions about your health, education, career, money and relationships as the years unfold.</p>
            <div className="welcome-principles"><div><span>01</span><strong>Choose your path</strong><small>Every life begins differently.</small></div><div><span>02</span><strong>Make your moves</strong><small>Your actions shape your future.</small></div><div><span>03</span><strong>Live with outcomes</strong><small>Every year brings new possibilities.</small></div></div>
          </section>
          <section className="create-card"><div className="form-heading"><div className="form-icon"><User size={20}/></div><div><p className="eyebrow">NEW GAME</p><h2>Create a life</h2><p>Set up your character and starting point.</p></div></div>
            <label className="field-label" htmlFor="character-name">Character name</label><input id="character-name" value={name} onChange={event=>setName(event.target.value)} maxLength={32} placeholder="What should we call you?" className="form-control"/>
            <label className="field-label mt-5" htmlFor="birthplace">Starting country</label><select id="birthplace" value={origin} onChange={event=>setOrigin(event.target.value)} className="form-control"><option>Ghana</option><option>Nigeria</option><option>Kenya</option><option>South Africa</option><option>United Kingdom</option><option>United States</option><option>Canada</option></select>
            <div className="age-select-heading"><label className="field-label">Choose a starting chapter</label><span>01 / 07</span></div>
            <div className="age-tabs" role="tablist" aria-label="Starting age group">{AGE_GROUPS.map(group=><button key={group.id} type="button" role="tab" aria-selected={selectedAgeGroup===group.id} onClick={()=>setSelectedAgeGroup(group.id)} className={`age-tab ${selectedAgeGroup===group.id?"age-tab-active":""}`}><span className="age-emoji">{group.emoji}</span><span className="age-name">{group.label}</span><span className="age-range">{group.range}</span></button>)}</div>
            <div className="chapter-preview"><div><span>{selectedGroup.emoji}</span><strong>{selectedGroup.label}</strong><small>Starting age: {selectedGroup.startingAge}</small></div><p>{selectedGroup.description}</p>{selectedAgeGroup==="early_childhood"&&<small className="birth-note">Five permanent birth rolls determine your starting circumstances.</small>}</div>
            <button onClick={beginLife} className="primary-button w-full">{selectedAgeGroup==="early_childhood"?"Set up birth circumstances":"Start this life"} <ArrowRight size={17}/></button>
            {notice&&<p className="form-notice">{notice}</p>}<p className="form-footnote">Progress autosaves on this device. Cloud saving is available after sign-in.</p>
          </section>
        </div><footer className="welcome-footer"><span>✦ LIFEVERSE</span><span>One life. Countless directions.</span></footer>
      </div>
      {birthRollOpen&&<div className="modal-backdrop"><div className="birth-roll-card modal-card"><div className="modal-kicker">CHARACTER GENERATION</div><div className="modal-dice">🎲</div><h2>The circumstances of your birth</h2><p className="modal-description">Five rolls shape your family structure, financial background, siblings, caregiver and birth health. These results are permanent.</p>
        <div className="roll-grid">{["Family","Finances","Siblings","Caregiver","Health"].map((label,index)=><div key={label} className={`roll-cell ${birthRolls[index]?"roll-locked":""}`}><small>{label}</small><strong>{birthRolls[index]??"—"}</strong><span>{birthRolls[index]?"LOCKED":"PENDING"}</span></div>)}</div>
        {birthProfile&&<div className="birth-summary"><h3>Your starting circumstances</h3><div className="birth-summary-grid">{[{label:"Family",value:birthProfile.familyStructure},{label:"Finances",value:birthProfile.financialBackground},{label:"Siblings",value:birthProfile.siblings},{label:"Caregiver",value:birthProfile.caregiverPersonality},{label:"Birth health",value:birthProfile.birthHealth}].map(item=><div key={item.label}><small>{item.label}</small><strong>{item.value}</strong></div>)}</div></div>}
        <div className="modal-actions"><button onClick={rollBirthDie} disabled={birthRolls.length>=5} className="primary-button flex-1">{birthRolls.length<5?`Roll die ${birthRolls.length+1} of 5`:"All rolls complete"} <ArrowRight size={16}/></button><button onClick={()=>setBirthRollOpen(false)} className="secondary-button">Close</button></div>
        {birthProfile&&<button onClick={confirmBirth} className="primary-button w-full mt-3">Confirm and begin life</button>}<p className="modal-footnote">{birthRolls.length} of 5 rolls complete · No rerolls</p>
      </div></div>}
    </main>
  );

  const tabs = [{id:"overview" as const,label:"Overview",icon:Activity},{id:"activities" as const,label:"Activities",icon:Zap},{id:"finances" as const,label:"Finances",icon:Landmark},{id:"relationships" as const,label:"People",icon:Users},{id:"journal" as const,label:"Life story",icon:History}];

  return (
    <main className={`life-dashboard ${theme==="dark"?"theme-dark":""}`}>
      <div className="game-shell">
        <header className="game-header"><div className="brand-mark">LIFEVERSE<span>•</span></div><div className="game-header-right"><div className="year-chip"><CalendarDays size={15}/><span>YEAR {life.year}</span><i/><span>AGE {life.age}</span></div>{themeToggle}</div></header>
        <section className="character-banner"><div className="character-main"><div className="character-avatar">{life.name.trim().charAt(0).toUpperCase()||"L"}</div><div><p className="eyebrow">{stage.toUpperCase()} · {life.origin.toUpperCase()}</p><h1>{life.name}</h1><p className="character-subtitle">{life.occupation} <span>·</span> {life.education}</p></div></div><div className="character-money"><small>AVAILABLE CASH</small><strong>{money(life.money)}</strong><span>{life.economy.debt>0?`Debt: ${money(life.economy.debt)}`:"No outstanding debt recorded"}</span></div></section>
        <section className="quick-stats">
          {[{label:"Health",value:life.stats.health,emoji:"❤️"},{label:"Happiness",value:life.stats.happiness,emoji:"😊"},{label:"Energy",value:life.needs.energy,emoji:"⚡"},{label:"Stress",value:life.needs.stress,emoji:"🧠",inverse:true},{label:"Relationships",value:life.relationships,emoji:"🤝"}].map(stat=><div className="quick-stat" key={stat.label}><span>{stat.emoji}</span><div><small>{stat.label}</small><strong>{Math.round(stat.value)}<i>/100</i></strong><div className={stat.inverse?"mini-track stress-track":"mini-track"}><div style={{width:`${Math.max(0,Math.min(100,stat.value))}%`}}/></div></div></div>)}
        </section>
        <nav className="game-tabs" aria-label="Life sections">{tabs.map(tab=>{const Icon=tab.icon;return <button key={tab.id} onClick={()=>setActiveTab(tab.id)} className={activeTab===tab.id?"game-tab active":"game-tab"}><Icon size={16}/><span>{tab.label}</span>{activeTab===tab.id&&<i/>}</button>})}</nav>
        <div className="game-content"><section className="game-main">
          {activeTab==="overview"&&<>
            <div className="section-heading"><div><p className="eyebrow">YOUR CURRENT LIFE</p><h2>Life overview</h2></div><span className="section-meta">Born {life.birthYear}</span></div>
            <div className="overview-grid"><div className="content-card"><div className="card-heading"><div><p className="eyebrow">PERSONAL DEVELOPMENT</p><h3>Attributes</h3></div><span className="muted-tag">Updated yearly</span></div><div className="attribute-list">{statLabels.map(({key,label,icon:Icon})=><div className="attribute-row" key={key}><div className="attribute-label"><Icon size={15}/><span>{label}</span></div><strong>{Math.round(life.stats[key])}</strong><div className="attribute-track"><div style={{width:`${life.stats[key]}%`}}/></div></div>)}</div></div>
              <div className="content-card year-card"><p className="eyebrow">TIME MOVES FORWARD</p><div className="year-display"><span>{life.age}</span><small>years old</small></div><p>You are in <strong>{stage}</strong>. Another year brings new risks, opportunities and responsibilities.</p><button disabled={!life.isAlive||!!life.pendingEvent||advancing} onClick={advanceWithTransition} className="primary-button w-full">{advancing?"Living through the year…":"Live another year"} <ChevronRight size={17}/></button>{!life.isAlive&&<p className="death-note">This life has ended. Your story remains.</p>}</div></div>
            {life.birthProfile&&<div className="content-card"><div className="card-heading"><div><p className="eyebrow">YOUR BEGINNING</p><h3>Birth circumstances</h3></div><span className="muted-tag">Permanent</span></div><div className="birth-facts">{[{label:"Family",value:life.birthProfile.familyStructure},{label:"Finances",value:life.birthProfile.financialBackground},{label:"Siblings",value:life.birthProfile.siblings},{label:"Caregiver",value:life.birthProfile.caregiverPersonality},{label:"Birth health",value:life.birthProfile.birthHealth}].map(item=><div key={item.label}><small>{item.label}</small><strong>{item.value}</strong></div>)}</div></div>}
            <div className="content-card"><div className="card-heading"><div><p className="eyebrow">DAILY WELLBEING</p><h3>Needs & skills</h3></div><span className="muted-tag">Current balance</span></div><div className="needs-grid">{Object.entries(life.needs).map(([key,value])=><div className="need-row" key={key}><div><span>{key.replace(/([A-Z])/g," $1")}</span><strong>{Math.round(value)}</strong></div><div className="need-track"><div style={{width:`${Math.max(0,Math.min(100,value))}%`}}/></div></div>)}</div><div className="skills-heading"><GraduationCap size={16}/> Skills</div><div className="skills-grid">{Object.entries(life.skills).map(([key,value])=><div className="skill-cell" key={key}><small>{key.replace(/([A-Z])/g," $1")}</small><strong>{Math.round(value)}</strong></div>)}</div></div>
          </>}
          {activeTab==="activities"&&<><div className="section-heading"><div><p className="eyebrow">MAKE YOUR MOVE</p><h2>Activities & decisions</h2><p>Spend action points on things that move your life forward.</p></div><div className="action-counter"><small>ACTIONS LEFT</small><strong>{life.actionPoints}<i>/3</i></strong></div></div>{life.lastAction&&<div className="inline-notice"><ShieldCheck size={16}/>{life.lastAction}</div>}{life.actionPoints===0&&<div className="inline-warning">You have used all your action points. Live another year to refresh them.</div>}<div className="activity-list">{availableActions.map(item=><button key={item.id} type="button" disabled={!life.isAlive||life.actionPoints<item.actionPointCost} onClick={()=>setLife(current=>current?performAction(current,item.id):current)} className="activity-item"><span className="activity-emoji">{item.emoji}</span><span className="activity-copy"><strong>{item.label}</strong><small>{item.description}</small><span className="activity-tags"><i>{item.category}</i><i>{item.actionPointCost} action point{item.actionPointCost===1?"":"s"}</i><i>{money(item.cashCost)}</i></span></span><ChevronRight size={17}/></button>)}</div></>}
          {activeTab==="finances"&&<><div className="section-heading"><div><p className="eyebrow">MONEY & SECURITY</p><h2>Your finances</h2><p>Understand what you own, owe and earn.</p></div></div><div className="finance-summary"><div><small>Cash on hand</small><strong>{money(life.money)}</strong></div><div><small>Savings</small><strong>{money(life.economy.savings)}</strong></div><div><small>Total debt</small><strong>{money(life.economy.debt)}</strong></div><div><small>Credit score</small><strong>{life.economy.creditScore}</strong></div></div><div className="content-card"><div className="card-heading"><div><p className="eyebrow">CASH FLOW</p><h3>Monthly position</h3></div></div><div className="cashflow-rows"><div><span>Monthly income</span><strong className="positive">{money(life.economy.monthlyIncome)}</strong></div><div><span>Monthly expenses</span><strong className="negative">{money(life.economy.monthlyExpenses)}</strong></div><div><span>Net monthly balance</span><strong>{money(life.economy.monthlyIncome-life.economy.monthlyExpenses)}</strong></div></div></div><div className="content-card"><div className="card-heading"><div><p className="eyebrow">WHAT YOU OWN</p><h3>Assets & property</h3></div><span className="muted-tag">{life.assets.length} recorded</span></div>{life.assets.length?<div className="asset-list">{life.assets.map((asset,index)=><div key={`${asset.name??"asset"}-${index}`}><span>🏠</span><div><strong>{asset.name??"Asset"}</strong><small>{asset.type??"Personal asset"}</small></div></div>)}</div>:<p className="empty-state">You have not acquired any assets yet. Your next decision could change that.</p>}</div></>}
          {activeTab==="relationships"&&<><div className="section-heading"><div><p className="eyebrow">THE PEOPLE IN YOUR LIFE</p><h2>Relationships & family</h2><p>Your connections and reputation are part of your life story.</p></div></div><div className="relationship-summary"><div><Heart size={18}/><small>Relationship score</small><strong>{life.relationships}/100</strong></div><div><TrendingUp size={18}/><small>Reputation</small><strong>{life.reputation}/100</strong></div><div><Users size={18}/><small>Children</small><strong>{life.family.children}</strong></div></div><div className="content-card"><div className="card-heading"><div><p className="eyebrow">YOUR FAMILY</p><h3>Family situation</h3></div></div><div className="family-rows"><div><span>Partner</span><strong>{life.family.partner??"No partner"}</strong></div><div><span>Children</span><strong>{life.family.children}</strong></div><div><span>Home country</span><strong>{life.origin}</strong></div></div></div><div className="content-card"><div className="card-heading"><div><p className="eyebrow">WHO YOU ARE BECOMING</p><h3>Traits & conditions</h3></div></div><div className="trait-list">{life.traits.length?life.traits.map((trait,index)=><span key={`${trait}-${index}`}>{trait}</span>):<p className="empty-state">Your defining traits are still developing.</p>}</div>{life.conditions.length>0&&<><h4 className="subsection-label">Health conditions</h4><div className="trait-list">{life.conditions.map((condition,index)=><span key={`${condition}-${index}`} className="condition-tag">{condition}</span>)}</div></>}</div></>}
          {activeTab==="journal"&&<><div className="section-heading"><div><p className="eyebrow">A RECORD OF YOUR YEARS</p><h2>Life story</h2><p>Milestones, decisions and moments that brought you here.</p></div><span className="section-meta">{life.history.length} entries</span></div><div className="journal-list">{[...life.history].reverse().map((entry,index)=><div className="journal-entry" key={`${entry}-${index}`}><span className="journal-dot"/><div><small>RECENT MEMORY</small><p>{entry}</p></div></div>)}{life.history.length===0&&<p className="empty-state">Your story is just beginning. Your first memories will appear here.</p>}</div></>}
        </section>
        <aside className="game-sidebar"><div className="sidebar-card turn-card"><p className="eyebrow">YOUR NEXT TURN</p><h3>Ready for another year?</h3><p>Advance time when you are satisfied with your choices.</p><button disabled={!life.isAlive||!!life.pendingEvent||advancing} onClick={advanceWithTransition} className="primary-button w-full">{advancing?"Advancing…":"Live another year"} <ArrowRight size={16}/></button><div className="turn-foot"><span>YEAR {life.year}</span><span>AGE {life.age}</span></div></div>
          <div className="sidebar-card"><p className="eyebrow">LIFE DETAILS</p><div className="sidebar-facts"><div><small>Career</small><strong>{life.occupation}</strong></div><div><small>Education</small><strong>{life.education}</strong></div><div><small>Location</small><strong>{life.origin}</strong></div><div><small>Life stage</small><strong>{stage}</strong></div></div></div>
          <div className="sidebar-card cloud-card"><div className="cloud-heading"><Cloud size={17}/><strong>Save your progress</strong></div>{userEmail?<><p className="cloud-email">{userEmail}</p><button disabled={busy} onClick={saveCloudLife} className="primary-button w-full">{cloudSaved?<CheckCircle2 size={15}/>:<Cloud size={15}/>} {busy?"Please wait…":"Save to cloud"}</button><button disabled={busy} onClick={loadCloudLife} className="secondary-button w-full mt-2">Load latest save</button><button onClick={signOut} className="text-button w-full mt-2"><LogOut size={14}/> Sign out</button></>:<><p>Keep a cloud copy of this life and continue on another device.</p><input type="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="Email address" className="form-control"/><button disabled={busy} onClick={sendMagicLink} className="primary-button w-full mt-2">{busy?"Sending…":"Email me a sign-in link"}</button></>}{notice&&<p className="form-notice">{notice}</p>}<small className="save-status">{cloudSaved?"✓ Cloud save available":"✓ Saved automatically on this device"}</small></div>
          <button onClick={()=>{if(window.confirm("Start a completely new life? Your current local life will be replaced.")){window.localStorage.removeItem(STORAGE_KEY);window.localStorage.removeItem(DRAFT_KEY);setLife(null);setBirthRolls([]);setBirthRollOpen(false);setSelectedAgeGroup("early_childhood");setName("");setCloudSaved(false);setNotice("");setActiveTab("overview");}}} className="new-life-button"><RotateCcw size={15}/> Start a new life</button>
        </aside></div>
        <footer className="game-footer"><span>LIFEVERSE · YOUR LIFE, YOUR CHOICES</span><span>Local autosave active</span></footer>
      </div>
      {life.pendingEvent&&<div className="modal-backdrop event-backdrop"><div className="event-card modal-card"><div className="modal-kicker">A MOMENT IN YOUR LIFE · AGE {life.age}</div><div className="event-symbol"><Sparkles size={22}/></div><h2>{life.pendingEvent.title}</h2><p className="modal-description">{life.pendingEvent.description}</p><div className="event-choices">{life.pendingEvent.choices.map(choice=><button key={choice.id} onClick={()=>setLife(current=>current?chooseEvent(current,choice.id):current)}><strong>{choice.label}</strong><small>{choice.description}</small><ChevronRight size={17}/></button>)}</div></div></div>}
      {advancing&&<div className="advancing-overlay"><div><div className="loading-orbit mx-auto">✦</div><p className="eyebrow mt-5">TIME MOVES FORWARD</p><h2>A new year unfolds…</h2><p>Your next chapter is taking shape.</p><div className="loading-progress-track"><div/></div></div></div>}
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

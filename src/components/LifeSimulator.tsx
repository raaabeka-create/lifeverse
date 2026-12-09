"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, BookOpen, Briefcase, Heart, Sparkles, User, Wallet, Cloud, CheckCircle2, LogOut, RotateCcw } from "lucide-react";
import { advanceYear, chooseEvent, createLife, getLifeStage } from "@/lib/game/engine";
import { createClient } from "@/lib/supabase/client";
import type { LifeState, StatName } from "@/lib/game/types";

const STORAGE_KEY = "lifeverse.active-life.v1";
const statLabels: { key: StatName; label: string; icon: typeof Heart }[] = [
  { key: "health", label: "Health", icon: Activity },
  { key: "happiness", label: "Happiness", icon: Heart },
  { key: "intelligence", label: "Intelligence", icon: BookOpen },
  { key: "looks", label: "Appearance", icon: Sparkles },
  { key: "discipline", label: "Discipline", icon: Briefcase }
];
const money = (value: number) => new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", maximumFractionDigits: 0 }).format(value);

type CloudLife = {
  id: string; name: string; origin: string; age: number; birth_year: number; current_year: number;
  occupation: string; education: string; money: number; stats: LifeState["stats"];
  relationships: number; reputation: number; history: string[]; is_alive: boolean;
};

export default function LifeSimulator() {
  const supabase = useMemo(() => createClient(), []);
  const [life, setLife] = useState<LifeState | null>(null);
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("Ghana");
  const [email, setEmail] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cloudSaved, setCloudSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const stage = useMemo(() => life ? getLifeStage(life.age).replaceAll("_", " ") : "", [life]);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { setLife(JSON.parse(raw) as LifeState); } catch { window.localStorage.removeItem(STORAGE_KEY); }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (life) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(life));
  }, [life]);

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
      setLife({
        id: row.id, name: row.name, origin: row.origin ?? "Ghana", age: row.age, birthYear: row.birth_year,
        year: row.current_year, occupation: row.occupation, education: row.education, money: Number(row.money),
        stats: row.stats, relationships: row.relationships, reputation: row.reputation,
        history: row.history ?? [], pendingEvent: null, isAlive: row.is_alive
      });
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
      user_id: userData.user.id, name: life.name, origin: life.origin, age: life.age, birth_year: life.birthYear,
      current_year: life.year, occupation: life.occupation, education: life.education,
      money: life.money, stats: life.stats, relationships: life.relationships,
      reputation: life.reputation, history: life.history, is_alive: life.isAlive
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
    <main className="life-welcome min-h-screen px-5 py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-16 flex items-center justify-between">
          <div className="text-xl font-black tracking-[.2em]">LIFEVERSE<span className="text-moss">.</span></div>
          <span className="rounded-full border border-line px-4 py-2 text-xs text-stone-500">EARLY ACCESS · 0.1</span>
        </header>
        <div className="grid gap-12 md:grid-cols-[1.1fr_.9fr] md:items-center">
          <section>
            <p className="mb-5 text-xs font-bold tracking-[.25em] text-moss">A LIFE IN YOUR HANDS</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight md:text-7xl">Every choice creates a different life.</h1>
            <p className="mt-7 max-w-lg text-lg leading-8 text-stone-600">Start at the beginning. Make decisions, build relationships, manage money and discover the person you become.</p>
            <div className="mt-10 flex flex-wrap gap-3 text-sm text-stone-600"><span className="rounded-full bg-white px-4 py-2">✦ Your story</span><span className="rounded-full bg-white px-4 py-2">↗ Your decisions</span><span className="rounded-full bg-white px-4 py-2">∞ Your legacy</span></div>
            <div className="welcome-art mt-9"><div className="welcome-art-shade" /><div className="welcome-art-content"><span className="welcome-art-kicker">✨ A WORLD OF POSSIBILITIES</span><h2>Big dreams.<br />Unexpected turns.</h2><p>Build a life that is unmistakably yours.</p><div className="welcome-art-tags"><span>Explore</span><span>Connect</span><span>Thrive</span></div></div><div className="welcome-art-orbit">✦</div></div>
          </section>
          <section className="create-card rounded-3xl border border-line bg-white p-7 shadow-soft md:p-9">
            <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf2eb] text-moss"><User /></div>
            <h2 className="text-2xl font-semibold">🌟 Create your life</h2>
            <p className="mt-2 text-sm text-stone-500">Your journey starts with a name and a place.</p>
            <label className="mt-8 block text-xs font-bold uppercase tracking-wider text-stone-500">Your name</label>
            <input value={name} onChange={event => setName(event.target.value)} maxLength={32} placeholder="Enter a name" className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-moss" />
            <label className="mt-5 block text-xs font-bold uppercase tracking-wider text-stone-500">Birthplace</label>
            <select value={origin} onChange={event => setOrigin(event.target.value)} className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-moss"><option>Ghana</option><option>Nigeria</option><option>Kenya</option><option>United Kingdom</option><option>United States</option><option>Canada</option></select>
            <button onClick={() => { setLife(createLife(name, origin)); setNotice("Your new life has begun. Progress saves automatically on this device."); }} className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-4 font-semibold text-white transition hover:bg-moss">Begin your life <ArrowRight size={18} /></button>
            <p className="mt-4 text-center text-xs text-stone-400">A new story. A thousand possibilities.</p>
            {notice && <p className="mt-4 text-center text-xs text-stone-500">{notice}</p>}
          </section>
        </div>
      </div>
    </main>
  );

  return (
    <main className="life-dashboard min-h-screen px-4 py-8 md:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="text-lg font-black tracking-[.2em]">LIFEVERSE<span className="text-moss">.</span></div>
          <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm text-stone-500"><span className="h-2 w-2 rounded-full bg-moss" /> Living story · {life.year}</div>
        </header>
        <div className="world-scene mb-6 flex items-end rounded-3xl p-6 text-white md:p-8"><div><span className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">✨ YOUR STORY, YOUR WORLD</span><h2 className="mt-3 text-2xl font-bold md:text-3xl">Every year brings a new possibility.</h2><p className="mt-2 max-w-xl text-sm text-white/80">Explore, learn, build relationships and shape the life you want.</p></div></div>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="space-y-6">
            <div className="life-profile rounded-3xl bg-ink p-7 text-white md:p-10">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#b9cbbd]">{stage} · {life.occupation}</p>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                <div><h1 className="text-4xl font-semibold">{life.name}</h1><p className="mt-2 text-sm text-white/55">Age {life.age} · Born {life.birthYear} · {life.education}</p></div>
                <div className="rounded-2xl bg-white/10 px-5 py-3"><div className="text-xs text-white/55">Net cash</div><div className="mt-1 text-xl font-semibold">{money(life.money)}</div></div>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label="Relationships" value={`${life.relationships}/100`} /><Metric label="Reputation" value={`${life.reputation}/100`} /><Metric label="Age" value={`${life.age} years`} /><Metric label="Year" value={String(life.year)} /></div>
            </div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-stone-400">📊 YOUR ATTRIBUTES</p><h2 className="mt-1 text-xl font-semibold">Personal stats</h2></div><span className="text-xs text-stone-400">Updated yearly</span></div>
              <div className="grid gap-5 sm:grid-cols-2">{statLabels.map(({ key, label, icon: Icon }) => <div key={key}><div className="mb-2 flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-stone-600"><Icon size={16} />{label}</span><strong>{life.stats[key]}</strong></div><div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-moss transition-all" style={{ width: `${life.stats[key]}%` }} /></div></div>)}</div>
            </div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="mb-5 flex items-center gap-2"><Sparkles className="text-moss" size={18} /><h2 className="text-xl font-semibold">📖 Your story so far</h2></div>
              <div className="space-y-3">{[...life.history].reverse().slice(0, 8).map((entry, index) => <div key={`${entry}-${index}`} className="flex gap-3 border-b border-line pb-3 last:border-0"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-moss" /><p className="text-sm leading-6 text-stone-600">{entry}</p></div>)}</div>
            </div>
          </section>
          <aside className="space-y-5">
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="flex items-center gap-2"><Wallet size={18} className="text-moss" /><h2 className="font-semibold">🧭 Life dashboard</h2></div>
              <div className="mt-5 space-y-4 text-sm"><InfoRow label="Career" value={life.occupation} /><InfoRow label="Education" value={life.education} /><InfoRow label="Cash" value={money(life.money)} /><InfoRow label="Home" value={life.origin} /></div>
            </div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-400">The next chapter</p>
              <h2 className="mt-2 text-xl font-semibold">🌱 Ready to grow?</h2>
              <p className="mt-2 text-sm leading-6 text-stone-500">Advance one year to see what life brings. Every year can introduce new opportunities and difficult choices.</p>
              <button disabled={!life.isAlive || !!life.pendingEvent} onClick={advanceWithTransition} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 font-semibold text-white transition hover:bg-moss disabled:cursor-not-allowed disabled:opacity-40">{advancing ? <><span className="mini-spinner" /> Living through the year…</> : <>Age up one year <ArrowRight size={17} /></>}</button>
              {!life.isAlive && <p className="mt-3 text-sm text-rose-600">Your life has ended. Your story remains.</p>}
            </div>
            <div className="life-panel rounded-3xl border border-line bg-white p-6 shadow-soft">
              <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-moss"><Cloud size={18} /><span className="text-xs font-bold uppercase tracking-wider">Cloud account</span></div>{userEmail && <button onClick={signOut} title="Sign out" className="text-stone-400 hover:text-ink"><LogOut size={16} /></button>}</div>
              {userEmail ? <><p className="mt-3 break-all text-sm text-stone-600">Signed in as {userEmail}</p><button disabled={busy} onClick={saveCloudLife} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{cloudSaved ? <CheckCircle2 size={16} /> : <Cloud size={16} />} Save to cloud</button><button disabled={busy} onClick={loadCloudLife} className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink disabled:opacity-50">Load latest cloud save</button></> : <><p className="mt-3 text-sm leading-6 text-stone-500">Sign in with an email link to keep a cloud copy of your life.</p><input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-3 text-sm outline-none focus:border-moss" /><button disabled={busy} onClick={sendMagicLink} className="mt-2 w-full rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Please wait…" : "Email me a sign-in link"}</button></>}
              {notice && <p className="mt-3 text-xs leading-5 text-stone-500">{notice}</p>}
              <div className="mt-4 flex items-center gap-2 text-xs text-stone-400">{cloudSaved ? <CheckCircle2 size={14} /> : <Cloud size={14} />} {cloudSaved ? "Cloud copy available" : "Local autosave is active"}</div>
            </div>
            <div className="rounded-3xl bg-[#e9eee7] p-6"><div className="flex items-center gap-2 text-moss"><Sparkles size={18} /><span className="text-xs font-bold uppercase tracking-wider">A living world</span></div><p className="mt-3 text-sm leading-6 text-stone-600">Your decisions affect your wellbeing, relationships and financial future. There is no single correct way to live.</p></div>
            <button onClick={() => { if (window.confirm("Start a completely new life? Your current local life will be replaced.")) { window.localStorage.removeItem(STORAGE_KEY); setLife(null); setCloudSaved(false); setNotice(""); } }} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 text-sm text-stone-500 hover:bg-white"><RotateCcw size={15} /> Start a new life</button>
          </aside>
        </div>
      </div>
      {life.pendingEvent && <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/65 p-3 backdrop-blur-md sm:items-center"><div className="event-card w-full max-w-lg rounded-3xl bg-white p-7 shadow-2xl"><div className="mb-4 inline-flex rounded-2xl bg-gradient-to-br from-violet/10 to-[#ff806d]/20 p-3 text-[#7555d9]"><Sparkles /></div><p className="text-xs font-bold uppercase tracking-wider text-moss">A moment in your life · Age {life.age}</p><h2 className="mt-2 text-2xl font-semibold">{life.pendingEvent.title}</h2><p className="mt-3 leading-7 text-stone-600">{life.pendingEvent.description}</p><div className="mt-7 space-y-3">{life.pendingEvent.choices.map(choice => <button key={choice.id} onClick={() => setLife(current => current ? chooseEvent(current, choice.id) : current)} className="w-full rounded-2xl border border-line p-4 text-left transition hover:border-moss hover:bg-[#f7f9f5]"><span className="block font-semibold">{choice.label}</span><span className="mt-1 block text-sm text-stone-500">{choice.description}</span></button>)}</div></div></div>}
      {advancing && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#211b48]/75 p-6 text-white backdrop-blur-md"><div className="text-center"><div className="loading-orbit mx-auto"><span>🌍</span></div><h2 className="mt-7 text-2xl font-bold">A new year unfolds…</h2><p className="mt-2 text-sm text-white/70">Time is moving. Your next chapter is taking shape.</p><div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/20"><div className="loading-progress h-full rounded-full bg-[#ffc95c]" /></div></div></div>}
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-xs text-white/50">{label}</div><div className="mt-1 font-semibold">{value}</div></div>;
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0"><span className="text-stone-400">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

import { eventForAge } from "./events";
import type { LifeState, StatName } from "./types";

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const statNames: StatName[] = ["health", "happiness", "intelligence", "looks", "discipline"];

export function createLife(name: string, origin = "Ghana"): LifeState {
  const cleanName = name.trim().slice(0, 32) || "Alex";
  const birthYear = new Date().getFullYear();
  return {
    id: crypto.randomUUID(), name: cleanName, origin, age: 0, birthYear, year: birthYear,
    occupation: "Baby", education: "Not started", money: 0,
    stats: { health: 85, happiness: 75, intelligence: 50, looks: 50, discipline: 45 },
    relationships: 65, reputation: 50,
    history: [`You were born in ${origin}. Your story begins.`],
    pendingEvent: null, isAlive: true
  };
}

export function advanceYear(state: LifeState): LifeState {
  if (!state.isAlive || state.pendingEvent) return state;
  const age = state.age + 1;
  const year = state.year + 1;
  const stage = getLifeStage(age);
  const occupation = age < 5 ? "Toddler" : age < 18 ? "Student" : age < 22 ? "University student" :
    state.occupation === "Baby" || state.occupation === "Student" || state.occupation === "Toddler" ? "Unemployed" : state.occupation;
  const next: LifeState = {
    ...state, age, year, occupation,
    education: age === 18 && state.education === "Not started" ? "Secondary education" : state.education,
    stats: {
      health: clamp(state.stats.health - (age > 65 ? 2 : age > 40 ? 1 : 0)),
      happiness: clamp(state.stats.happiness + (age % 3 === 0 ? 1 : 0)),
      intelligence: clamp(state.stats.intelligence + (age < 22 ? 1 : 0)),
      looks: clamp(state.stats.looks - (age > 45 ? 1 : 0)),
      discipline: clamp(state.stats.discipline)
    },
    history: [...state.history, `You turned ${age}. You are now in ${stage.replaceAll("_", " ")}.`],
    pendingEvent: eventForAge(age, age * 17 + state.name.length)
  };
  if (age >= 100 || next.stats.health <= 0) next.isAlive = false;
  return next;
}

export function chooseEvent(state: LifeState, choiceId: string): LifeState {
  const event = state.pendingEvent;
  if (!event) return state;
  const choice = event.choices.find(item => item.id === choiceId);
  if (!choice) return state;
  const stats = { ...state.stats };
  for (const key of statNames) {
    const delta = choice.effects[key];
    if (typeof delta === "number") stats[key] = clamp(stats[key] + delta);
  }
  const money = Math.max(0, state.money + (choice.effects.money ?? 0));
  return {
    ...state, stats, money,
    relationships: clamp(state.relationships + (choice.effects.relationships ?? 0)),
    reputation: clamp(state.reputation + (choice.effects.reputation ?? 0)),
    history: [...state.history, choice.log],
    pendingEvent: null
  };
}

export function getLifeStage(age: number) {
  if (age < 13) return "childhood" as const;
  if (age < 20) return "teenage" as const;
  if (age < 30) return "young_adult" as const;
  if (age < 65) return "adult" as const;
  return "senior" as const;
}

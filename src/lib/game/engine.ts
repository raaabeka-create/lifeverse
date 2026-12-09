import { eventForAge } from "./events";
import type { AgeGroupId, BirthProfile, LifeState, StatName } from "./types";

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const statNames: StatName[] = ["health", "happiness", "intelligence", "looks", "discipline"];

export const AGE_GROUPS: { id: AgeGroupId; emoji: string; label: string; range: string; description: string; startingAge: number }[] = [
  { id: "early_childhood", emoji: "🍼", label: "Early Childhood", range: "0–4 years", description: "Family, early development and childhood experiences.", startingAge: 0 },
  { id: "childhood", emoji: "🎒", label: "Childhood", range: "5–12 years", description: "School, friendships, hobbies and family.", startingAge: 5 },
  { id: "teenage", emoji: "🎧", label: "Teenage Years", range: "13–17 years", description: "Education, identity, relationships and first income.", startingAge: 13 },
  { id: "young_adult", emoji: "🎓", label: "Young Adult", range: "18–29 years", description: "University, career, independence, dating and business.", startingAge: 18 },
  { id: "adulthood", emoji: "💼", label: "Adulthood", range: "30–44 years", description: "Career growth, marriage, children, property and finances.", startingAge: 30 },
  { id: "middle_age", emoji: "🏡", label: "Middle Age", range: "45–64 years", description: "Leadership, family responsibilities, investments and life changes.", startingAge: 45 },
  { id: "senior_years", emoji: "🌅", label: "Senior Years", range: "65+ years", description: "Retirement, legacy, health and family.", startingAge: 65 }
];

export function createBirthProfile(rolls: number[]): BirthProfile {
  if (rolls.length !== 5 || rolls.some(value => !Number.isInteger(value) || value < 1 || value > 6)) {
    throw new Error("A birth profile requires exactly five valid six-sided dice rolls.");
  }
  const [familyRoll, moneyRoll, siblingRoll, caregiverRoll, healthRoll] = rolls;
  const familyStructure = ["", "Orphaned; raised by relatives or a guardian", "Raised by a single parent", "Raised by extended family", "Raised by a foster family", "Raised by both parents", "Raised by both parents"][familyRoll];
  const financialBackground = moneyRoll <= 2 ? "Poor" : moneyRoll === 3 ? "Working-class" : moneyRoll <= 5 ? "Middle-class" : "Wealthy";
  const siblings = ["", "No siblings", "One sibling", "Two siblings", "Three siblings", "Four siblings", "Five or more siblings"][siblingRoll];
  const caregiverPersonality = ["", "Loving and affectionate", "Strict", "Strict but fair", "Busy but caring", "Distant", "Neglectful"][caregiverRoll];
  const birthHealth = healthRoll <= 2 ? "Delicate; needs extra care" : healthRoll <= 5 ? "Healthy" : "Robust";
  return { diceRolls: rolls as [number, number, number, number, number], familyStructure, financialBackground, siblings, caregiverPersonality, birthHealth };
}

export function getAgeGroupForAge(age: number): AgeGroupId {
  if (age < 5) return "early_childhood";
  if (age < 13) return "childhood";
  if (age < 18) return "teenage";
  if (age < 30) return "young_adult";
  if (age < 45) return "adulthood";
  if (age < 65) return "middle_age";
  return "senior_years";
}

export function createLife(name: string, origin = "Ghana", ageGroup: AgeGroupId = "early_childhood", birthProfile: BirthProfile | null = null): LifeState {
  const cleanName = name.trim().slice(0, 32) || "Alex";
  const birthYear = new Date().getFullYear();
  const startingAge = AGE_GROUPS.find(group => group.id === ageGroup)?.startingAge ?? 0;
  const health = birthProfile?.birthHealth.startsWith("Delicate") ? 76 : birthProfile?.birthHealth === "Robust" ? 90 : 85;
  const caregiver = birthProfile?.caregiverPersonality ?? "";
  const relationships = caregiver.startsWith("Loving") ? 78 : caregiver === "Neglectful" ? 42 : caregiver === "Distant" ? 50 : caregiver.startsWith("Busy") ? 62 : caregiver === "Strict" ? 60 : caregiver.startsWith("Strict but fair") ? 68 : 65;
  const happiness = caregiver.startsWith("Loving") ? 82 : caregiver === "Neglectful" ? 58 : caregiver === "Distant" ? 62 : 75;
  const history = ["You were born in " + origin + ". Your story begins at age " + startingAge + "."];
  if (birthProfile) {
    history.push("Your birth roll: " + birthProfile.familyStructure.toLowerCase() + ". Your family is " + birthProfile.financialBackground.toLowerCase() + ".");
    history.push("You have " + birthProfile.siblings.toLowerCase() + ". Your caregiver is " + birthProfile.caregiverPersonality.toLowerCase() + ".");
    history.push("Your birth health was recorded as: " + birthProfile.birthHealth.toLowerCase() + ".");
  }
  const education = startingAge >= 18 ? "Not started" : startingAge >= 13 ? "Secondary school" : startingAge >= 5 ? "Primary school" : "Not started";
  const occupation = startingAge < 5 ? "Baby" : startingAge < 18 ? "Student" : "Unemployed";
  return {
    id: crypto.randomUUID(), name: cleanName, origin, age: startingAge, ageGroup, birthProfile,
    birthYear: birthYear - startingAge, year: birthYear, occupation, education, money: 0,
    stats: { health, happiness, intelligence: 50, looks: 50, discipline: 45 },
    relationships, reputation: 50, history,
    pendingEvent: startingAge === 0 ? null : eventForAge(startingAge, startingAge * 17 + cleanName.length),
    isAlive: true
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
    ...state, age, ageGroup: getAgeGroupForAge(age), year, occupation,
    education: age === 5 ? "Primary school" : age === 13 ? "Secondary school" : state.education,
    stats: {
      health: clamp(state.stats.health - (age > 65 ? 2 : age > 40 ? 1 : 0)),
      happiness: clamp(state.stats.happiness + (age % 3 === 0 ? 1 : 0)),
      intelligence: clamp(state.stats.intelligence + (age < 22 ? 1 : 0)),
      looks: clamp(state.stats.looks - (age > 45 ? 1 : 0)),
      discipline: clamp(state.stats.discipline)
    },
    history: [...state.history, "You turned " + age + ". You are now in " + stage.replaceAll("_", " ") + "."],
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
    history: [...state.history, choice.log], pendingEvent: null
  };
}

export function getLifeStage(age: number) {
  if (age < 5) return "early_childhood" as const;
  if (age < 13) return "childhood" as const;
  if (age < 18) return "teenage" as const;
  if (age < 30) return "young_adult" as const;
  if (age < 45) return "adult" as const;
  if (age < 65) return "middle_age" as const;
  return "senior" as const;
}

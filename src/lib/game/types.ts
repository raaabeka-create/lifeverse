export type StatName = "health" | "happiness" | "intelligence" | "looks" | "discipline";
export type Stats = Record<StatName, number>;
export type LifeStage = "childhood" | "teenage" | "young_adult" | "adult" | "senior";
export type AgeGroupId = "early_childhood" | "childhood" | "teenage" | "young_adult" | "adulthood" | "middle_age" | "senior_years";

export type BirthProfile = {
  diceRolls: [number, number, number, number, number];
  familyStructure: string;
  financialBackground: string;
  siblings: string;
  caregiverPersonality: string;
  birthHealth: string;
};

export type EventChoice = {
  id: string;
  label: string;
  description: string;
  effects: Partial<Stats> & { money?: number; relationships?: number; reputation?: number };
  log: string;
};
export type LifeEvent = { id: string; title: string; description: string; choices: EventChoice[] };
export type LifeState = {
  id: string;
  name: string;
  origin: string;
  age: number;
  ageGroup: AgeGroupId;
  birthProfile: BirthProfile | null;
  birthYear: number;
  year: number;
  occupation: string;
  education: string;
  money: number;
  stats: Stats;
  relationships: number;
  reputation: number;
  history: string[];
  pendingEvent: LifeEvent | null;
  isAlive: boolean;
};

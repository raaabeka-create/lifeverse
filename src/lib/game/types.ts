export type StatName = "health" | "happiness" | "intelligence" | "looks" | "discipline";
export type Stats = Record<StatName, number>;
export type LifeStage = "childhood" | "teenage" | "young_adult" | "adult" | "senior";
export type AgeGroupId = "early_childhood" | "childhood" | "teenage" | "young_adult" | "adulthood" | "middle_age" | "senior_years";
export type ActionCategory = "wellbeing" | "education" | "career" | "finance" | "relationships" | "community" | "risk";
export type Needs = { energy:number; stress:number; hunger:number; hygiene:number; social:number; purpose:number };
export type Skills = { academics:number; communication:number; creativity:number; business:number; fitness:number; technical:number; empathy:number };
export type Economy = { savings:number; debt:number; monthlyIncome:number; monthlyExpenses:number; creditScore:number };
export type FamilySystem = { partner:string|null; children:number; dependents:number; familyBond:number; romanticBond:number };
export type Asset = { id:string; name:string; value:number; annualUpkeep:number; appreciation:number };
export type Condition = { id:string; name:string; severity:number; annualHealthImpact:number };
export type ActiveEffect = { id:string; label:string; yearsRemaining:number; effects:Partial<Stats>&Partial<Needs> };
export type BirthProfile = { diceRolls:[number,number,number,number,number]; familyStructure:string; financialBackground:string; siblings:string; caregiverPersonality:string; birthHealth:string };
export type EventChoice = { id:string; label:string; description:string; effects:Partial<Stats>&{money?:number;relationships?:number;reputation?:number}; log:string };
export type LifeEvent = { id:string; title:string; description:string; choices:EventChoice[] };
export type LifeAction = {
 id:string; label:string; emoji:string; category:ActionCategory; description:string; ageMin:number; ageMax:number;
 actionPointCost:number; cashCost:number;
 effects:Partial<Stats>&Partial<Needs>&Partial<Skills>&{money?:number;debt?:number;relationships?:number;reputation?:number;romanticBond?:number};
 successText:string; failureText:string; risk:number; riskText:string;
};
export type LifeState = {
 id:string; name:string; origin:string; age:number; ageGroup:AgeGroupId; birthProfile:BirthProfile|null;
 birthYear:number; year:number; occupation:string; education:string; money:number;
 stats:Stats; relationships:number; reputation:number; history:string[]; pendingEvent:LifeEvent|null; isAlive:boolean;
 needs:Needs; skills:Skills; economy:Economy; family:FamilySystem; assets:Asset[]; conditions:Condition[];
 traits:string[]; weaknesses:string[]; actionPoints:number; actionsTaken:number; rngSeed:number;
 activeEffects:ActiveEffect[]; achievements:string[]; lastAction:string|null;
};
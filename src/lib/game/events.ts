import type { LifeEvent } from "./types";

export const LIFE_EVENTS: LifeEvent[] = [
  { id: "school-friend", title: "A new friendship", description: "Someone in your class seems interested in getting to know you. They invite you to spend the afternoon together.", choices: [
    { id: "accept", label: "Spend time together", description: "Build a new connection.", effects: { happiness: 7, relationships: 5 }, log: "You spent the afternoon with a new friend." },
    { id: "study", label: "Stay home and study", description: "Invest in your education.", effects: { intelligence: 5, discipline: 3, happiness: -2 }, log: "You chose to study instead of going out." }
  ]},
  { id: "part-time", title: "A part-time opportunity", description: "A local shop is looking for someone to help after school. The hours are manageable, but it will take up some of your free time.", choices: [
    { id: "work", label: "Take the job", description: "Earn a little money and experience.", effects: { discipline: 3, happiness: -1, money: 450 }, log: "You took a part-time job and earned GH₵450." },
    { id: "decline", label: "Decline politely", description: "Keep your schedule open.", effects: { happiness: 2 }, log: "You declined the part-time job." }
  ]},
  { id: "fitness", title: "A chance to get active", description: "A community sports group is welcoming new members. Joining could improve your health, but it will require consistency.", choices: [
    { id: "join", label: "Join the group", description: "Make time for regular exercise.", effects: { health: 6, happiness: 3, discipline: 2 }, log: "You joined a local sports group." },
    { id: "skip", label: "Not right now", description: "Focus on other priorities.", effects: { happiness: 1 }, log: "You decided not to join the sports group." }
  ]},
  { id: "family", title: "A family responsibility", description: "Your family needs help with an important task. You can step in, but it means sacrificing some personal time.", choices: [
    { id: "help", label: "Make time to help", description: "Strengthen family bonds.", effects: { relationships: 8, happiness: 2, discipline: 2 }, log: "You made time for your family." },
    { id: "decline", label: "Focus on your own plans", description: "Protect your personal time.", effects: { happiness: 1, relationships: -4 }, log: "You prioritised your own plans." }
  ]},
  { id: "investment", title: "A financial decision", description: "A trusted contact introduces you to a small business opportunity. It has potential, but there is no guaranteed return.", choices: [
    { id: "invest", label: "Invest GH₵300", description: "Take a measured risk.", effects: { money: -300, reputation: 2, discipline: 2 }, log: "You invested GH₵300 in a small venture." },
    { id: "save", label: "Keep your money", description: "Choose financial stability.", effects: { discipline: 3 }, log: "You decided to keep your savings." }
  ]}
];

export function eventForAge(age: number, seed: number): LifeEvent {
  const eligible = LIFE_EVENTS.filter(event => {
    if (event.id === "part-time") return age >= 15;
    if (event.id === "investment") return age >= 21;
    return true;
  });
  return eligible[Math.abs(seed) % eligible.length];
}

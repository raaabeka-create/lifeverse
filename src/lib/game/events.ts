import type { LifeEvent } from "./types";

export const LIFE_EVENTS: LifeEvent[] = [
  {
    id: "early-childhood", title: "🌈 A little world opens up", description: "You are discovering the world around you. Your family is choosing how to spend a special day with you.",
    choices: [
      { id: "park", label: "🛝 Spend the day at the park", description: "Play, explore and enjoy the sunshine.", effects: { happiness: 8, health: 3 }, log: "You spent a joyful day playing at the park." },
      { id: "books", label: "📚 Discover picture books", description: "Build curiosity and early learning.", effects: { intelligence: 6, happiness: 3 }, log: "Your family introduced you to picture books." },
      { id: "family", label: "🏡 Have a family day", description: "Grow close to the people around you.", effects: { relationships: 7, happiness: 4 }, log: "You enjoyed a memorable family day." },
      { id: "music", label: "🎵 Try music and dancing", description: "Explore rhythm and creativity.", effects: { happiness: 6, looks: 1 }, log: "You discovered how much you enjoy music and dancing." }
    ]
  },
  {
    id: "school-life", title: "🎒 A new school year", description: "School brings new faces, new interests and a few decisions about how you spend your time.",
    choices: [
      { id: "top-student", label: "🏆 Aim for the top of the class", description: "Work hard and strengthen your academic skills.", effects: { intelligence: 8, discipline: 5, happiness: -2 }, log: "You worked hard and earned strong grades." },
      { id: "sports-team", label: "⚽ Join a sports team", description: "Build fitness, teamwork and friendships.", effects: { health: 7, relationships: 4, happiness: 4 }, log: "You joined a school sports team." },
      { id: "creative-club", label: "🎨 Join an arts club", description: "Develop creativity and meet like-minded people.", effects: { happiness: 6, intelligence: 3, relationships: 3 }, log: "You explored your creative side in an arts club." },
      { id: "make-friends", label: "🤝 Focus on making friends", description: "Build a wider social circle.", effects: { relationships: 8, happiness: 5, reputation: 2 }, log: "You made new friends and became more outgoing." },
      { id: "help-school", label: "💚 Volunteer at school", description: "Help others and build a positive reputation.", effects: { reputation: 7, relationships: 4, discipline: 3 }, log: "You volunteered and earned the respect of your school community." }
    ]
  },
  {
    id: "teen-direction", title: "🧭 What kind of teenager will you be?", description: "Your interests are taking shape. There are several ways to spend your time and build your future.",
    choices: [
      { id: "exam-focus", label: "📖 Prepare seriously for exams", description: "Prioritise grades and future opportunities.", effects: { intelligence: 9, discipline: 6, happiness: -3 }, log: "You committed to a serious exam preparation routine." },
      { id: "learn-skill", label: "💻 Learn a digital skill", description: "Start building practical skills early.", effects: { intelligence: 6, discipline: 5, reputation: 2 }, log: "You began learning a useful digital skill." },
      { id: "sports", label: "🏀 Pursue sports", description: "Train consistently and compete.", effects: { health: 8, happiness: 5, reputation: 2 }, log: "You dedicated more time to sports." },
      { id: "social", label: "🎉 Enjoy an active social life", description: "Make memories and deepen friendships.", effects: { happiness: 8, relationships: 7, discipline: -2 }, log: "You became more socially active and made lasting memories." },
      { id: "small-business", label: "🧁 Start a tiny side hustle", description: "Try selling a product or service.", effects: { money: 250, discipline: 5, reputation: 3, happiness: 2 }, log: "You started a small teenage side hustle and earned GH₵250." }
    ]
  },
  {
    id: "first-income", title: "💼 Your first chance to earn", description: "A local business has opportunities for young people. You can earn, learn or focus on other priorities.",
    choices: [
      { id: "retail", label: "🛍️ Take a shop assistant role", description: "Earn money and learn customer service.", effects: { money: 650, discipline: 5, reputation: 2 }, log: "You worked part-time as a shop assistant and earned GH₵650." },
      { id: "tutor", label: "✏️ Tutor younger students", description: "Earn while reinforcing what you know.", effects: { money: 500, intelligence: 4, reputation: 4 }, log: "You tutored younger students and earned GH₵500." },
      { id: "apprentice", label: "🧰 Start an apprenticeship", description: "Learn a trade from an experienced professional.", effects: { intelligence: 5, discipline: 7, relationships: 2 }, log: "You began an apprenticeship and gained practical experience." },
      { id: "rest", label: "🌴 Keep your free time", description: "Protect your studies and personal wellbeing.", effects: { happiness: 5, health: 2 }, log: "You chose to focus on school and personal time." }
    ]
  },
  {
    id: "after-school", title: "🎓 A big decision after school", description: "You are approaching adulthood. Your next step could shape your education, career and finances.",
    choices: [
      { id: "university", label: "🏛️ Apply to university", description: "Pursue a degree and wider career options.", effects: { intelligence: 8, money: -700, discipline: 5 }, log: "You applied to university and invested in higher education." },
      { id: "technical", label: "🔧 Choose technical or vocational training", description: "Build hands-on, employable skills.", effects: { intelligence: 6, discipline: 7, money: -300 }, log: "You enrolled in technical or vocational training." },
      { id: "business", label: "🚀 Start a small business", description: "Take an entrepreneurial route.", effects: { money: -250, discipline: 6, reputation: 5 }, log: "You launched a small business venture." },
      { id: "work", label: "👔 Find full-time work", description: "Start earning and gaining experience.", effects: { money: 900, discipline: 4, reputation: 3 }, log: "You entered the workforce and earned your first full-time income." },
      { id: "gap-year", label: "✈️ Take a structured gap year", description: "Volunteer, explore and decide what comes next.", effects: { happiness: 7, relationships: 3, intelligence: 2 }, log: "You took a gap year to explore your interests and plan your next step." }
    ]
  },
  {
    id: "young-adult", title: "🌍 Your twenties, your direction", description: "New opportunities are appearing. You can invest in your career, relationships, health or independence.",
    choices: [
      { id: "promotion", label: "📈 Push for career growth", description: "Take on responsibility and pursue advancement.", effects: { money: 1200, discipline: 6, reputation: 5, happiness: -2 }, log: "You pursued career growth and increased your earnings by GH₵1,200." },
      { id: "travel", label: "🧳 Travel and explore", description: "Experience new places and perspectives.", effects: { money: -500, happiness: 9, intelligence: 3, relationships: 2 }, log: "You travelled and broadened your perspective." },
      { id: "relationship", label: "❤️ Invest in a relationship", description: "Make time for someone important.", effects: { relationships: 9, happiness: 6 }, log: "You invested time and care in an important relationship." },
      { id: "fitness", label: "🏋️ Commit to your health", description: "Build a sustainable fitness routine.", effects: { health: 8, discipline: 5, happiness: 3 }, log: "You committed to a healthier lifestyle." },
      { id: "invest", label: "💰 Start saving and investing", description: "Build financial habits for the future.", effects: { money: -400, discipline: 8, reputation: 2 }, log: "You started a savings and investment plan with GH₵400." }
    ]
  },
  {
    id: "adult-responsibility", title: "🏡 A new chapter of responsibility", description: "Your choices now affect more than just you. Think about stability, family, purpose and long-term plans.",
    choices: [
      { id: "home", label: "🏠 Save towards a home", description: "Prioritise long-term security.", effects: { money: -1000, discipline: 7, happiness: 3 }, log: "You put GH₵1,000 towards a future home." },
      { id: "family", label: "👨‍👩‍👧 Spend more time with family", description: "Strengthen your support network.", effects: { relationships: 10, happiness: 6 }, log: "You made family a bigger priority." },
      { id: "entrepreneur", label: "📦 Expand a business idea", description: "Take a calculated risk on growth.", effects: { money: -600, reputation: 7, discipline: 6 }, log: "You invested GH₵600 in expanding a business idea." },
      { id: "mentor", label: "🌟 Mentor someone younger", description: "Share your experience and give back.", effects: { reputation: 8, relationships: 5, happiness: 4 }, log: "You mentored someone and made a positive impact." },
      { id: "career-change", label: "🔄 Retrain for a new career", description: "Invest in a fresh professional direction.", effects: { money: -450, intelligence: 6, discipline: 7 }, log: "You invested in training for a new career path." }
    ]
  },
  {
    id: "midlife", title: "🌅 A moment to reassess", description: "You have experience behind you and many possibilities ahead. What deserves more of your attention?",
    choices: [
      { id: "wellness", label: "🧘 Put wellbeing first", description: "Slow down and build healthier routines.", effects: { health: 9, happiness: 6, discipline: 3 }, log: "You made wellbeing a priority." },
      { id: "legacy", label: "🏆 Build a lasting legacy", description: "Support a cause or community project.", effects: { reputation: 10, relationships: 5, money: -300 }, log: "You supported a community project with GH₵300." },
      { id: "business-growth", label: "📊 Grow your assets", description: "Review your finances and pursue growth carefully.", effects: { money: 900, discipline: 5, happiness: 2 }, log: "You reviewed your finances and improved your position by GH₵900." },
      { id: "reconnect", label: "📞 Reconnect with old friends", description: "Revive relationships that matter.", effects: { relationships: 9, happiness: 6 }, log: "You reconnected with old friends." },
      { id: "new-hobby", label: "🎸 Discover a new hobby", description: "Make room for curiosity and enjoyment.", effects: { happiness: 8, intelligence: 2, health: 2 }, log: "You discovered a new hobby that brought fresh energy." }
    ]
  },
  {
    id: "senior-years", title: "🌻 Make the most of this chapter", description: "Your priorities may be changing. You can share wisdom, nurture connections or enjoy new experiences.",
    choices: [
      { id: "grandparent", label: "👨‍👩‍👧‍👦 Be present for loved ones", description: "Create memories with the people closest to you.", effects: { relationships: 10, happiness: 7 }, log: "You spent meaningful time with loved ones." },
      { id: "volunteer", label: "🤲 Volunteer in your community", description: "Give your time and experience to others.", effects: { reputation: 9, happiness: 5, relationships: 4 }, log: "You volunteered and supported your community." },
      { id: "teach", label: "📚 Pass on your knowledge", description: "Teach a skill or share life lessons.", effects: { reputation: 7, intelligence: 3, relationships: 5 }, log: "You shared your knowledge with the next generation." },
      { id: "garden", label: "🌺 Enjoy a peaceful hobby", description: "Find joy in a slower pace.", effects: { health: 4, happiness: 8 }, log: "You found happiness in a peaceful new hobby." },
      { id: "adventure", label: "🚂 Take one more adventure", description: "Explore somewhere you have always wanted to visit.", effects: { money: -350, happiness: 9, health: 2 }, log: "You took a memorable trip and spent GH₵350." }
    ]
  }
];

const EARLY_CHILDHOOD_EVENTS: Record<number, LifeEvent[]> = {
  1: [
    { id: "first-word", title: "🗣️ Your first word", description: "After months of babbling, you say a word that sounds like “mama” or “dada”. Your family reacts with excitement.", choices: [
      { id: "mama", label: "👩 Say “mama” again", description: "You reach for your mother or maternal caregiver.", effects: { happiness: 4, relationships: 4 }, log: "Your first clear word sounded like “mama”, creating a treasured family memory." },
      { id: "dada", label: "👨 Say “dada” again", description: "You reach for your father or paternal caregiver.", effects: { happiness: 4, relationships: 4 }, log: "Your first clear word sounded like “dada”, and your family celebrated." },
      { id: "babble", label: "😄 Keep babbling", description: "You are not ready to repeat it on command.", effects: { happiness: 3 }, log: "You kept babbling happily while everyone tried to get you to repeat your first word." }
    ] },
    { id: "first-steps", title: "👣 Your first wobbly steps", description: "You pull yourself up beside the sofa. A few uncertain steps are suddenly possible.", choices: [
      { id: "try-walk", label: "🚶 Try walking towards your caregiver", description: "You take a few wobbly steps.", effects: { health: 2, happiness: 4 }, log: "You took some of your first wobbly steps with your family cheering you on." },
      { id: "crawl", label: "🐾 Crawl instead", description: "The floor is still the safer option.", effects: { happiness: 2 }, log: "You decided crawling was still the quickest way to get around." }
    ] }
  ],
  2: [
    { id: "terrible-twos", title: "😤 The little word is “NO!”", description: "You want to do everything yourself. Your caregiver asks you to put away a toy, and you have strong feelings about it.", choices: [
      { id: "tantrum", label: "😭 Throw a tantrum", description: "You cry and protest loudly.", effects: { happiness: -2 }, log: "You had a toddler tantrum when asked to put your toys away." },
      { id: "try", label: "🧸 Try putting one toy away", description: "You cooperate for a moment.", effects: { discipline: 2, relationships: 2 }, log: "You tried putting a toy away with a little help." },
      { id: "distract", label: "🏃 Run off to something else", description: "Something more interesting catches your eye.", effects: { happiness: 2 }, log: "You quickly found something else to explore." }
    ] },
    { id: "potty-training", title: "🚽 Potty-training practice", description: "Your caregiver is helping you learn to use the potty. Accidents are part of learning.", choices: [
      { id: "potty-try", label: "🌟 Give it a try", description: "You sit on the potty with encouragement.", effects: { discipline: 2, happiness: 2 }, log: "You made progress with potty training after a patient practice session." },
      { id: "accident", label: "😬 Have an accident", description: "You are still learning to recognise the signs.", effects: { happiness: -1 }, log: "You had a potty-training accident. Your caregiver helped you clean up." }
    ] }
  ],
  3: [
    { id: "imaginary-friend", title: "🧚 Someone only you can see", description: "You have started talking to an imaginary friend during playtime. Your family wonders who you are chatting with.", choices: [
      { id: "make-believe", label: "🎭 Invite your imaginary friend to play", description: "Your imagination takes over.", effects: { happiness: 4, intelligence: 2 }, log: "You spent the afternoon playing with an imaginary friend." },
      { id: "tell-family", label: "🗨️ Tell your family about them", description: "You excitedly explain your new friend.", effects: { relationships: 3, happiness: 2 }, log: "You told your family stories about your imaginary friend." }
    ] },
    { id: "scary-dog", title: "🐕 A big dog barks", description: "A dog barks nearby while you are out with your caregiver. It startles you.", choices: [
      { id: "hold-close", label: "🤗 Cling to your caregiver", description: "You feel safer close to someone you trust.", effects: { relationships: 3 }, log: "You held tightly to your caregiver when a dog startled you." },
      { id: "watch-dog", label: "👀 Watch from a safe distance", description: "You stay close but let your curiosity win.", effects: { happiness: 2, intelligence: 1 }, log: "You watched the dog from a safe distance and slowly became curious." }
    ] }
  ],
  4: [
    { id: "preschool", title: "🎒 Your first day at preschool", description: "You arrive somewhere new with colourful books, toys and other children. Your caregiver is getting ready to leave.", choices: [
      { id: "wave", label: "👋 Wave goodbye and explore", description: "You are curious about the room.", effects: { happiness: 3, intelligence: 2, discipline: 1 }, log: "You explored preschool and began getting comfortable away from home." },
      { id: "cling", label: "🥺 Hold on to your caregiver", description: "You need a little more reassurance.", effects: { relationships: 2 }, log: "You found it difficult to say goodbye, so your caregiver stayed to comfort you." },
      { id: "quiet", label: "📚 Sit quietly with a book", description: "You observe the room before joining in.", effects: { intelligence: 2, happiness: 1 }, log: "You spent your first preschool morning quietly exploring picture books." }
    ] },
    { id: "first-friend", title: "🧩 A new friend at playtime", description: "Another child reaches for the blocks you are playing with. You have a chance to connect.", choices: [
      { id: "share", label: "🤝 Share the blocks", description: "You build something together.", effects: { relationships: 4, happiness: 3 }, log: "You shared your toys and made an early childhood friend." },
      { id: "keep", label: "🧸 Keep playing alone", description: "You prefer your own game today.", effects: { happiness: 1 }, log: "You chose to play by yourself for a while." }
    ] }
  ]
};

export function eventForAge(age: number, seed: number): LifeEvent {
  if (age >= 1 && age <= 4) {
    const earlyPool = EARLY_CHILDHOOD_EVENTS[age] ?? [];
    return earlyPool[Math.abs(seed) % earlyPool.length];
  }
  const pool = age < 5 ? LIFE_EVENTS.filter(event => event.id === "early-childhood")
    : age < 13 ? LIFE_EVENTS.filter(event => event.id === "school-life")
    : age < 15 ? LIFE_EVENTS.filter(event => event.id === "teen-direction" || event.id === "school-life")
    : age < 18 ? LIFE_EVENTS.filter(event => event.id === "teen-direction" || event.id === "first-income")
    : age < 22 ? LIFE_EVENTS.filter(event => event.id === "after-school" || event.id === "young-adult")
    : age < 30 ? LIFE_EVENTS.filter(event => event.id === "young-adult")
    : age < 45 ? LIFE_EVENTS.filter(event => event.id === "adult-responsibility" || event.id === "young-adult")
    : age < 65 ? LIFE_EVENTS.filter(event => event.id === "midlife" || event.id === "adult-responsibility")
    : LIFE_EVENTS.filter(event => event.id === "senior-years" || event.id === "midlife");
  return pool[Math.abs(seed) % pool.length];
}

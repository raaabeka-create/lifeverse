import { eventForAge } from "./events";
import type { ActionCategory, AgeGroupId, BirthProfile, LifeAction, LifeState, Needs, Skills, StatName } from "./types";

const clamp=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n));
const round=(n:number)=>Math.round(n*100)/100;
const statNames:StatName[]=["health","happiness","intelligence","looks","discipline"];
const skillDefaults:Skills={academics:0,communication:0,creativity:0,business:0,fitness:0,technical:0,empathy:0};
const needDefaults:Needs={energy:80,stress:10,hunger:15,hygiene:85,social:55,purpose:45};

export const AGE_GROUPS=[
 {id:"early_childhood" as const,emoji:"🍼",label:"Early Childhood",range:"0–4 years",description:"Family, early development and childhood experiences.",startingAge:0},
 {id:"childhood" as const,emoji:"🎒",label:"Childhood",range:"5–12 years",description:"School, friendships, hobbies and family.",startingAge:5},
 {id:"teenage" as const,emoji:"🎧",label:"Teenage Years",range:"13–17 years",description:"Education, identity, relationships and first income.",startingAge:13},
 {id:"young_adult" as const,emoji:"🎓",label:"Young Adult",range:"18–29 years",description:"University, career, independence, dating and business.",startingAge:18},
 {id:"adulthood" as const,emoji:"💼",label:"Adulthood",range:"30–44 years",description:"Career growth, marriage, children, property and finances.",startingAge:30},
 {id:"middle_age" as const,emoji:"🏡",label:"Middle Age",range:"45–64 years",description:"Leadership, family responsibilities, investments and life changes.",startingAge:45},
 {id:"senior_years" as const,emoji:"🌅",label:"Senior Years",range:"65+ years",description:"Retirement, legacy, health and family.",startingAge:65}
];
export function createBirthProfile(rolls:number[]):BirthProfile{
 if(rolls.length!==5||rolls.some(v=>!Number.isInteger(v)||v<1||v>6))throw new Error("A birth profile requires exactly five valid six-sided dice rolls.");
 const [f,m,s,c,h]=rolls;
 return {diceRolls:rolls as [number,number,number,number,number],familyStructure:["","Orphaned; raised by relatives or a guardian","Raised by a single parent","Raised by extended family","Raised by a foster family","Raised by both parents","Raised by both parents"][f],financialBackground:m<=2?"Poor":m===3?"Working-class":m<=5?"Middle-class":"Wealthy",siblings:["","No siblings","One sibling","Two siblings","Three siblings","Four siblings","Five or more siblings"][s],caregiverPersonality:["","Loving and affectionate","Strict","Strict but fair","Busy but caring","Distant","Neglectful"][c],birthHealth:h<=2?"Delicate; needs extra care":h<=5?"Healthy":"Robust"};
}
export function getAgeGroupForAge(age:number):AgeGroupId{return age<5?"early_childhood":age<13?"childhood":age<18?"teenage":age<30?"young_adult":age<45?"adulthood":age<65?"middle_age":"senior_years";}
function seed(name:string,age:number,year:number){return Array.from(name).reduce((a,c)=>((a*31)+c.charCodeAt(0))>>>0,(age*7919+year*104729)>>>0)||1;}
function random(s:number){let x=s>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return {value:(x>>>0)/4294967296,seed:x>>>0};}

export function createLife(name:string,origin="Ghana",ageGroup:AgeGroupId="early_childhood",birthProfile:BirthProfile|null=null):LifeState{
 const clean=name.trim().slice(0,32)||"Alex",year=new Date().getFullYear(),age=AGE_GROUPS.find(g=>g.id===ageGroup)?.startingAge??0;
 const health=birthProfile?.birthHealth.startsWith("Delicate")?76:birthProfile?.birthHealth==="Robust"?90:85;
 const caregiver=birthProfile?.caregiverPersonality??"";
 const relationships=caregiver.startsWith("Loving")?78:caregiver==="Neglectful"?42:caregiver==="Distant"?50:caregiver.startsWith("Busy")?62:caregiver==="Strict"?60:caregiver.startsWith("Strict but fair")?68:65;
 const money=birthProfile?.financialBackground==="Wealthy"?1200:birthProfile?.financialBackground==="Middle-class"?450:birthProfile?.financialBackground==="Working-class"?120:0;
 const history=["You were born in "+origin+". Your story begins at age "+age+"."];
 if(birthProfile)history.push("Birth circumstances: "+birthProfile.familyStructure+"; "+birthProfile.financialBackground+" household; "+birthProfile.siblings+"; caregiver: "+birthProfile.caregiverPersonality+"; "+birthProfile.birthHealth+".");
 const life:LifeState={id:crypto.randomUUID(),name:clean,origin,age,ageGroup,birthProfile,birthYear:year-age,year,occupation:age<5?"Baby":age<18?"Student":"Unemployed",education:age>=18?"Not started":age>=13?"Secondary school":age>=5?"Primary school":"Not started",money,stats:{health,happiness:caregiver.startsWith("Loving")?82:caregiver==="Neglectful"?58:caregiver==="Distant"?62:75,intelligence:50,looks:50,discipline:45},relationships,reputation:50,history,pendingEvent:age===0?null:eventForAge(age,age*17+clean.length),isAlive:true,needs:{...needDefaults},skills:{...skillDefaults},economy:{savings:0,debt:0,monthlyIncome:0,monthlyExpenses:0,creditScore:600},family:{partner:null,children:0,dependents:0,familyBond:relationships,romanticBond:0},assets:[],conditions:[],traits:caregiver.startsWith("Loving")?["Secure attachment"]:birthProfile?.financialBackground==="Wealthy"?["Financial privilege"]:[],weaknesses:caregiver==="Neglectful"||caregiver==="Distant"?["Trust difficulties"]:health<80?["Fragile early health"]:[],actionPoints:3,actionsTaken:0,rngSeed:seed(clean,age,year),activeEffects:[],achievements:[],lastAction:null};
 return life;
}
const makeAction=(id:string,label:string,emoji:string,category:ActionCategory,description:string,ageMin:number,ageMax:number,cashCost:number,effects:LifeAction["effects"],successText:string,failureText:string,risk=.08,riskText="An unexpected setback costs time and energy."):LifeAction=>({id,label,emoji,category,description,ageMin,ageMax,actionPointCost:1,cashCost,effects,successText,failureText,risk,riskText});
export const LIFE_ACTIONS:LifeAction[]=[
 makeAction("play","Play and explore","🧸","wellbeing","Play, explore and build early development.",0,4,0,{happiness:5,creativity:2,energy:-8,purpose:2},"Playtime built curiosity and confidence.","Playtime was interrupted and frustration increased.",.02),
 makeAction("bond","Bond with caregiver","🫂","relationships","Seek comfort and strengthen attachment.",0,4,0,{relationships:4,empathy:1,social:5,happiness:2},"A warm moment strengthened your bond.","Your caregiver was unavailable.",.08),
 makeAction("rest","Rest and recover","😴","wellbeing","Recover energy and reduce stress.",0,120,0,{health:1,energy:24,stress:-12,happiness:1},"You rested and recovered.","Rest was disrupted.",.02),
 makeAction("meal","Eat a healthy meal","🥗","wellbeing","Nutrition supports health and energy.",5,120,35,{health:2,hunger:-28,energy:5},"A nutritious meal improved wellbeing.","The meal was costly and less nourishing than expected.",.04),
 makeAction("exercise","Exercise and train","🏃","wellbeing","Improve fitness; fatigue is the trade-off.",6,85,0,{health:4,fitness:5,discipline:2,energy:-18,hunger:10,happiness:1},"Exercise improved your fitness.","You overexerted yourself.",.1,"Overexertion caused a health setback."),
 makeAction("study","Study seriously","📚","education","Improve academics at the cost of energy.",5,30,0,{intelligence:4,academics:6,discipline:3,energy:-16,stress:7,happiness:-1},"Focused study improved your ability.","You struggled to concentrate.",.08),
 makeAction("skill","Learn a practical skill","🛠️","education","Build employable technical and creative ability.",10,90,45,{intelligence:2,technical:5,creativity:2,discipline:2,energy:-12,purpose:5},"You gained useful practical knowledge.","The course was poorly matched to your needs.",.12),
 makeAction("friends","Spend time with friends","🎉","relationships","Strengthen friendships and social wellbeing.",5,100,25,{relationships:4,social:15,happiness:4,reputation:1,energy:-7},"You strengthened friendships.","A disagreement made the outing disappointing.",.12),
 makeAction("family","Invest in family","🏡","relationships","Improve family bonds and emotional support.",5,120,10,{relationships:4,social:8,happiness:3,purpose:3},"Your family appreciated the attention.","A family disagreement made the time difficult.",.1),
 makeAction("volunteer","Volunteer in community","🤲","community","Build reputation, empathy and networks.",12,100,0,{reputation:5,empathy:5,relationships:2,happiness:2,energy:-12,purpose:8},"Your contribution strengthened community trust.","Your effort went unnoticed and left you tired.",.12),
 makeAction("part-time","Take a part-time job","🧾","career","Earn income and build work experience.",15,25,0,{money:180,business:1,discipline:3,reputation:2,energy:-20,stress:8,happiness:-1},"You earned GH₵180 and gained experience.","The job was poorly paid and exhausting.",.15),
 makeAction("apply-job","Apply for better work","💼","career","Use skills and reputation to seek employment.",18,70,20,{money:80,reputation:2,communication:2,discipline:1,stress:5},"Your applications opened an employment lead.","Your applications were rejected.",.28,"You lost time and application fees."),
 makeAction("overtime","Work overtime","⏰","career","Earn extra money but sacrifice wellbeing.",18,70,0,{money:260,discipline:2,energy:-24,stress:14,health:-1},"Overtime increased earnings by GH₵260.","Extra hours were unpaid and exhausting.",.16),
 makeAction("budget","Review your budget","🧮","finance","Build financial discipline and reduce avoidable spending.",16,120,0,{discipline:3,business:1,stress:-4,purpose:3},"You organised your finances.","You discovered expenses you had overlooked.",.04),
 makeAction("save","Save GH₵100","🏦","finance","Move GH₵100 from cash into savings.",18,120,100,{purpose:3,discipline:3},"You moved GH₵100 into savings.","An unexpected fee reduced the benefit.",.03),
 makeAction("business","Start a small business","🚀","career","Invest capital in a venture; skill and reputation affect odds.",18,75,500,{business:5,discipline:2,reputation:2,stress:10,purpose:8},"You launched a small business.","The launch struggled and part of your capital was lost.",.34),
 makeAction("date","Go on a date","❤️","relationships","Create a chance for romance.",16,75,80,{relationships:2,communication:2,happiness:3,romanticBond:8,social:8},"The date went well and a connection developed.","The date was awkward and did not progress.",.38),
 makeAction("treatment","Seek medical attention","🩺","wellbeing","Pay for care to address health problems.",0,120,120,{health:8,stress:-5},"Medical care improved your health.","Treatment was expensive and only partly effective.",.18),
 makeAction("resist","Avoid a risky temptation","🛡️","risk","Practise self-control and protect future options.",13,120,0,{discipline:3,reputation:1,purpose:4,happiness:-1},"You avoided a risky situation.","You felt left out and struggled with temptation.",.03),
 makeAction("hygiene","Wash and care for yourself","🧼","wellbeing","Maintain hygiene and reduce preventable health risks.",3,120,15,{hygiene:32,health:1,happiness:1},"You took care of your personal hygiene.","You rushed the routine and gained little benefit.",.02),
 makeAction("meditate","Meditate and reflect","🧘","wellbeing","Reduce stress and strengthen emotional regulation.",12,120,0,{stress:-16,discipline:2,purpose:5,happiness:2},"Reflection helped you regain balance.","Your mind wandered and stress remained high.",.06),
 makeAction("apprentice","Start an apprenticeship","🧰","education","Learn a trade through practical work.",15,45,120,{technical:8,discipline:5,intelligence:2,energy:-12,purpose:6},"Your apprenticeship built practical competence.","The placement was poorly supervised and cost you time.",.12),
 makeAction("university","Pursue higher education","🎓","education","Invest in a degree; it costs money and time but can unlock better work.",18,35,700,{academics:8,intelligence:8,discipline:4,stress:10,happiness:-2,energy:-14},"You enrolled in higher education and expanded your career options.","You struggled with the workload and financial pressure.",.18),
 makeAction("repair-family","Repair a family relationship","💬","relationships","Take responsibility, listen and rebuild trust.",12,120,0,{relationships:5,communication:3,empathy:3,stress:-3},"An honest conversation began repairing the relationship.","The other person was not ready to reconcile.",.28),
 makeAction("pay-debt","Make a debt repayment","💳","finance","Pay GH₵200 toward outstanding debt.",18,120,200,{discipline:2,purpose:2},"You reduced your outstanding debt.","The repayment strained your available cash.",.02),
 makeAction("invest","Invest in a diversified asset","📈","finance","Put GH₵500 into a simulated investment that can rise or fall.",18,90,500,{business:2,discipline:2,purpose:3},"You made a long-term investment.","Market conditions moved against your investment.",.25,"Your investment lost value."),
 makeAction("buy-land","Purchase a plot of land","🌍","finance","Buy a simulated land asset with upkeep and appreciation.",21,75,2500,{discipline:2,purpose:5},"You acquired land as a long-term asset.","The purchase process exposed you to unexpected costs.",.16),
 makeAction("buy-car","Purchase a vehicle","🚗","finance","Buy a vehicle that provides convenience but depreciates and costs upkeep.",18,85,8000,{happiness:3,purpose:2},"You purchased a vehicle.","The vehicle purchase strained your finances.",.1),
 makeAction("marry","Get married","💍","relationships","Commit to your partner and combine long-term responsibilities.",21,85,500,{relationships:8,happiness:5,stress:4,purpose:8},"You married your partner and began a new chapter.","The commitment brought pressure and unexpected costs.",.18),
 makeAction("child","Welcome a child","👶","relationships","Grow your family; dependants increase recurring expenses.",21,55,350,{relationships:5,happiness:5,stress:8,purpose:10},"You welcomed a child into your family.","The transition was emotionally and financially demanding.",.12),
 makeAction("rent-home","Move into your own home","🏠","wellbeing","Pay a deposit and accept recurring housing costs.",18,90,500,{happiness:4,discipline:2,purpose:5,stress:3},"You moved into your own place and gained independence.","Moving costs and housing pressure were higher than expected.",.12)
];
export function getAvailableActions(state:LifeState){return LIFE_ACTIONS.filter(a=>state.age>=a.ageMin&&state.age<=a.ageMax&&((a.id!=="marry"&&a.id!=="child")||!!state.family.partner));}
export function normaliseLife(s:LifeState):LifeState{return {...s,ageGroup:s.ageGroup??getAgeGroupForAge(s.age),birthProfile:s.birthProfile??null,needs:{...needDefaults,...(s.needs??{})},skills:{...skillDefaults,...(s.skills??{})},economy:Object.assign({savings:0,debt:0,monthlyIncome:0,monthlyExpenses:0,creditScore:600},s.economy??{}),family:Object.assign({partner:null,children:0,dependents:0,familyBond:s.relationships??50,romanticBond:0},s.family??{}),assets:s.assets??[],conditions:s.conditions??[],traits:s.traits??[],weaknesses:s.weaknesses??[],actionPoints:Number.isFinite(s.actionPoints)?s.actionPoints:3,actionsTaken:s.actionsTaken??0,rngSeed:s.rngSeed??seed(s.name,s.age,s.year),activeEffects:s.activeEffects??[],achievements:s.achievements??[],lastAction:s.lastAction??null};}
function log(s:LifeState,line:string){return [...s.history,"Age "+s.age+" · "+s.year+": "+line].slice(-250);}
export function performAction(original:LifeState,id:string):LifeState{
 const s=normaliseLife(original),a=getAvailableActions(s).find(x=>x.id===id);
 if(!a||!s.isAlive)return s;
 if(s.actionPoints<a.actionPointCost)return {...s,lastAction:"No action points remaining. Advance the year to refresh."};
 if(s.money<a.cashCost)return {...s,lastAction:"Insufficient cash. This action costs GH₵"+a.cashCost+"."};
 const r=random(s.rngSeed^a.id.length^(s.actionsTaken*2654435761));
 const skill=a.category==="education"?s.skills.academics/100:a.category==="career"||a.category==="finance"?s.skills.business/100:a.category==="relationships"?s.skills.communication/100:s.stats.discipline/100;
 const chance=Math.max(.12,Math.min(.94,1-a.risk+skill*.18+s.needs.energy/1250-s.needs.stress/250+s.traits.length*.008));
 const ok=r.value<chance,m=ok?1+skill*.35:.35;
 const n=normaliseLife(s);n.rngSeed=r.seed;n.actionPoints-=a.actionPointCost;n.actionsTaken++;n.lastAction=a.label;n.money=Math.max(0,round(n.money-a.cashCost));
 for(const k of statNames){const d=a.effects[k];if(typeof d==="number")n.stats[k]=clamp(n.stats[k]+d*m);}
 for(const k of Object.keys(skillDefaults) as (keyof Skills)[]){const d=a.effects[k];if(typeof d==="number")n.skills[k]=clamp(n.skills[k]+d*m);}
 for(const k of Object.keys(needDefaults) as (keyof Needs)[]){const d=a.effects[k];if(typeof d==="number")n.needs[k]=clamp(n.needs[k]+d*m);}
 for(const k of ["money","debt","relationships","reputation","romanticBond"] as const){const d=a.effects[k];if(typeof d==="number"){const v=d*m;if(k==="money")n.money=Math.max(0,round(n.money+v));if(k==="debt")n.economy.debt=Math.max(0,round(n.economy.debt+v));if(k==="relationships")n.relationships=clamp(n.relationships+v);if(k==="reputation")n.reputation=clamp(n.reputation+v);if(k==="romanticBond")n.family.romanticBond=clamp(n.family.romanticBond+v);}}
 if(!ok){n.needs.stress=clamp(n.needs.stress+5);n.needs.energy=clamp(n.needs.energy-4);if(r.value>chance+a.risk*.55){n.stats.health=clamp(n.stats.health-2);n.weaknesses=Array.from(new Set([...n.weaknesses,"Recent setback"]));}}
 if(id==="save"&&ok){n.economy.savings=round(n.economy.savings+100);}
 if(id==="apply-job"&&ok){n.occupation="Employed";n.economy.monthlyIncome=Math.max(n.economy.monthlyIncome,900);n.economy.monthlyExpenses=Math.max(n.economy.monthlyExpenses,450);}
 if(id==="business"&&ok){n.occupation="Business owner";n.economy.monthlyIncome=Math.max(n.economy.monthlyIncome,650);n.economy.monthlyExpenses=Math.max(n.economy.monthlyExpenses,350);}
 if(id==="date"&&ok&&n.family.romanticBond>=65&&!n.family.partner){n.family.partner="A new romantic partner";}
 if(id==="university"&&ok){n.education="University student";n.occupation="University student";n.economy.monthlyExpenses+=250;}
 if(id==="apprentice"&&ok){n.education="Trade apprenticeship";n.occupation="Apprentice";}
 if(id==="pay-debt"&&ok){n.economy.debt=Math.max(0,round(n.economy.debt-200));}
 if(id==="invest"&&ok){n.assets.push({id:"investment-"+n.actionsTaken,name:"Diversified investment",value:500,annualUpkeep:0,appreciation:4});}
 if(id==="buy-land"&&ok){n.assets.push({id:"land-"+n.actionsTaken,name:"Plot of land",value:2500,annualUpkeep:40,appreciation:3});}
 if(id==="buy-car"&&ok){n.assets.push({id:"vehicle-"+n.actionsTaken,name:"Vehicle",value:8000,annualUpkeep:650,appreciation:-10});}
 if(id==="marry"&&ok){n.family.partner="Spouse";n.family.familyBond=clamp(n.family.familyBond+12);}
 if(id==="child"&&ok){n.family.children+=1;n.family.dependents+=1;n.economy.monthlyExpenses+=200;}
 if(id==="rent-home"&&ok){n.economy.monthlyExpenses+=300;n.traits=Array.from(new Set([...n.traits,"Independent living"]));}
 n.history=log(n,ok?a.successText:a.failureText+" "+a.riskText);
 if(n.stats.health<=0)n.isAlive=false;
 return n;
}
export function chooseEvent(s:LifeState,id:string):LifeState{
 const e=s.pendingEvent,c=e?.choices.find(x=>x.id===id);if(!e||!c)return s;
 const n=normaliseLife(s);for(const k of statNames){const d=c.effects[k];if(typeof d==="number")n.stats[k]=clamp(n.stats[k]+d);}
 n.money=Math.max(0,n.money+(c.effects.money??0));n.relationships=clamp(n.relationships+(c.effects.relationships??0));n.reputation=clamp(n.reputation+(c.effects.reputation??0));n.pendingEvent=null;n.history=log(n,c.log);return n;
}
export function advanceYear(original:LifeState):LifeState{
 const s=normaliseLife(original);if(!s.isAlive||s.pendingEvent)return s;
 const n=normaliseLife(s),age=s.age+1;n.age=age;n.year=s.year+1;n.ageGroup=getAgeGroupForAge(age);n.actionPoints=3;n.actionsTaken=0;n.lastAction=null;
 const ageing=age>75?2.2:age>55?1.4:age>35?.8:age>18?.35:.1;
 n.stats.health=clamp(n.stats.health-ageing-(n.needs.stress>75?1.2:0)-(n.needs.hunger>80?.8:0));
 n.stats.happiness=clamp(n.stats.happiness+(n.needs.social>70&&n.needs.purpose>55?1:-.5));
 n.stats.looks=clamp(n.stats.looks-(age>45?.7:.1));n.stats.intelligence=clamp(n.stats.intelligence+(age<25?.7:.15));
 n.needs.energy=clamp(n.needs.energy+8-ageing*2);n.needs.hunger=clamp(n.needs.hunger+22);n.needs.hygiene=clamp(n.needs.hygiene-12);n.needs.social=clamp(n.needs.social-8);n.needs.stress=clamp(n.needs.stress+(n.economy.debt>0?4:1)-(n.needs.purpose>70?2:0));n.needs.purpose=clamp(n.needs.purpose-3);
 const income=n.economy.monthlyIncome*12,expenses=n.economy.monthlyExpenses*12+ n.assets.reduce((v,x)=>v+x.annualUpkeep,0);
 n.money=round(n.money+income-expenses);n.economy.savings=round(n.economy.savings*1.03);n.economy.debt=round(n.economy.debt*1.12);
 n.assets=n.assets.map(x=>({...x,value:round(Math.max(0,x.value*(1+x.appreciation/100)))}));
 if(n.money<0){n.economy.debt=round(n.economy.debt+Math.abs(n.money));n.money=0;n.economy.creditScore=Math.max(300,n.economy.creditScore-35);}else if(n.economy.debt===0&&n.money>0)n.economy.creditScore=Math.min(850,n.economy.creditScore+8);
 if(n.economy.debt>0)n.economy.creditScore=Math.max(300,n.economy.creditScore-8);
 n.conditions=n.conditions.filter(c=>c.severity>0);n.conditions.forEach(c=>{n.stats.health=clamp(n.stats.health-c.annualHealthImpact*c.severity/10);c.severity=Math.max(0,c.severity-1);});
 n.activeEffects=n.activeEffects.filter(x=>x.yearsRemaining>1).map(x=>({...x,yearsRemaining:x.yearsRemaining-1}));
 if(age===5)n.education="Primary school";if(age===13)n.education="Secondary school";if(age===18&&n.education==="Secondary school")n.education="Secondary school graduate";
 if(age<5)n.occupation="Toddler";else if(age<18)n.occupation="Student";else if(age>=65&&n.occupation==="Unemployed")n.occupation="Retired";else if(age>=18&&["Baby","Toddler","Student"].includes(n.occupation))n.occupation="Unemployed";
 n.history=log(n,"You turned "+age+". Annual income GH₵"+income.toFixed(0)+", expenses GH₵"+expenses.toFixed(0)+", debt GH₵"+n.economy.debt.toFixed(0)+".");
 n.pendingEvent=eventForAge(age,age*17+n.name.length+n.rngSeed%97);
 if(age>=110||n.stats.health<=0){n.isAlive=false;n.pendingEvent=null;n.history=log(n,"Your life has ended. Your lifetime choices remain part of your legacy.");}
 return n;
}
export function getLifeStage(age:number){return age<5?"early_childhood" as const:age<13?"childhood" as const:age<18?"teenage" as const:age<30?"young_adult" as const:age<45?"adult" as const:age<65?"middle_age" as const:"senior" as const;}
export function getLifeAssessment(s:LifeState){
 const n=normaliseLife(s),strengths:string[]=[],weaknesses=[...n.weaknesses],opportunities:string[]=[],threats:string[]=[];
 if(n.stats.health>=70)strengths.push("Strong health reserve");if(n.stats.intelligence>=70||n.skills.academics>=65)strengths.push("Learning and problem-solving ability");if(n.stats.discipline>=70)strengths.push("High self-discipline");if(n.relationships>=70)strengths.push("Strong support network");if(n.reputation>=70)strengths.push("Positive public reputation");if(n.money+n.economy.savings>5000)strengths.push("Financial reserves");
 if(n.needs.stress>=70)weaknesses.push("Chronic stress risk");if(n.needs.energy<=25)weaknesses.push("Low energy and burnout risk");if(n.economy.debt>0)weaknesses.push("Outstanding debt");if(n.relationships<35)weaknesses.push("Weak social support");
 if(n.age<30&&n.skills.academics<70)opportunities.push("Invest in education and practical skills");if(n.age>=18&&n.occupation==="Unemployed")opportunities.push("Apply for work or build a business");if(n.skills.business>=35)opportunities.push("Explore entrepreneurship or leadership");if(n.money>=500)opportunities.push("Build savings or productive assets");
 if(n.needs.hunger>75)threats.push("Poor nutrition is undermining health");if(n.needs.hygiene<25)threats.push("Neglected hygiene increases illness risk");if(n.economy.debt>Math.max(1000,n.money*2))threats.push("Debt is growing faster than available cash");if(n.stats.health<35)threats.push("Critical health vulnerability");if(n.needs.stress>80)threats.push("Severe stress may damage health and relationships");
 return {strengths:strengths.length?strengths:["Your situation can improve through deliberate choices"],weaknesses:weaknesses.length?Array.from(new Set(weaknesses)):["No major weakness detected"],opportunities:opportunities.length?opportunities:["Build skills, relationships or reserves to unlock options"],threats:threats.length?threats:["No immediate major threat detected"]};
}

import type { GrowthProfile } from "./growth";

export interface DraftRole {
  id: string;
  promotionId: string;
  name: string;
  promotionName: string;
  job: string;
  proposedEquipment: string[];
  strengths: string;
  tradeoffs: string;
  trainingTag: string;
  growth: GrowthProfile;
}

function profile(base: number[], rates: number[]): GrowthProfile {
  const keys = ["vitality", "power", "precision", "agility", "guard", "care"];
  const caps = [50, 20, 20, 20, 20, 20];
  return {
    startingStats: Object.fromEntries(keys.map((key, index) => [key, base[index]])),
    rates: Object.fromEntries(keys.map((key, index) => [key, rates[index]])),
    caps: Object.fromEntries(keys.map((key, index) => [key, caps[index]]))
  };
}

// Draft tactical identities and experiment inputs, not final class/canon rules.
// Equipment, counters and abilities here are design descriptions, not combat code.
export const draftRoster: DraftRole[] = [
  {
    id: "soldier", promotionId: "veteran-soldier", name: "Foot Soldier", promotionName: "Veteran Foot Soldier",
    job: "Hold ground as a shielded generalist", proposedEquipment: ["Sword", "Shield"],
    strengths: "A reliable front line with a balanced physical profile.",
    tradeoffs: "Less reach than a pikeman and less mobility than a scout or rider.", trainingTag: "formation-training",
    growth: profile([22, 6, 5, 5, 6, 1], [70, 45, 40, 30, 50, 10])
  },
  {
    id: "scout", promotionId: "ranger", name: "Scout", promotionName: "Ranger",
    job: "Reconnoitre and reposition on foot", proposedEquipment: ["Light blade", "Light bow"],
    strengths: "Accuracy and agility for positioning and reconnaissance.",
    tradeoffs: "Light protection makes prolonged frontline fighting costly.", trainingTag: "fieldcraft",
    growth: profile([19, 5, 7, 8, 3, 2], [55, 30, 55, 65, 20, 15])
  },
  {
    id: "pikeman", promotionId: "veteran-pikeman", name: "Pikeman", promotionName: "Veteran Pikeman",
    job: "Control lanes and threaten mounted approaches", proposedEquipment: ["Pike", "Sidearm"],
    strengths: "A proposed reach-and-brace role distinct from the shielded soldier.",
    tradeoffs: "Flanking and ranged pressure should punish an exposed formation.", trainingTag: "polearm-drill",
    growth: profile([23, 7, 6, 3, 6, 1], [75, 50, 45, 20, 45, 10])
  },
  {
    id: "archer", promotionId: "marksman", name: "Archer", promotionName: "Marksman",
    job: "Apply focused ranged pressure", proposedEquipment: ["Bow", "Light sidearm"],
    strengths: "A dedicated accuracy profile and proposed long-range specialization.",
    tradeoffs: "Close threats, cover and obstructed sight should limit easy damage.", trainingTag: "bow-training",
    growth: profile([18, 6, 9, 6, 2, 1], [50, 40, 70, 45, 15, 10])
  },
  {
    id: "rider", promotionId: "veteran-rider", name: "Rider", promotionName: "Veteran Rider",
    job: "Reposition quickly and threaten open flanks", proposedEquipment: ["Mounted spear", "Sword", "Mount"],
    strengths: "A mobile reserve whose value comes from reaching the right place.",
    tradeoffs: "Constraining terrain, polearms and eventual upkeep should offset mobility.", trainingTag: "mounted-training",
    growth: profile([24, 7, 5, 6, 5, 1], [75, 45, 35, 40, 35, 10])
  },
  {
    id: "field-medic", promotionId: "veteran-medic", name: "Field Medic", promotionName: "Veteran Medic",
    job: "Sustain the company through nonmagical care", proposedEquipment: ["Medical kit", "Light defensive sidearm"],
    strengths: "A specialist care profile; effective support and objectives should earn XP.",
    tradeoffs: "Low direct offense and protection require allies and deliberate positioning.", trainingTag: "field-care",
    growth: profile([18, 2, 5, 5, 3, 9], [55, 10, 35, 35, 20, 75])
  }
];

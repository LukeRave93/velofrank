// VeloFrank bike catalogue — NZ-available, senior-appropriate bikes only
const BIKES = [
  {
    id: "BK001",
    name: "Smartmotion E20 Step-thru",
    price: "$2,999",
    priceNum: 2999,
    motor: "Motinova hub",
    battery: 720,
    frameStyle: "step-through",
    terrain: ["flat", "mixed"],
    purposes: ["errands", "social", "explore"],
    storeName: "Evo Cycles",
    storeUrl: "https://www.evo.co.nz/collections/electric-bikes",
    imageUrl: "https://placehold.co/400x260/EDF4EE/4E7A52?text=Smartmotion+E20",
    why: "Step-through frame makes it simple to mount and dismount. A practical, affordable city bike for flat to rolling terrain.",
  },
  {
    id: "BK002",
    name: "Smartmotion Xcity Neo",
    price: "$3,499",
    priceNum: 3499,
    motor: "Motinova hub",
    battery: 720,
    frameStyle: "step-over",
    terrain: ["flat", "mixed"],
    purposes: ["errands", "fitness", "social"],
    storeName: "Evo Cycles",
    storeUrl: "https://www.evo.co.nz/collections/electric-bikes",
    imageUrl: "https://placehold.co/400x260/EDF4EE/4E7A52?text=Smartmotion+Xcity+Neo",
    why: "NZ-designed urban commuter with smooth pedal assist. Reliable range for everyday rides around Auckland.",
  },
  {
    id: "BK007",
    name: "Sinch Force EZ 4",
    price: "$8,999",
    priceNum: 8999,
    motor: "Bosch Performance CX",
    battery: 800,
    frameStyle: "step-through",
    terrain: ["flat", "mixed", "hilly"],
    purposes: ["errands", "fitness", "social", "explore"],
    storeName: "Electrify NZ",
    storeUrl: "https://www.electrifynz.co.nz/collections/electric-bikes",
    imageUrl: "https://placehold.co/400x260/EDF4EE/4E7A52?text=Sinch+Force+EZ+4",
    why: "Bosch mid-drive motor climbs hills without effort. Step-through frame and upright geometry built for comfort on longer rides.",
  },
  {
    id: "BK023",
    name: "Specialized Turbo Vado 4.0",
    price: "$5,900",
    priceNum: 5900,
    motor: "Specialized 2.2",
    battery: 710,
    frameStyle: "step-over",
    terrain: ["flat", "mixed", "hilly"],
    purposes: ["fitness", "explore", "social"],
    storeName: "Evo Cycles",
    storeUrl: "https://www.evo.co.nz/collections/electric-bikes",
    imageUrl: "https://placehold.co/400x260/EDF4EE/4E7A52?text=Specialized+Turbo+Vado+4.0",
    why: "Premium city ebike with integrated lights and a confidence-inspiring ride. Handles NZ roads and gentle hills well.",
  },
  {
    id: "BK036",
    name: "Kalkhoff Endeavour 5.B Adv",
    price: "$7,999",
    priceNum: 7999,
    motor: "Bosch Performance Line",
    battery: 625,
    frameStyle: "step-through",
    terrain: ["flat", "mixed", "hilly"],
    purposes: ["errands", "fitness", "explore", "social"],
    storeName: "Electrify NZ",
    storeUrl: "https://www.electrifynz.co.nz/collections/electric-bikes",
    imageUrl: "https://placehold.co/400x260/EDF4EE/4E7A52?text=Kalkhoff+Endeavour+5.B",
    why: "German-engineered trekking bike with Bosch motor, suspension fork, and an upright riding position. Built for comfort over distance.",
  },
];

function scoreBike(bike, ridePurpose, transcript) {
  let score = 0;
  const t = (transcript || "").toLowerCase();

  // Purpose match — biggest signal
  if (bike.purposes.includes(ridePurpose)) score += 40;

  // Step-through always gets a bonus for this audience
  if (bike.frameStyle === "step-through") score += 15;

  // Terrain signals
  const hilly = t.includes("hill") || t.includes("steep") || t.includes("devonport") || t.includes("hilly");
  const flat  = t.includes("flat") || t.includes("level");
  if (hilly && bike.terrain.includes("hilly")) score += 20;
  if (flat  && bike.terrain.includes("flat"))  score += 10;
  if (hilly && !bike.terrain.includes("hilly")) score -= 15;

  // Budget signals — look for numbers or keywords
  const budgetMatch = t.match(/\$?([\d,]+)/);
  const budgetNum   = budgetMatch ? parseInt(budgetMatch[1].replace(",", "")) : null;
  if (budgetNum) {
    const diff = Math.abs(bike.priceNum - budgetNum);
    if (diff < 500)       score += 20;
    else if (diff < 1500) score += 10;
    else if (bike.priceNum > budgetNum + 1500) score -= 20;
  }
  if (t.includes("budget") || t.includes("affordable") || t.includes("cheap")) {
    score += bike.priceNum < 4000 ? 15 : -10;
  }

  // Physical signals
  if ((t.includes("knee") || t.includes("back") || t.includes("balance") || t.includes("hip")) && bike.frameStyle === "step-through") {
    score += 20;
  }

  // Bosch motor trust bonus
  if (bike.motor.includes("Bosch")) score += 8;

  return score;
}

function buildWhy(bike, ridePurpose, transcript) {
  const t = (transcript || "").toLowerCase();
  const hilly = t.includes("hill") || t.includes("steep") || t.includes("devonport");
  const hasPhysical = t.includes("knee") || t.includes("back") || t.includes("balance");

  let why = bike.why;

  if (hilly && bike.terrain.includes("hilly")) {
    why = why + " Great choice for hilly terrain like Devonport.";
  }
  if (hasPhysical && bike.frameStyle === "step-through") {
    why = why + " The low step-through frame is easy on your joints.";
  }

  // Cap at 2 sentences
  const sentences = why.match(/[^.!?]+[.!?]+/g) || [why];
  return sentences.slice(0, 2).join(" ").trim();
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { transcript, ridePurpose } = req.body || {};

  const scored = BIKES
    .map(bike => ({ ...bike, score: scoreBike(bike, ridePurpose, transcript) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((bike, i) => ({
      rank: i + 1,
      name: bike.name,
      price: bike.price,
      why: buildWhy(bike, ridePurpose, transcript),
      storeUrl: bike.storeUrl,
      storeName: bike.storeName,
      imageUrl: bike.imageUrl,
    }));

  return res.status(200).json({ picks: scored });
}

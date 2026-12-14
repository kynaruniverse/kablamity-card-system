var IMG1 = "assets/img1.jpg";
var IMG2 = "assets/img2.jpg";

var HEX = "polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)";
var ELL = "ellipse(50% 50%)";
var PIN =
  "polygon(50% 100%,14% 64%,4% 42%,10% 22%,26% 8%,50% 2%,74% 8%,90% 22%,96% 42%,86% 64%)";
var AN = "Anton,Impact,sans-serif";

var SK = {
  neon: {
    n: "Neon Dusk",
    h: "Neon glow with scanlines over the art",
    bg: "#0f0a24",
    ac: "#ff4fa8",
    ac2: "#4ff0ff",
    gl: "#120a30",
    cbg: "#12204a",
    cink: "#4ff0ff",
    rink: "#eaf6ff",
    tf: AN,
    shape: HEX,
    s1: "#1b0838",
    s2: "#8a1fa8",
    s3: "#ff4f8b",
    s4: "#12071a"
  },
  carbon: {
    n: "Carbon Violet",
    h: "Carbon-fibre weave on the panel and an italic racing title",
    bg: "#14101b",
    ac: "#c04bff",
    ac2: "#f0b0ff",
    gl: "#0f0a16",
    cbg: "#241a33",
    cink: "#f0b0ff",
    rink: "#f1e6ff",
    tf: AN,
    shape: HEX,
    s1: "#070b1f",
    s2: "#1d1a5c",
    s3: "#6b2bb8",
    s4: "#0a0612"
  },
  gunmetal: {
    n: "Gunmetal Red",
    h: "A thin rifle-scope viewfinder over the art",
    bk: "#ff3b4a",
    bg: "#12161c",
    ac: "#ff3b4a",
    ac2: "#ff9aa4",
    gl: "#0d1218",
    cbg: "#1b222b",
    cink: "#ff6b78",
    rink: "#eef3f7",
    tf: AN,
    shape: HEX,
    s1: "#0b1620",
    s2: "#28465f",
    s3: "#8fb3cf",
    s4: "#10161c"
  },
  map: {
    n: "Neon Map",
    h: "Map-pin badges, a street grid on the panel and a green road-sign tag",
    bg: "#0b1f26",
    ac: "#19d3a2",
    ac2: "#ffb199",
    gl: "#06222a",
    cbg: "#0f2f36",
    cink: "#19d3a2",
    rink: "#e8fff8",
    tf: AN,
    shape: PIN,
    s1: "#062a30",
    s2: "#0f7f7a",
    s3: "#ff9a7a",
    s4: "#08181c"
  },
  heist: {
    n: "Heist Amber",
    h: "A CCTV viewfinder with a REC tag, round badges",
    bk: "#ffffffd0",
    bg: "#100d06",
    ac: "#ffb400",
    ac2: "#ffe08a",
    gl: "#110d05",
    cbg: "#1c1708",
    cink: "#ffc933",
    rink: "#fff5d6",
    tf: AN,
    shape: ELL,
    s1: "#120d05",
    s2: "#5a3f08",
    s3: "#ffb400",
    s4: "#0a0803"
  },
  contact: {
    n: "Contact Lime",
    h: "Round avatar badges and a chat-bubble special",
    bg: "#0d130f",
    ac: "#b6ff3c",
    ac2: "#e4ffa8",
    gl: "#0a120b",
    cbg: "#162016",
    cink: "#b6ff3c",
    rink: "#f2fbe8",
    tf: AN,
    shape: ELL,
    s1: "#0b1a0e",
    s2: "#2f5a1c",
    s3: "#b6ff3c",
    s4: "#060c07"
  }
};

var TY = {
  character: { l: "Character", k: "neon", d: ["HP", "STA", "FOC"] },
  vehicle: { l: "Vehicle", k: "carbon", d: ["SPD", "ARM", "TRK"] },
  weapon: { l: "Weapon", k: "gunmetal", d: ["DMG", "RNG", "AMO"] },
  npc: { l: "NPC", k: "contact", d: ["HIRE", "TRUST", "NERVE"] },
  location: { l: "Location", k: "map", d: [] },
  event: { l: "Event", k: "heist", d: [] }
};

function crew(t) {
  return TY[t].d.length > 0;
}

var R = {
  common: {
    n: "Common",
    r1: "#8a5a2b",
    r2: "#e0a96d",
    rw: "1.2cqw",
    hl: "#ffffff40",
    f: 0,
    pop: 0,
    s: "●",
    d: "Thin bronze rim"
  },
  uncommon: {
    n: "Uncommon",
    r1: "#8f98a6",
    r2: "#f4f7fb",
    rw: "1.2cqw",
    hl: "#ffffff66",
    f: 0,
    pop: 0,
    s: "◆",
    d: "Thin silver rim"
  },
  rare: {
    n: "Rare",
    r1: "#c88a00",
    r2: "#fff0a8",
    rw: "1.8cqw",
    hl: "#fffbe6f0",
    f: 0,
    pop: 0,
    s: "★",
    d: "Gold rim, bright edge shine and corner glints"
  },
  epic: {
    n: "Epic",
    r1: "#d02f86",
    r2: "#ffd0ea",
    rw: "2.2cqw",
    hl: "#ffffffaa",
    f: 0.6,
    pop: 1,
    s: "★★",
    d: "Magenta chrome rim, rainbow holo, pop-out subject"
  },
  legendary: {
    n: "Legendary",
    r1: "#7f8da3",
    r2: "#ffffff",
    rw: ".8cqw",
    hl: "#ffffffcc",
    f: 0,
    pop: 1,
    s: "✦",
    d: "Almost no frame, full-card geometric holo, pop-out subject"
  }
};

var FX = {
  auto: { n: "Rarity default", d: "Use the finish assigned by Common, Rare, Epic, or Legendary" },
  prism: { n: "Prism foil", d: "Rainbow refraction with a moving specular highlight" },
  geometric: { n: "Geometric holo", d: "Angular holographic shards inspired by the Legendary finish" },
  fracture: { n: "Fractured glass", d: "Broken-glass highlights that catch the pointer" },
  ember: { n: "Ember drift", d: "Warm floating sparks for battle-scarred or fiery cards" },
  scan: { n: "Cyber scanlines", d: "Animated scanlines and a scanning beam" },
  chrome: { n: "Liquid chrome", d: "Glossy metallic flow that pools toward the pointer" },
  xray: { n: "X-ray lens", d: "Reveal a cool alternate lens around the pointer" },
  breakout: { n: "2.5D breakout", d: "Push the artwork layer forward for extra parallax depth" },
  busted: { n: "BUSTED strobe", d: "Red and blue police strobe for heat or defeat testing" }
};

var G = {

  character:
    '<g fill="#12071a"><path d="M72 130Q74 96 100 90Q126 96 128 130Z"/><circle cx="100" cy="80" r="14"/><path d="M84 78Q86 60 102 60Q118 60 116 80Q114 70 100 68Q88 68 84 78Z"/></g>',
  vehicle:
    '<g fill="#0a0612"><path d="M28 112Q34 88 66 84L104 70Q132 70 150 88L176 96Q184 100 182 112Z"/><circle cx="62" cy="112" r="11"/><circle cx="148" cy="112" r="11"/></g>',
  weapon:
    '<g fill="#0e1620"><rect x="30" y="70" width="120" height="7"/><rect x="62" y="75" width="62" height="16"/><path d="M62 78L30 96L42 104L66 92Z"/><rect x="96" y="90" width="11" height="26"/><rect x="150" y="68" width="16" height="4"/></g>',
  location:
    '<g><rect x="46" y="62" width="108" height="56" fill="#3d2a1e"/><path d="M38 62L162 62L150 46L50 46Z" fill="#c8483a"/><rect x="84" y="84" width="32" height="34" fill="#1a1008"/><rect x="56" y="76" width="20" height="18" fill="#f6d27a"/><rect x="124" y="76" width="20" height="18" fill="#f6d27a"/></g>',
  event:
    '<g><path d="M100 46L90 66Q66 88 74 114L126 114Q134 88 110 66Z" fill="#12071a"/><text x="100" y="104" text-anchor="middle" font-size="30" font-family="Anton,Impact,sans-serif" fill="#ffd23f">$</text></g>',
  npc:
    '<g fill="#12071a"><path d="M40 130Q42 104 62 98Q82 104 84 130Z"/><circle cx="62" cy="88" r="11"/><path d="M116 130Q118 100 140 94Q162 100 164 130Z"/><circle cx="140" cy="82" r="12"/></g>'
};

function C(type, name, cost, sub, variant, heat, st, spk, spn, spt, fl, no, rar, extra) {
  var o = {
    type: type,
    name: name,
    cost: cost,
    sub: sub,
    variant: variant,
    heat: heat,
    st: st,
    spk: spk,
    spn: spn,
    spt: spt,
    fl: fl,
    no: no,
    rar: rar,
    effect: "auto",
    limit: 6,
    tags: "",
    art: "None",
    img: null,
    fit: 0,
    pos: "50% 35%"
  };

  for (var k in extra) {
    o[k] = extra[k];
  }

  return o;
}

function pad(n) {
  return ("00" + n).slice(-3);
}

var DEF = [
  {"no": "001", "name": "Lucia Caminos", "type": "character", "sub": "Protagonist", "variant": "", "rar": "legendary", "cost": 3, "heat": 2, "limit": 6, "st": [["HP", 9], ["STA", 7], ["FOC", 9]], "spk": "Ongoing", "spn": "Relationship — Jason", "spt": "Gain +2 FOC while Jason is active on your field.", "tags": "Protagonist, Vice City, Heist, Stealth", "fl": "We're gonna get through this. Together.", "art": "Draft", "effect": "auto"},
  {"no": "002", "name": "Jason Duval", "type": "character", "sub": "Protagonist", "variant": "", "rar": "legendary", "cost": 3, "heat": 2, "limit": 6, "st": [["HP", 8], ["STA", 9], ["FOC", 7]], "spk": "Ongoing", "spn": "Relationship — Lucia", "spt": "Gain +2 STA while Lucia is active on your field.", "tags": "Protagonist, Key Lento, Driver, Combat", "fl": "I've got your back. Always.", "art": "Draft", "effect": "auto"},
  {"no": "003", "name": "Cal Hampton", "type": "character", "sub": "Getaway Driver", "variant": "", "rar": "rare", "cost": 2, "heat": 1, "limit": 6, "st": [["HP", 6], ["STA", 8], ["FOC", 5]], "spk": "Ongoing", "spn": "Floor It", "spt": "Your active Vehicle in this lane gains +2 Speed.", "tags": "Driver, Vice City, Street", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "004", "name": "President Russo", "type": "character", "sub": "Bunker Warlord", "variant": "", "rar": "epic", "cost": 4, "heat": 2, "limit": 6, "st": [["HP", 8], ["STA", 5], ["FOC", 9]], "spk": "Ongoing", "spn": "Iron Enforcer", "spt": "Opponents cannot lower your Heat in this lane.", "tags": "Military, Bunker, Sharktooth", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "005", "name": "Andrew Node", "type": "character", "sub": "Real Estate Tycoon", "variant": "", "rar": "rare", "cost": 3, "heat": 1, "limit": 6, "st": [["HP", 5], ["STA", 6], ["FOC", 8]], "spk": "Ongoing", "spn": "Capitalist Gain", "spt": "Gain +1 extra Cash on Turn 4 and Turn 5.", "tags": "Vice City, Luxury, High-Roller", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "006", "name": "Tequesta T-Bone", "type": "character", "sub": "Swamp Outlaw", "variant": "", "rar": "uncommon", "cost": 2, "heat": 2, "limit": 6, "st": [["HP", 7], ["STA", 7], ["FOC", 4]], "spk": "Ongoing", "spn": "Swamp Ambush", "spt": "Negates all off-road terrain penalties in this lane.", "tags": "Grassrivers, Swamp, Outlaw", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "007", "name": "Vicky Vice", "type": "character", "sub": "Underground Fixer", "variant": "", "rar": "uncommon", "cost": 2, "heat": 1, "limit": 6, "st": [["HP", 6], ["STA", 6], ["FOC", 7]], "spk": "When played", "spn": "Clean Slip", "spt": "Reduces your cumulative Heat in this lane by 1 Star.", "tags": "Vice City, Fixer, Nightlife", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "008", "name": "Bait-Shop Billy", "type": "character", "sub": "Kelly County Local", "variant": "", "rar": "common", "cost": 1, "heat": 1, "limit": 6, "st": [["HP", 5], ["STA", 6], ["FOC", 4]], "spk": "When played", "spn": "Local Knowledge", "spt": "Reveals the top card of your deck.", "tags": "Kelly County, Local, Boating", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "009", "name": "Andrew Node's Truffade Thrax", "type": "vehicle", "sub": "Supercar", "variant": "", "rar": "rare", "cost": 4, "heat": 2, "limit": 6, "st": [["SPD", 9], ["ARM", 5], ["TRK", 2]], "spk": "Ongoing", "spn": "Asphalt Apex", "spt": "Gain +2 SPD on Urban locations; suffer -2 SPD on Off-Road terrain.", "tags": "Supercar, Vice City, Urban, Ultra-Luxe", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "010", "name": "Hauners Ridgway \"Pea Shooter\"", "type": "vehicle", "sub": "Armored Escort", "variant": "", "rar": "epic", "cost": 4, "heat": 2, "limit": 6, "st": [["SPD", 4], ["ARM", 9], ["TRK", 5]], "spk": "Ongoing", "spn": "Armored Hull", "spt": "Nullifies up to 2 points of stat penalties inflicted by opponent abilities.", "tags": "Military, Armored, Bunker, Heavy", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "011", "name": "Western Malibu Zombie Bobber", "type": "vehicle", "sub": "Chopper", "variant": "", "rar": "rare", "cost": 2, "heat": 1, "limit": 6, "st": [["SPD", 7], ["ARM", 4], ["TRK", 3]], "spk": "Ongoing", "spn": "Retro Nostalgia", "spt": "Gain +2 SPD if paired with a Vice City or 80s-tagged card.", "tags": "Motorcycle, Vice City, 80s, Retro", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "012", "name": "Declasse Swamp Buggy 4x4", "type": "vehicle", "sub": "Off-Roader", "variant": "", "rar": "common", "cost": 2, "heat": 1, "limit": 6, "st": [["SPD", 6], ["ARM", 6], ["TRK", 4]], "spk": "Ongoing", "spn": "Mud Slinger", "spt": "Ignores all swamp and off-road terrain penalties.", "tags": "Grassrivers, Off-Road, Mud", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "013", "name": "Grotti Cheetah Classic", "type": "vehicle", "sub": "Retro Sports", "variant": "", "rar": "uncommon", "cost": 3, "heat": 2, "limit": 6, "st": [["SPD", 8], ["ARM", 4], ["TRK", 3]], "spk": "Ongoing", "spn": "Coastal Sprint", "spt": "Gain +1 SPD if played into Lane 1.", "tags": "Vice City, 80s, Sports", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "014", "name": "Buckingham Maverick Helicopter", "type": "vehicle", "sub": "Aircraft", "variant": "", "rar": "uncommon", "cost": 4, "heat": 2, "limit": 6, "st": [["SPD", 8], ["ARM", 5], ["TRK", 4]], "spk": "Ongoing", "spn": "Aerial Extraction", "spt": "Protects 1 crew card in this lane from location penalties.", "tags": "Aircraft, Air, Vice City", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "015", "name": "Pegassi Oppressor Retro", "type": "vehicle", "sub": "Rocket Bike", "variant": "", "rar": "epic", "cost": 4, "heat": 3, "limit": 6, "st": [["SPD", 10], ["ARM", 2], ["TRK", 1]], "spk": "Ongoing", "spn": "Rocket Boost", "spt": "Gain +3 SPD, but add +2 Heat Stars immediately upon activation.", "tags": "Superbike, Prototype, High-Heat", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "016", "name": "Vapid Heavy Tow Truck", "type": "vehicle", "sub": "Utility", "variant": "", "rar": "common", "cost": 2, "heat": 1, "limit": 6, "st": [["SPD", 4], ["ARM", 7], ["TRK", 5]], "spk": "When played", "spn": "Wrecker Assist", "spt": "Restores -2 lost Armor to an active Vehicle in this lane.", "tags": "Utility, Heavy, Towing", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "017", "name": "Speeder Speedboat", "type": "vehicle", "sub": "Watercraft", "variant": "", "rar": "uncommon", "cost": 2, "heat": 1, "limit": 6, "st": [["SPD", 7], ["ARM", 4], ["TRK", 4]], "spk": "Ongoing", "spn": "Water Escape", "spt": "Reduces active player Heat by 1 Star at water locations.", "tags": "Watercraft, Keys, Ocean", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "018", "name": "Albany Alpha Sedan", "type": "vehicle", "sub": "Standard Cruiser", "variant": "", "rar": "common", "cost": 1, "heat": 1, "limit": 6, "st": [["SPD", 5], ["ARM", 5], ["TRK", 4]], "spk": "Ongoing", "spn": "Traffic Blend", "spt": "Generates 0 Heat on Turn 1.", "tags": "Sedan, Urban, Street", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "019", "name": "Hellspawn Comshot 12", "type": "weapon", "sub": "Combat Shotgun", "variant": "", "rar": "rare", "cost": 3, "heat": 3, "limit": 6, "st": [["DMG", 8], ["RNG", 3], ["AMO", 7]], "spk": "Ongoing", "spn": "Infernal Burst", "spt": "Gain +2 DMG while your team has 3+ Heat Stars in this lane.", "tags": "Shotgun, Demonic, Heavy", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "020", "name": "Cold War 556", "type": "weapon", "sub": "Tactical Rifle", "variant": "", "rar": "epic", "cost": 3, "heat": 0, "limit": 6, "st": [["DMG", 5], ["RNG", 7], ["AMO", 6]], "spk": "Ongoing", "spn": "Ghost Suppression", "spt": "Reduces active player Heat by 1 Star during weapon checks.", "tags": "Assault Rifle, Stealth, Suppressed", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "021", "name": "Mister Mangrove Laird 350", "type": "weapon", "sub": "Tranquilizer Rifle", "variant": "", "rar": "uncommon", "cost": 3, "heat": 1, "limit": 6, "st": [["DMG", 4], ["RNG", 9], ["AMO", 3]], "spk": "When played", "spn": "Neuro-Stun", "spt": "Subtracts -2 from opponent's primary stat this round.", "tags": "Sniper, Stun, Exotic", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "022", "name": "Crabshack VF5", "type": "weapon", "sub": "Machine Gun", "variant": "", "rar": "uncommon", "cost": 2, "heat": 2, "limit": 6, "st": [["DMG", 6], ["RNG", 4], ["AMO", 7]], "spk": "Ongoing", "spn": "Swamp Spray", "spt": "Your Vehicles in this Location suffer no Off-Road penalties.", "tags": "SMG, Swamp, Gullet Marsh", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "023", "name": "Heavy Carbine Rifle", "type": "weapon", "sub": "Standard Rifle", "variant": "", "rar": "common", "cost": 2, "heat": 2, "limit": 6, "st": [["DMG", 6], ["RNG", 6], ["AMO", 5]], "spk": "Ongoing", "spn": "Cover Fire", "spt": "+1 DMG if paired with a Character card.", "tags": "Rifle, Tactical, Military", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "024", "name": "Micro SMG Dual-Rig", "type": "weapon", "sub": "Dual Submachine Guns", "variant": "", "rar": "uncommon", "cost": 2, "heat": 2, "limit": 6, "st": [["DMG", 7], ["RNG", 3], ["AMO", 6]], "spk": "Ongoing", "spn": "Drive-By Spray", "spt": "+2 DMG if equipped to a Vehicle card.", "tags": "SMG, Spray, Drive-By", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "025", "name": "Tactical Body Armor Mk II", "type": "weapon", "sub": "Body Gear", "variant": "", "rar": "common", "cost": 1, "heat": 0, "limit": 6, "st": [["DMG", 2], ["RNG", 1], ["AMO", 8]], "spk": "Ongoing", "spn": "Kevlar Weave", "spt": "Character in this lane gains +2 HP.", "tags": "Armor, Defense, Gear", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "026", "name": "EMP Tactical Grenade", "type": "weapon", "sub": "Explosive Gear", "variant": "", "rar": "uncommon", "cost": 2, "heat": 1, "limit": 6, "st": [["DMG", 5], ["RNG", 4], ["AMO", 2]], "spk": "When played", "spn": "Grid Short", "spt": "Disables opponent card abilities in this lane for 1 turn.", "tags": "Grenade, Tech, Stun", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "027", "name": "Heavy Sniper .50 Cal", "type": "weapon", "sub": "Anti-Material Rifle", "variant": "", "rar": "rare", "cost": 4, "heat": 2, "limit": 6, "st": [["DMG", 9], ["RNG", 10], ["AMO", 2]], "spk": "Ongoing", "spn": "One-Shot Break", "spt": "Ignores 3 points of opponent Vehicle Armor.", "tags": "Sniper, Heavy, Long-Range", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "028", "name": "Thermal Night Goggles", "type": "weapon", "sub": "Head Gear", "variant": "", "rar": "common", "cost": 1, "heat": 0, "limit": 6, "st": [["DMG", 1], ["RNG", 8], ["AMO", 5]], "spk": "Ongoing", "spn": "Night Vision", "spt": "Negates darkness and night penalties at night locations.", "tags": "Tech, Vision, Night", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "029", "name": "Dr. Merle", "type": "npc", "sub": "Stranger & Freak", "variant": "", "rar": "uncommon", "cost": 2, "heat": 1, "limit": 6, "st": [["INF", 3], ["TRU", 6], ["NRV", 4]], "spk": "When played", "spn": "The Final Flush", "spt": "Grants +1 Stamina (STA) to your active Character.", "tags": "Activist, Vice-Dale, WAiNK", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "030", "name": "Kyle McKittrick", "type": "npc", "sub": "Mutated Farmer", "variant": "", "rar": "rare", "cost": 2, "heat": 2, "limit": 6, "st": [["INF", 4], ["TRU", 4], ["NRV", 8]], "spk": "When played", "spn": "Chemical Frenzy", "spt": "Add +2 to character primary stat; gain +1 Heat.", "tags": "Farmer, Kelly County, Red Hulk", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "031", "name": "Camilo", "type": "npc", "sub": "Trunk Livestreamer", "variant": "", "rar": "uncommon", "cost": 1, "heat": 3, "limit": 6, "st": [["INF", 2], ["TRU", 3], ["NRV", 9]], "spk": "When played", "spn": "Viral Viewers", "spt": "Swap active card with a card from your hand; gain +1 Heat.", "tags": "Livestreamer, Vice City, Viral", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "032", "name": "Hay Market Elevator Clown", "type": "npc", "sub": "Horror Spawn", "variant": "", "rar": "common", "cost": 4, "heat": 4, "limit": 6, "st": [["INF", 5], ["TRU", 1], ["NRV", 10]], "spk": "When played", "spn": "Elevator Ambush", "spt": "If played without busting, forces opponent to discard 1 card.", "tags": "Horror, Secret, High-Risk", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "033", "name": "Frank (Frank's Waffles)", "type": "npc", "sub": "Short-Order Cook", "variant": "", "rar": "common", "cost": 1, "heat": 0, "limit": 6, "st": [["INF", 3], ["TRU", 7], ["NRV", 3]], "spk": "When played", "spn": "Waffle Refuel", "spt": "Restores +1 STA to a Character in this lane.", "tags": "Cook, Vice-Dale, Food", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "034", "name": "WAiNK Pirate Radio DJ", "type": "npc", "sub": "Hacker", "variant": "", "rar": "rare", "cost": 2, "heat": 1, "limit": 6, "st": [["INF", 7], ["TRU", 5], ["NRV", 5]], "spk": "When played", "spn": "Frequency Jam", "spt": "Reduces your total Heat in this lane by 1 Star.", "tags": "DJ, Hacker, Broadcast", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "035", "name": "Kelly County Crop Duster", "type": "npc", "sub": "Smuggler", "variant": "", "rar": "uncommon", "cost": 2, "heat": 2, "limit": 6, "st": [["INF", 4], ["TRU", 5], ["NRV", 7]], "spk": "When played", "spn": "Air Drop", "spt": "Draw 1 extra card next turn.", "tags": "Pilot, Kelly County, Smuggler", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "036", "name": "Black Market Arms Dealer", "type": "npc", "sub": "Fixer", "variant": "", "rar": "common", "cost": 3, "heat": 2, "limit": 6, "st": [["INF", 6], ["TRU", 6], ["NRV", 6]], "spk": "When played", "spn": "Weapon Discount", "spt": "Reduces the cost of your next Weapon card by $1 Cash.", "tags": "Arms, Fixer, Illegal", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "037", "name": "President Russo's Sharktooth Bunker", "type": "location", "sub": "Military Safehouse", "variant": "", "rar": "epic", "cost": 0, "heat": 0, "limit": 7, "st": [], "spk": "Ongoing", "spn": "Deep Storage", "spt": "Protects 1 attached Weapon from being discarded if you bust.", "tags": "Bunker, Sharktooth Island, Military", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "038", "name": "The Vault Nightclub", "type": "location", "sub": "Music Venue", "variant": "", "rar": "uncommon", "cost": 0, "heat": 0, "limit": 6, "st": [], "spk": "Ongoing", "spn": "Secret Playlist", "spt": "Reduces active Heat by 1 Star every round stationed here.", "tags": "Nightclub, Vice City, Urban", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "039", "name": "Mile Zero Air Station", "type": "location", "sub": "Airfield", "variant": "", "rar": "common", "cost": 0, "heat": 0, "limit": 7, "st": [], "spk": "Ongoing", "spn": "Base Lockdown", "spt": "Military vehicles gain +2 Power; non-stealth cards generate +1 Heat.", "tags": "Military, Key Lento, Airfield", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "040", "name": "Flam Art Museum", "type": "location", "sub": "Museum", "variant": "", "rar": "uncommon", "cost": 0, "heat": 0, "limit": 5, "st": [], "spk": "Ongoing", "spn": "Museum Vault", "spt": "Event cards played here gain +2 Power.", "tags": "Vice City, Museum, Art", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "041", "name": "McKittrick Farm", "type": "location", "sub": "Agricultural Farm", "variant": "", "rar": "common", "cost": 0, "heat": 0, "limit": 6, "st": [], "spk": "Ongoing", "spn": "Open Fields", "spt": "Vehicle cards gain +1 Speed here.", "tags": "Kelly County, Farm, Agricultural", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "042", "name": "Gullet Marsh Boathouse", "type": "location", "sub": "Water Safehouse", "variant": "", "rar": "common", "cost": 0, "heat": 0, "limit": 6, "st": [], "spk": "Ongoing", "spn": "Swamp Hideout", "spt": "Non-Off-Road vehicles suffer -2 Speed.", "tags": "Grassrivers, Marsh, Water", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "043", "name": "Port Gellhorn Hellhole", "type": "location", "sub": "Demonic Pit", "variant": "", "rar": "rare", "cost": 0, "heat": 0, "limit": 5, "st": [], "spk": "Ongoing", "spn": "Infernal Pit", "spt": "Cards with 3+ Heat gain +2 Power here.", "tags": "Port Gellhorn, Horror, Demonic", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "044", "name": "Sunlite Motel Room 237", "type": "location", "sub": "Retro Motel", "variant": "", "rar": "common", "cost": 0, "heat": 0, "limit": 6, "st": [], "spk": "Ongoing", "spn": "Movie Tribute", "spt": "Drawing an Event card restores $1 Cash.", "tags": "Ocean Beach, Sunlite Motel, 80s", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "045", "name": "Scarface Motel Room 237 Raid", "type": "event", "sub": "Movie Tribute", "variant": "", "rar": "common", "cost": 2, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Chainsaw Stash", "spt": "Draw 1 extra Weapon card into your hand upon completion.", "tags": "Robbery, 80s, Movie Tribute", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "046", "name": "UFO Abduction", "type": "event", "sub": "Paranormal Raid", "variant": "", "rar": "common", "cost": 4, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Mothership Beam", "spt": "If completed without busting, upgrades all stats of active character by +1.", "tags": "Paranormal, Kelly County, Aliens", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "047", "name": "Demolition Raid", "type": "event", "sub": "Explosive Raid", "variant": "", "rar": "common", "cost": 3, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Bunker Breaker", "spt": "Reduces the Heat Limit of this location by 1 Star for both players.", "tags": "Heist, Destruction, Explosive", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "048", "name": "WAiNK Viral Leak", "type": "event", "sub": "Hacker Dump", "variant": "", "rar": "common", "cost": 1, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Data Dump", "spt": "Look at 2 random cards in your opponent's hand.", "tags": "Hacker, Internet, Viral", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "049", "name": "Police Sting Operation", "type": "event", "sub": "Police Ambush", "variant": "", "rar": "common", "cost": 2, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Roadblock", "spt": "Adds +1 Heat Star to your opponent's side of this lane.", "tags": "Police, Heat, Ambush", "fl": "", "art": "Draft", "effect": "auto"},
  {"no": "050", "name": "Bank Vault Blowout", "type": "event", "sub": "Heist Gamble", "variant": "", "rar": "common", "cost": 5, "heat": 0, "limit": 6, "st": [], "spk": "When played", "spn": "Loot Stash", "spt": "Gain +3 Cash on Turn 6 if you are winning this lane.", "tags": "Heist, Vice City, Cash", "fl": "", "art": "Draft", "effect": "auto"}
];
var S = { cards: DEF, sel: 0, total: 50 }, DL = null;

try {
  var j = localStorage.getItem("kbl_v4");
  if (j) {
    var o = JSON.parse(j);
    if (o && o.cards && o.cards.length) S = o;
  }
} catch (e) {}

function save() {
  try {
    localStorage.setItem("kbl_v4", JSON.stringify(S));
  } catch (e) {
    try {
      var c = JSON.parse(JSON.stringify(S));
      c.cards.forEach(function (x) {
        x.img = null;
      });
      localStorage.setItem("kbl_v4", JSON.stringify(c));
    } catch (e2) {}
  }
}

function cc() {
  return S.cards[S.sel];
}

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stars(n) {
  var s = "";

  for (var i = 0; i < 4; i++) {
    s +=
      '<svg class="hs' +
      (i < n ? " on" : "") +
      '" viewBox="0 0 24 24"><polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"/></svg>';
  }

  return s;
}

function vars(o, skip) {
  var s = "";

  for (var k in o) {
    if (skip.indexOf(k) < 0) {
      s += "--" + k + ":" + o[k] + ";";
    }
  }

  return s;
}

function bg(t) {
  return (
    '<svg class="bgs" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="g' +
    t +
    '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" style="stop-color:var(--s1)"/>' +
    '<stop offset=".5" style="stop-color:var(--s2)"/>' +
    '<stop offset="1" style="stop-color:var(--s3)"/>' +
    "</linearGradient></defs>" +
    '<rect width="200" height="280" fill="url(#g' +
    t +
    ')"/>' +
    '<circle cx="100" cy="105" r="44" style="fill:var(--s3)" opacity=".85"/>' +
    '<rect y="170" width="200" height="110" style="fill:var(--s4)"/>' +
    "</svg>"
  );
}

var st = document.getElementById("stage");

function renderCard() {
  var d = cc();
  var ty = TY[d.type];
  var k = SK[ty.k];
  var r = R[d.rar];
  var n = parseFloat((d.pos || "50% 35%").split(" ")[1]) || 35;

  var art = d.img
    ? d.fit
      ? '<img class="bgi" alt="" src="' + d.img + '"><img class="fgi" alt="" src="' + d.img + '">'
      : '<img class="cvr" alt="" src="' + d.img + '">'
    : bg(d.type);

  var cr = crew(d.type);
  var loc = d.type === "location";
  var ev = d.type === "event";
  var fx = d.effect || "auto";


  var mx = cr
    ? Math.max.apply(
        null,
        d.st.map(function (x) {
          return +x[1] || 0;
        })
      )
    : 0;

  var bds = cr
    ? d.st
        .map(function (x) {
          return (
            '<div class="bd' +
            ((+x[1] || 0) === mx ? " pw" : "") +
            '"><small>' +
            esc(x[0]) +
            "</small><b>" +
            esc(x[1]) +
            "</b></div>"
          );
        })
        .join("")
    : "";

  var gl = d.img
    ? ""
    : '<div class="gl' + (r.pop ? " pop" : "") + '"><svg viewBox="0 0 200 140">' + G[d.type] + "</svg></div>";

  var spt = (d.spk ? "<b>" + esc(d.spk) + ":</b> " : "") + esc(d.spt);
  var sp =
    d.spn || d.spt
      ? '<div class="ar"><span class="an">' +
        esc(d.spn) +
        '</span><span class="ty">Special</span></div><div class="at">' +
        spt +
        "</div>"
      : "";

  var top = loc
    ? '<div class="lrow"><div class="bd lim"><small>HEAT LIMIT</small><b>' +
      esc(d.limit) +
      '</b></div><div class="ltx">' +
      sp +
      "</div></div>"
    : cr
      ? '<div class="bds">' + bds + "</div>" + sp
      : sp;

  var cost = loc ? "" : '<div class="cost"><b>' + esc(d.cost) + "</b></div>";
  var pips = cr ? '<span class="pips">' + stars(+d.heat) + "</span>" : "";
  var sub = [d.sub, d.variant].filter(Boolean).join(" · ");

  st.innerHTML =
    '<div class="wrap" data-fx="' + esc(fx) + '" style="--r1:' +
    r.r1 +
    ";--r2:" +
    r.r2 +
    ";--rw:" +
    r.rw +
    ";--hl:" +
    r.hl +
    ";--foil:" +
    r.f +
    '"><div class="card ' +
    d.rar +
    ' k-' +
    esc(fx) +
    '"><div class="face" data-skin="' +
    ty.k +
    '" style="' +
    vars(k, ["n", "h"]) +
    "--ty:" +
    (10 + n * 0.35).toFixed(1) +
    ";--pos:" +
    esc(d.pos || "50% 35%") +
    '">' +
    '<div class="artl">' +
    art +
    '</div><div class="foil"></div><i class="fxl a"></i><i class="fxl b"></i><i class="fxl c"></i>' +
    gl +

    (k.bk ? '<div class="vf"></div>' : "") +
    '<div class="hd' +
    (loc ? " nc" : "") +
    '">' +
    cost +
    '<div class="ht"><div class="kind">' +
    ty.l +
    '</div><div class="title">' +
    esc(d.name) +
    '</div><div class="sr"><span>' +
    esc(sub) +
    "</span>" +
    pips +
    "</div></div></div>" +
    '<div class="pn' +
    (ev ? " ev" : "") +
    '">' +
    top +
    '<div class="ft"><span class="no">' +
    esc(d.no) +
    "<i>/" +
    esc(S.total) +
    '</i></span><span class="rs">' +
    r.s +
    '</span><span class="fm">Fan-made · Unofficial</span></div></div>' +
    "</div></div></div>";

  var tl = st.querySelector(".title");
  var fs = 8.4;

  tl.style.fontSize = fs + "cqw";

  while (tl.scrollWidth > tl.clientWidth && fs > 4.4) {
    fs -= 0.4;
    tl.style.fontSize = fs + "cqw";
  }
}

function sel(i) {
  S.sel = i;
  save();
  renderAll();
}

function btn(id, items, selIdx, fn, col) {
  var b = document.getElementById(id);

  b.innerHTML = "";

  items.forEach(function (it, i) {
    var e = document.createElement("button");
    e.textContent = it;
    e.setAttribute("aria-pressed", i === selIdx);
    e.style.setProperty("--b", col(i));
    e.onclick = function () {
      fn(i);
    };
    b.appendChild(e);
  });
}

function renderSel() {
  var sl = document.getElementById("cardsel");

  sl.innerHTML = S.cards
    .map(function (c, i) {
      return (
        '<option value="' +
        i +
        '"' +
        (i === S.sel ? " selected" : "") +
        ">" +
        esc(c.no) +
        " · " +
        esc(c.name) +
        (c.variant ? " (" + esc(c.variant) + ")" : "") +
        "</option>"
      );
    })
    .join("");

  var ks = Object.keys(R);

  btn(
    "rar",
    ks.map(function (x) {
      return R[x].n;
    }),
    ks.indexOf(cc().rar),
    function (i) {
      cc().rar = ks[i];
      save();
      renderCard();
      renderSel();
    },
    function (i) {
      return R[ks[i]].r1;
    }
  );

  var h =
    '<table class="tb"><tr><th>#</th><th>Name</th><th>Cost</th><th>Stats</th><th>Heat</th><th>Rar</th><th>Art</th></tr>';

  S.cards.forEach(function (c, i) {
    var cr = crew(c.type);
    var statCell = cr
      ? c.st
          .map(function (s) {
            return esc(s[1]);
          })
          .join("/")
      : c.type === "location"
        ? "Limit " + esc(c.limit)
        : "-";

    h +=
      '<tr data-i="' +
      i +
      '"' +
      (i === S.sel ? ' class="on"' : "") +
      "><td>" +
      esc(c.no) +
      '</td><td><u style="background:' +
      SK[TY[c.type].k].ac +
      '"></u>' +
      esc(c.name) +
      "</td><td>" +
      (c.type === "location" ? "-" : esc(c.cost)) +
      "</td><td>" +
      statCell +
      "</td><td>" +
      (cr ? esc(c.heat) : "-") +
      "</td><td>" +
      R[c.rar].s +
      "</td><td>" +
      esc(c.art || "None") +
      "</td></tr>";
  });

  document.getElementById("tbl").innerHTML = h + "</table>";
}

function fld(l, h, c) {
  return '<label class="' + (c || "") + '">' + l + h + "</label>";
}

function opts(arr, cur, lab) {
  return arr
    .map(function (x) {
      return (
        '<option value="' +
        x +
        '"' +
        (String(cur) === String(x) ? " selected" : "") +
        ">" +
        (lab ? lab(x) : x) +
        "</option>"
      );
    })
    .join("");
}

function msg(t) {
  var m = document.getElementById("msg");
  if (m) m.textContent = t || "";
}

function buildEditor() {
  var d = cc();
  var o = "";
  var cr = crew(d.type);
  var loc = d.type === "location";

  /* High-use controls stay together at the top of the editor. */
  o +=
    '<div class="quick-hub"><div class="quick-row"><label class="up-btn">Upload card art<input type="file" accept="image/*" id="f_img" hidden></label><button id="b_rm" class="sub-btn" type="button">Remove art</button><button id="b_exp" class="exp-btn" type="button">Export PNG</button></div><div class="quick-row"><div class="quick-field">' +
    fld("Visual effect", '<select id="f_effect">' + opts(Object.keys(FX), d.effect || "auto", function (x) { return FX[x].n; }) + "</select>") +
    '</div><div class="quick-field">' +
    fld("Art focus", '<input id="f_pos" type="range" min="0" max="100" value="' + (parseFloat((d.pos || "50% 35%").split(" ")[1]) || 35) + '">') +
    '</div></div></div><hr class="editor-divider">';

  o += fld("Card name", '<input id="f_name" value="' + esc(d.name) + '">', "full");
  o += fld(
    "Card type",
    '<select id="f_type">' +
      opts(Object.keys(TY), d.type, function (x) {
        return TY[x].l;
      }) +
      "</select>"
  );
  o += loc
    ? fld(
        "Heat limit (Busted at)",
        '<input id="f_lim" type="number" min="3" max="9" value="' + esc(d.limit) + '">'
      )
    : fld(
        "Cost",
        '<input id="f_cost" type="number" min="0" max="9" value="' + esc(d.cost) + '">'
      );
  o += fld("Subtype (Driver, Long Gun, Heist...)", '<input id="f_sub" value="' + esc(d.sub) + '">');
  o += fld("Variant name (blank for base card)", '<input id="f_var" value="' + esc(d.variant) + '">');

  if (cr) {
    o += fld("Heat (pips, 0 to 4)", '<select id="f_heat">' + opts([0, 1, 2, 3, 4], d.heat) + "</select>");
  }

  o += fld("Card number", '<input id="f_no" value="' + esc(d.no) + '">');
  o += fld("Tags (comma separated, used by Specials)", '<input id="f_tags" value="' + esc(d.tags) + '">', "full");
  o += fld(
    "Art status",
    '<select id="f_art">' +
      opts(["None", "Screenshot", "Draft", "Restyled", "Final"], d.art || "None") +
      "</select>"
  );

  if (cr) {
    o +=
      '<div class="full"><b style="font-size:13px">Stats: label and value (1-10). The highest is the card\u2019s Power.</b><div class="st3">' +
      [0, 1, 2]
        .map(function (i) {
          return (
            '<div><input id="f_sl' +
            i +
            '" maxlength="6" aria-label="Stat ' +
            (i + 1) +
            ' label" value="' +
            esc(d.st[i][0]) +
            '"><input id="f_sv' +
            i +
            '" type="number" min="0" max="10" aria-label="Stat ' +
            (i + 1) +
            ' value" value="' +
            esc(d.st[i][1]) +
            '"></div>'
          );
        })
        .join("") +
      "</div></div>";
  }

  o += fld(
    "Special timing",
    '<select id="f_spk">' +
      opts(["", "When played", "Ongoing"], d.spk || "", function (x) {
        return x || "(none)";
      }) +
      "</select>"
  );
  o += fld("Special name", '<input id="f_spn" value="' + esc(d.spn) + '">');
  o += fld("Special description", '<textarea id="f_spt">' + esc(d.spt) + "</textarea>", "full");
  o += fld("Flavour text (shown when you tap the card)", '<textarea id="f_fl">' + esc(d.fl) + "</textarea>", "full");
  o += fld("Cards in set", '<input id="f_tot" type="number" min="1" value="' + esc(S.total) + '">');
  o +=
    '<div class="full acts"><button id="b_dup" style="--b:#4ff0ff" type="button">Duplicate</button><button id="b_del" style="--b:#ff3b4a" type="button">Delete</button><button id="b_rst" style="--b:#888" type="button">Reset all</button><span class="msg" id="msg"></span></div>';

  document.getElementById("ed").innerHTML = o;

  function bind(id, fn) {
    var e = document.getElementById(id);
    if (!e) return;
    e.oninput = function () {
      fn(e.value);
      save();
      renderCard();
      renderSel();
    };
  }

  bind("f_name", function (v) { d.name = v; });
  bind("f_cost", function (v) { d.cost = v; });
  bind("f_lim", function (v) { d.limit = v; });
  bind("f_sub", function (v) { d.sub = v; });
  bind("f_var", function (v) { d.variant = v; });
  bind("f_heat", function (v) { d.heat = +v; });
  bind("f_no", function (v) { d.no = v; });
  bind("f_spk", function (v) { d.spk = v; });
  bind("f_spn", function (v) { d.spn = v; });
  bind("f_spt", function (v) { d.spt = v; });
  bind("f_fl", function (v) { d.fl = v; });
  bind("f_tot", function (v) { S.total = +v || 15; });
  bind("f_tags", function (v) { d.tags = v; });
  bind("f_pos", function (v) { d.pos = "50% " + v + "%"; });

  [0, 1, 2].forEach(function (i) {
    bind("f_sl" + i, function (v) { d.st[i][0] = v; });
    bind("f_sv" + i, function (v) { d.st[i][1] = v; });
  });

  document.getElementById("f_effect").onchange = function () {
    d.effect = this.value;
    save();
    renderCard();
  };

  document.getElementById("f_art").onchange = function () {
    d.art = this.value;
    save();
    renderSel();
  };

  document.getElementById("f_type").onchange = function () {
    d.type = this.value;
    var df = TY[d.type].d;
    d.st = df.map(function (l, i) {
      return [l, (d.st && d.st[i] && +d.st[i][1]) || 5];
    });
    if (!d.limit) d.limit = 6;
    if (!df.length) d.heat = 0;
    save();
    renderAll();
  };

  document.getElementById("f_img").onchange = function (e) {
    var f = e.target.files[0];
    if (f) loadImg(f);
  };

  document.getElementById("b_rm").onclick = function () {
    d.img = null;
    d.fit = 0;
    save();
    renderCard();
  };

  document.getElementById("b_exp").onclick = exportPng;

  document.getElementById("b_dup").onclick = function () {
    var c = JSON.parse(JSON.stringify(d));
    S.cards.splice(S.sel + 1, 0, c);
    S.sel++;
    save();
    renderAll();
  };

  document.getElementById("b_del").onclick = function () {
    if (S.cards.length < 2) {
      msg("Keep at least one card");
      return;
    }
    S.cards.splice(S.sel, 1);
    S.sel = Math.max(0, S.sel - 1);
    save();
    renderAll();
  };

  document.getElementById("b_rst").onclick = function () {
    try {
      localStorage.removeItem("kbl_v4");
    } catch (e) {}
    location.reload();
  };
}
function loadImg(file) {
  var fr = new FileReader();

  fr.onload = function () {
    var im = new Image();

    im.onload = function () {
      var s = Math.min(1, 1100 / Math.max(im.naturalWidth, im.naturalHeight));
      var c = document.createElement("canvas");

      c.width = Math.round(im.naturalWidth * s);
      c.height = Math.round(im.naturalHeight * s);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);

      var d = cc();
      d.img = c.toDataURL("image/jpeg", 0.86);
      d.fit = im.naturalWidth / im.naturalHeight > 0.9 ? 1 : 0;

      save();
      renderCard();
    };

    im.src = fr.result;
  };

  fr.readAsDataURL(file);
}

function renderPng() {
  return new Promise(function (res, rej) {
    var w = 340;
    var h = Math.round((w * 88) / 63);
    var wrap = st.querySelector(".wrap").cloneNode(true);

    ["--px", "--py", "--rx", "--ry", "--spark"].forEach(function (p) {
      wrap.style.removeProperty(p);
    });

    wrap.style.cssText +=
      ";filter:none;perspective:none;cursor:auto;width:" + w + "px;height:" + h + "px";

    exportAssets(wrap)
      .then(function (r) {
        return r.text();
      })
      .then(function (css) {
        var xml =
          '<svg xmlns="http://www.w3.org/2000/svg" width="' +
          w +
          '" height="' +
          h +
          '"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style><![CDATA[' +
          css +
          "]]></style>" +
          new XMLSerializer().serializeToString(wrap) +
          "</div></foreignObject></svg>";

        var im = new Image();

        im.onload = function () {
          setTimeout(function () {
            var s = 3;
            var c = document.createElement("canvas");

            c.width = w * s;
            c.height = h * s;
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);

            try {
              c.toBlob(function (b) {
                b ? res(b) : rej(new Error("render"));
              }, "image/png");
            } catch (e) {
              rej(e);
            }
          }, 150);
        };

        im.onerror = function () {
          rej(new Error("render"));
        };

        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
      })
      .catch(rej);
  });
}

function exportPng() {
  var d = cc();
  msg("Rendering...");

  renderPng()
    .then(function (b) {
      var fn =
        ((d.name || "card") + "-" + (d.no || ""))
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") + ".png";

      if (DL) {
        DL.save({ filename: fn, data: b })
          .then(function () {
            msg("Saved");
          })
          .catch(function (e) {
            msg(e && e.code === "declined" ? "Cancelled" : "Couldn't save here");
          });
      } else {
        var m = document.getElementById("md");
        var u = URL.createObjectURL(b);

        m.innerHTML =
          '<div class="mb"><h3>Your card</h3><img alt="Exported card" src="' +
          u +
          '" style="width:100%;border-radius:8px"><p style="font-size:14px;opacity:.8">Press and hold the image to save it. Tap outside to close.</p></div>';
        m.hidden = false;
        msg("");
      }
    })
    .catch(function () {
      msg("Couldn't render the card");
    });
}

function inspect() {
  var d = cc();
  var r = R[d.rar];
  var m = document.getElementById("md");
  var cr = crew(d.type);

  var nums =
    d.type === "location"
      ? "Heat limit " + esc(d.limit)
      : "Cost " +
        esc(d.cost) +
        (cr
          ? " · Heat " +
            esc(d.heat) +
            " · " +
            d.st
              .map(function (x) {
                return esc(x[0]) + " " + esc(x[1]);
              })
              .join(" · ")
          : "");

  m.innerHTML =
    '<div class="mb" style="--a:' +
    SK[TY[d.type].k].ac +
    '"><h3>' +
    esc(d.name) +
    "</h3><p><b>" +
    TY[d.type].l +
    " · " +
    esc([d.sub, d.variant].filter(Boolean).join(" · ")) +
    "</b></p><p>" +
    nums +
    "</p>" +
    (d.spn || d.spt
      ? "<p><b>" +
        esc(d.spn) +
        ":</b> " +
        (d.spk ? esc(d.spk) + ". " : "") +
        esc(d.spt) +
        "</p>"
      : "") +
    (d.tags ? "<p>Tags: " + esc(d.tags) + "</p>" : "") +
    (d.fl ? "<p><i>" + esc(d.fl) + "</i></p>" : "") +
    "<p>" +
    esc(d.no) +
    "/" +
    esc(S.total) +
    " · " +
    r.n +
    " " +
    r.s +
    " · Art: " +
    esc(d.art || "None") +
    '</p><p style="opacity:.7;font-size:14px">Fan-made, unofficial. Tap anywhere to close.</p></div>';

  m.hidden = false;
}

function sheet() {
  var h =
    "<h2>Layout</h2><ol><li>Art runs edge to edge. No box around it.</li><li>Header: cost badge, card type, name, then subtype and variant with Heat pips (0 to 4).</li><li>Crew cards: three hex stat badges. The highest glows gold: that is the card\u2019s Power.</li><li>Locations: one big Heat Limit badge and a rule. No cost, no stat badges.</li><li>Events: no badges and no Heat pips, with bigger Special text.</li><li>Special: timing (When played or Ongoing), name, then what it does.</li><li>Footer: card number, rarity symbol, fan-made tag. Flavour text is in the tap-to-inspect view.</li></ol><h2>Type skins</h2>";

  Object.keys(TY).forEach(function (x) {
    var t = TY[x];
    var k = SK[t.k];

    h +=
      '<div class="sk"><b>' +
      t.l +
      " · " +
      k.n +
      " · " +
      (t.d.length ? t.d.join(" / ") : x === "location" ? "Heat Limit" : "No stats") +
      '</b><span style="flex:1 1 100%;font-size:13px">' +
      k.h +
      "</span>";

    ["bg", "ac", "ac2", "gl"].forEach(function (c) {
      h += '<i><u style="background:' + k[c] + '"></u>' + k[c] + "</i>";
    });

    h += "</div>";
  });

  h += "<h2>Rarity</h2><ul>";

  Object.keys(R).forEach(function (x) {
    h += "<li><b>" + R[x].n + " " + R[x].s + "</b>: " + R[x].d + "</li>";
  });

  h +=
    '</ul><h2>Art</h2><p style="margin:0">Portrait 5:7, subject in the top 60%, calm lower third. Landscape images are fitted across the card with a blurred fill.</p>';

  document.getElementById("sheet").innerHTML = h;
}

function exportJson() {
  var o = {
    set: { code: "KBL", total: S.total },
    cards: S.cards.map(function (c) {
      var cardData = {
        number: c.no,
        type: c.type,
        name: c.name,
        subtype: c.sub,
        variant: c.variant,
        tags: (c.tags || "")
          .split(",")
          .map(function (t) {
            return t.trim();
          })
          .filter(Boolean),
        rarity: c.rar,
        special: { timing: c.spk, name: c.spn, text: c.spt },
        flavour: c.fl,
        art: { status: c.art || "None", file: "" }
      };

      if (c.type === "location") {
        cardData.heatLimit = +c.limit;
      } else {
        cardData.cost = +c.cost;

        if (crew(c.type)) {
          cardData.stats = c.st.map(function (s) {
            return { label: s[0], value: +s[1] };
          });
          cardData.heat = +c.heat;
        }
      }

      return cardData;
    })
  };

  var txt = JSON.stringify(o, null, 2);

  if (DL) {
    DL.save({ filename: "kablamity-cards.json", data: txt }).catch(function () {});
  } else {
    var m = document.getElementById("md");
    m.innerHTML =
      '<div class="mb" onclick="event.stopPropagation()"><h3>Card data</h3><textarea readonly style="width:100%;height:240px;font:12px monospace">' +
      esc(txt) +
      '</textarea><p style="font-size:14px;opacity:.8">Select all and copy. Tap outside to close.</p></div>';
    m.hidden = false;
  }
}

document.getElementById("cardsel").onchange = function () {
  sel(+this.value);
};

document.getElementById("pv").onclick = function () {
  sel((S.sel + S.cards.length - 1) % S.cards.length);
};

document.getElementById("nx").onclick = function () {
  sel((S.sel + 1) % S.cards.length);
};

document.getElementById("nw").onclick = function () {
  S.cards.push(
    C(
      "character",
      "New Card",
      3,
      "",
      "",
      1,
      [["HP", 5], ["STA", 5], ["FOC", 5]],
      "",
      "",
      "",
      "",
      pad(S.cards.length + 1),
      "common"
    )
  );
  S.sel = S.cards.length - 1;
  save();
  renderAll();
};

document.getElementById("tbl").onclick = function (e) {
  var r = e.target.closest("tr[data-i]");
  if (r) sel(+r.dataset.i);
};

document.getElementById("b_json").onclick = exportJson;

function renderAll() {
  renderSel();
  renderCard();
  buildEditor();
}

var tg = { x: 0.5, y: 0.5 };
var cu = { x: 0.5, y: 0.5 };
var gy = false;

function cl(v) {
  return Math.max(0, Math.min(1, v));
}

window.addEventListener("deviceorientation", function (e) {
  if (e.gamma == null || e.beta == null) return;
  gy = true;
  tg.x = cl(0.5 + e.gamma / 60);
  tg.y = cl(0.5 + (e.beta - 45) / 60);
});

st.addEventListener("pointermove", function (e) {
  if (gy) return;
  var c = st.querySelector(".card");
  if (!c) return;
  var b = c.getBoundingClientRect();
  tg.x = cl((e.clientX - b.left) / b.width);
  tg.y = cl((e.clientY - b.top) / b.height);
});

st.addEventListener("pointerleave", function () {
  if (!gy) {
    tg.x = 0.5;
    tg.y = 0.5;
  }
});

st.addEventListener("click", function (e) {
  if (e.target.closest(".wrap")) inspect();
});

document.getElementById("md").addEventListener("click", function () {
  this.hidden = true;
});

function tick() {
  cu.x += (tg.x - cu.x) * 0.12;
  cu.y += (tg.y - cu.y) * 0.12;

  var c = st.querySelector(".wrap");

  if (c) {
    c.style.setProperty("--px", cu.x.toFixed(3));
    c.style.setProperty("--py", cu.y.toFixed(3));
    c.style.setProperty("--rx", ((0.5 - cu.y) * 16).toFixed(2) + "deg");
    c.style.setProperty("--ry", ((cu.x - 0.5) * 20).toFixed(2) + "deg");
    c.style.setProperty("--spark", cl((Math.abs(cu.x - 0.5) - 0.22) * 6).toFixed(2));
  }

  requestAnimationFrame(tick);
}

tick();

if (
  window.DeviceOrientationEvent &&
  typeof DeviceOrientationEvent.requestPermission === "function"
) {
  var mb = document.createElement("button");
  mb.textContent = "Enable tilt";
  mb.style.setProperty("--b", "#ff4fa8");
  mb.onclick = function () {
    DeviceOrientationEvent.requestPermission().then(function (r) {
      if (r === "granted") mb.remove();
    });
  };
  document.getElementById("rar").appendChild(mb);
}

if (window.claude && claude.use) {
  claude
    .use("downloads")
    .then(function (d) {
      DL = d;
    })
    .catch(function () {});
}

renderAll();
sheet();

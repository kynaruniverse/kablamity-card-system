/* ==========================================================================
   Kablamity Card Studio — set1-data.js
   Set 1: The Leonida Collection — 50 cards, schema v5.0
   Cards marked [author-fill] were not detailed in the roster.
   ========================================================================== */

(function (KBL) {
  'use strict';

  const FX_DEFAULT = {
    Common: 'none',
    Uncommon: 'refractive_prism',
    Rare: 'neon_edge_sweep',
    Epic: 'afterburn_aura',
    Legendary: 'cosmic_starlight'
  };

  const DECK_LIMIT = {
    Common: 4, Uncommon: 3, Rare: 3, Epic: 2, Legendary: 2
  };

  function card(o) {
    const num = String(o.num).padStart(3, '0');
    const id = 'c' + num;
    const isRule = o.typ === 'Location' || o.typ === 'Event';
    const deckLimit = o.deckLimit != null
      ? o.deckLimit
      : o.typ === 'Location' ? 1
      : o.typ === 'Event'    ? 3
      : DECK_LIMIT[o.rar];

    const c = {
      schemaVersion: '5.0',
      id: id,
      num: 'KBL-' + num + '/050',
      nam: o.nam,
      sub: o.sub || '',
      typ: o.typ,
      rar: o.rar,
      cst: o.cst != null ? o.cst : 0,
      heat: o.heat != null ? o.heat : 0,
      deckLimit: deckLimit,
      spk: o.spk || 'NONE',
      txt: o.txt || 'No special rule.',
      flv: o.flv || '',
      st: isRule ? [] : (o.st || [0, 0, 0]),
      tags: o.tags || [],
      fx: o.fx || FX_DEFAULT[o.rar] || 'none',
      _artId: null,
      variantName: 'Default Release',
      variants: [],
      cardBackId: 'back_vice_city_classic',
      artStatus: 'pending',
      setDecision: 'keep'
    };

    if (o.typ === 'Location') {
      c.heatLimit = o.heatLimit != null ? o.heatLimit : 5;
    }

    return c;
  }

  KBL.SET1 = [

    /* ---------------------------- Characters ---------------------------- */

    card({
      num: 1, nam: 'Lucia Caminos', sub: 'Protagonist',
      typ: 'Character', rar: 'Legendary',
      cst: 3, heat: 2,
      spk: 'ONGOING',
      txt: 'Relationship — Jason: Gain +2 FOC while Jason is active on your field.',
      flv: "We're gonna get through this. Together.",
      st: [9, 7, 9],
      tags: ['Vice City', 'Protagonist']
    }),

    card({
      num: 2, nam: 'Jason Duval', sub: 'Protagonist',
      typ: 'Character', rar: 'Legendary',
      cst: 3, heat: 2,
      spk: 'ONGOING',
      txt: 'Relationship — Lucia: Gain +2 STA while Lucia is active on your field.',
      flv: "I've got your back. Always.",
      st: [8, 9, 7],
      tags: ['Vice City', 'Protagonist']
    }),

    card({
      num: 3, nam: 'Cal Hampton', sub: 'Getaway Driver',
      typ: 'Character', rar: 'Rare',
      cst: 2, heat: 1,
      spk: 'ONGOING',
      txt: 'Floor It: Your active Vehicle in this lane gains +2 SPD.',
      flv: 'Keep your head down and let me handle the cops.',
      st: [6, 8, 5],
      tags: ['Vice City', 'Driver']
    }),

    card({
      num: 4, nam: 'President Russo', sub: 'Bunker Warlord',
      typ: 'Character', rar: 'Epic',
      cst: 4, heat: 2,
      spk: 'ONGOING',
      txt: 'Iron Enforcer: Opponents cannot lower your Heat in this lane.',
      flv: "Freedom isn't bought on Catalan Boulevard. It's defended underground.",
      st: [8, 5, 9],
      tags: ['Vice City', 'Bunker']
    }),

    card({
      num: 5, nam: 'Andrew Node', sub: 'Real Estate Tycoon',
      typ: 'Character', rar: 'Rare',
      cst: 3, heat: 1,
      spk: 'ONGOING',
      txt: 'Capitalist Gain: Gain +1 extra Cash on Turn 4 and Turn 5.',
      flv: 'Every square foot of Vice City has a price tag.',
      st: [5, 6, 8],
      tags: ['Vice City', 'Tycoon']
    }),

    card({
      num: 6, nam: 'Tequesta T-Bone', sub: 'Swamp Outlaw',
      typ: 'Character', rar: 'Uncommon',
      cst: 2, heat: 2,
      spk: 'ONGOING',
      txt: 'Swamp Ambush: Negates all Off-Road terrain penalties in this lane.',
      flv: 'The law stops where the sawgrass starts.',
      st: [7, 7, 4],
      tags: ['Leonida', 'Swamp']
    }),

    card({
      num: 7, nam: 'Vicky Vice', sub: 'Underground Fixer',
      typ: 'Character', rar: 'Uncommon',
      cst: 2, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Clean Slip: Reduces your cumulative Heat in this lane by 1 Star.',
      flv: 'Two grand and a clean vehicle, and you were never here.',
      st: [6, 6, 7],
      tags: ['Vice City', 'Fixer']
    }),

    card({
      num: 8, nam: 'Bait-Shop Billy', sub: 'Kelly County Local',
      typ: 'Character', rar: 'Common',
      cst: 1, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Wrecker Assist: Restores 2 lost ARM to an active Vehicle in this lane.',
      flv: 'Pulls anything out of a Bayside ditch.',
      st: [5, 6, 4],
      tags: ['Kelly County', 'Local']
    }),

    /* ---------------------------- Vehicles ---------------------------- */

    card({
      num: 9, nam: 'Truffade Thrax', sub: 'Supercar',
      typ: 'Vehicle', rar: 'Rare',
      cst: 4, heat: 3,
      spk: 'ONGOING',
      txt: 'Asphalt Apex: +2 Power at an Urban Location, -2 Power at an Off-Road Location.',
      flv: 'The city is a stage. The road is the spotlight.',
      st: [9, 5, 2],
      tags: ['Urban', 'Supercar']
    }),

    card({
      num: 10, nam: 'Hauners Ridgway "Pea Shooter"', sub: 'Armored Escort',
      typ: 'Vehicle', rar: 'Epic',
      cst: 4, heat: 3,
      spk: 'ONGOING',
      txt: "Armored Hull: Other cards' Specials cannot lower this card's Power.",
      flv: 'Slow. Ugly. Bulletproof.',
      st: [4, 9, 5],
      tags: ['Convoy', 'Armored']
    }),

    card({
      num: 11, nam: 'Western Malibu Zombie Bobber', sub: 'Chopper',
      typ: 'Vehicle', rar: 'Epic',
      cst: 2, heat: 1,
      spk: 'ONGOING',
      txt: 'Retro Nostalgia: +2 Power if another Vice City or 80s card is in this Location.',
      flv: 'Chrome, leather, and questionable life choices.',
      st: [7, 4, 3],
      tags: ['80s', 'Chopper']
    }),

    // [author-fill] Declasse Swamp Buggy 4x4 — roster name only
    card({
      num: 12, nam: 'Declasse Swamp Buggy 4x4', sub: 'Off-Road',
      typ: 'Vehicle', rar: 'Common',
      cst: 2, heat: 1,
      spk: 'ONGOING',
      txt: 'Swamp Runner: Unaffected by Off-Road terrain penalties.',
      flv: 'Roof optional. Mud mandatory.',
      st: [6, 6, 5],
      tags: ['Leonida', 'Off-Road']
    }),

    // [author-fill] Grotti Cheetah Classic — roster name only
    card({
      num: 13, nam: 'Grotti Cheetah Classic', sub: 'Sports Car',
      typ: 'Vehicle', rar: 'Uncommon',
      cst: 3, heat: 2,
      spk: 'ONGOING',
      txt: 'Classic Horsepower: +2 TRK at Urban Locations.',
      flv: 'They don\'t make them like they used to.',
      st: [8, 5, 7],
      tags: ['Urban', 'Classic']
    }),

    // [author-fill] Buckingham Maverick — roster name only
    card({
      num: 14, nam: 'Buckingham Maverick', sub: 'Helicopter',
      typ: 'Vehicle', rar: 'Uncommon',
      cst: 3, heat: 2,
      spk: 'WHEN PLAYED',
      txt: "Aerial Recon: Reveal 1 random card in opponent's hand.",
      flv: 'See everything. Say nothing.',
      st: [5, 6, 9],
      tags: ['Air', 'Recon']
    }),

    // [author-fill] Pegassi Oppressor Retro — roster name only
    card({
      num: 15, nam: 'Pegassi Oppressor Retro', sub: 'Flying Bike',
      typ: 'Vehicle', rar: 'Epic',
      cst: 4, heat: 3,
      spk: 'WHEN PLAYED',
      txt: 'Rocket Boost: Move this card to any Location.',
      flv: 'Parking is a suggestion.',
      st: [9, 6, 8],
      tags: ['Air', 'Retro']
    }),

    // [author-fill] Vapid Heavy Tow Truck — roster name only
    card({
      num: 16, nam: 'Vapid Heavy Tow Truck', sub: 'Utility',
      typ: 'Vehicle', rar: 'Common',
      cst: 2, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Tow Assist: Return a Vehicle from your discard pile to your hand.',
      flv: 'No job too small. No car too proud.',
      st: [4, 8, 5],
      tags: ['Utility', 'Vice City']
    }),

    card({
      num: 17, nam: 'Speeder Speedboat', sub: 'Watercraft',
      typ: 'Vehicle', rar: 'Uncommon',
      cst: 2, heat: 1,
      spk: 'ONGOING',
      txt: 'Water Escape: Reduces active player Heat by 1 Star at Water Locations.',
      flv: 'Essential for cutting through the Leonida Keys.',
      st: [7, 4, 4],
      tags: ['Water', 'Leonida']
    }),

    // [author-fill] Albany Alpha Sedan — roster name only
    card({
      num: 18, nam: 'Albany Alpha Sedan', sub: 'Sedan',
      typ: 'Vehicle', rar: 'Common',
      cst: 1, heat: 1,
      spk: 'ONGOING',
      txt: 'City Commuter: -1 Heat at Urban Locations.',
      flv: 'A sensible car for unsensible people.',
      st: [5, 4, 5],
      tags: ['Urban', 'Sedan']
    }),

    /* ---------------------------- Weapons ---------------------------- */

    card({
      num: 19, nam: 'Hellspawn Comshot 12', sub: 'Combat Shotgun',
      typ: 'Weapon', rar: 'Legendary',
      cst: 3, heat: 3,
      spk: 'ONGOING',
      txt: 'Infernal Burst: +2 Power while you have 3 or more Heat in this Location.',
      flv: 'Two barrels. Zero negotiation.',
      st: [8, 3, 7],
      tags: ['Firearm', 'Shotgun']
    }),

    card({
      num: 20, nam: 'Cold War 556', sub: 'Tactical Rifle',
      typ: 'Weapon', rar: 'Epic',
      cst: 3, heat: 0,
      spk: 'ONGOING',
      txt: 'Ghost Suppression: Your total Heat in this Location is 1 lower.',
      flv: 'Silence speaks louder than muzzle flash.',
      st: [5, 7, 6],
      tags: ['Firearm', 'Stealth']
    }),

    // [author-fill] Mister Mangrove Laird 350 — roster name only
    card({
      num: 21, nam: 'Mister Mangrove Laird 350', sub: 'Marksman Rifle',
      typ: 'Weapon', rar: 'Uncommon',
      cst: 2, heat: 2,
      spk: 'ONGOING',
      txt: 'Bayou Marksman: +2 RNG at Off-Road Locations.',
      flv: 'One shot, one swamp-silenced crack.',
      st: [5, 6, 6],
      tags: ['Firearm', 'Swamp']
    }),

    card({
      num: 22, nam: 'Crabshack VF5', sub: 'Machine Gun',
      typ: 'Weapon', rar: 'Rare',
      cst: 2, heat: 2,
      spk: 'ONGOING',
      txt: 'Swamp Spray: Your Vehicles in this Location take no Off-Road penalty.',
      flv: 'Shells on the floor. Sauce on the ceiling.',
      st: [6, 4, 7],
      tags: ['Firearm', 'Swamp']
    }),

    // [author-fill] Heavy Carbine Rifle — roster name only
    card({
      num: 23, nam: 'Heavy Carbine Rifle', sub: 'Carbine',
      typ: 'Weapon', rar: 'Common',
      cst: 2, heat: 2,
      spk: 'WHEN PLAYED',
      txt: 'Suppressive Fire: Deal 1 Power to a target card in this Location.',
      flv: 'Pew pew, professionally.',
      st: [6, 5, 6],
      tags: ['Firearm', 'Carbine']
    }),

    // [author-fill] Micro SMG Dual-Rig — roster name only
    card({
      num: 24, nam: 'Micro SMG Dual-Rig', sub: 'Submachine Gun',
      typ: 'Weapon', rar: 'Uncommon',
      cst: 2, heat: 2,
      spk: 'ONGOING',
      txt: 'Spray and Pray: +1 Power per Weapon in this Location.',
      flv: 'Accuracy is a state of mind.',
      st: [5, 4, 8],
      tags: ['Firearm', 'SMG']
    }),

    // [author-fill] Tactical Body Armor Mk II — roster name only (Gear)
    card({
      num: 25, nam: 'Tactical Body Armor Mk II', sub: 'Body Armor',
      typ: 'Weapon', rar: 'Common',
      cst: 1, heat: 0,
      spk: 'ONGOING',
      txt: 'Ballistic Vest: Absorb 1 damage each turn.',
      flv: 'Still heavy. Still worth it.',
      st: [3, 8, 3],
      tags: ['Gear', 'Armor']
    }),

    // [author-fill] EMP Tactical Grenade — roster name only (Gear)
    card({
      num: 26, nam: 'EMP Tactical Grenade', sub: 'EMP Grenade',
      typ: 'Weapon', rar: 'Common',
      cst: 1, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Pulse: Disable Vehicles in this Location until end of turn.',
      flv: 'Thrown once. Forgotten forever.',
      st: [5, 4, 5],
      tags: ['Gear', 'Anti-Vehicle']
    }),

    // [author-fill] Heavy Sniper .50 Cal — roster name only
    card({
      num: 27, nam: 'Heavy Sniper .50 Cal', sub: 'Sniper Rifle',
      typ: 'Weapon', rar: 'Rare',
      cst: 4, heat: 3,
      spk: 'WHEN PLAYED',
      txt: 'Long Shot: Deal 3 Power to a target card in another Location.',
      flv: 'One mile, one pull, one story.',
      st: [10, 6, 7],
      tags: ['Firearm', 'Sniper']
    }),

    // [author-fill] Thermal Night Goggles — roster name only (Gear)
    card({
      num: 28, nam: 'Thermal Night Goggles', sub: 'Night Optics',
      typ: 'Weapon', rar: 'Common',
      cst: 1, heat: 0,
      spk: 'ONGOING',
      txt: 'Night Vision: Ignore Stealth abilities in this Location.',
      flv: 'Everybody glows in the dark.',
      st: [4, 5, 5],
      tags: ['Gear', 'Optics']
    }),

    /* ---------------------------- Contacts ---------------------------- */

    card({
      num: 29, nam: 'Dr. Merle', sub: 'Stranger & Freak',
      typ: 'Contact', rar: 'Rare',
      cst: 2, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'The Final Flush: Give +1 Power to each Character you have in this Location.',
      flv: 'Sanitation is a state of mind.',
      st: [3, 6, 4],
      tags: ['Stranger', 'Medic']
    }),

    card({
      num: 30, nam: 'Kyle McKittrick', sub: 'Stranger & Freak',
      typ: 'Contact', rar: 'Epic',
      cst: 2, heat: 3,
      spk: 'WHEN PLAYED',
      txt: 'Chemical Frenzy: Give +2 Power to your highest-Power card here, then add 1 Heat here.',
      flv: 'Science, in the loosest possible sense.',
      st: [4, 4, 8],
      tags: ['Stranger', 'Chemist']
    }),

    card({
      num: 31, nam: 'Camilo', sub: 'Influencer',
      typ: 'Contact', rar: 'Uncommon',
      cst: 1, heat: 4,
      spk: 'WHEN PLAYED',
      txt: 'Viral Viewers: Move one of your other cards from here to another Location, then add 1 Heat here.',
      flv: 'Going live from a very bad decision.',
      st: [2, 3, 9],
      tags: ['Influencer', 'Viral']
    }),

    // [author-fill] Hay Market Elevator Clown — roster name only
    card({
      num: 32, nam: 'Hay Market Elevator Clown', sub: 'Street Performer',
      typ: 'Contact', rar: 'Common',
      cst: 1, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Cheap Laughs: Gain +1 Cash next turn.',
      flv: 'The elevator is stuck. So is he.',
      st: [5, 5, 4],
      tags: ['Vice City', 'Performer']
    }),

    // [author-fill] Frank (Frank's Waffles) — roster name only
    card({
      num: 33, nam: "Frank (Frank's Waffles)", sub: 'Diner Owner',
      typ: 'Contact', rar: 'Common',
      cst: 1, heat: 0,
      spk: 'WHEN PLAYED',
      txt: 'Home Cooking: Restore 2 HP to a friendly Character in this Location.',
      flv: 'Always open. Never ask what\'s in the syrup.',
      st: [4, 6, 4],
      tags: ['Diner', 'Vice City']
    }),

    // [author-fill] WAiNK Pirate Radio DJ — roster name only
    card({
      num: 34, nam: 'WAiNK Pirate Radio DJ', sub: 'Broadcaster',
      typ: 'Contact', rar: 'Rare',
      cst: 2, heat: 1,
      spk: 'ONGOING',
      txt: 'Pirate Broadcast: +1 Power to all your Events.',
      flv: 'You are listening to the sound of the resistance.',
      st: [4, 7, 6],
      tags: ['Radio', 'Pirate']
    }),

    // [author-fill] Kelly County Crop Duster — roster name only
    card({
      num: 35, nam: 'Kelly County Crop Duster', sub: 'Pilot',
      typ: 'Contact', rar: 'Uncommon',
      cst: 2, heat: 1,
      spk: 'WHEN PLAYED',
      txt: 'Aerial Spray: Reduce Heat at adjacent Locations by 1 Star.',
      flv: 'Low altitude, questionable cargo.',
      st: [5, 5, 7],
      tags: ['Kelly County', 'Pilot']
    }),

    // [author-fill] Black Market Arms Dealer — roster name only
    card({
      num: 36, nam: 'Black Market Arms Dealer', sub: 'Fixer',
      typ: 'Contact', rar: 'Common',
      cst: 2, heat: 2,
      spk: 'WHEN PLAYED',
      txt: 'Under the Table: Search your deck for a Weapon card into your hand.',
      flv: 'No paperwork. No returns. No questions.',
      st: [4, 7, 6],
      tags: ['Fixer', 'Arms']
    }),

    /* ---------------------------- Locations ---------------------------- */

    card({
      num: 37, nam: "President Russo's Sharktooth Bunker", sub: 'Fortified Bunker',
      typ: 'Location', rar: 'Epic',
      heatLimit: 7,
      spk: 'ONGOING',
      txt: 'Deep Storage: Weapons in this Location have +1 Power.',
      flv: 'Concrete teeth, steel jaw.',
      tags: ['Bunker', 'Vice City']
    }),

    card({
      num: 38, nam: 'The Vault Nightclub', sub: 'Nightclub',
      typ: 'Location', rar: 'Uncommon',
      heatLimit: 6,
      spk: 'ONGOING',
      txt: 'Secret Playlist: Heat counts 1 lower for both players here.',
      flv: 'Bass so deep it hides the sirens.',
      tags: ['Nightclub', 'Vice City']
    }),

    // [author-fill] Mile Zero Air Station — roster name only
    card({
      num: 39, nam: 'Mile Zero Air Station', sub: 'Airstrip',
      typ: 'Location', rar: 'Common',
      heatLimit: 5,
      spk: 'ONGOING',
      txt: 'Air Traffic: Vehicles deployed here cost 1 less.',
      flv: 'The last airstrip before the water gets wide.',
      tags: ['Leonida', 'Air']
    }),

    // [author-fill] Flam Art Museum — roster name only
    card({
      num: 40, nam: 'Flam Art Museum', sub: 'Cultural',
      typ: 'Location', rar: 'Uncommon',
      heatLimit: 6,
      spk: 'ONGOING',
      txt: 'Gala Night: Characters here get +1 FOC.',
      flv: 'Culture, and the people who pretend to like it.',
      tags: ['Urban', 'Museum']
    }),

    // [author-fill] McKittrick Farm — roster name only
    card({
      num: 41, nam: 'McKittrick Farm', sub: 'Rural',
      typ: 'Location', rar: 'Common',
      heatLimit: 5,
      spk: 'ONGOING',
      txt: 'Backfields: Off-Road terrain penalties are doubled here.',
      flv: 'Corn, crows, and questionable chemistry.',
      tags: ['Kelly County', 'Farm']
    }),

    // [author-fill] Gullet Marsh Boathouse — roster name only
    card({
      num: 42, nam: 'Gullet Marsh Boathouse', sub: 'Waterfront',
      typ: 'Location', rar: 'Common',
      heatLimit: 5,
      spk: 'ONGOING',
      txt: 'Water Access: Watercraft deployed here get +1 Power.',
      flv: 'Half boat, half shack, half misadventure.',
      tags: ['Water', 'Swamp']
    }),

    // [author-fill] Port Gellhorn Hellhole — roster name only
    card({
      num: 43, nam: 'Port Gellhorn Hellhole', sub: 'Industrial',
      typ: 'Location', rar: 'Rare',
      heatLimit: 7,
      spk: 'ONGOING',
      txt: "Smuggler's Den: When you deploy a Weapon here, gain 1 Cash.",
      flv: 'If you can smell it, you\'re already lost.',
      tags: ['Port', 'Industrial']
    }),

    // [author-fill] Sunlite Motel Room 237 — roster name only
    card({
      num: 44, nam: 'Sunlite Motel Room 237', sub: 'Motel',
      typ: 'Location', rar: 'Common',
      heatLimit: 5,
      spk: 'ONGOING',
      txt: 'No-Tell Motel: Events cost 1 less to play here.',
      flv: 'The TV gets three channels. Two of them are static.',
      tags: ['Urban', 'Motel']
    }),

    /* ---------------------------- Events ---------------------------- */

    card({
      num: 45, nam: 'Scarface Motel Room 237 Raid', sub: 'Movie Tribute',
      typ: 'Event', rar: 'Common',
      cst: 2, heat: 0,
      spk: 'WHEN PLAYED',
      txt: 'Chainsaw Stash: Draw 1 extra Weapon card into your hand upon completion.',
      flv: 'Busting through neon doors for hidden contraband.',
      tags: ['Movie', 'Raid']
    }),

    card({
      num: 46, nam: 'UFO Abduction', sub: 'Paranormal Raid',
      typ: 'Event', rar: 'Common',
      cst: 4, heat: 0,
      spk: 'WHEN PLAYED',
      txt: 'Mothership Beam: If completed without busting, upgrade all stats of an active Character by +1.',
      flv: 'Strange glowing lights over the Kelly County crop fields.',
      tags: ['Paranormal', 'Kelly County']
    }),

    card({
      num: 47, nam: 'Demolition Raid', sub: 'Explosive Raid',
      typ: 'Event', rar: 'Common',
      cst: 3, heat: 0,
      spk: 'WHEN PLAYED',
      txt: 'Bunker Breaker: Reduces the Heat Limit of this Location by 1 Star for both players.',
      flv: 'Breaching heavy concrete walls with shaped charges.',
      tags: ['Raid', 'Explosive']
    }),

    card({
      num: 48, nam: 'WAiNK Viral Leak', sub: 'Hacker Dump',
      typ: 'Event', rar: 'Common',
      cst: 1, heat: 0,
      spk: 'WHEN PLAYED',
      txt: "Data Dump: Look at 2 random cards in your opponent's hand.",
      flv: 'Leaking encrypted files live across Vice City networks.',
      tags: ['Hacker', 'Viral']
    }),

    // [author-fill] Police Sting Operation — roster name only
    card({
      num: 49, nam: 'Police Sting Operation', sub: 'Law Enforcement',
      typ: 'Event', rar: 'Common',
      cst: 3, heat: 0,
      spk: 'WHEN PLAYED',
      txt: "Sting: Tap a target card in opponent's hand. It cannot be played next turn.",
      flv: 'Every deal is bait until proven otherwise.',
      tags: ['Police', 'Sting']
    }),

    // [author-fill] Bank Vault Blowout — roster name only
    card({
      num: 50, nam: 'Bank Vault Blowout', sub: 'Heist',
      typ: 'Event', rar: 'Common',
      cst: 4, heat: 0,
      spk: 'WHEN PLAYED',
      txt: 'Vault Buster: If you control a Weapon in this Location, gain 3 Cash.',
      flv: 'The alarm is silent. The vault is not.',
      tags: ['Heist', 'Vice City']
    })

  ];

  console.log('[KBL.set1] loaded', KBL.SET1.length, 'cards');

})(window.KBL = window.KBL || {});
// characterCatalog.js — the character content catalogue.
//
// Every customizable item is REGISTERED here as metadata; nothing is
// hardcoded into panels. The UI renders whatever this catalogue serves,
// which is how the system scales to 50+ hairstyles per gender, 20+ face
// presets, 10+ colours per palette and large wardrobe libraries without a
// single component change.
//
// ┌─────────────────────────────────────────────────────────────────────┐
// │ CURRENT CONTENT IS TEMPORARY METADATA at production scale. Entries  │
// │ marked with a mesh path point at GLB files that do not exist yet    │
// │ (the stage stays honestly empty; drawers show AWAITING ART). The    │
// │ first entries of each category are the approved-art defaults.       │
// └─────────────────────────────────────────────────────────────────────┘
//
// ── Entry schema ────────────────────────────────────────────────────────
//   id         stable string id — the ONLY thing stored in character state
//   category   face | hair | hairColor | eyeColor | skinTone | facialHair |
//              build | fit | suit | shirt | trousers | shoes | tie | belt |
//              watch | eyewear | pocket | carry | metal | fabric
//   label      display name
//   genders    ['male'], ['female'] or ['male','female'] (compat tags)
//   tags       style tags for drawer filtering/search
//   thumb      thumbnail path or null (null → honest AWAITING ART tile)
//   mesh       GLB path or null (colour/logical entries have none);
//              file naming contract: /avatar/<category>/<id>.glb
//   socket     attachment socket for rigid meshes (see traderAssets.js)
//   skinned    true → bound to the base skeleton
//   hex        swatch colour (colour categories)
//   materials  { MaterialName: '#hex' } tint spec for garments
//   variants   [{ id, label, hex }] material variants where offered
//   morphTargets  morph names this entry drives to 1 (face presets)
//   morphs     { morphName: weight } (builds, fits)
//   unlock     null (available) | { label } career requirement (locked
//              until the career system grants it)
//   curated    true → featured on the main panel's curated row
//   images     preset characters: { fullBody, profile } render paths
//   anchor     preset characters: figure anchors in source px
//              { figTop, feetY, cx } — the stage scales the render so the
//              figure occupies the classic standing position exactly

const C = []
const register = (e) => { C.push(e); return e }

const entry = (category, id, label, over = {}) => register({
  id, category, label,
  genders: ['male', 'female'], tags: [], thumb: null, mesh: null,
  socket: null, skinned: false, hex: null, materials: null, variants: null,
  morphTargets: null, morphs: null, unlock: null, curated: false,
  ...over,
})

const cyc = (arr, i) => arr[i % arr.length]

// ─── PRESET CHARACTERS — produced 2D renders ────────────────────────────
// 40 male (M01-M40) + 40 female (F01-F40) full-body cutout renders. The
// stage grounds each one at runtime by scanning the PNG's alpha channel for
// the sole line and the figure's horizontal centre (renders are framed
// inconsistently) — see CreateTrader.jsx's _measureFootPad/_layoutGround —
// so no per-character anchor data is needed here, unlike the old 5-preset
// set this replaced. `style`/`desc` are look tags for sourcing consistent
// art, not identities: the player names their own trader.
const PRESET_LOOK = {
  male: [
    ['Sharp & Lean', 'Sharp-jawed, close-cropped dark hair, lean build, navy three-piece'],
    ['Shaved & Broad', 'Shaved head, broad shoulders, deep skin tone, charcoal suit'],
    ['Sandy & Athletic', 'Sandy blond swept back, athletic, light stubble, grey suit'],
    ['Moustache & Slick', 'Olive skin, slicked black hair, trim moustache, navy suit'],
    ['Silver & Tall', 'Silver-grey hair, angular face, tall, black suit'],
    ['Curly & Tweed', 'Curly dark hair, medium build, tan skin, brown tweed jacket'],
    ['Ginger & Freckled', 'Ginger hair, freckled, narrow face, forest green tie'],
    ['Side Part & Rimless', 'Jet black hair side part, slim, rimless glasses, charcoal suit'],
    ['Fade & Burgundy', 'Dark skin, tight fade, broad build, burgundy tie'],
    ['Platinum & Square-Jaw', 'Platinum blond, icy blue eyes, square jaw, grey suit'],
    ['Bearded & Bold-Brow', 'Olive skin, thick dark brows, short beard, navy blazer'],
    ['Silver & Patrician', 'Silver hair combed back, patrician features, pinstripe suit'],
    ['Bearded & Warm', 'Brown skin, short beard, warm eyes, tan suit'],
    ['Pale & Angular', 'Pale blond, tall, sharp cheekbones, slate suit'],
    ['Curly & Easy-Smile', 'Light brown skin, curly fade, easy smile, olive suit'],
    ["Widow-Peak & Round Glasses", "Dark hair widow's peak, lean, round glasses, navy suit"],
    ['Shaved-Head & Broad', 'Deep brown skin, clean-shaved head, broad, charcoal suit'],
    ['Boyish & Slim', 'Light brown hair, boyish face, slim, grey blazer'],
    ['Slick & Stocky', 'Dark hair slicked back, heavy brow, stocky, black suit'],
    ['Auburn & Freckled', 'Auburn hair, freckles, medium build, brown suit'],
    ['Bearded & Tall', 'Black hair, trimmed beard, tall, navy suit'],
    ['Ruddy & Stocky', 'Sandy red hair, ruddy complexion, stocky, tweed jacket'],
    ['Angular & Slim', 'Short black hair, angular, slim, charcoal suit'],
    ['Curly & Bespectacled', 'Curly dark hair, glasses, medium build, navy suit'],
    ['Buzzcut & Muscular', 'Tan skin, buzzcut, muscular, olive suit'],
    ['Sharp & Thin', 'Light hair, sharp features, tall and thin, grey suit'],
    ['Groomed & Broad', 'Dark skin, groomed beard, broad shoulders, charcoal suit'],
    ['Pale & Lean', 'Pale blond, clean shaven, lean, slate blazer'],
    ['Wavy & Trim', 'Dark wavy hair, olive skin, trim build, navy suit'],
    ['Low-Fade & Broad', 'Deep skin tone, low fade, tall and broad, charcoal suit'],
    ['Waves & Burgundy', 'Dark curly hair, medium-brown skin, burgundy patterned tie, navy suit'],
    ['Fade & Green', 'Deep skin tone, short fade, athletic build, green patterned tie, navy suit'],
    ['Windswept & Cropped', 'Dark brown wavy hair, tan skin, tall, blue striped tie, navy suit'],
    ['Beard & Burgundy', 'Dark skin, groomed beard, medium build, burgundy tie, navy suit'],
    ['Wavy & Sky-Blue', 'Dark wavy hair, olive skin, sky-blue tie, navy suit'],
    ['Teal & Tan', 'Dark hair swept back, tan skin, teal tie, navy suit'],
    ['Burgundy & Curly', 'Dark curly hair, tan skin, burgundy knit tie, navy suit'],
    ['Striped Navy & Fair', 'Dark brown hair, fair skin, navy-and-burgundy striped tie, navy suit'],
    ['Sandy Curls & Blue-Eyed', 'Sandy blond curls, fair skin, blue eyes, navy dotted tie, navy suit'],
    ['Bearded & Green', 'Dark hair, full dark beard, tan skin, green tie, navy suit'],
  ],
  female: [
    ['Wavy & Sharp-Brow', 'Dark wavy hair, olive skin, sharp brows, black blazer'],
    ['Long Hair & Delicate', 'Long black hair, warm brown skin, delicate features, navy sheath dress'],
    ['Auburn Bob & Freckled', 'Auburn bob, pale skin, freckles, grey blazer'],
    ['Curls & Bold-Cheekbones', 'Deep skin tone, short natural curls, bold cheekbones, burgundy suit'],
    ['Pixie & Sharp-Jaw', 'Platinum blond pixie cut, pale, sharp jaw, charcoal suit'],
    ['Sleek Bob & Angular', 'Sleek black bob, fair skin, angular features, navy suit'],
    ['Low Bun & Red Lip', 'Dark brown hair in a low bun, olive skin, red lip, black dress'],
    ['Hijab & Striking', 'Hijab, warm brown skin, striking eyes, tailored navy suit'],
    ['Long Hair & Minimal', 'Long straight black hair, fair skin, minimal makeup, slate blazer'],
    ['Curly & Athletic', 'Tan skin, dark curly hair, athletic build, olive suit'],
    ['Blond Waves & Tall', 'Light blond waves, pale skin, tall, grey suit'],
    ['Cropped & Statuesque', 'Deep skin tone, short cropped hair, statuesque, charcoal suit'],
    ['Ponytail & Sharp', 'Dark hair in a sleek ponytail, olive skin, sharp features, black suit'],
    ['Bob & Bangs', 'Black bob with bangs, fair skin, slim, navy suit'],
    ['Wavy & Bold-Brow', 'Dark wavy hair, tan skin, bold brows, burgundy blazer'],
    ['Ash Bun & Angular', 'Ash blond bun, pale skin, angular, grey suit'],
    ['Chestnut Waves & Red Lip', 'Chestnut hair in loose waves, fair skin, red lip, black blazer'],
    ['Braided Updo & Tall', 'Deep skin tone, braided updo, tall, navy suit'],
    ['Sleek Bob & Freckled', 'Light brown hair sleek bob, pale skin, freckled, slate suit'],
    ['Side-Swept & Green-Eyed', 'Dark hair side-swept, olive skin, striking green eyes, charcoal suit'],
    ['Slicked Platinum & Sharp', 'Platinum hair slicked back, pale skin, sharp cheekbones, black suit'],
    ['Afro & Bold', 'Deep skin tone, short natural afro, bold presence, burgundy suit'],
    ['Bob & Minimal', 'Dark bob, fair skin, minimal styling, navy blazer'],
    ['Braid & Warm', 'Dark hair in a braid, tan skin, warm eyes, olive suit'],
    ['Silver Pixie & Sharp', 'Silver-blond pixie cut, pale skin, sharp features, grey suit'],
    ['Curly & Athletic II', 'Tan skin, dark curls, athletic build, black suit'],
    ['Waves & Bold-Brow', 'Dark waves, olive skin, bold brows, navy suit'],
    ['Red Curls & Freckled', 'Red hair in loose curls, pale and freckled, slate blazer'],
    ['High Bun & Tall', 'Deep brown skin, sleek high bun, tall, charcoal suit'],
    ['Waves & Statuesque', 'Dark hair in loose waves, olive skin, statuesque, black suit'],
    ['Bob & Blue-Eyed', 'Dark brown bob, fair skin, blue eyes, navy skirt suit'],
    ['Curly & Curvy', 'Deep skin tone, long dark curls, curvy build, navy suit'],
    ['Waves & Warm-Eyed', 'Long dark hair, warm brown skin, striking eyes, navy suit'],
    ['Short Curls & Sharp', 'Short dark curls, fair skin, sharp features, navy suit'],
    ['Waves & Delicate', 'Dark wavy bob, fair skin, delicate features, navy suit'],
    ['Curly Updo & Warm', 'Deep skin tone, curly top-knot, warm eyes, navy suit'],
    ['Waves & Soft-Lit', 'Dark brown waves, olive skin, soft features, navy skirt suit'],
    ['Ponytail & Tie', 'Platinum blond ponytail, fair skin, navy tie, navy suit'],
    ['Waves & Bright-Eyed', 'Dark brown waves, fair skin, bright eyes, navy suit'],
    ['Curly Blond & Bold', 'Long blond curls, fair skin, striking eyes, navy suit'],
  ],
}
;['male', 'female'].forEach(g => {
  PRESET_LOOK[g].forEach(([style, desc], i) => {
    const id = (g === 'male' ? 'M' : 'F') + String(i + 1).padStart(2, '0')
    entry('preset', id, style, {
      genders: [g],
      tags: ['classic'],
      style, desc,
      thumb: null,
      images: {
        fullBody: `/characters/${id}/commodex_${id}_cutout_22-29.png`,
        profile: null,
      },
      curated: i < 5,
    })
  })
})

// ─── FACE — 22 presets per gender ───────────────────────────────────────
const FACE_TAGS = ['angular', 'soft', 'defined', 'mature', 'youthful']
;['male', 'female'].forEach(g => {
  for (let i = 1; i <= 22; i++) {
    const isApproved = g === 'male' && i <= 6
    entry('face', `face_${g[0]}_${String(i).padStart(2, '0')}`, `Preset ${String(i).padStart(2, '0')}`, {
      genders: [g],
      tags: [cyc(FACE_TAGS, i - 1)],
      thumb: isApproved ? `/studio/thumbs/face-${i - 1}.jpg` : null,
      morphTargets: isApproved ? [`face_${i - 1}`] : [`face_${g[0]}_${String(i).padStart(2, '0')}`],
      curated: i <= 5,
    })
  }
})

// ─── HAIR — 54 male / 52 female ─────────────────────────────────────────
const HAIR_M_APPROVED = ['Classic Wave', 'Loose Medium', 'Slick Back', 'Textured Crop', 'Full Volume', 'Buzz']
HAIR_M_APPROVED.forEach((label, i) => {
  entry('hair', `hair_m_${String(i + 1).padStart(2, '0')}`, label, {
    genders: ['male'], tags: ['classic', i === 5 ? 'short' : 'medium'],
    thumb: `/studio/thumbs/hair-${i}.jpg`,
    mesh: `/avatar/hair/hair_m_${String(i + 1).padStart(2, '0')}.glb`, socket: 'socket_head',
    curated: i < 5,
  })
})
const HAIR_M_NAMES = ['Executive Taper', 'Side Part', 'Ivy League', 'Undercut', 'Wavy Flow', 'French Crop', 'Modern Quiff', 'Pompadour', 'Crew Cut', 'High Fade', 'Low Fade', 'Loose Curls', "Gentleman's Sweep", 'Natural Coil', "Widow's Peak", 'Salt Crop']
const HAIR_TAG = ['short', 'medium', 'long', 'textured']
HAIR_M_NAMES.forEach((name, n) => {
  for (let v = 1; v <= 3; v++) {
    entry('hair', `hair_m_${name.toLowerCase().replace(/[^a-z]+/g, '_')}_${v}`, `${name} ${['I', 'II', 'III'][v - 1]}`, {
      genders: ['male'], tags: [cyc(HAIR_TAG, n)],
      mesh: `/avatar/hair/hair_m_${name.toLowerCase().replace(/[^a-z]+/g, '_')}_${v}.glb`, socket: 'socket_head',
      unlock: name === 'Salt Crop' && v === 3 ? { label: 'Reach Partner rank' } : null,
    })
  }
})
const HAIR_F_NAMES = ['Sleek Bob', 'Long Straight', 'Soft Waves', 'French Twist', 'Low Chignon', 'High Ponytail', 'Layered Lob', 'Curtain Bangs', 'Pixie', 'Braided Crown', 'Loose Curls', 'Blowout', 'Slick Bun', 'Side Sweep', 'Glass Hair', 'Shoulder Flip', 'Natural Curls']
HAIR_F_NAMES.forEach((name, n) => {
  for (let v = 1; v <= 3; v++) {
    entry('hair', `hair_f_${name.toLowerCase().replace(/[^a-z]+/g, '_')}_${v}`, `${name} ${['I', 'II', 'III'][v - 1]}`, {
      genders: ['female'], tags: [cyc(HAIR_TAG, n)],
      mesh: `/avatar/hair/hair_f_${name.toLowerCase().replace(/[^a-z]+/g, '_')}_${v}.glb`, socket: 'socket_head',
      curated: n < 5 && v === 1,
    })
  }
})
entry('hair', 'hair_f_classic_bun', 'Classic Bun', {
  genders: ['female'], tags: ['short'],
  mesh: '/avatar/hair/hair_f_classic_bun.glb', socket: 'socket_head',
})

// ─── COLOUR PALETTES ────────────────────────────────────────────────────
const HAIR_COLORS = [
  ['hc_espresso', 'Espresso', '#191310'], ['hc_black', 'Black', '#0C0A08'],
  ['hc_chestnut', 'Chestnut', '#3A2418'], ['hc_ash_brown', 'Ash Brown', '#6E5F4E'],
  ['hc_auburn', 'Dark Auburn', '#4A2018'], ['hc_copper', 'Copper', '#8A4A26'],
  ['hc_golden', 'Golden Blonde', '#B08D52'], ['hc_ash_blonde', 'Ash Blonde', '#A69C86'],
  ['hc_platinum', 'Platinum', '#D8D2C4'], ['hc_silver', 'Silver', '#9C9C98'],
  ['hc_salt_pepper', 'Salt & Pepper', '#6A665F'], ['hc_jet', 'Jet', '#14161C'],
]
HAIR_COLORS.forEach(([id, label, hex], i) => entry('hairColor', id, label, { hex, curated: i < 6 }))

const EYE_COLORS = [
  ['ec_brown', 'Brown', '#4A2E1A'], ['ec_dark_brown', 'Dark Brown', '#2E1C10'],
  ['ec_hazel', 'Hazel', '#6A4A22'], ['ec_amber', 'Amber', '#8A5A20'],
  ['ec_green', 'Green', '#4A6236'], ['ec_emerald', 'Emerald', '#2E5A40'],
  ['ec_blue', 'Blue', '#3A5A78'], ['ec_steel', 'Steel Blue', '#56708A'],
  ['ec_grey', 'Grey', '#6E7276'], ['ec_dark_grey', 'Dark Grey', '#4A4E52'],
]
EYE_COLORS.forEach(([id, label, hex], i) => entry('eyeColor', id, label, { hex, curated: i < 5 }))

const SKINS = ['#E8C9AE', '#D8AE92', '#BE8E6E', '#A97C60', '#9A6A4E', '#86583C', '#74482F', '#5C3823', '#4A2C18', '#33200F']
SKINS.forEach((hex, i) => entry('skinTone', `skin_${String(i + 1).padStart(2, '0')}`, `Tone ${String(i + 1).padStart(2, '0')}`, { hex, curated: true }))

// ─── FACIAL HAIR — 12, male ─────────────────────────────────────────────
const FACIAL = [
  ['fh_none', 'None', null], ['fh_light_stubble', 'Light Stubble', 'stubble'],
  ['fh_heavy_stubble', 'Heavy Stubble', 'stubble'], ['fh_short_beard', 'Short Beard', 'beard'],
  ['fh_full_beard', 'Full Beard', 'beard'], ['fh_corporate', 'Corporate Beard', 'beard'],
  ['fh_goatee', 'Goatee', 'goatee'], ['fh_moustache', 'Moustache', 'moustache'],
  ['fh_horseshoe', 'Horseshoe', 'moustache'], ['fh_van_dyke', 'Van Dyke', 'goatee'],
  ['fh_mutton', 'Mutton Chops', 'beard'], ['fh_circle', 'Circle Beard', 'goatee'],
]
FACIAL.forEach(([id, label, tag], i) => entry('facialHair', id, label, {
  genders: ['male'], tags: tag ? [tag] : [],
  mesh: id === 'fh_none' ? null : `/avatar/facial_hair/${id}.glb`,
  socket: id === 'fh_none' ? null : 'socket_head',
  curated: i < 4,
}))

// ─── BUILD — 7 presets ──────────────────────────────────────────────────
;[
  ['build_slim', 'Slim', { build_slim: 1 }], ['build_lean', 'Lean', { build_slim: 0.55 }],
  ['build_standard', 'Standard', { build_slim: 0.25 }], ['build_athletic', 'Athletic', {}],
  ['build_muscular', 'Muscular', { build_broad: 0.4 }], ['build_broad', 'Broad', { build_broad: 0.75 }],
  ['build_heavy', 'Heavy', { build_broad: 0.6, build_heavy: 0.7 }],
].forEach(([id, label, morphs]) => entry('build', id, label, { morphs, curated: true }))

// ─── FIT ────────────────────────────────────────────────────────────────
;[
  ['fit_classic', 'Classic', { fit_relaxed: 0.35 }],
  ['fit_tailored', 'Tailored', {}],
  ['fit_relaxed', 'Relaxed', { fit_relaxed: 1 }],
].forEach(([id, label, morphs]) => entry('fit', id, label, { morphs, curated: true }))

// ─── WARDROBE ───────────────────────────────────────────────────────────
const garment = (category, id, label, materials, over = {}) =>
  entry(category, id, label, {
    mesh: `/avatar/${category}/${id}.glb`, skinned: true, materials, ...over,
  })

// suits: 5 approved (sampled tints) + 15 library
;[
  ['suit_01', 'Charcoal Classic', '#1F1E1C', true], ['suit_02', 'Midnight Navy', '#2A3355', true],
  ['suit_03', 'Olive Brown', '#3A342C', true], ['suit_04', 'Grey Check', '#46464A', true],
  ['suit_05', 'Dark Navy', '#232842', true],
].forEach(([id, label, hex, curated]) => garment('suit', id, label, { M_Suit: hex }, { tags: ['two-piece'], curated }))
;[
  ['Navy Pinstripe', '#26304E', 'pinstripe'], ['Charcoal Herringbone', '#2E2D2B', 'texture'],
  ['Graphite Double-Breasted', '#3A3A3E', 'double-breasted'], ['Slate Three-Piece', '#464A50', 'three-piece'],
  ['Prussian Blue', '#22364E', 'two-piece'], ['Anthracite', '#2A2A2C', 'two-piece'],
  ['Oxford Grey', '#52525A', 'two-piece'], ['Deep Forest', '#26362C', 'two-piece'],
  ['Burgundy Evening', '#3E2026', 'evening'], ['Camel Overcheck', '#8A6E4A', 'texture'],
  ['Steel Sharkskin', '#5A6068', 'texture'], ['Ink Flannel', '#20242C', 'texture'],
  ['Stone Summer', '#8A8272', 'two-piece'], ['Midnight Pinstripe', '#1C2236', 'pinstripe', { label: 'Reach Vice President' }],
  ['Black Tie Evening', '#121214', 'evening', { label: 'Reach Partner rank' }],
].forEach(([label, hex, tag, unlock], i) =>
  garment('suit', `suit_${String(i + 6).padStart(2, '0')}`, label, { M_Suit: hex }, { tags: [tag], unlock: unlock || null }))

;[
  ['shirt_01', 'Crisp White', '#E9E4E0', true], ['shirt_02', 'Sky Blue', '#AEB6CE', true],
  ['shirt_03', 'Pale Grey', '#C3C9CF', true], ['shirt_04', 'Warm White', '#E6DCD6', true],
  ['shirt_05', 'Slate', '#8A929E', true],
].forEach(([id, label, hex, curated]) => garment('shirt', id, label, { M_Shirt: hex }, { curated }))
;[['Ivory', '#EDE6D6'], ['French Blue', '#7A92B6'], ['Banker Stripe', '#C6CEDA'], ['Rose Dust', '#D6BEB6'], ['Mint', '#C2D2C6'], ['Lavender Grey', '#B6B2C6'], ['Graphite', '#5A5E66']]
  .forEach(([label, hex], i) => garment('shirt', `shirt_${String(i + 6).padStart(2, '0')}`, label, { M_Shirt: hex }))

;[
  ['trousers_01', 'Charcoal', '#2A2828', true], ['trousers_02', 'Navy', '#181C26', true],
  ['trousers_03', 'Graphite', '#161618', true], ['trousers_04', 'Black', '#141414', true],
  ['trousers_05', 'Light Grey', '#4C4C4C', true],
].forEach(([id, label, hex, curated]) => garment('trousers', id, label, { M_Trousers: hex }, { curated }))
;[['Stone', '#8A8272'], ['Taupe', '#6E6456'], ['Midnight', '#1A2030'], ['Olive', '#3A3C2E'], ['Flannel Grey', '#56565E']]
  .forEach(([label, hex], i) => garment('trousers', `trousers_${String(i + 6).padStart(2, '0')}`, label, { M_Trousers: hex }))

;[
  ['shoes_01', 'Black Oxford', '#1C1A18', true], ['shoes_02', 'Oxblood Derby', '#33201A', true],
  ['shoes_03', 'Graphite Wholecut', '#232020', true], ['shoes_04', 'Brown Brogue', '#3A2A1E', true],
  ['shoes_05', 'Black Derby', '#222222', true],
].forEach(([id, label, hex, curated]) => garment('shoes', id, label, { M_Leather: hex }, { curated }))
;[['Chestnut Loafer', '#5A3A22'], ['Espresso Monk', '#33241A'], ['Suede Chukka', '#6E5A44'], ['Patent Evening', '#101012'], ['Cognac Wholecut', '#7A4A28'], ['Navy Suede', '#2A3246'], ['Museum Calf', '#46301E']]
  .forEach(([label, hex], i) => garment('shoes', `shoes_${String(i + 6).padStart(2, '0')}`, label, { M_Leather: hex }))

;[
  ['tie_01', 'Black Silk', '#121212', true], ['tie_02', 'Charcoal Knit', '#232122', true],
  ['tie_03', 'Navy Silk', '#1B2C4C', true], ['tie_04', 'Burgundy', '#5E2129', true],
  ['tie_05', 'Regimental Stripe', '#2A3454', true],
].forEach(([id, label, hex, curated]) => garment('tie', id, label, { M_Tie: hex }, { curated }))
;[['Forest Silk', '#26402E'], ['Steel Grenadine', '#5A6270'], ['Gold Foulard', '#8A6E3A'], ['Midnight Dot', '#1A2238'], ['Silver Wedding', '#A6A6AA'], ['Chocolate Knit', '#3A2A1E'], ['Plum Silk', '#46283E'], ['Petrol Twill', '#1E3A42'], ['Ivory Evening', '#D8D2C2']]
  .forEach(([label, hex], i) => garment('tie', `tie_${String(i + 6).padStart(2, '0')}`, label, { M_Tie: hex }))

;[
  ['belt_01', 'Black Calf', '#232323', true], ['belt_02', 'Brown Bridle', '#3C2B1F', true],
  ['belt_03', 'Graphite', '#2A2828', true], ['belt_04', 'Espresso', '#3B2517', true],
  ['belt_05', 'Woven Black', '#232221', true],
].forEach(([id, label, hex, curated]) => entry('belt', id, label, {
  mesh: `/avatar/belt/${id}.glb`, socket: 'socket_waist', materials: { M_Leather: hex }, curated }))
;[['Oxblood', '#3E2022'], ['Suede Taupe', '#6E6052'], ['Midnight', '#1E2432']]
  .forEach(([label, hex], i) => entry('belt', `belt_${String(i + 6).padStart(2, '0')}`, label, {
    mesh: `/avatar/belt/belt_${String(i + 6).padStart(2, '0')}.glb`, socket: 'socket_waist', materials: { M_Leather: hex } }))

// ─── ACCESSORIES ────────────────────────────────────────────────────────
;[
  ['watch_01', 'Gold Chronograph', '#1A1610', true], ['watch_02', 'Silver Dress', '#EDEAE4', true],
  ['watch_03', 'Steel Diver', '#181A18', true], ['watch_04', 'Blue Dial GMT', '#12203A', true],
  ['watch_05', 'Black Field', '#202020', true],
].forEach(([id, label, dial, curated]) => entry('watch', id, label, {
  mesh: `/avatar/watch/${id}.glb`, socket: 'socket_wrist_l', materials: { M_Dial: dial }, curated }))
;[['Rose Dress', '#D8CEC2'], ['Skeleton', '#2A2A2E'], ['Green Bezel Sport', '#1A2E22'], ['Moonphase', '#E2E0DA', { label: 'Reach Trader rank' }], ['Perpetual Calendar', '#14161A', { label: 'Reach Partner rank' }], ['Two-Tone Classic', '#D6D0C2'], ['Salmon Dial', '#C29682']]
  .forEach(([label, dial, unlock], i) => entry('watch', `watch_${String(i + 6).padStart(2, '0')}`, label, {
    mesh: `/avatar/watch/watch_${String(i + 6).padStart(2, '0')}.glb`, socket: 'socket_wrist_l',
    materials: { M_Dial: dial }, unlock: unlock || null }))

entry('eyewear', 'eyewear_none', 'None', { curated: true })
;[
  ['eyewear_02', 'Gold Round', true], ['eyewear_03', 'Black Square', true],
  ['eyewear_04', 'Dark Horn', true], ['eyewear_05', 'Tortoise Round', true],
].forEach(([id, label, curated]) => entry('eyewear', id, label, {
  mesh: `/avatar/eyewear/${id}.glb`, socket: 'socket_head', curated }))
;[['Titanium Rimless', null], ['Steel Aviator', null], ['Acetate Panto', null], ['Clubmaster', null], ['Reading Half-Rim', null]]
  .forEach(([label], i) => entry('eyewear', `eyewear_${String(i + 6).padStart(2, '0')}`, label, {
    mesh: `/avatar/eyewear/eyewear_${String(i + 6).padStart(2, '0')}.glb`, socket: 'socket_head' }))

entry('pocket', 'pocket_none', 'None', { curated: true })
;[
  ['pocket_02', 'White Presidential', '#EBE5DF', true], ['pocket_03', 'Cream Puff', '#E4D6C4', true],
  ['pocket_04', 'Navy Fold', '#202A46', true], ['pocket_05', 'Patterned Navy', '#2C3556', true],
].forEach(([id, label, hex, curated]) => entry('pocket', id, label, {
  mesh: `/avatar/pocket/${id}.glb`, socket: 'socket_chest_l', materials: { M_Pocket: hex }, curated }))
;[['Burgundy Silk', '#4A2028'], ['Gold Paisley', '#8A6E3A'], ['Grey Linen', '#8A8A8E']]
  .forEach(([label, hex], i) => entry('pocket', `pocket_${String(i + 6).padStart(2, '0')}`, label, {
    mesh: `/avatar/pocket/pocket_${String(i + 6).padStart(2, '0')}.glb`, socket: 'socket_chest_l', materials: { M_Pocket: hex } }))

entry('carry', 'carry_none', 'None', { curated: true })
;[
  ['carry_02', 'Slim Folio', true], ['carry_03', 'Structured Briefcase', true],
  ['carry_04', 'Wide Attaché', true], ['carry_05', 'Envelope Portfolio', true],
].forEach(([id, label, curated]) => entry('carry', id, label, {
  mesh: `/avatar/carry/${id}.glb`, socket: 'socket_hand_r', curated }))
;[['Weekender', null], ['Document Tube', null], ['Laptop Sleeve', null]]
  .forEach(([label], i) => entry('carry', `carry_${String(i + 6).padStart(2, '0')}`, label, {
    mesh: `/avatar/carry/carry_${String(i + 6).padStart(2, '0')}.glb`, socket: 'socket_hand_r' }))

;[
  ['metal_gold', 'Gold', '#C99C5F'], ['metal_silver', 'Silver', '#C9C9C9'],
  ['metal_gunmetal', 'Gunmetal', '#6E6E6E'], ['metal_black', 'Black', '#2E2E2E'],
  ['metal_rose', 'Rose', '#DAA284'],
].forEach(([id, label, hex]) => entry('metal', id, label, { hex, curated: true }))

;[
  ['fabric_01', 'Dark Check', '#1F1E1C'], ['fabric_02', 'Navy Twill', '#1B2545'],
  ['fabric_03', 'Grey Wool', '#3E3E3E'], ['fabric_04', 'Graphite', '#3A393B'],
  ['fabric_05', 'Brown Flannel', '#4C3B30'],
].forEach(([id, label, hex]) => entry('fabric', id, label, { hex, curated: true }))

// ─── Query API ──────────────────────────────────────────────────────────
const BY_ID = new Map(C.map(e => [e.id, e]))

export function getEntry(id) { return BY_ID.get(id) || null }
export function labelOf(id) { return BY_ID.get(id)?.label ?? id }
export function isCompatible(idOrEntry, gender) {
  const e = typeof idOrEntry === 'string' ? BY_ID.get(idOrEntry) : idOrEntry
  return !!e && e.genders.includes(gender)
}
export function isUnlocked(e /*, careerState */) {
  // The career system will grant unlocks; until then locked entries stay
  // visibly locked in the drawers.
  return !e.unlock
}

/** All compatible entries of a category, with optional search + tag filter. */
export function entries(category, { gender, search = '', tags = [] } = {}) {
  const q = search.trim().toLowerCase()
  return C.filter(e => e.category === category
    && (!gender || e.genders.includes(gender))
    && (!tags.length || tags.every(t => e.tags.includes(t)))
    && (!q || e.label.toLowerCase().includes(q) || e.tags.some(t => t.includes(q))))
}

export function count(category, gender) { return entries(category, { gender }).length }

/** The main panel's featured subset (selection is always prepended by the UI). */
export function curated(category, gender, n = 5) {
  const all = entries(category, { gender })
  const feat = all.filter(e => e.curated && isUnlocked(e))
  return (feat.length ? feat : all.filter(isUnlocked)).slice(0, n)
}

/** Default compatible entry — where selections land on a gender switch. */
export function fallbackFor(category, gender) {
  return curated(category, gender, 1)[0] || entries(category, { gender })[0] || null
}

/** Unique style tags of a category (drawer filter chips). */
export function tagsFor(category, gender) {
  const s = new Set()
  entries(category, { gender }).forEach(e => e.tags.forEach(t => s.add(t)))
  return [...s].slice(0, 8)
}

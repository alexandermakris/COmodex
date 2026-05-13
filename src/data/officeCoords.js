// Real-world lat/lon coordinates for office locations.
// These are used by the geographic city map to project offices onto the correct
// position on each city's real-geography SVG.
//
// Confidence levels:
//  exact       — verified from published company address
//  approximate — correct district, not confirmed street number
//
// Sources: company contact pages, regulatory disclosures, press releases.
// Approximate placements use district centroid + minor offset for readability.

export const OFFICE_COORDS = {
  // ─── GENEVA ───────────────────────────────────────────────────────────────
  // Central Geneva: Quai des Bergues / Rue du Rhône banking core
  gen_vitol:       { lat: 46.2075, lon: 6.1448, confidence: 'exact'       }, // Place des Bergues 3
  gen_mercuria:    { lat: 46.2020, lon: 6.1472, confidence: 'exact'       }, // Rue du Rhône 50
  gen_trafigura:   { lat: 46.1981, lon: 6.1618, confidence: 'exact'       }, // 1 rue de Jargonnant
  gen_gunvor:      { lat: 46.2032, lon: 6.1462, confidence: 'approximate' }, // central Geneva premium
  gen_cargill:     { lat: 46.2018, lon: 6.1478, confidence: 'approximate' }, // central Geneva
  gen_bunge:       { lat: 46.1978, lon: 6.1508, confidence: 'approximate' }, // Florissant side
  gen_freepoint:   { lat: 46.2018, lon: 6.1468, confidence: 'exact'       }, // Rue du Rhône 42
  gen_gerald:      { lat: 46.2052, lon: 6.1456, confidence: 'exact'       }, // Quai de l'Ile 13
  gen_adm:         { lat: 46.2300, lon: 6.1080, confidence: 'approximate' }, // Meyrin/airport proxy (Rolle too far)
  gen_ld:          { lat: 46.2290, lon: 6.1085, confidence: 'approximate' }, // Grand-Saconnex corridor
  gen_cofco:       { lat: 46.2310, lon: 6.1095, confidence: 'approximate' }, // Grand-Saconnex
  gen_socar:       { lat: 46.2025, lon: 6.1480, confidence: 'approximate' }, // central Geneva
  gen_litasco:     { lat: 46.2022, lon: 6.1476, confidence: 'approximate' }, // central Geneva
  gen_totsa:       { lat: 46.2215, lon: 6.1045, confidence: 'approximate' }, // Meyrin
  gen_engelhart:   { lat: 46.2208, lon: 6.1060, confidence: 'approximate' }, // Meyrin
  gen_sucden:      { lat: 46.2010, lon: 6.1482, confidence: 'approximate' }, // central
  gen_sucafina:    { lat: 46.2008, lon: 6.1488, confidence: 'approximate' }, // central
  gen_transamine:  { lat: 46.2013, lon: 6.1475, confidence: 'approximate' }, // central
  gen_viterra:     { lat: 46.1980, lon: 6.1498, confidence: 'approximate' }, // Florissant
  gen_bgn:         { lat: 46.2033, lon: 6.1479, confidence: 'exact'       }, // Rue Henriette-et-Jeanne-Rath 12
  gen_voss:        { lat: 46.2040, lon: 6.1465, confidence: 'approximate' }, // central (fictional)
  gen_alphagrain:  { lat: 46.2035, lon: 6.1460, confidence: 'approximate' }, // central (fictional)
  gen_galp:        { lat: 46.2004, lon: 6.1492, confidence: 'approximate' }, // central
  gen_integral:    { lat: 46.2001, lon: 6.1495, confidence: 'approximate' }, // central
  gen_geogas:      { lat: 46.1988, lon: 6.1503, confidence: 'approximate' }, // Florissant
  gen_quadra:      { lat: 46.1985, lon: 6.1508, confidence: 'approximate' }, // Florissant
  gen_compass:     { lat: 46.1999, lon: 6.1490, confidence: 'approximate' }, // central
  gen_virtus:      { lat: 46.1976, lon: 6.1513, confidence: 'approximate' }, // Florissant

  // ─── LONDON ───────────────────────────────────────────────────────────────
  // Victoria / SW1 cluster
  lon_vitol:       { lat: 51.4977, lon: -0.1362, confidence: 'exact'       }, // Nova South, 160 Victoria St
  lon_freepoint:   { lat: 51.4986, lon: -0.1387, confidence: 'exact'       }, // 62 Buckingham Gate
  lon_mercuria:    { lat: 51.4970, lon: -0.1375, confidence: 'approximate' }, // Victoria cluster
  lon_edf:         { lat: 51.4965, lon: -0.1355, confidence: 'approximate' }, // Victoria
  lon_jera:        { lat: 51.4968, lon: -0.1360, confidence: 'approximate' }, // Victoria
  lon_mercurix:    { lat: 51.4975, lon: -0.1368, confidence: 'approximate' }, // Victoria (fictional elite)
  // City of London cluster
  lon_trafigura:   { lat: 51.5150, lon: -0.0850, confidence: 'approximate' }, // City
  lon_gunvor:      { lat: 51.5070, lon: -0.1100, confidence: 'approximate' }, // City/Victoria boundary
  lon_marex:       { lat: 51.5200, lon: -0.0800, confidence: 'approximate' }, // Bishopsgate
  lon_sucden:      { lat: 51.5110, lon: -0.0850, confidence: 'approximate' }, // City/Tower area
  lon_trailstone:  { lat: 51.5195, lon: -0.0808, confidence: 'approximate' }, // Bishopsgate
  lon_britannia:   { lat: 51.5148, lon: -0.0838, confidence: 'approximate' }, // Lime Street
  lon_hartwell:    { lat: 51.5155, lon: -0.0900, confidence: 'approximate' }, // City (fictional)
  lon_sterling:    { lat: 51.5145, lon: -0.0890, confidence: 'approximate' }, // City (fictional)
  // Paddington
  lon_danske:      { lat: 51.5196, lon: -0.1820, confidence: 'exact'       }, // One Kingdom Street, Paddington
  // West End
  lon_numerco:     { lat: 51.5130, lon: -0.1330, confidence: 'approximate' }, // Soho / Great Chapel St

  // ─── SINGAPORE ────────────────────────────────────────────────────────────
  sin_vitol:       { lat: 1.2983, lon: 103.8573, confidence: 'exact'       }, // 128 Beach Road, Guoco Midtown
  sin_trafigura:   { lat: 1.2820, lon: 103.8506, confidence: 'exact'       }, // Ocean Financial Centre, 10 Collyer Quay
  sin_mercuria:    { lat: 1.2840, lon: 103.8535, confidence: 'approximate' }, // Marina Bay CBD
  sin_gunvor:      { lat: 1.2845, lon: 103.8542, confidence: 'approximate' }, // Marina Bay CBD
  sin_olam:        { lat: 1.2799, lon: 103.8567, confidence: 'exact'       }, // 7 Straits View, Marina One East
  sin_cargill:     { lat: 1.2850, lon: 103.8500, confidence: 'approximate' }, // Marina Bay / Raffles
  sin_bunge:       { lat: 1.2835, lon: 103.8530, confidence: 'approximate' }, // Marina Bay
  sin_adm:         { lat: 1.2847, lon: 103.8494, confidence: 'approximate' }, // Raffles Place
  sin_freepoint:   { lat: 1.2794, lon: 103.8524, confidence: 'exact'       }, // 8 Marina View, Asia Square T1
  sin_bgn:         { lat: 1.2797, lon: 103.8529, confidence: 'exact'       }, // 12 Marina View, Asia Square T2
  sin_oq:          { lat: 1.3017, lon: 103.8358, confidence: 'exact'       }, // 260 Orchard Road, The Heeren
  sin_tan:         { lat: 1.2800, lon: 103.8520, confidence: 'approximate' }, // Marina Bay (fictional)
  sin_eaststrait:  { lat: 1.2830, lon: 103.8480, confidence: 'approximate' }, // Raffles area (fictional)

  // ─── DUBAI ────────────────────────────────────────────────────────────────
  dub_trafigura:   { lat: 25.0808, lon: 55.1554, confidence: 'exact'       }, // Uptown Tower, First Al Khail St
  dub_mercuria:    { lat: 25.0700, lon: 55.1450, confidence: 'approximate' }, // JLT/DMCC cluster
  dub_gunvor:      { lat: 25.0690, lon: 55.1430, confidence: 'approximate' }, // JLT
  dub_oq:          { lat: 25.0889, lon: 55.1730, confidence: 'approximate' }, // Sheikh Zayed Road corridor
  dub_freepoint:   { lat: 25.0694, lon: 55.1403, confidence: 'exact'       }, // Almas Tower, JLT
  dub_bgn:         { lat: 25.0698, lon: 55.1408, confidence: 'exact'       }, // DMCC Business Centre, Jewellery & Gemplex 3
  dub_gerald:      { lat: 25.0700, lon: 55.1397, confidence: 'exact'       }, // JBC-1, Cluster G, JLT
  dub_cargill:     { lat: 25.0695, lon: 55.1415, confidence: 'approximate' }, // DMCC cluster
  dub_rashid:      { lat: 25.0702, lon: 55.1422, confidence: 'approximate' }, // DMCC (fictional)
  dub_emiratesraw: { lat: 25.0697, lon: 55.1428, confidence: 'approximate' }, // DIFC-adjacent proxy (fictional)
  dub_gulfmeridian:{ lat: 25.0812, lon: 55.1562, confidence: 'approximate' }, // Uptown area (fictional)

  // ─── HOUSTON ──────────────────────────────────────────────────────────────
  hou_vitol:       { lat: 29.7453, lon: -95.4261, confidence: 'exact'       }, // 2925 Richmond Ave, 11th Floor
  hou_trafigura:   { lat: 29.7570, lon: -95.3701, confidence: 'exact'       }, // 845 Texas Ave, Suite 3600 (Downtown)
  hou_mercuria:    { lat: 29.7385, lon: -95.4519, confidence: 'exact'       }, // 20 Greenway Plaza, Suite 650
  hou_gunvor:      { lat: 29.7555, lon: -95.3850, confidence: 'approximate' }, // Downtown/Uptown boundary
  hou_oq:          { lat: 29.7518, lon: -95.4592, confidence: 'exact'       }, // 777 Post Oak Blvd, Suite 430
  hou_cargill:     { lat: 29.7899, lon: -95.2942, confidence: 'exact'       }, // 8807 Liberty Road (industrial NE)
  hou_freepoint:   { lat: 29.7499, lon: -95.4590, confidence: 'exact'       }, // 3050 Post Oak Blvd, Suite 1330
  hou_bgn:         { lat: 29.7530, lon: -95.3686, confidence: 'exact'       }, // 909 Fannin St, Suite 1625 (Downtown)
  hou_reyes:       { lat: 29.7388, lon: -95.4522, confidence: 'approximate' }, // Greenway area (fictional)
  hou_ranchland:   { lat: 29.7382, lon: -95.4515, confidence: 'approximate' }, // Greenway area (fictional)
  hou_vitora:      { lat: 29.7572, lon: -95.3695, confidence: 'approximate' }, // Downtown (fictional)
}

// District centroid coordinates for cities — used for approximate-confidence
// offices whose exact address is not known but district is confirmed.
export const DISTRICT_CENTROIDS = {
  LONDON: {
    victoria:      { lat: 51.4980, lon: -0.1370 },
    city:          { lat: 51.5155, lon: -0.0885 },
    canary_wharf:  { lat: 51.5050, lon: -0.0195 },
    west_end:      { lat: 51.5130, lon: -0.1340 },
    paddington:    { lat: 51.5196, lon: -0.1820 },
  },
  GENEVA: {
    quai_berges:   { lat: 46.2065, lon: 6.1450 },
    rue_rhone:     { lat: 46.2018, lon: 6.1475 },
    jargonnant:    { lat: 46.1985, lon: 6.1615 },
    florissant:    { lat: 46.1980, lon: 6.1505 },
    meyrin:        { lat: 46.2215, lon: 6.1060 },
    outer:         { lat: 46.2300, lon: 6.1080 },
  },
  SINGAPORE: {
    beach_road:    { lat: 1.2985, lon: 103.8570 },
    marina_bay:    { lat: 1.2820, lon: 103.8530 },
    ocean_financial:{ lat: 1.2820, lon: 103.8506 },
    raffles:       { lat: 1.2847, lon: 103.8494 },
    orchard:       { lat: 1.3017, lon: 103.8358 },
  },
  DUBAI: {
    dmcc_jlt:      { lat: 25.0695, lon: 55.1410 },
    uptown:        { lat: 25.0808, lon: 55.1554 },
    sheikh_zayed:  { lat: 25.0889, lon: 55.1730 },
    marina_adj:    { lat: 25.0660, lon: 55.1350 },
  },
  HOUSTON: {
    richmond:      { lat: 29.7453, lon: -95.4261 },
    uptown:        { lat: 29.7505, lon: -95.4591 },
    downtown:      { lat: 29.7545, lon: -95.3700 },
    greenway:      { lat: 29.7388, lon: -95.4520 },
    industrial_ne: { lat: 29.7899, lon: -95.2942 },
  },
}

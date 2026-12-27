export type StadiumId =
  | "lords"
  | "mcg"
  | "eden"
  | "newlands"
  | "scg"
  | "wankhede";

export interface StadiumTheme {
  id: StadiumId;
  name: string;
  tag: string;
  sky: string;
  skyHorizon: string;
  trim: string;
  bowlOuter: string;
  bowlInner: string;
  turfBase: string;
  turfStripe: string;
  isNight: boolean;
  cloudColor: string;
}

export interface JerseyKit {
  id: string;
  name: string;
  jersey: string;
  sleeve: string;
  trim: string;
}

export interface RarityGuideItem {
  name: string;
  desc: string;
  runs: string;
  border: string;
  accent: string;
  runsColor: string;
}

export const STADIUMS: StadiumTheme[] = [
  {
    id: "scg",
    name: "SCG · SYDNEY",
    tag: "Green-Roof Pavilion & Clock Tower · Day",
    sky: "#CFD7DE",
    skyHorizon: "#DCE3E8",
    trim: "#3E4A4B",
    bowlOuter: "#2D3236",
    bowlInner: "#1C1F22",
    turfBase: "#1E5132",
    turfStripe: "#25603C",
    isNight: false,
    cloudColor: "#EEF0EA",
  },
  {
    id: "lords",
    name: "LORD'S · LONDON",
    tag: "Red-Brick Pavilion & Telescopic Lights · Day",
    sky: "#CBD5DD",
    skyHorizon: "#DDE4EA",
    trim: "#6B2A25",
    bowlOuter: "#2E3337",
    bowlInner: "#1B1F22",
    turfBase: "#1D4F31",
    turfStripe: "#245E3B",
    isNight: false,
    cloudColor: "#F1F2EC",
  },
  {
    id: "mcg",
    name: "MCG · MELBOURNE",
    tag: "Multi-Tier Bowl & 6 Lattice Towers · Night",
    sky: "#121A26",
    skyHorizon: "#1D2A3B",
    trim: "#465466",
    bowlOuter: "#252B33",
    bowlInner: "#171B21",
    turfBase: "#194C2E",
    turfStripe: "#205B38",
    isNight: true,
    cloudColor: "#263345",
  },
  {
    id: "eden",
    name: "EDEN GARDENS · KOLKATA",
    tag: "Tiered Block Galleries (B–L) · Night",
    sky: "#141826",
    skyHorizon: "#23293E",
    trim: "#B58D47",
    bowlOuter: "#292D36",
    bowlInner: "#181B22",
    turfBase: "#1B4E2F",
    turfStripe: "#225D3A",
    isNight: true,
    cloudColor: "#283047",
  },
  {
    id: "newlands",
    name: "NEWLANDS · CAPE TOWN",
    tag: "Table Mountain & Devil's Peak · Day",
    sky: "#BDD2E2",
    skyHorizon: "#D7E5EE",
    trim: "#3B5747",
    bowlOuter: "#2C3332",
    bowlInner: "#1B201F",
    turfBase: "#215934",
    turfStripe: "#29693E",
    isNight: false,
    cloudColor: "#F4F5F0",
  },
  {
    id: "wankhede",
    name: "WANKHEDE · MUMBAI",
    tag: "Garware Pavilion Upper Deck · Night",
    sky: "#151929",
    skyHorizon: "#272C42",
    trim: "#4C627A",
    bowlOuter: "#282D35",
    bowlInner: "#181C22",
    turfBase: "#1A4D30",
    turfStripe: "#215C3A",
    isNight: true,
    cloudColor: "#2B324A",
  },
];

export const JERSEYS: JerseyKit[] = [
  { id: "whites", name: "TEST WHITES", jersey: "#F4F1EA", sleeve: "#E3DFD3", trim: "#1D221E" },
  { id: "india", name: "MEN IN BLUE", jersey: "#2563EB", sleeve: "#1D4ED8", trim: "#F97316" },
  { id: "aus", name: "BAGGY GOLD", jersey: "#EAB308", sleeve: "#CA8A04", trim: "#15803D" },
  { id: "eng", name: "ROYAL NAVY", jersey: "#1E3A8A", sleeve: "#172554", trim: "#EF4444" },
  { id: "sa", name: "PROTEA GREEN", jersey: "#15803D", sleeve: "#166534", trim: "#FACC15" },
  { id: "nz", name: "BLACK CAPS", jersey: "#1F2937", sleeve: "#111827", trim: "#E5E7EB" },
  { id: "wi", name: "MAROON WINDIES", jersey: "#7F1D1D", sleeve: "#651414", trim: "#F59E0B" },
  { id: "pk", name: "EMERALD GREEN", jersey: "#047857", sleeve: "#065F46", trim: "#A3E635" },
];

export const RARITY_GUIDE: RarityGuideItem[] = [
  {
    name: "OUT / DOT",
    desc: "Missed, left ball, or timed out",
    runs: "0 RUNS",
    border: "border-krill-pink",
    accent: "text-krill-pink",
    runsColor: "text-krill-pink",
  },
  {
    name: "SINGLE",
    desc: "Household superstar (Top 15% fame)",
    runs: "1 RUN",
    border: "border-abyss-border",
    accent: "text-ink-primary",
    runsColor: "text-cyan-soft",
  },
  {
    name: "THREE",
    desc: "Well-known regular (Top 15–35%)",
    runs: "3 RUNS",
    border: "border-abyss-border",
    accent: "text-ink-primary",
    runsColor: "text-cyan-soft",
  },
  {
    name: "BOUNDARY FOUR",
    desc: "Sharp recall pick (Mid 35–65%)",
    runs: "4 RUNS",
    border: "border-turf-pixel-light",
    accent: "text-cyan-glow",
    runsColor: "text-cyan-glow",
  },
  {
    name: "MAXIMUM SIXER",
    desc: "Rare specialist pick (Bottom 35%)",
    runs: "6 RUNS",
    border: "border-cyan-glow",
    accent: "text-cyan-glow",
    runsColor: "text-cyan-glow",
  },
  {
    name: "ONE IN A CRILLION",
    desc: "Rarest 2 hidden gems on the card",
    runs: "10 RUNS",
    border: "border-krill-pink",
    accent: "text-krill-pink",
    runsColor: "text-cyan-glow",
  },
];
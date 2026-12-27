import type { JerseyKit, StadiumTheme } from "../data/themes";
import type { RunTier } from "../types";

export type AnimCutaway =
  | "NONE"
  | "ZOOM_BALL_3"
  | "ZOOM_UMPIRE_4"
  | "ZOOM_UMPIRE_6"
  | "ZOOM_MOON_10";

interface CricketFieldSvgProps {
  stadium: StadiumTheme;
  jersey: JerseyKit;
  svgClass: string;
  ballClass: string;
  activeRun?: RunTier | null;
  cutaway?: AnimCutaway;
}

// Scattered pixel spectators placed along the curved seating bowl
const CROWD_DOTS: Array<{ x: number; y: number; color: string; flag?: string }> = [
  { x: 24, y: 204, color: "#F4F1EA" },
  { x: 48, y: 186, color: "#3B74C4", flag: "#3B74C4" },
  { x: 90, y: 196, color: "#D4A63E" },
  { x: 112, y: 174, color: "#E07B8B" },
  { x: 158, y: 184, color: "#F4F1EA" },
  { x: 184, y: 162, color: "#3B74C4" },
  { x: 236, y: 168, color: "#D4A63E" },
  { x: 268, y: 154, color: "#E07B8B" },
  { x: 306, y: 162, color: "#F4F1EA" },
  { x: 344, y: 146, color: "#3B74C4" },
  { x: 382, y: 156, color: "#D4A63E" },
  { x: 426, y: 144, color: "#E07B8B" },
  { x: 462, y: 158, color: "#F4F1EA" },
  { x: 508, y: 148, color: "#3B74C4" },
  { x: 540, y: 164, color: "#D4A63E" },
  { x: 586, y: 156, color: "#E07B8B" },
  { x: 622, y: 174, color: "#F4F1EA", flag: "#F4F1EA" },
  { x: 668, y: 168, color: "#3B74C4" },
  { x: 696, y: 188, color: "#D4A63E" },
  { x: 742, y: 184, color: "#E07B8B" },
  { x: 766, y: 204, color: "#F4F1EA" },
];

// Reusable freestanding pixel floodlight tower (lattice or modern)
function FloodlightTower({
  x,
  baseY,
  height,
  isNight,
  lattice = true,
}: {
  x: number;
  baseY: number;
  height: number;
  isNight: boolean;
  lattice?: boolean;
}) {
  const topY = baseY - height;
  return (
    <g>
      {/* Floodlight Glow Halo */}
      <circle
        cx={x}
        cy={topY + 10}
        r={isNight ? 42 : 28}
        fill="#F4E3B2"
        opacity={isNight ? 0.16 : 0.14}
      />
      {isNight && (
        <circle cx={x} cy={topY + 10} r={22} fill="#FFF7D6" opacity="0.22" />
      )}

      {/* Pole / Lattice Mast */}
      <rect x={x - 5} y={topY + 18} width="10" height={height - 18} fill="#2B3431" />
      <rect x={x - 2} y={topY + 18} width="4" height={height - 18} fill="#3D4A45" />
      {lattice && (
        <g fill="#1B211E" opacity="0.7">
          {Array.from({ length: Math.floor((height - 24) / 10) }, (_, i) => (
            <rect key={i} x={x - 4} y={topY + 22 + i * 10} width="8" height="2" />
          ))}
        </g>
      )}

      {/* Lamp Head Frame */}
      <rect
        x={x - 22}
        y={topY}
        width="44"
        height="19"
        fill="#1E2523"
        stroke="#475550"
        strokeWidth="2"
      />
      {/* Lamp Bulbs */}
      <rect x={x - 16} y={topY + 5} width="8" height="9" fill="#FFFDF5" />
      <rect x={x - 4} y={topY + 5} width="8" height="9" fill="#E5C158" />
      <rect x={x + 8} y={topY + 5} width="8" height="9" fill="#FFFDF5" />
    </g>
  );
}

// Roof-mounted retractable floodlight unit (unique to Lord's Cricket Ground)
function RoofTelescopicLight({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y - 18} r="20" fill="#F4E3B2" opacity="0.16" />
      {/* Angled telescopic stanchion mounted right on stand roof */}
      <rect x={x - 2} y={y - 16} width="4" height="18" fill="#4B555B" />
      <rect x={x - 12} y={y - 24} width="24" height="10" fill="#23292E" stroke="#6E7B82" strokeWidth="1.5" />
      <rect x={x - 9} y={y - 21} width="5" height="4" fill="#FFFDF5" />
      <rect x={x - 2} y={y - 21} width="4" height="4" fill="#E5C158" />
      <rect x={x + 4} y={y - 21} width="5" height="4" fill="#FFFDF5" />
    </g>
  );
}

function VenueArchitecture({ stadium }: { stadium: StadiumTheme }) {
  switch (stadium.id) {
    case "lords":
      return (
        <g id="venue-lords">
          {/* Left: Futuristic White Media Centre Pod on angled legs */}
          <g>
            <rect x="132" y="114" width="6" height="36" fill="#4A545A" />
            <rect x="206" y="114" width="6" height="36" fill="#4A545A" />
            <rect x="116" y="78" width="112" height="38" fill="#EAECE6" stroke="#4D575E" strokeWidth="3" />
            <rect x="124" y="86" width="96" height="18" fill="#293640" />
            <rect x="130" y="90" width="22" height="6" fill="#5D7484" opacity="0.55" />
            <rect x="164" y="90" width="38" height="6" fill="#5D7484" opacity="0.45" />
          </g>

          {/* Right: Historic Red-Brick Gabled Lord's Pavilion */}
          <g>
            <polygon points="484,82 574,46 664,82" fill="#6F2620" />
            <rect x="480" y="79" width="188" height="4" fill="#F4F1EA" />
            <rect x="492" y="83" width="164" height="72" fill="#7D2B24" />
            {/* Victorian White Windows & Balconies */}
            {[508, 544, 580, 616].map((wx) => (
              <g key={wx}>
                <rect x={wx} y="92" width="24" height="22" fill="#EAE6DC" />
                <rect x={wx + 4} y="96" width="16" height="14" fill="#C9C3B4" />
              </g>
            ))}
            <rect x="492" y="122" width="164" height="4" fill="#EAE6DC" />
            {/* Small pavilion clock turret */}
            <rect x="567" y="34" width="14" height="14" fill="#F4F1EA" />
            <rect x="571" y="38" width="6" height="6" fill="#23292E" />
          </g>

          {/* Roof-Mounted Telescopic / Retractable Light Units (Lord's signature) */}
          <RoofTelescopicLight x={108} y={150} />
          <RoofTelescopicLight x={274} y={128} />
          <RoofTelescopicLight x={464} y={126} />
          <RoofTelescopicLight x={684} y={148} />
        </g>
      );

    case "mcg":
      return (
        <g id="venue-mcg">
          {/* Continuous Towering Multi-Tier Colosseum Bowl */}
          <path
            d="M -20 144 Q 400 54 820 144 L 820 190 Q 400 112 -20 190 Z"
            fill="#222B36"
          />
          {/* Cantilevered Roof Rim */}
          <path
            d="M -20 144 Q 400 54 820 144"
            fill="none"
            stroke="#59697C"
            strokeWidth="5"
          />
          {/* Lit Upper Concourse Windows */}
          <g fill="#E5C158" opacity="0.65">
            {Array.from({ length: 18 }, (_, i) => {
              const wx = 34 + i * 42;
              const t = wx / 800;
              const wy = (1 - t) * (1 - t) * 154 + 2 * t * (1 - t) * 76 + t * t * 154;
              return <rect key={i} x={wx} y={Math.round(wy)} width="22" height="7" />;
            })}
          </g>
          {/* Giant Glowing Stadium Replay Screen */}
          <rect x="336" y="78" width="128" height="36" fill="#131A22" stroke="#E5C158" strokeWidth="2.5" />
          <rect x="344" y="84" width="68" height="8" fill="#E5C158" />
          <rect x="344" y="96" width="110" height="5" fill="#9EB0C4" />
          <rect x="424" y="84" width="32" height="8" fill="#E05A4D" />

          {/* Iconic Freestanding Lattice Towers (~85m MCG pylons) */}
          <FloodlightTower x={96} baseY={160} height={114} isNight={true} lattice={true} />
          <FloodlightTower x={262} baseY={132} height={106} isNight={true} lattice={true} />
          <FloodlightTower x={542} baseY={132} height={106} isNight={true} lattice={true} />
          <FloodlightTower x={704} baseY={160} height={114} isNight={true} lattice={true} />
        </g>
      );

    case "eden":
      return (
        <g id="venue-eden">
          {/* Dense Tiered Block Galleries (B–L Blocks) */}
          {[
            { x: 26, y: 98, w: 82, h: 78 },
            { x: 118, y: 82, w: 86, h: 86 },
            { x: 214, y: 68, w: 88, h: 92 },
            { x: 312, y: 74, w: 82, h: 82 },
            { x: 404, y: 74, w: 84, h: 82 },
            { x: 498, y: 68, w: 88, h: 92 },
            { x: 596, y: 82, w: 86, h: 86 },
            { x: 692, y: 98, w: 82, h: 78 },
          ].map((blk, i) => (
            <g key={i}>
              <rect
                x={blk.x}
                y={blk.y}
                width={blk.w}
                height={blk.h}
                fill="#282E3B"
                stroke="#465063"
                strokeWidth="2"
              />
              {/* Stepped Block Roof Canopy */}
              <rect x={blk.x - 3} y={blk.y - 4} width={blk.w + 6} height="5" fill="#B58D47" />
              {/* Warm Architectural Tier Strips */}
              <rect x={blk.x + 8} y={blk.y + 16} width={blk.w - 16} height="5" fill="#E5C158" opacity="0.55" />
              <rect x={blk.x + 8} y={blk.y + 34} width={blk.w - 16} height="5" fill="#D2C59B" opacity="0.35" />
            </g>
          ))}

          {/* Perimeter Freestanding Lattice Floodlight Towers */}
          <FloodlightTower x={112} baseY={162} height={116} isNight={true} lattice={true} />
          <FloodlightTower x={306} baseY={140} height={106} isNight={true} lattice={true} />
          <FloodlightTower x={494} baseY={140} height={106} isNight={true} lattice={true} />
          <FloodlightTower x={688} baseY={162} height={116} isNight={true} lattice={true} />
        </g>
      );

    case "newlands":
      return (
        <g id="venue-newlands">
          {/* Iconic Table Mountain (Flat-Top Plateau) */}
          <polygon points="48,186 184,54 486,54 576,186" fill="#465E6B" />
          <polygon points="184,54 486,54 468,72 198,72" fill="#5D7785" />
          {/* Cliff Face Pixel Ridges */}
          <rect x="218" y="64" width="16" height="58" fill="#3B505C" opacity="0.7" />
          <rect x="284" y="60" width="22" height="68" fill="#3B505C" opacity="0.65" />
          <rect x="372" y="62" width="18" height="64" fill="#3B505C" opacity="0.7" />
          <rect x="434" y="66" width="14" height="54" fill="#3B505C" opacity="0.6" />

          {/* Sharp Devil's Peak Silhouette on the Right */}
          <polygon points="452,186 588,24 736,186" fill="#3A505C" />
          <polygon points="588,24 646,186 736,186" fill="#2E414C" />

          {/* The Oaks Green Embankment Tree Line */}
          <g fill="#234F33">
            <rect x="52" y="138" width="24" height="24" />
            <rect x="80" y="130" width="28" height="28" />
            <rect x="114" y="136" width="22" height="22" />
            <rect x="664" y="134" width="26" height="26" />
            <rect x="696" y="128" width="28" height="30" />
            <rect x="728" y="140" width="24" height="24" />
          </g>

          {/* Freestanding Upgraded Floodlight Towers */}
          <FloodlightTower x={164} baseY={156} height={96} isNight={false} lattice={false} />
          <FloodlightTower x={644} baseY={156} height={96} isNight={false} lattice={false} />
        </g>
      );

    case "wankhede":
      return (
        <g id="venue-wankhede">
          {/* Compact Main Bowl Roof Canopy (Sachin Tendulkar / Sunil Gavaskar Stands) */}
          <rect x="68" y="102" width="664" height="66" fill="#2B323E" stroke="#4D5B6E" strokeWidth="2" />
          <rect x="64" y="98" width="672" height="6" fill="#60738A" />

          {/* Elevated Garware Pavilion Upper Deck (Wankhede Signature) */}
          <rect x="306" y="54" width="188" height="50" fill="#394452" stroke="#8094AB" strokeWidth="2.5" />
          <rect x="300" y="50" width="200" height="5" fill="#E5C158" />
          {/* Lit Pavilion Hospitality Boxes */}
          {[320, 356, 392, 428, 464].map((wx) => (
            <rect key={wx} x={wx} y="66" width="22" height="16" fill="#F4D47C" opacity="0.82" />
          ))}

          {/* Lower Stand Lit Concourse Strip */}
          <g fill="#E5C158" opacity="0.5">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x={88 + i * 54} y="116" width="32" height="7" />
            ))}
          </g>

          {/* 4 Visible Perimeter Freestanding Floodlight Towers */}
          <FloodlightTower x={118} baseY={160} height={114} isNight={true} lattice={false} />
          <FloodlightTower x={248} baseY={140} height={100} isNight={true} lattice={false} />
          <FloodlightTower x={552} baseY={140} height={100} isNight={true} lattice={false} />
          <FloodlightTower x={682} baseY={160} height={114} isNight={true} lattice={false} />
        </g>
      );

    case "scg":
    default:
      return (
        <g id="venue-scg">
          {/* Left: Heritage White Scoreboard */}
          <g>
            <rect x="108" y="80" width="90" height="44" fill="#F2F0E6" stroke="#39423E" strokeWidth="4" />
            <rect x="128" y="124" width="50" height="22" fill="#39423E" />
          </g>

          {/* Right: Historic Members' & Ladies' Pavilion (Green Roofline + Round Clock) */}
          <g>
            {/* Iconic Green Pitched Roof */}
            <polygon points="484,82 574,46 664,82" fill="#3E7A56" />
            <rect x="480" y="80" width="188" height="4" fill="#F4F1EA" />
            {/* Heritage Clock Tower above roof apex */}
            <rect x="562" y="24" width="24" height="24" fill="#F4F1EA" stroke="#3E7A56" strokeWidth="2" />
            <circle cx="574" cy="36" r="7" fill="#1D221E" />
            <rect x="573" y="31" width="2" height="5" fill="#E5C158" />
            <rect x="574" y="35" width="4" height="2" fill="#E5C158" />
            {/* Warm Sandstone / Brick Facade */}
            <rect x="492" y="84" width="164" height="72" fill="#7D4F35" />
            {[508, 546, 584, 622].map((wx) => (
              <rect key={wx} x={wx} y="96" width="22" height="24" fill="#EAE6DC" />
            ))}
          </g>

          {/* Historic 1977 Freestanding Lattice Floodlight Towers */}
          <FloodlightTower x={170} baseY={154} height={96} isNight={false} lattice={true} />
          <FloodlightTower x={636} baseY={154} height={96} isNight={false} lattice={true} />
        </g>
      );
  }
}

export function CricketFieldSvg({
  stadium,
  jersey,
  svgClass,
  ballClass,
  activeRun = null,
  cutaway = "NONE",
}: CricketFieldSvgProps) {
  const isFireBall = activeRun === 6 || activeRun === 10;
  const isBoundaryHit = activeRun === 4;
  const isMoonHit = activeRun === 10;
  const showMoon = stadium.isNight || isMoonHit;

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        className={`w-full h-full ${svgClass}`}
        aria-label={`${stadium.name} cricket stadium`}
      >
        <defs>
          {/* Clip mowed grass stripes neatly under the curved stadium bowl */}
          <clipPath id="curved-outfield-clip">
            <path d="M -20 236 Q 400 148 820 236 L 820 520 L -20 520 Z" />
          </clipPath>
        </defs>

        {/* 1. Sky Backdrop (Daylight / Floodlit Night) */}
        <rect x="0" y="0" width="800" height="240" fill={stadium.sky} />
        <rect x="0" y="92" width="800" height="148" fill={stadium.skyHorizon} opacity="0.55" />

        {/* Blocky Pixel Clouds on Daylight Venues */}
        {!stadium.isNight && (
          <g fill={stadium.cloudColor} opacity="0.92">
            <rect x="332" y="18" width="128" height="18" />
            <rect x="296" y="34" width="198" height="26" />
            <rect x="742" y="42" width="66" height="24" />
            <rect x="708" y="64" width="96" height="16" />
          </g>
        )}

        {/* Crisp Pixel Stars on Night Venues or Moonshot */}
        {showMoon && (
          <g fill="#F4F1EA" opacity={isMoonHit ? 0.92 : 0.5}>
            <rect x="62" y="24" width="3" height="3" />
            <rect x="184" y="40" width="3" height="3" />
            <rect x="312" y="22" width="3" height="3" />
            <rect x="448" y="32" width="3" height="3" />
            <rect x="532" y="20" width="3" height="3" />
            <rect x="738" y="30" width="3" height="3" />
          </g>
        )}

        {/* Pixel Moon (Visible at Night & Target for 10 Runs) */}
        {showMoon && (
          <g id="pixel-moon">
            {isMoonHit && (
              <circle cx="646" cy="58" r="40" fill="#E5C158" opacity="0.28" />
            )}
            <rect x="626" y="38" width="40" height="40" fill="#F4F1EA" />
            <rect x="632" y="34" width="28" height="48" fill="#F4F1EA" />
            <rect x="622" y="44" width="48" height="28" fill="#F4F1EA" />
            <rect x="634" y="46" width="8" height="6" fill="#D2C59B" />
            <rect x="650" y="58" width="9" height="8" fill="#D2C59B" />
            <rect x="636" y="62" width="5" height="5" fill="#D2C59B" />
          </g>
        )}

        {/* 2. Real-World Venue Skyline & Floodlight Arrangement */}
        <VenueArchitecture stadium={stadium} />

        {/* 3. Sweeping Curved Amphitheater Stadium Bowl */}
        <g id="curved-stadium-bowl">
          {/* Upper Stand Roof / Concrete Fascia */}
          <path
            d="M -20 172 Q 400 84 820 172 L 820 236 Q 400 148 -20 236 Z"
            fill={stadium.bowlOuter}
          />
          {/* Inner Seating Tier */}
          <path
            d="M -20 190 Q 400 104 820 190 L 820 236 Q 400 148 -20 236 Z"
            fill={stadium.bowlInner}
          />
          {/* Curved Seating Row Lines */}
          <path
            d="M -20 206 Q 400 120 820 206"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
            opacity="0.08"
          />
          <path
            d="M -20 222 Q 400 136 820 222"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1"
            opacity="0.08"
          />
          {/* Perimeter Stand Wall Lip */}
          <path
            d="M -20 236 Q 400 148 820 236"
            fill="none"
            stroke={stadium.trim}
            strokeWidth="5"
          />
          <path
            d="M -20 239 Q 400 151 820 239"
            fill="none"
            stroke="#D2C59B"
            strokeWidth="2"
            opacity="0.6"
          />

          {/* Embedded Gold-Framed Stadium LED Scoreboard */}
          <g>
            <rect
              x="212"
              y="138"
              width="76"
              height="26"
              fill="#151916"
              stroke="#E5C158"
              strokeWidth="2.5"
            />
            <rect x="220" y="144" width="28" height="5" fill="#E5C158" />
            <rect x="254" y="144" width="26" height="5" fill="#E05A4D" />
            <rect x="220" y="153" width="60" height="4" fill="#8B948A" />
          </g>

          {/* Scattered Pixel Spectators + Tiny Waving Flags */}
          <g>
            {CROWD_DOTS.map((p, i) => (
              <g key={i}>
                {/* Head */}
                <rect x={p.x + 1} y={p.y - 4} width="4" height="4" fill="#D9A077" />
                {/* Shirt */}
                <rect x={p.x} y={p.y} width="6" height="7" fill={p.color} />
                {p.flag && (
                  <g>
                    <rect x={p.x + 6} y={p.y - 8} width="2" height="12" fill="#D2C59B" />
                    <rect x={p.x + 8} y={p.y - 8} width="8" height="5" fill={p.flag} />
                  </g>
                )}
              </g>
            ))}
          </g>
        </g>

        {/* 4. Clipped Curved Outfield Turf & Crisp Mowed Bands */}
        <g clipPath="url(#curved-outfield-clip)">
          <rect x="0" y="148" width="800" height="352" fill={stadium.turfBase} />
          <g fill={stadium.turfStripe}>
            <rect x="0" y="190" width="800" height="28" />
            <rect x="0" y="246" width="800" height="28" />
            <rect x="0" y="302" width="800" height="28" />
            <rect x="0" y="358" width="800" height="28" />
            <rect x="0" y="414" width="800" height="28" />
            <rect x="0" y="470" width="800" height="30" />
          </g>

          {/* Subtle Stadium Floodlight Field Glow Pool on Night Venues */}
          {stadium.isNight && (
            <ellipse
              cx="400"
              cy="320"
              rx="320"
              ry="150"
              fill="#FFF8DF"
              opacity="0.06"
            />
          )}
        </g>

        {/* 3-Panel White Sightscreen directly behind Bowler & Umpire */}
        <g id="sightscreen">
          <rect
            x="352"
            y="174"
            width="96"
            height="24"
            fill="#F4F1EA"
            stroke="#3A423C"
            strokeWidth="2.5"
          />
          <rect x="383" y="175" width="2" height="22" fill="#C9C5B8" />
          <rect x="415" y="175" width="2" height="22" fill="#C9C5B8" />
        </g>

        {/* 30-Yard Dashed Inner Circle */}
        <ellipse
          cx="400"
          cy="352"
          rx="224"
          ry="94"
          fill="none"
          stroke="#F4F1EA"
          strokeWidth="2.5"
          strokeDasharray="10 10"
          opacity="0.45"
        />

        {/* Curved Dashed Boundary Rope (Flashes Gold on 4 Runs) */}
        <ellipse
          cx="400"
          cy="366"
          rx="344"
          ry="150"
          fill="none"
          stroke="#E5DEC8"
          strokeWidth="4.5"
          strokeDasharray="18 14"
          className={isBoundaryHit ? "boundary-flash" : ""}
        />

        {/* White Pixel Fielders Around the Ring */}
        <g id="outfield-fielders">
          {[
            { x: 146, y: 318 },
            { x: 646, y: 316 },
            { x: 54, y: 446 },
            { x: 742, y: 446 },
          ].map((f, i) => (
            <g key={i}>
              <rect x={f.x - 1} y={f.y + 11} width="12" height="3" fill="#11291A" opacity="0.55" />
              <rect
                x={f.x}
                y={f.y}
                width="10"
                height="12"
                fill="#F4F1EA"
                stroke="#262C27"
                strokeWidth="2"
              />
            </g>
          ))}
        </g>

        {/* 5. Tapered 22-Yard Cricket Pitch */}
        <polygon points="374,212 426,212 456,436 344,436" fill="#C7AC7E" />
        <polygon points="378,216 422,216 448,432 352,432" fill="#D7BD91" />

        {/* Bowler's & Batter's Crease Lines */}
        <rect x="366" y="226" width="68" height="3" fill="#F4F1EA" />
        <rect x="348" y="394" width="104" height="3" fill="#F4F1EA" />

        {/* Bowler's End Stumps */}
        <g fill="#E5C158">
          <rect x="394" y="214" width="3" height="14" />
          <rect x="399" y="214" width="3" height="14" />
          <rect x="404" y="214" width="3" height="14" />
          <rect x="394" y="213" width="13" height="2" fill="#F4F1EA" />
        </g>

        {/* Field Umpire (Standing behind bowler's stumps) */}
        <g id="field-umpire">
          <rect x="392" y="186" width="16" height="3" fill="#F4F1EA" />
          <rect x="395" y="182" width="10" height="4" fill="#F4F1EA" />
          <rect x="396" y="189" width="8" height="6" fill="#D9A077" />
          <rect x="394" y="195" width="12" height="12" fill="#F4F1EA" />
          <rect x="395" y="207" width="4" height="7" fill="#1D221E" />
          <rect x="401" y="207" width="4" height="7" fill="#1D221E" />
        </g>

        {/* Pixel Bowler (Left of bowler's stumps) */}
        <g id="bowler-group">
          <rect x="372" y="198" width="8" height="7" fill="#D9A077" />
          <rect x="370" y="205" width="12" height="12" fill="#3D463F" />
          <g id="bowler-arm">
            <rect x="366" y="203" width="4" height="12" fill="#E05A4D" />
          </g>
          <rect x="371" y="217" width="4" height="10" fill="#262C27" />
          <rect x="377" y="217" width="4" height="10" fill="#262C27" />
        </g>

        {/* Batter's End Stumps + Flying Bails */}
        <g fill="#E5C158">
          <rect x="391" y="388" width="4" height="24" />
          <rect x="398" y="388" width="4" height="24" />
          <rect x="405" y="388" width="4" height="24" />
          <g id="wicket-bails">
            <rect x="391" y="385" width="8" height="3" fill="#F4F1EA" />
            <rect x="401" y="385" width="8" height="3" fill="#F4F1EA" />
          </g>
        </g>

        {/* 6. Pixel Batsman (Sprints up pitch on 1 & 2 runs) */}
        <g id="batsman-group">
          <g id="batsman-body">
            <rect x="414" y="352" width="14" height="10" fill={jersey.jersey} />
            <rect x="412" y="358" width="14" height="3" fill={jersey.trim} />
            <rect x="416" y="361" width="10" height="6" fill="#D9A077" />
            <rect x="412" y="367" width="18" height="18" fill={jersey.jersey} />
            <rect x="412" y="373" width="18" height="4" fill={jersey.trim} />
            <rect x="413" y="385" width="7" height="18" fill="#F4F1EA" />
            <rect x="422" y="385" width="7" height="18" fill="#F4F1EA" />
            <rect x="412" y="403" width="8" height="4" fill="#1D221E" />
            <rect x="422" y="403" width="8" height="4" fill="#1D221E" />
          </g>

          <g id="batsman-arm">
            <rect x="406" y="369" width="8" height="6" fill={jersey.sleeve} />
            <rect x="402" y="373" width="4" height="8" fill="#1D221E" />
            <rect x="399" y="381" width="9" height="22" fill="#E5C158" />
            <rect x="401" y="383" width="3" height="18" fill="#F4F1EA" opacity="0.45" />
          </g>
        </g>

        {/* 7. Fire Tracking Line for 6 Runs (Into Curved Stands) */}
        {activeRun === 6 && (
          <g>
            <path
              d="M 402 376 Q 280 170 174 162"
              fill="none"
              stroke="#E05A4D"
              strokeWidth="9"
              strokeLinecap="square"
              opacity="0.7"
              className="fire-trail-line"
            />
            <path
              d="M 402 376 Q 280 170 174 162"
              fill="none"
              stroke="#E5C158"
              strokeWidth="4"
              strokeDasharray="10 6"
              className="fire-trail-line"
            />
            <g className="impact-burst">
              <rect x="164" y="150" width="20" height="20" fill="#E5C158" />
              <rect x="168" y="154" width="12" height="12" fill="#E05A4D" />
              <rect x="156" y="158" width="6" height="4" fill="#F4F1EA" />
              <rect x="186" y="158" width="6" height="4" fill="#F4F1EA" />
              <rect x="172" y="142" width="4" height="6" fill="#F4F1EA" />
            </g>
          </g>
        )}

        {/* 8. Fire Tracking Line for 10 Runs (Straight to the Moon) */}
        {activeRun === 10 && (
          <g>
            <path
              d="M 402 376 Q 515 170 646 62"
              fill="none"
              stroke="#E05A4D"
              strokeWidth="10"
              strokeLinecap="square"
              opacity="0.78"
              className="fire-trail-line-moon"
            />
            <path
              d="M 402 376 Q 515 170 646 62"
              fill="none"
              stroke="#E5C158"
              strokeWidth="4"
              strokeDasharray="12 6"
              className="fire-trail-line-moon"
            />
            <g className="moon-burst">
              <rect x="630" y="44" width="32" height="32" fill="#E5C158" opacity="0.85" />
              <rect x="637" y="51" width="18" height="18" fill="#E05A4D" />
              <rect x="618" y="58" width="10" height="4" fill="#F4F1EA" />
              <rect x="664" y="58" width="10" height="4" fill="#F4F1EA" />
              <rect x="644" y="32" width="4" height="10" fill="#F4F1EA" />
              <rect x="644" y="78" width="4" height="10" fill="#F4F1EA" />
            </g>
          </g>
        )}

        {/* Boundary Rope Spark on 4 Runs */}
        {isBoundaryHit && (
          <g className="impact-burst">
            <rect x="692" y="286" width="16" height="16" fill="#E5C158" />
            <rect x="696" y="290" width="8" height="8" fill="#F4F1EA" />
          </g>
        )}

        {/* 9. Animated Cricket Ball (With Flame Halo on 6 & 10) */}
        <g id="cricket-ball-group" className={ballClass}>
          {isFireBall && (
            <g>
              <rect x="391" y="366" width="22" height="22" fill="#E05A4D" opacity="0.75" />
              <rect x="394" y="369" width="16" height="16" fill="#E5C158" opacity="0.85" />
            </g>
          )}
          <rect x="397" y="371" width="10" height="10" fill="#E05A4D" />
          <rect x="401" y="371" width="2" height="10" fill="#F4F1EA" />
          <rect x="398" y="373" width="2" height="2" fill="#F4F1EA" opacity="0.7" />
        </g>
      </svg>

      {/* Run Progress Badge for 1 & 2 Runs while Batsman Sprints */}
      {(activeRun === 1 || activeRun === 2) && cutaway === "NONE" && (
        <div className="absolute top-1/4 inset-x-0 flex justify-center pointer-events-none z-20">
          <div className="px-gutter-lg py-gutter-xs bg-abyss-surface/95 border-2 border-cyan-glow text-cyan-glow font-pixel text-pixel-sm uppercase cyan-box-glow">
            {activeRun === 1 ? "RUNNING A QUICK SINGLE..." : "RUNNING HARD FOR TWO!"}
          </div>
        </div>
      )}

      {/* Broadcast Cutaway 1: 3 Runs — Zoom Into Ball + Big 3 */}
      {cutaway === "ZOOM_BALL_3" && (
        <div className="absolute inset-0 z-30 bg-abyss-bg/75 flex items-center justify-center p-gutter-md pointer-events-none">
          <div className="cutaway-zoom-in bg-abyss-surface border-2 border-cyan-glow p-gutter-xl cyan-box-glow flex flex-col items-center gap-gutter-md max-w-sm w-full text-center">
            <span className="font-mono text-mono-sm text-cyan-soft uppercase tracking-widest">
              DEEP OUTFIELD CHASE
            </span>
            <div className="relative flex items-center justify-center w-36 h-36">
              <svg
                viewBox="0 0 64 64"
                shapeRendering="crispEdges"
                className="w-32 h-32 ball-zoom-spin"
              >
                <rect x="16" y="8" width="32" height="48" fill="#E05A4D" />
                <rect x="8" y="16" width="48" height="32" fill="#E05A4D" />
                <rect x="12" y="12" width="40" height="40" fill="#E05A4D" />
                <rect x="30" y="8" width="4" height="48" fill="#F4F1EA" />
                <rect x="26" y="14" width="3" height="4" fill="#E5C158" />
                <rect x="35" y="20" width="3" height="4" fill="#E5C158" />
                <rect x="26" y="28" width="3" height="4" fill="#E5C158" />
                <rect x="35" y="36" width="3" height="4" fill="#E5C158" />
                <rect x="26" y="44" width="3" height="4" fill="#E5C158" />
                <rect x="16" y="18" width="6" height="6" fill="#F4F1EA" opacity="0.55" />
              </svg>
              <span className="absolute -bottom-2 -right-2 px-gutter-md py-gutter-xs bg-abyss-bg border-2 border-cyan-glow font-pixel text-pixel-lg text-cyan-glow">
                3
              </span>
            </div>
            <div className="font-pixel text-pixel-md text-cyan-glow uppercase">
              THREE RUNS!
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Cutaway 2: 4 Runs — Umpire Zooms & Waves for Four */}
      {cutaway === "ZOOM_UMPIRE_4" && (
        <div className="absolute inset-0 z-30 bg-abyss-bg/75 flex items-center justify-center p-gutter-md pointer-events-none">
          <div className="cutaway-zoom-in bg-abyss-surface border-2 border-cyan-glow p-gutter-xl cyan-box-glow flex flex-col items-center gap-gutter-md max-w-sm w-full text-center">
            <span className="font-mono text-mono-sm text-cyan-soft uppercase tracking-widest">
              UMPIRE SIGNAL · BOUNDARY
            </span>
            <svg viewBox="0 0 120 120" shapeRendering="crispEdges" className="w-36 h-36">
              <rect x="0" y="0" width="120" height="120" fill="#151916" />
              <rect x="4" y="4" width="112" height="112" fill="none" stroke="#3D463F" strokeWidth="2" />
              <rect x="34" y="22" width="52" height="6" fill="#F4F1EA" />
              <rect x="44" y="12" width="32" height="10" fill="#F4F1EA" />
              <rect x="44" y="19" width="32" height="3" fill="#E5C158" />
              <rect x="46" y="28" width="28" height="20" fill="#D9A077" />
              <rect x="52" y="34" width="4" height="4" fill="#151916" />
              <rect x="64" y="34" width="4" height="4" fill="#151916" />
              <rect x="38" y="48" width="44" height="44" fill="#F4F1EA" />
              <rect x="58" y="48" width="4" height="44" fill="#D2C59B" />
              <rect x="28" y="50" width="10" height="34" fill="#F4F1EA" />
              <g className="umpire-wave-arm">
                <rect x="74" y="54" width="36" height="11" fill="#F4F1EA" />
                <rect x="106" y="54" width="8" height="11" fill="#D9A077" />
              </g>
              <rect x="42" y="92" width="15" height="22" fill="#262C27" />
              <rect x="63" y="92" width="15" height="22" fill="#262C27" />
            </svg>
            <div className="font-pixel text-pixel-md text-cyan-glow uppercase">
              FOUR! +4 RUNS
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Cutaway 3: 6 Runs — Umpire Zooms & Lifts Both Hands */}
      {cutaway === "ZOOM_UMPIRE_6" && (
        <div className="absolute inset-0 z-30 bg-abyss-bg/75 flex items-center justify-center p-gutter-md pointer-events-none">
          <div className="cutaway-zoom-in bg-abyss-surface border-2 border-cyan-glow p-gutter-xl cyan-box-glow flex flex-col items-center gap-gutter-md max-w-sm w-full text-center">
            <span className="font-mono text-mono-sm text-krill-pink uppercase tracking-widest">
              INTO THE STANDS · UMPIRE SIGNAL
            </span>
            <svg viewBox="0 0 120 120" shapeRendering="crispEdges" className="w-36 h-36">
              <rect x="0" y="0" width="120" height="120" fill="#151916" />
              <rect x="4" y="4" width="112" height="112" fill="none" stroke="#E5C158" strokeWidth="2" />
              <g className="umpire-raise-left">
                <rect x="26" y="16" width="11" height="42" fill="#F4F1EA" />
                <rect x="26" y="10" width="11" height="8" fill="#D9A077" />
              </g>
              <g className="umpire-raise-right">
                <rect x="83" y="16" width="11" height="42" fill="#F4F1EA" />
                <rect x="83" y="10" width="11" height="8" fill="#D9A077" />
              </g>
              <rect x="38" y="30" width="44" height="5" fill="#F4F1EA" />
              <rect x="46" y="21" width="28" height="9" fill="#F4F1EA" />
              <rect x="46" y="27" width="28" height="3" fill="#E5C158" />
              <rect x="48" y="35" width="24" height="18" fill="#D9A077" />
              <rect x="53" y="40" width="4" height="4" fill="#151916" />
              <rect x="63" y="40" width="4" height="4" fill="#151916" />
              <rect x="39" y="53" width="42" height="40" fill="#F4F1EA" />
              <rect x="58" y="53" width="4" height="40" fill="#D2C59B" />
              <rect x="43" y="93" width="14" height="21" fill="#262C27" />
              <rect x="63" y="93" width="14" height="21" fill="#262C27" />
            </svg>
            <div className="font-pixel text-pixel-md text-krill-pink uppercase">
              MAXIMUM SIXER! +6
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Cutaway 4: 10 Runs — Moon Landing Impact */}
      {/* Broadcast Cutaway 4: 10 Runs — Zoom Into Ball + Fading Trail to Moon & Stars */}
      {cutaway === "ZOOM_MOON_10" && (
        <div className="absolute inset-0 z-30 bg-abyss-bg/80 flex items-center justify-center p-gutter-md pointer-events-none">
          <div className="cutaway-zoom-in bg-abyss-surface border-2 border-cyan-glow p-gutter-xl cyan-box-glow flex flex-col items-center gap-gutter-md max-w-sm w-full text-center">
            <span className="font-mono text-mono-sm text-cyan-glow uppercase tracking-widest">
              OUT OF THE STADIUM · MOONSHOT
            </span>
            <svg viewBox="0 0 160 120" shapeRendering="crispEdges" className="w-48 h-36">
              <rect x="0" y="0" width="160" height="120" fill="#0D1112" />
              <rect x="2" y="2" width="156" height="116" fill="none" stroke="#3D463F" strokeWidth="2" />

              {/* Deep-Space Pixel Stars */}
              <g>
                <rect x="14" y="16" width="3" height="3" fill="#F4F1EA" />
                <rect x="44" y="28" width="2" height="2" fill="#E5C158" />
                <rect x="74" y="14" width="3" height="3" fill="#F4F1EA" />
                <rect x="142" y="18" width="3" height="3" fill="#E5C158" />
                <rect x="20" y="64" width="2" height="2" fill="#F4F1EA" />
                <rect x="86" y="88" width="3" height="3" fill="#F4F1EA" />
                <rect x="136" y="76" width="3" height="3" fill="#E5C158" />
                <rect x="122" y="100" width="2" height="2" fill="#F4F1EA" />
              </g>

              {/* Pixel Moon in Upper-Right */}
              <g>
                <circle cx="116" cy="34" r="24" fill="#E5C158" opacity="0.14" />
                <rect x="102" y="20" width="28" height="28" fill="#F4F1EA" />
                <rect x="106" y="16" width="20" height="36" fill="#F4F1EA" />
                <rect x="98" y="24" width="36" height="20" fill="#F4F1EA" />
                {/* Craters */}
                <rect x="106" y="26" width="6" height="5" fill="#D2C59B" />
                <rect x="120" y="36" width="7" height="6" fill="#D2C59B" />
                <rect x="108" y="38" width="4" height="4" fill="#D2C59B" />
              </g>

              {/* Fading Fire Trail behind the Zoomed Ball */}
              <path
                d="M 26 94 Q 62 60 116 34"
                fill="none"
                stroke="#E05A4D"
                strokeWidth="9"
                strokeLinecap="square"
                className="moon-cutaway-trail"
              />
              <path
                d="M 26 94 Q 62 60 116 34"
                fill="none"
                stroke="#E5C158"
                strokeWidth="4"
                strokeDasharray="8 5"
                className="moon-cutaway-trail"
              />

              {/* Moon & Stars Impact Spark */}
              <g className="moon-cutaway-flash">
                <rect x="106" y="24" width="20" height="20" fill="#E5C158" opacity="0.9" />
                <rect x="110" y="28" width="12" height="12" fill="#E05A4D" />
                <rect x="96" y="32" width="8" height="4" fill="#F4F1EA" />
                <rect x="128" y="32" width="8" height="4" fill="#F4F1EA" />
                <rect x="114" y="14" width="4" height="8" fill="#F4F1EA" />
                <rect x="114" y="46" width="4" height="8" fill="#F4F1EA" />
              </g>

              {/* Zoomed-In Spinning Cricket Ball with Flame Halo */}
              <g transform="translate(26, 94)">
                <g className="moon-ball-zoom-flight">
                  {/* Outer Flame Halo */}
                  <rect x="-12" y="-12" width="24" height="24" fill="#E05A4D" opacity="0.45" />
                  <rect x="-10" y="-10" width="20" height="20" fill="#E5C158" opacity="0.55" />
                  {/* Leather Cricket Ball */}
                  <rect x="-8" y="-10" width="16" height="20" fill="#E05A4D" />
                  <rect x="-10" y="-8" width="20" height="16" fill="#E05A4D" />
                  {/* Stitched White Seam */}
                  <rect x="-1" y="-10" width="2" height="20" fill="#F4F1EA" />
                  <rect x="-4" y="-6" width="2" height="2" fill="#E5C158" />
                  <rect x="2" y="-2" width="2" height="2" fill="#E5C158" />
                  <rect x="-4" y="2" width="2" height="2" fill="#E5C158" />
                  <rect x="2" y="6" width="2" height="2" fill="#E5C158" />
                  {/* Ball Shine */}
                  <rect x="-6" y="-6" width="3" height="3" fill="#F4F1EA" opacity="0.65" />
                </g>
              </g>
            </svg>
            <div className="font-pixel text-pixel-md text-cyan-glow uppercase">
              ONE IN A CRILLION! +10
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
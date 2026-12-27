import styles from "./HabitgotchiDrawings.module.css";

// The two moving pictures in the tutorial, drawn like the tracker: flat colors and black outlines.
// Positions come from a photo of the back of the real board, with the USB-C port at the bottom.

// The rainbow cable, counted from the RESET side
const WIRES = ["#2b2b30", "#e5352b", "#58b134", "#ffd83d", "#2b2b30", "#e5352b", "#8f5630", "#f58a1f", "#58b134", "#4f6bff", "#8a45c9", "#9b9ba1"];
const BLACK = 0;
const BROWN = 6;
const LINE = { stroke: "#111", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Wire({ d, color, className }: { d: string; color: string; className?: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={d} stroke="#111" strokeWidth="9.5" pathLength={1} />
      <path d={d} stroke={color} strokeWidth="5" pathLength={1} />
    </g>
  );
}

function Badge({ n, x, y, children }: { n: number; x: number; y: number; children: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r="14" fill="#ffd83d" {...LINE} />
      <text x={x} y={y + 6} textAnchor="middle" fontSize="17">{n}</text>
      <text x={x + 22} y={y + 6} fontSize="19">{children}</text>
    </g>
  );
}

const Burst = ({ d, className }: { d: string; className: string }) => (
  <g fill="none" strokeLinecap="round" className={`${styles.burst} ${className}`}>
    <path d={d} stroke="#111" strokeWidth="9" />
    <path d={d} stroke="#ffd83d" strokeWidth="5" />
  </g>
);

const SmallButton = ({ x, y }: { x: number; y: number }) => (
  <g {...LINE}>
    <rect x={x - 13} y={y - 11} width="26" height="22" rx="3" fill="#d8d4cf" />
    <circle cx={x} cy={y} r="6" fill="#fff" />
  </g>
);

export function PlugsPicture() {
  return (
    <svg viewBox="0 -28 560 594" className={styles.picture} role="img" aria-label="The back of the board with the USB-C port at the bottom. The rainbow cable plugs into the long white socket at the top, between the BOOT and RESET buttons. The battery plugs into the small white socket on the right, from the middle of the board, with its red wire on the side toward RESET. The USB-C cable plugs in at the bottom.">
      {/* the board */}
      <path d="M189 365A125 125 0 1 1 381 365L322 419H248Z" fill="#4f6bff" {...LINE} />
      <rect x="200" y="238" width="40" height="40" rx="3" fill="#33343c" {...LINE} />
      <rect x="262" y="322" width="54" height="42" rx="3" fill="#f5a623" {...LINE} />
      <rect x="278" y="334" width="22" height="18" rx="2" fill="#33343c" {...LINE} />
      <SmallButton x={208} y={208} />
      <SmallButton x={360} y={208} />

      {/* 1. rainbow cable: the black wire at the end is on the RESET side */}
      <g className={styles.plug1}>
        {WIRES.map((color, i) => {
          const x = 330.3 - i * 8.6;
          const top = 283 + (x - 283) * 1.55;
          return (
            <g key={i}>
              <path d={`M${x} 172C${x} 110 ${top} 110 ${top} 44`} fill="none" stroke="#111" strokeWidth="8.4" />
              <path d={`M${x} 172C${x} 110 ${top} 110 ${top} 44`} fill="none" stroke={color} strokeWidth="5" />
              <rect x={top - 5} y={16 + (i % 2) * 5} width="10" height="32" rx="2" fill="#33343c" stroke="#111" strokeWidth="2" />
            </g>
          );
        })}
        <rect x="232" y="164" width="102" height="36" rx="3" fill="#fff" {...LINE} />
      </g>
      <g {...LINE}>
        <path d="M236 230v8M246 230v8M256 230v8M266 230v8M276 230v8M286 230v8M296 230v8M306 230v8M316 230v8M326 230v8" />
        <rect x="226" y="190" width="114" height="40" rx="3" fill="#fffde7" />
      </g>
      <Burst className={styles.burst1} d="M214 182l-13-10M352 182l13-10M218 164l-9-14M348 164l9-14" />

      {/* 2. battery */}
      <g className={styles.plug2}>
        <Wire color={WIRES[1]} d="M130 270H354" />
        <Wire color={WIRES[0]} d="M130 291H354" />
        <rect x="44" y="234" width="94" height="94" rx="6" fill="#e8e6e3" {...LINE} />
        <path d="M118 234h14a6 6 0 0 1 6 6v82a6 6 0 0 1-6 6h-14z" fill="#ffd83d" {...LINE} />
        <text x="80" y="288" textAnchor="middle" fontSize="19">3.7V</text>
        <rect x="350" y="257" width="38" height="47" rx="3" fill="#fff" {...LINE} />
      </g>
      <g {...LINE}>
        <path d="M405 270h8M405 291h8" />
        <rect x="378" y="248" width="27" height="65" rx="3" fill="#fffde7" />
      </g>
      <Burst className={styles.burst2} d="M392 236v-13M392 325v13M372 238l-8-11M372 323l-8 11" />

      {/* 3. USB-C */}
      <g className={styles.plug3}>
        <path d="M285 498V562" stroke="#111" strokeWidth="19" />
        <path d="M285 496V566" stroke="#fff" strokeWidth="14" />
        <rect x="267" y="424" width="36" height="30" rx="4" fill="#d8d4cf" {...LINE} />
        <rect x="258" y="446" width="54" height="60" rx="8" fill="#fff" {...LINE} />
      </g>
      <rect x="255" y="382" width="60" height="52" rx="7" fill="#c3cad4" {...LINE} />
      <Burst className={styles.burst3} d="M240 440l-13 8M330 440l13 8M243 422l-14-3M327 422l14-3" />

      <Badge n={1} x={24} y={62}>Rainbow cable</Badge>
      <Badge n={2} x={24} y={360}>Battery</Badge>
      <Badge n={3} x={350} y={486}>USB-C cable</Badge>
      <path d="M377 208h22" {...LINE} />
      <text x="406" y="214" fontSize="17">RESET</text>
      <path d="M417 270h12" {...LINE} />
      <text x="436" y="276" fontSize="17" fill="#c22a22">red wire</text>
      <text x="436" y="298" fontSize="17">RESET side</text>
    </svg>
  );
}

const Solder = ({ x, y, className }: { x: number; y: number; className: string }) => (
  <g className={`${styles.solder} ${className}`}>
    <circle cx={x} cy={y} r="20" fill="none" stroke="#111" strokeWidth="8" />
    <circle cx={x} cy={y} r="20" fill="none" stroke="#ffd83d" strokeWidth="4" />
    <circle cx={x} cy={y} r="10" fill="#c3cad4" {...LINE} />
  </g>
);

export function SolderPicture() {
  const at = (i: number) => 170 + i * 20;
  return (
    <svg viewBox="0 0 560 352" className={styles.picture} role="img" aria-label="The black wire next to RESET and the brown wire are soldered to two button legs that are diagonally across from each other. The other two legs stay empty. The two red wires carry power and are never used.">
      {WIRES.map(
        (color, i) =>
          i !== BLACK &&
          i !== BROWN && (
            <g key={i}>
              <Wire color={color} d={`M${at(i)} 50V92`} />
              <rect x={at(i) - 6} y="86" width="12" height="30" rx="2" fill="#33343c" {...LINE} />
              {color === WIRES[1] && <path d={`M${at(i) - 7} 127l14 14m0-14l-14 14`} fill="none" stroke="#c22a22" strokeWidth="4.5" strokeLinecap="round" />}
            </g>
          )
      )}

      {/* the button */}
      {[238, 302].map((y) => (
        <g key={y} {...LINE}>
          <rect x="186" y={y - 6} width="40" height="12" rx="2" fill="#c3cad4" />
          <rect x="334" y={y - 6} width="40" height="12" rx="2" fill="#c3cad4" />
        </g>
      ))}
      <rect x="218" y="208" width="124" height="124" rx="8" fill="#33343c" {...LINE} />
      <rect x="230" y="220" width="100" height="100" rx="5" fill="#e8e6e3" {...LINE} />
      {[[242, 232], [318, 232], [242, 308], [318, 308]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#33343c" />
      ))}
      <circle cx="280" cy="270" r="31" fill="#33343c" {...LINE} />

      <Wire className={styles.draw1} color={WIRES[BLACK]} d={`M${at(BLACK)} 50V80C${at(BLACK)} 130 118 120 118 175V278Q118 302 142 302H184`} />
      <Wire className={styles.draw2} color={WIRES[BROWN]} d={`M${at(BROWN)} 50V126C${at(BROWN)} 172 442 128 442 190V218Q442 238 422 238H376`} />
      <rect x="158" y="18" width="244" height="36" rx="3" fill="#fff" {...LINE} />
      <Solder className={styles.solder1} x={184} y={302} />
      <Solder className={styles.solder2} x={376} y={238} />

      <text x="148" y="43" textAnchor="end" fontSize="17">RESET side</text>
      <text x="104" y="226" textAnchor="end" fontSize="19">black</text>
      <text x="456" y="212" fontSize="19">brown</text>
      <text x="180" y="244" textAnchor="end" fontSize="15" fontWeight="400">empty</text>
      <text x="382" y="307" fontSize="15" fontWeight="400">empty</text>
      <text x="420" y="84" fontSize="17" fill="#c22a22">red = power</text>
      <text x="420" y="106" fontSize="17" fill="#c22a22">don’t use!</text>
    </svg>
  );
}

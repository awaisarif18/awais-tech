import styles from "./road.module.css";

const petals = [0, 60, 120, 180, 240, 300];

function Flower({ x, y, r, fill, heart }: { x: number; y: number; r: number; fill: string; heart: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {petals.map((turn) => <ellipse key={turn} cy={-r} rx={r * .52} ry={r * .8} fill={fill} transform={`rotate(${turn})`} />)}
      <circle r={r * .55} fill={heart} />
    </g>
  );
}

/** A painted Pakistani truck, driving to the right: carved door, crown over the cabin, chains under the bumper. */
export function Truck() {
  return (
    <svg className={styles.truck} viewBox="0 0 250 170">
      <defs><linearGradient id="truck-beam"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".5" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></linearGradient></defs>
      <path d="M228 113L600 66V200L228 121Z" fill="url(#truck-beam)" />
      {/* The load bed, one painted panel beside the other */}
      <rect x="10" y="34" width="142" height="94" rx="4" fill="#b8322a" />
      <rect x="10" y="34" width="142" height="13" fill="#f2b632" />
      {Array.from({ length: 11 }, (_, i) => <circle key={i} cx={17 + i * 12.8} cy="40.5" r="3.6" fill={i % 2 ? "#1c8f8a" : "#b8322a"} />)}
      {["#1c8f8a", "#22417e", "#1c8f8a"].map((fill, i) => <rect key={i} x={16 + i * 45} y="52" width="40" height="52" rx="3" fill={fill} stroke="#f6dca0" strokeWidth="2.5" />)}
      <Flower x={36} y={78} r={11} fill="#ff8f6b" heart="#ffe08a" />
      <path d="M81 58L97 78L81 98L65 78Z" fill="#ffcf4f" /><path d="M81 66L91 78L81 90L71 78Z" fill="#d8432f" /><circle cx="81" cy="78" r="4" fill="#fff3d0" />
      <Flower x={126} y={78} r={11} fill="#ffd56a" heart="#d8432f" />
      <rect x="10" y="108" width="142" height="20" fill="#22417e" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${12 + i * 15.6} 128l7.8 -15l7.8 15z`} fill={["#f2b632", "#ff8f6b", "#8fe0bd"][i % 3]} />)}
      {/* The cabin and its crown */}
      <path d="M112 34L124 6Q168 -8 214 10L206 40H152V34Z" fill="#f2b632" /><path d="M124 28L133 12Q168 1 203 15L198 33H152V28Z" fill="#1c8f8a" />
      <Flower x={165} y={18} r={6} fill="#fff3d0" heart="#d8432f" /><circle cx="143" cy="20" r="4.5" fill="#ff8f6b" /><circle cx="187" cy="22" r="4.5" fill="#ff8f6b" />
      <path d="M156 40H206L218 82V128H156Z" fill="#b8322a" />
      <path d="M182 48H202L211 80H182Z" fill="#ffe3a3" /><rect x="162" y="48" width="15" height="32" rx="2" fill="#ffd58a" />
      <rect x="161" y="84" width="34" height="40" rx="3" fill="#7a4a24" stroke="#f2b632" strokeWidth="2" /><path d="M178 90L188 104L178 118L168 104Z" fill="none" stroke="#f6dca0" strokeWidth="2.5" />
      <path d="M198 86H218V100H198Z" fill="#f2b632" /><path d="M150 122H232V134H150Z" fill="#dfe6e4" /><circle cx="222" cy="116" r="6.5" fill="#fff6d8" />
      {/* Chains that swing */}
      <g className={styles.chains}>{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${154 + i * 8.2} 134v${8 + i % 2 * 4}`} />)}</g>
      <g className={styles.chains}>{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${14 + i * 5} 130v${9 + i % 2 * 4}`} />)}</g>
      {[52, 92, 192].map((x) => (
        <g key={x} transform={`translate(${x} 146)`}>
          <circle r="19" fill="#0c0f12" />
          <g className={styles.wheel}><circle r="11.5" fill="#f2b632" /><path d="M0 -10V10M-10 0H10M-7 -7L7 7M7 -7L-7 7" stroke="#b8322a" strokeWidth="3" /><circle r="4" fill="#1c8f8a" /></g>
        </g>
      ))}
    </svg>
  );
}

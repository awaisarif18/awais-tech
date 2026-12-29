import type { ReactNode } from "react";
import type { Place } from "../nav/horizons";

type Outfit = {
  /** What he says: a greeting, and then one or two short sentences. */
  hello: string; line: string;
  /** Drawn on his head: the horns reach to 14, his forehead is at 180, his eyes at 228 and his nose at 295. */
  wears: ReactNode;
};

const flowers: [x: number, y: number, color: string][] = [[91, 186, "#d8432f"], [104, 179, "#f2b632"], [117, 174, "#2f9a8f"], [130, 172, "#e8703a"], [143, 174, "#f2b632"], [156, 179, "#d8432f"], [169, 186, "#2f9a8f"]];

/** What Barfi wears and says on each kind of page. A new kind of project needs a line here; TypeScript asks for it. */
export const outfits: Record<Place, Outfit> = {
  // The homepage: the wool cap of Gilgit-Baltistan, with its feather
  moon: {
    hello: "Hi! I’m Barfi.", line: "Awais builds the tools. I carry the invitations.",
    wears: <><path fill="#fff" d="M148 164C152 142 162 128 176 120C176 138 168 154 156 168Z" /><path fill="none" stroke="#b9c3cc" strokeWidth="1.6" d="M152 166C158 148 166 134 175 122" /><path fill="#e9e0cd" d="M100 180C100 156 112 146 130 146C148 146 160 156 160 180Z" /><rect x="92" y="168" width="76" height="17" rx="8.5" fill="#f7f0e0" /><path fill="none" stroke="#cdbf9f" strokeWidth="2" strokeLinecap="round" d="M100 178H160" /></>,
  },
  // The service pages: sunglasses, down on his nose so he can look over them
  sun: {
    hello: "Good morning!", line: "Bring one real example, and talk it through with Awais.",
    wears: <><path fill="none" stroke="#14202b" strokeWidth="5" d="M86 244L97 253M174 244L163 253M124 256Q130 251 136 256" /><path fill="#14202b" d="M94 249H126C127 266 121 274 110 274C99 274 93 265 94 249ZM166 249H134C133 266 139 274 150 274C161 274 167 265 166 249Z" /><path stroke="#6f93ab" strokeWidth="3" strokeLinecap="round" d="M102 265L111 255M142 265L151 255" /></>,
  },
  // The projects page: a headlamp for the trail
  lamp: {
    hello: "Hi!", line: "These ones are built. Shall we talk about yours?",
    wears: <><path fill="none" stroke="#d8432f" strokeWidth="9" d="M88 200Q130 178 172 200" /><circle cx="130" cy="188" r="30" fill="#ffd98f" opacity=".28" /><circle cx="130" cy="188" r="14" fill="#2b3640" /><circle cx="130" cy="188" r="9.5" fill="#fff3cf" /></>,
  },
  lantern: {
    hello: "What a climb!", line: "Still have a question? Ask Awais on a call.",
    wears: <><path fill="none" stroke="#c9a679" strokeWidth="2.5" d="M210 36V52M198 62C198 48 222 48 222 62" /><circle cx="210" cy="80" r="30" fill="#ffb45c" opacity=".22" /><rect x="197" y="62" width="26" height="36" rx="5" fill="#7a4a22" /><rect x="202" y="68" width="16" height="24" rx="3" fill="#ffe2a3" /></>,
  },
  survey: {
    hello: "Hi!", line: "I ate one of the answers. Sorry. Want to talk about the rest?",
    wears: <><rect x="188" y="52" width="46" height="24" rx="2" fill="#92d2b5" transform="rotate(-14 211 64)" /><rect x="30" y="40" width="46" height="24" rx="2" fill="#f1794a" transform="rotate(12 53 52)" /></>,
  },
  clinic: {
    hello: "Hi!", line: "The 2:30 is taken now. Pick your own time with Awais?",
    wears: <><path stroke="#f0ece1" strokeWidth="2" d="M208 46V66" /><rect x="180" y="64" width="58" height="32" rx="5" fill="#fdf6e6" /><text x="209" y="86" textAnchor="middle" fontSize="19" fontWeight="700" fill="#14202b">2:30</text></>,
  },
  // Truck-art flowers
  travel: {
    hello: "Salaam!", line: "I walked the whole road. Want to talk about building yours?",
    wears: flowers.map(([x, y, color]) => <g key={x}><circle cx={x} cy={y} r="7.5" fill={color} /><circle cx={x} cy={y} r="2.6" fill="#fff4dc" /></g>),
  },
  // The port: a hard hat
  build: {
    hello: "Hi!", line: "The night shift is done. What should Awais build next?",
    wears: <><path fill="#f2b632" d="M98 180C98 152 112 140 130 140C148 140 162 152 162 180Z" /><path fill="#ffd061" d="M123 141Q130 138 137 141V176H123Z" /><rect x="88" y="174" width="84" height="10" rx="5" fill="#d99a1c" /></>,
  },
  // The theatre: a director's beret, and a megaphone on a cord
  undo: {
    hello: "Cut! Lovely.", line: "Now for your own show. Shall we find you a time with Awais?",
    wears: <><path fill="#8f1a2e" d="M92 176C80 150 112 132 140 134C172 136 186 154 170 174Q130 162 92 176Z" /><path fill="#6d1021" d="M94 180Q130 164 170 178L168 186Q130 172 96 188Z" /><path stroke="#6d1021" strokeWidth="5" strokeLinecap="round" d="M138 135L142 124" /><path fill="#ffc873" d="M196 70L236 50V104L196 86Z" /><rect x="184" y="70" width="14" height="16" rx="3" fill="#a8743f" /><path stroke="#a8743f" strokeWidth="5" strokeLinecap="round" d="M236 48V106" /></>,
  },
  // The underground: a conductor's cap
  trade: {
    hello: "Mind the gap!", line: "Want to talk to Awais about your own trading setup?",
    wears: <><path fill="#23407a" d="M88 158C92 142 112 138 130 138C148 138 168 142 172 158L162 172H98Z" /><path fill="#16294f" d="M98 168H162V181H98Z" /><path fill="#0c1218" d="M96 180Q130 172 164 180Q150 194 130 194Q110 194 96 180Z" /><circle cx="130" cy="158" r="8" fill="none" stroke="#ff8a3d" strokeWidth="4" /><rect x="117" y="155.5" width="26" height="5" fill="#fff" /></>,
  },
};

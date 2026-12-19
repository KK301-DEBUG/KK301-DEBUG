// Wraps the Platane/snk snake SVG into a 3D neon arcade scene.
// Usage: GITHUB_TOKEN=... PROFILE_USER=... node .github/scripts/snake3d.mjs <snake.svg> <out.svg>
import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
const user = process.env.PROFILE_USER || "KK301-DEBUG";

async function stats() {
  if (!process.env.GITHUB_TOKEN) return { total: 80, best: 12, active: 30 };
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}`,
      variables: { l: user },
    }),
  });
  const cal = (await res.json()).data.user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount));
  return { total: cal.totalContributions, best: Math.max(0, ...days), active: days.filter(Boolean).length };
}

const { total, best, active } = await stats();
const level = Math.floor(total / 50) + 1;

// Neon palette + glowing snake inside the original snake SVG
let snake = readFileSync(input, "utf8").replace(/<\?xml[^>]*>/, "");
snake = snake.replace(/:root\{[^}]*\}/,
  ":root{--cb:#00f7ff22;--cs:#00f7ff;--ce:#120a26;--c0:#120a26;--c1:#3b2a8c;--c2:#7048e8;--c3:#c2255c;--c4:#f72585}");
snake = snake.replace(/<svg ([^>]*?)width="[\d.]+" height="[\d.]+"/, '<svg $1width="100%"');
snake = snake.replace(/(<svg[^>]*>)/,
  '$1<defs><filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>');
snake = snake.replace("</style>", ".s{filter:url(#glow)}</style>");

const pad = (n) => String(n).padStart(6, "0");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="470" viewBox="0 0 900 470">
<foreignObject width="900" height="470">
<div xmlns="http://www.w3.org/1999/xhtml" class="z-root">
<style>
.z-root * { margin: 0; padding: 0; box-sizing: border-box; }
.z-root { position: relative; width: 900px; height: 470px; overflow: hidden; border-radius: 18px;
  font-family: Consolas, 'Courier New', monospace; color: #fff;
  background: radial-gradient(ellipse at 50% 0%, #2b1055 0%, #0d0221 55%, #05010f 100%); }
.z-floor-wrap { position: absolute; left: 0; right: 0; bottom: 0; height: 200px; perspective: 260px; perspective-origin: 50% 0%; }
.z-floor { position: absolute; left: -60%; width: 220%; height: 300%; transform-origin: 50% 0%; transform: rotateX(70deg);
  background-image: linear-gradient(#f7258566 2px, transparent 2px), linear-gradient(90deg, #f7258566 2px, transparent 2px);
  background-size: 50px 50px; animation: z-run 1.4s linear infinite; }
@keyframes z-run { to { background-position: 0 50px; } }
.z-hud { position: absolute; top: 18px; left: 28px; right: 28px; display: flex; justify-content: space-between; align-items: flex-start; }
.z-label { font-size: 11px; letter-spacing: 3px; color: #a78bfa; }
.z-val { font-size: 20px; font-weight: 700; letter-spacing: 2px; text-shadow: 0 0 10px currentColor; }
.z-p1 .z-val { color: #00f7ff; }
.z-score { text-align: right; }
.z-score .z-val { color: #ffd60a; font-size: 26px; }
.z-title { text-align: center; }
.z-glitch { position: relative; font-family: 'Arial Black', 'Segoe UI', sans-serif; font-size: 30px; font-weight: 900; letter-spacing: 4px; color: #fff;
  text-shadow: 2px 2px 0 #7209b7, 4px 4px 0 #3c096c, 0 0 20px #f72585; }
.z-glitch::before, .z-glitch::after { content: "CONTRIBUTION ARCADE"; position: absolute; left: 0; top: 0; width: 100%; overflow: hidden; }
.z-glitch::before { color: #00f7ff; animation: z-g1 2.6s infinite steps(1); }
.z-glitch::after { color: #f72585; animation: z-g2 3.1s infinite steps(1); }
@keyframes z-g1 { 0%,92%,100% { clip-path: inset(100% 0 0 0); transform: none; } 93% { clip-path: inset(10% 0 60% 0); transform: translate(-4px,-1px); } 96% { clip-path: inset(55% 0 20% 0); transform: translate(3px,1px); } }
@keyframes z-g2 { 0%,88%,100% { clip-path: inset(100% 0 0 0); transform: none; } 89% { clip-path: inset(40% 0 35% 0); transform: translate(4px,0); } 94% { clip-path: inset(75% 0 5% 0); transform: translate(-3px,1px); } }
.z-sub { margin-top: 6px; font-size: 11px; letter-spacing: 3px; color: #7cff6b; text-shadow: 0 0 8px #7cff6b; }
.z-stage { position: absolute; left: 20px; right: 20px; top: 112px; perspective: 1000px; }
.z-board { padding: 18px 16px 10px; border-radius: 16px; border: 2px solid #00f7ff;
  background: linear-gradient(160deg, rgba(20,10,45,.96), rgba(8,3,20,.96));
  box-shadow: 0 0 25px #00f7ff88, inset 0 0 30px #00f7ff22,
    0 4px 0 #0a7c86, 0 8px 0 #075a61, 0 12px 0 #053f44, 0 16px 0 #032a2d, 0 40px 60px rgba(0,0,0,.85);
  transform-origin: 50% 100%; animation: z-tilt 7s ease-in-out infinite; }
@keyframes z-tilt { 0%,100% { transform: rotateX(34deg) rotateZ(-1.5deg); } 50% { transform: rotateX(30deg) rotateZ(1.5deg) translateY(-6px); } }
.z-foot { position: absolute; left: 0; right: 0; bottom: 18px; display: flex; justify-content: center; gap: 46px; font-size: 13px; letter-spacing: 2px; }
.z-foot b { color: #00f7ff; text-shadow: 0 0 8px #00f7ff; }
.z-blink { color: #ffd60a; animation: z-blink 1.1s steps(1) infinite; }
@keyframes z-blink { 50% { opacity: 0; } }
.z-scan { position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 2px, transparent 2px 4px); }
.z-vignette { position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 120px rgba(0,0,0,.85); border-radius: 18px; }
</style>
<div class="z-floor-wrap"><div class="z-floor"></div></div>
<div class="z-hud">
  <div class="z-p1"><div class="z-label">PLAYER 1</div><div class="z-val">${user}</div></div>
  <div class="z-title"><div class="z-glitch">CONTRIBUTION ARCADE</div><div class="z-sub">LEVEL ${level}  ·  ${active} ACTIVE DAYS</div></div>
  <div class="z-score"><div class="z-label">SCORE</div><div class="z-val">${pad(total)}</div></div>
</div>
<div class="z-stage"><div class="z-board">${snake}</div></div>
<div class="z-foot">
  <span>HIGH SCORE <b>${best}</b> / DAY</span>
  <span class="z-blink">▶ PRESS START TO COMMIT</span>
  <span>LIVES <b>♥ ♥ ♥</b></span>
</div>
<div class="z-scan"></div>
<div class="z-vignette"></div>
</div>
</foreignObject>
</svg>
`;

writeFileSync(output, svg);
console.log("wrote", output);

// Generates assets/stats3d.svg: a 3D GitHub analytics dashboard.
// Usage: GITHUB_TOKEN=... PROFILE_USER=... node .github/scripts/stats3d.mjs [mock.json]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const user = process.env.PROFILE_USER || "KK301-DEBUG";

const query = `query($login: String!) {
  user(login: $login) {
    name
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

async function load() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: user } }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data.user;
}

const u = await load();
const cc = u.contributionsCollection;
const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const weeks = cc.contributionCalendar.weeks.map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));

// Streaks (today may still be empty, so it doesn't break the current streak)
let longest = 0, run = 0;
for (const d of days) { run = d.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); }
let current = 0;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i].contributionCount) current++;
  else if (i !== days.length - 1) break;
}

const stars = u.repositories.nodes.reduce((s, r) => s + r.stargazerCount, 0);
const langMap = {};
for (const r of u.repositories.nodes)
  for (const e of r.languages.edges) {
    const l = (langMap[e.node.name] ??= { size: 0, color: e.node.color || "#888" });
    l.size += e.size;
  }
const langs = Object.entries(langMap).sort((a, b) => b[1].size - a[1].size).slice(0, 6);
const RED = ["#ff1e1e", "#b30000", "#ff6b6b", "#7a0000", "#ffb3b3", "#4a0000"];
langs.forEach((l, i) => (l[1].color = RED[i]));
const langTotal = langs.reduce((s, [, l]) => s + l.size, 0) || 1;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

const tiles = [
  ["Contributions", cc.contributionCalendar.totalContributions + cc.restrictedContributionsCount, "last 12 months", "#ff1e1e"],
  ["Commits", cc.totalCommitContributions, "last 12 months", "#ff4d4d"],
  ["Pull Requests", u.pullRequests.totalCount, "all time", "#ff0033"],
  ["Stars", stars, "on own repos", "#ffffff"],
  ["Repositories", u.repositories.totalCount, "owned", "#ff8080"],
  ["Followers", u.followers.totalCount, "on GitHub", "#ff2a2a"],
];

const maxW = Math.max(1, ...weeks);
const bars = weeks.slice(-52).map((v, i) => {
  const h = Math.max(3, Math.round((v / maxW) * 160));
  const t = v / maxW;
  const col = t === 0 ? "#2a1010" : t < 0.25 ? "#5c0a0a" : t < 0.5 ? "#a10f0f" : t < 0.75 ? "#e01b1b" : "#ff1e1e";
  return `<div class="bar" style="height:${h}px;--c:${col};animation-delay:${(i * 0.03).toFixed(2)}s" title="${v}"></div>`;
}).join("");

const langBar = langs.map(([, l]) => `<div style="flex:${l.size};background:${l.color}"></div>`).join("");
const langList = langs.map(([n, l]) =>
  `<div class="lang"><span class="dot" style="background:${l.color}"></span>${esc(n)}<b>${((l.size / langTotal) * 100).toFixed(1)}%</b></div>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560" viewBox="0 0 900 560">
<foreignObject width="900" height="560">
<div xmlns="http://www.w3.org/1999/xhtml" class="root">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
.root { width: 900px; height: 560px; padding: 22px 26px; border-radius: 18px; overflow: hidden;
  font-family: 'Segoe UI', Ubuntu, Arial, sans-serif; color: #f0e6e6;
  background: radial-gradient(ellipse at 50% -10%, #2a0000 0%, #0d0000 55%, #050000 100%); }
h1 { font-family: Consolas, 'DejaVu Sans Mono', monospace; font-size: 15px; letter-spacing: 2px; color: #ff4d4d; text-align: center; font-weight: 600; margin-bottom: 18px; }
.persp { perspective: 900px; }
.tiles { display: flex; gap: 12px; transform: rotateX(14deg); transform-origin: 50% 100%; }
.tile { flex: 1; height: 112px; border-radius: 12px; padding: 14px 10px; text-align: center;
  background: linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.02));
  border: 1px solid var(--c); border-top: 3px solid var(--c);
  box-shadow: 0 2px 0 rgba(0,0,0,.4), 0 4px 0 color-mix(in srgb, var(--c) 45%, #000), 0 8px 0 color-mix(in srgb, var(--c) 25%, #000), 0 18px 28px rgba(0,0,0,.6), 0 0 18px color-mix(in srgb, var(--c) 35%, transparent);
  animation: float 4s ease-in-out infinite; }
.tile:nth-child(2n) { animation-delay: -2s; }
@keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.num { font-size: 32px; font-weight: 800; color: #fff; text-shadow: 1px 1px 0 var(--c), 2px 2px 0 color-mix(in srgb, var(--c) 60%, #000), 3px 3px 0 color-mix(in srgb, var(--c) 35%, #000), 0 0 16px var(--c); }
.lbl { font-size: 12px; font-weight: 600; margin-top: 6px; color: var(--c); letter-spacing: 1px; text-transform: uppercase; }
.sub { font-size: 10px; color: #b38080; margin-top: 2px; }
.row { display: flex; gap: 16px; margin-top: 28px; }
.panel { border-radius: 14px; padding: 14px 16px; background: rgba(255,255,255,.04); border: 1px solid rgba(255,30,30,.35);
  box-shadow: 0 6px 0 #2a0505, 0 20px 30px rgba(0,0,0,.6), inset 0 0 30px rgba(255,30,30,.08); }
.chart { flex: 1.9; transform: rotateY(9deg) rotateX(6deg); transform-origin: 0 50%; }
.side { flex: 1; display: flex; flex-direction: column; gap: 14px; transform: rotateY(-9deg) rotateX(6deg); transform-origin: 100% 50%; }
.ptitle { font-family: Consolas, 'DejaVu Sans Mono', monospace; font-size: 11px; letter-spacing: 2px; color: #ff4d4d; text-transform: uppercase; margin-bottom: 10px; font-weight: 600; }
.bars { height: 180px; display: flex; align-items: flex-end; gap: 3px; padding: 0 8px 8px 0;
  border-bottom: 2px solid #4a0a0a; background: repeating-linear-gradient(0deg, transparent 0 29px, rgba(255,30,30,.08) 29px 30px); }
.bar { flex: 1; position: relative; background: linear-gradient(180deg, var(--c), color-mix(in srgb, var(--c) 40%, #000));
  animation: pulse 3s ease-in-out infinite; box-shadow: 0 0 6px color-mix(in srgb, var(--c) 50%, transparent); }
.bar::before { content: ""; position: absolute; left: 0; top: -4px; width: 100%; height: 4px; background: color-mix(in srgb, var(--c) 70%, #fff); transform: skewX(-45deg); transform-origin: bottom left; }
.bar::after { content: ""; position: absolute; right: -4px; top: -2px; width: 4px; height: 100%; background: color-mix(in srgb, var(--c) 30%, #000); transform: skewY(-45deg); transform-origin: top left; }
@keyframes pulse { 50% { filter: brightness(1.35); } }
.axis { display: flex; justify-content: space-between; font-size: 10px; color: #b38080; margin-top: 6px; }
.streak { display: flex; justify-content: space-around; text-align: center; }
.streak .num { font-size: 28px; --c: #ff0033; }
.streak .num.b { --c: #ff1e1e; }
.langbar { display: flex; height: 14px; border-radius: 7px; overflow: hidden; margin-bottom: 10px;
  box-shadow: 0 3px 0 rgba(0,0,0,.5), 0 0 10px rgba(255,30,30,.3); transform: perspective(300px) rotateX(25deg); }
.lang { display: inline-flex; align-items: center; width: 50%; font-size: 11px; margin-bottom: 4px; }
.lang b { margin-left: auto; padding-right: 10px; color: #b38080; font-weight: 500; }
.dot { width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; box-shadow: 0 0 6px currentColor; }
</style>
<h1>krish@kk301:~$ gh stats --user ${esc(user)}</h1>
<div class="persp"><div class="tiles">
${tiles.map(([l, n, s, c]) => `<div class="tile" style="--c:${c}"><div class="num">${fmt(n)}</div><div class="lbl">${l}</div><div class="sub">${s}</div></div>`).join("\n")}
</div></div>
<div class="row persp">
  <div class="panel chart">
    <div class="ptitle">Weekly contributions · last 52 weeks</div>
    <div class="bars">${bars}</div>
    <div class="axis"><span>52 weeks ago</span><span>peak ${maxW} / week</span><span>this week</span></div>
  </div>
  <div class="side">
    <div class="panel">
      <div class="ptitle">Streak</div>
      <div class="streak">
        <div><div class="num">${current}</div><div class="sub">current (days)</div></div>
        <div><div class="num b">${longest}</div><div class="sub">longest (days)</div></div>
      </div>
    </div>
    <div class="panel">
      <div class="ptitle">Top languages</div>
      <div class="langbar">${langBar}</div>
      ${langList}
    </div>
  </div>
</div>
</div>
</foreignObject>
</svg>
`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/stats3d.svg", svg);
console.log("wrote assets/stats3d.svg");

// Collects live profile data -> .github/data/live.json and refreshes the
// activity log in README.md (between <!--ACTIVITY:START--> and <!--ACTIVITY:END-->).
// Usage: GITHUB_TOKEN=... PROFILE_USER=... node .github/scripts/live.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const user = process.env.PROFILE_USER || "KK301-DEBUG";
const token = process.env.GITHUB_TOKEN;
const headers = { "User-Agent": user, Accept: "application/vnd.github+json", ...(token && { Authorization: `bearer ${token}` }) };

const rest = async (path) => {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

const profile = await rest(`/users/${user}`);
const repos = (await rest(`/users/${user}/repos?per_page=100&sort=pushed`)).filter((r) => r.name !== user);
const events = await rest(`/users/${user}/events/public?per_page=100`);

let contributions = null;
if (token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers,
    body: JSON.stringify({
      query: `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions}}}}`,
      variables: { l: user },
    }),
  });
  contributions = (await res.json()).data?.user.contributionsCollection.contributionCalendar.totalContributions ?? null;
}

// ---- activity log: newest first, consecutive same-day/same-repo/same-kind events merged
const kind = (e) => {
  const p = e.payload;
  switch (e.type) {
    case "PushEvent": return `push     → ${p.ref?.replace("refs/heads/", "") ?? "branch"}`;
    case "PullRequestEvent": return `pr       ${p.action} #${p.number}`;
    case "PullRequestReviewEvent": return `review   PR #${p.pull_request?.number ?? "?"}`;
    case "IssuesEvent": return `issue    ${p.action} #${p.issue?.number ?? "?"}`;
    case "IssueCommentEvent": return `comment  on #${p.issue?.number ?? "?"}`;
    case "CreateEvent": return `create   ${p.ref_type}${p.ref ? " " + p.ref : ""}`;
    case "DeleteEvent": return `delete   ${p.ref_type} ${p.ref}`;
    case "WatchEvent": return "star     ★ starred";
    case "ForkEvent": return "fork     forked";
    case "ReleaseEvent": return `release  ${p.release?.tag_name ?? ""}`;
    case "PublicEvent": return "public   made public";
    default: return null;
  }
};

const log = [];
for (const e of [...events].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
  if (e.repo.name === `${user}/${user}`) continue;
  const k = kind(e);
  if (!k) continue;
  const day = e.created_at.slice(0, 10);
  const last = log.at(-1);
  if (last && last.day === day && last.repo === e.repo.name && last.kind === k) { last.n++; continue; }
  log.push({ day, time: e.created_at.slice(11, 16), repo: e.repo.name, kind: k, n: 1 });
  if (log.length >= 10) break;
}

const pad = (s, n) => String(s).padEnd(n);
const lines = log.map((l) => `[${l.day} ${l.time} UTC]  ${pad(l.kind + (l.n > 1 ? ` (×${l.n})` : ""), 30)} ${l.repo}`);
const now = new Date();
const stamp = now.toISOString().slice(0, 16).replace("T", " ") + " UTC";
const block = [
  "<!--ACTIVITY:START-->",
  "```console",
  `krish@kk301:~$ tail -n ${lines.length} ~/.github/activity.log`,
  ...(lines.length ? lines : ["(no recent public activity)"]),
  `-- auto-updated ${stamp} --`,
  "```",
  "<!--ACTIVITY:END-->",
].join("\n");

const readme = readFileSync("README.md", "utf8");
const updated = readme.replace(/<!--ACTIVITY:START-->[\s\S]*?<!--ACTIVITY:END-->/, block);
if (updated !== readme) writeFileSync("README.md", updated);

// ---- data for the boot / neofetch screens
const langCount = {};
for (const r of repos) if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
const own = repos.filter((r) => !r.fork);
const lastPush = own[0] || repos[0];
const lastEvent = log[0];
const created = new Date(profile.created_at);
const ageDays = Math.floor((now - created) / 864e5);

const data = {
  generatedAt: now.toISOString(),
  createdAt: profile.created_at,
  ageDays,
  uptime: `${Math.floor(ageDays / 365) ? Math.floor(ageDays / 365) + "y " : ""}${ageDays % 365}d on GitHub (since ${created.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })})`,
  publicRepos: profile.public_repos,
  ownRepos: own.length,
  stars: own.reduce((s, r) => s + r.stargazers_count, 0),
  followers: profile.followers,
  contributions,
  lastPush: lastPush && { repo: lastPush.name, date: lastPush.pushed_at.slice(0, 10) },
  lastActivity: lastEvent && { repo: lastEvent.repo, day: lastEvent.day, time: lastEvent.time },
  topLanguages: Object.entries(langCount).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l]) => l),
};
mkdirSync(".github/data", { recursive: true });
writeFileSync(".github/data/live.json", JSON.stringify(data, null, 2) + "\n");
console.log(data);

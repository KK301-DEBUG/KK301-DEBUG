#!/usr/bin/env python3
"""Generates terminal-themed SVG assets for the KK301-DEBUG profile README."""
from datetime import datetime, timezone
from html import escape
import json
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets")
LIVE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "live.json")
try:
    with open(LIVE_PATH, encoding="utf-8") as f:
        LIVE = json.load(f)
except FileNotFoundError:
    LIVE = {}
NOW = datetime.fromisoformat(LIVE["generatedAt"].replace("Z", "+00:00")) if "generatedAt" in LIVE else datetime.now(timezone.utc)
KVER = f"6.{NOW:%y}.{NOW.timetuple().tm_yday}"

FONT = "'JetBrains Mono','Fira Code',Consolas,'DejaVu Sans Mono','Liberation Mono',Menlo,monospace"
RED, BRED, DRED, DIM, WHITE = "#ff1e1e", "#ff4d4d", "#8b0000", "#a06060", "#f2f2f2"

FRAME_CSS = f"""
  text {{ font-family: {FONT}; white-space: pre; }}
  .scan {{ fill: url(#scan); pointer-events: none; }}
  .blink {{ animation: blink 1s steps(1) infinite; }}
  @keyframes blink {{ 50% {{ opacity: 0; }} }}
  .in {{ opacity: 0; animation: show .01s linear forwards; }}
  @keyframes show {{ to {{ opacity: 1; }} }}
"""

DEFS = f"""<defs>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#000" opacity=".22"/></pattern>
  <filter id="glow" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="1.3"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".75"/></radialGradient>
</defs>"""


def window(w, h, title, body, css=""):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
<style>{FRAME_CSS}{css}</style>
{DEFS}
<rect x="1" y="1" width="{w-2}" height="{h-2}" rx="10" fill="#070000" stroke="{DRED}" stroke-width="1.5"/>
<path d="M1 11 a10 10 0 0 1 10 -10 h{w-22} a10 10 0 0 1 10 10 v19 h-{w-2} z" fill="#1a0000"/>
<line x1="1" y1="30" x2="{w-1}" y2="30" stroke="{DRED}" stroke-width="1"/>
<circle cx="18" cy="15.5" r="5" fill="{RED}"/><circle cx="35" cy="15.5" r="5" fill="#b30000"/><circle cx="52" cy="15.5" r="5" fill="#5c0000"/>
<text x="{w/2}" y="20" text-anchor="middle" font-size="12" fill="{DIM}">{escape(title)}</text>
<g filter="url(#glow)">
{body}
</g>
<rect x="2" y="31" width="{w-4}" height="{h-33}" class="scan"/>
<rect x="2" y="31" width="{w-4}" height="{h-33}" rx="9" fill="url(#vig)" pointer-events="none"/>
</svg>
"""


def t(x, y, spans, size=14, cls="", delay=None, length=None):
    """A <text> line made of (color, text) spans; optional fade-in delay and forced width."""
    tsp = "".join(f'<tspan fill="{c}">{escape(s)}</tspan>' for c, s in spans)
    style = f' style="animation-delay:{delay:.2f}s"' if delay is not None else ""
    cl = f' class="{cls}"' if cls else ""
    tl = f' textLength="{length}" lengthAdjust="spacingAndGlyphs"' if length else ""
    return f'<text x="{x}" y="{y}" font-size="{size}"{cl}{style}{tl}>{tsp}</text>'


# ---------------------------------------------------------------- boot screen
KK = [
    "██╗  ██╗██╗  ██╗██████╗  ██████╗  ██╗",
    "██║ ██╔╝██║ ██╔╝╚════██╗██╔═████╗███║",
    "█████╔╝ █████╔╝  █████╔╝██║██╔██║╚██║",
    "██╔═██╗ ██╔═██╗  ╚═══██╗████╔╝██║ ██║",
    "██║  ██╗██║  ██╗██████╔╝╚██████╔╝ ██║",
    "╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝  ╚═════╝  ╚═╝",
]


def boot():
    w, h = 900, 436
    lines, y, d = [], 52, 0.2
    repos, stars = LIVE.get("ownRepos", "?"), LIVE.get("stars", 0)
    contrib = LIVE.get("contributions")
    push = LIVE.get("lastPush") or {}
    log = [
        ("[    0.000000] ", f"Linux version {KVER}-kk301 (krish@iitm) #{LIVE.get('publicRepos', 1)} SMP PREEMPT_DYNAMIC {NOW:%a %b %d %Y}", None),
        ("[    0.412337] ", "Command line: BOOT_IMAGE=/vmlinuz-kk301 root=/dev/brain quiet", None),
        ("[  ", "OK", "  ] Started Python 3 data-science runtime."),
        ("[  ", "OK", f"  ] Synced {repos} repositories ({stars} ★)."),
        ("[  ", "OK", f"  ] Indexed {contrib if contrib is not None else 'all'} contributions from the last 12 months."),
        ("[  ", "OK", f"  ] Latest push: {push.get('repo', 'n/a')} ({push.get('date', 'n/a')})."),
        ("[  ", "OK", "  ] Reached target AWS Cloud."),
    ]
    for a, b, c in log:
        if c is None:
            spans = [(DIM, a), (WHITE, b)]
        else:
            spans = [(WHITE, a), (RED, b), (WHITE, c)]
        lines.append(t(24, y, spans, 13, "in", d))
        y += 21
        d += 0.35
    y += 12
    for row in KK:
        lines.append(t(70, y, [(RED, row)], 20, "in", d, length=470))
        y += 22
        d += 0.08
    d += 0.3
    side = [
        [(WHITE, f"KK301-OS {KVER} "), (DIM, "tty1")],
        [(DIM, "Krishankant Jha (K.K)")],
        [(DIM, "Data Science · Cloud · Backend")],
        [(DIM, "IIT Madras · BIT Mesra")],
    ]
    sy = y - 22 * 6 + 14
    for s in side:
        lines.append(t(580, sy, s, 13, "in", d))
        sy += 23
    y += 16
    d += 0.4
    lines.append(t(24, y, [(WHITE, "kk301 login: "), (RED, "krishankant")], 14, "in", d))
    y += 22
    d += 0.5
    la = LIVE.get("lastActivity") or {}
    last = f"{la['day']} {la['time']} UTC on {la['repo'].split('/')[-1]}  ·  " if la else "today on tty1  ·  "
    lines.append(t(24, y, [(WHITE, "Last login: "), (DIM, last), (WHITE, "Welcome back, K.K")], 14, "in", d))
    y += 26
    d += 0.4
    lines.append(t(24, y, [(RED, "krish@kk301"), (WHITE, ":"), (BRED, "~"), (WHITE, "$ ")], 14, "in", d))
    lines.append(f'<rect x="138" y="{y-13}" width="9" height="16" fill="{RED}" class="in blink" style="animation:show .01s linear {d:.2f}s forwards, blink 1s steps(1) {d:.2f}s infinite"/>')
    return window(w, h, "krish@kk301: ~ — boot", "\n".join(lines))


# ---------------------------------------------------------------- neofetch
TUX = [
    "         .--.        ",
    "        |o_o |       ",
    "        |:_/ |       ",
    "       //   \\ \\      ",
    "      (|     | )     ",
    "     /'\\_   _/`\\     ",
    "     \\___)=(___/     ",
]


def neofetch():
    w, h = 900, 450
    body = [t(24, 56, [(RED, "krish@kk301"), (WHITE, ":"), (BRED, "~"), (WHITE, "$ neofetch")], 14)]
    y = 140
    for i, row in enumerate(TUX):
        body.append(t(40, y, [(RED if i else BRED, row)], 18, "in", 0.2 + i * 0.05))
        y += 24
    info = [
        ("", [(RED, "krish"), (WHITE, "@"), (RED, "kk301")]),
        ("", [(DIM, "─" * 26)]),
        ("OS", "KK301-OS x86_64"),
        ("Host", "IIT Madras · BIT Mesra"),
        ("Kernel", "Data Science Intern @ SkillCraft"),
        ("Shell", "bash · python3 · node"),
        ("Languages", "Python, C++, JavaScript, TypeScript, PHP"),
        ("Frameworks", "React, Node.js, Express, Fastify"),
        ("Databases", "MongoDB, MySQL, PostgreSQL, Supabase"),
        ("Cloud", "AWS, Docker, Linux"),
        ("AI / ML", "scikit-learn, TensorFlow, PyTorch, Pandas"),
        ("Certs", "AWS Academy Graduate, HackerRank Python"),
        ("Packages", f"{LIVE.get('ownRepos', '?')} repos · {LIVE.get('stars', 0)} star{'s' * (LIVE.get('stars', 0) != 1)} · {LIVE.get('followers', 0)} follower{'s' * (LIVE.get('followers', 0) != 1)}"),
        ("Last push", f"{(LIVE.get('lastPush') or {}).get('repo', 'n/a')} · {(LIVE.get('lastPush') or {}).get('date', '')}"),
        ("Uptime", LIVE.get("uptime", "always learning")),
    ]
    y, d = 76, 0.6
    for k, v in info:
        spans = v if isinstance(v, list) else [(RED, f"{k}: "), (WHITE, v)]
        body.append(t(330, y, spans, 14, "in", d))
        y += 22
        d += 0.12
    blocks = ["#1a0000", "#3d0000", "#5c0a0a", "#8b0000", "#b30000", "#e01b1b", "#ff4d4d", "#ffb3b3"]
    for i, c in enumerate(blocks):
        body.append(f'<rect x="{330 + i*30}" y="{y-6}" width="30" height="16" fill="{c}" class="in" style="animation-delay:{d:.2f}s"/>')
    return window(w, h, "krish@kk301: ~ — neofetch", "\n".join(body))


# ---------------------------------------------------------------- section prompts
def prompt(path, cmd):
    w, h = 900, 62
    body = [
        t(14, 24, [(RED, "┌──("), (BRED, "krish@kk301"), (RED, ")-["), (WHITE, path), (RED, "]")], 16),
        t(14, 50, [(RED, "└─"), (BRED, "$ "), (WHITE, cmd + " ")], 16)[:-7] + '<tspan class="blink" fill="#ff1e1e">█</tspan></text>',
    ]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
<style>{FRAME_CSS}</style>
{DEFS}
<g filter="url(#glow)">
{chr(10).join(body)}
</g>
</svg>
"""


PROMPTS = {
    "about": ("~", "cat about_me.md"),
    "stack": ("~", "neofetch --stack"),
    "projects": ("~/projects", "ls -la --featured"),
    "analytics": ("~", "gh stats --user KK301-DEBUG"),
    "activity": ("~/games", "./contribution-arcade"),
    "log": ("~", "tail -f ~/.github/activity.log"),
    "connect": ("~", "./contact.sh --open"),
}


def logout():
    w, h = 900, 90
    body = [
        t(24, 30, [(RED, "krish@kk301"), (WHITE, ":"), (BRED, "~"), (WHITE, "$ logout")], 14),
        t(24, 54, [(DIM, "Thanks for visiting. Connection to kk301 closed.")], 14),
        t(24, 76, [(DIM, "[process exited with code "), (RED, "0"), (DIM, "]")], 14),
    ]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
<style>{FRAME_CSS}</style>
{DEFS}
<g filter="url(#glow)">{chr(10).join(body)}</g>
</svg>
"""


if __name__ == "__main__":
    files = {"boot.svg": boot(), "neofetch.svg": neofetch(), "logout.svg": logout()}
    for k, (p, c) in PROMPTS.items():
        files[f"prompt-{k}.svg"] = prompt(p, c)
    for name, svg in files.items():
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(svg)
        print("wrote", name)

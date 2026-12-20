"""Draws the profile's planet cards and activity constellation. Standard library only.
The constellation needs GITHUB_TOKEN; without it that image is left as it is."""
import base64, datetime as dt, json, os, pathlib, urllib.request
from html import escape

USER = "Sanchit-Code22"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
TEXT, SOFT, SUN, INK = "#f7f2e8", "#ccd2e6", "#ffc879", "#070b1f"
b64 = lambda p: base64.b64encode((ROOT / p).read_bytes()).decode()
FONTS = "".join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{b64('fonts/' + f)})}}" for n, f in
                (("B", "BricolageGrotesque-Bold.woff2"), ("I", "InstrumentSans-Regular.woff2"), ("J", "InstrumentSans-Bold.woff2")))

def text(x, y, s, size, font="I", fill=TEXT, extra=""):
    return f'<text x="{x:g}" y="{y:g}" font-size="{size}" font-family="{font},system-ui,sans-serif" fill="{fill}" {extra}>{escape(s)}</text>'

def svg(h, title, body, style=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {h}" role="img"><title>{escape(title)}</title>'
            f'<defs><clipPath id="c"><rect width="900" height="{h}" rx="12"/></clipPath></defs><style>{FONTS}{style}</style><g clip-path="url(#c)">{body}</g></svg>\n')

MOVE = ("@media(prefers-reduced-motion:no-preference){.t{animation:t 3s ease-in-out infinite alternate}.m{animation:m 11s linear infinite}}"
        "@keyframes t{from{opacity:.15}to{opacity:1}}@keyframes m{0%,88%{transform:translate(0,0);opacity:0}89%{opacity:1}96%,100%{transform:translate(-330px,120px);opacity:0}}")

PLANETS = [
    ("bis", "BIS Standards Copilot", ["An AI assistant that answers questions about", "Indian product standards, and cites its sources."], "FastAPI, pgvector, Next.js"),
    ("buildrush", "BuildRush", ["A website building competition with", "a 30-minute clock and a live leaderboard."], "JavaScript, Supabase, Vercel"),
    ("timetable", "Timetable Clash Detection", ["Finds double-booked rooms and teachers, then", "suggests fixes with graph colouring. Team project."], "C++, JavaScript, SQL"),
]

def planet(i, slug, name, lines, tools):
    b = f'<image width="900" height="260" href="data:image/jpeg;base64,{b64(f"scripts/stills/{slug}.jpg")}"/>'
    b += f'<linearGradient id="g"><stop stop-color="{INK}" stop-opacity=".82"/><stop offset=".55" stop-color="{INK}" stop-opacity=".45"/><stop offset=".72" stop-color="{INK}" stop-opacity="0"/></linearGradient><rect width="900" height="260" fill="url(#g)"/>'
    for k, (x, y) in enumerate(((560, 40), (842, 34), (598, 214), (470, 24), (868, 226))):
        b += f'<circle class="t" style="animation-delay:-{k * 1.3 + i:.1f}s" cx="{x}" cy="{y}" r="{1.6 + k % 3 * .6:.1f}" fill="{TEXT}"/>'
    b += f'<path class="m" style="animation-delay:{i * 3 + 1}s" opacity="0" d="M620 20l46 -17" stroke="{TEXT}" stroke-width="2" stroke-linecap="round"/>'
    b += text(40, 78, name, 39, "B", extra='letter-spacing="-.6"') + "".join(text(40, 120 + 30 * k, s, 22.5) for k, s in enumerate(lines)) + text(40, 208, tools, 21, "J", SUN)
    return svg(260, f"{name}. {' '.join(lines)} {tools}", b, MOVE)

def calendar():
    q = '{user(login:"%s"){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}' % USER
    req = urllib.request.Request("https://api.github.com/graphql", json.dumps({"query": q}).encode(),
                                 {"Authorization": "bearer " + os.environ["GITHUB_TOKEN"], "User-Agent": "profile-build"})
    with urllib.request.urlopen(req, timeout=30) as r: data = json.load(r)
    return data["data"]["user"]["contributionsCollection"]["contributionCalendar"]["weeks"][-26:]

def constellation(weeks):
    L, T, S, stars, b, last = 62, 74, 31, [], "", None
    b += (f'<radialGradient id="a" cx=".78" cy=".2" r=".9"><stop stop-color="#6b2d1c"/><stop offset=".45" stop-color="#1d1a35"/><stop offset="1" stop-color="{INK}"/></radialGradient>'
          f'<radialGradient id="s"><stop stop-color="#fff6dd"/><stop offset=".22" stop-color="{SUN}"/><stop offset="1" stop-color="{SUN}" stop-opacity="0"/></radialGradient><rect width="900" height="310" fill="url(#a)"/>')
    for w, week in enumerate(weeks):
        first = dt.date.fromisoformat(week["contributionDays"][0]["date"])
        if first.month != last and w < 25:
            if last is not None or first.day <= 14: b += text(L + w * S - 6, 40, first.strftime("%b"), 19, fill=SOFT)
            last = first.month
        for d in week["contributionDays"]:
            day = dt.date.fromisoformat(d["date"]); row = (day.weekday() + 1) % 7
            h = (day.toordinal() * 2654435761) % 4294967296          # nudge each day off the grid so it reads as sky
            x, y = L + w * S + h % 13 - 6, T + row * S + (h >> 9) % 13 - 6
            if d["contributionCount"]: stars.append((x, y, d["contributionCount"]))
            else: b += f'<circle cx="{x}" cy="{y}" r="{1.2 + (h >> 17) % 3 * .5:g}" fill="{SOFT}" opacity="{.3 + (h >> 20) % 4 * .1:.1f}"/>'
    if len(stars) > 1: b += f'<path d="M{"L".join(f"{x} {y}" for x, y, _ in stars)}" fill="none" stroke="{SUN}" stroke-opacity=".5" stroke-width="1.5"/>'
    for k, (x, y, n) in enumerate(stars):
        r = min(26, 13 + 3 * n ** .5)
        b += f'<circle cx="{x}" cy="{y}" r="{r:.1f}" fill="url(#s)"/><circle class="t" style="animation-delay:-{k * .7:.1f}s" cx="{x}" cy="{y}" r="{r * 1.35:.1f}" fill="url(#s)" opacity=".4"/>'
    return svg(310, f"A constellation of the {len(stars)} days with GitHub contributions in the last 26 weeks", b, MOVE)

OUT.mkdir(exist_ok=True)
for i, p in enumerate(PLANETS): (OUT / f"{p[0]}.svg").write_text(planet(i, *p))
if os.environ.get("GITHUB_TOKEN"): (OUT / "constellation.svg").write_text(constellation(calendar()))

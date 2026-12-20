// Anonymous visit counting with Umami: no cookies, no identity, no recordings.
//
// Events (Umami counts each event and each property toward the monthly limit, so keep them lean):
//   resume    from=sidebar|contact|key           the resume PDF is opened
//   contact   via=email|linkedin|github|youtube, from=sidebar|contact|key
//   project   id=aethershell|conco|sharecycle|pigeon|tcp|mudic
//   aether    link=repo|appstore|download|hackaday
//             These four also carry what the visitor was reading: last, read, time, plus at
//             for sidebar and keyboard clicks
//             (see "What the visitor was reading" below).
//   video     id=aethershell-demo                the demo video starts
//   nav       to=experience|projects|skills|contact   a sidebar link is used
//   section   id=experience|projects|skills|contact   first time a section is reached
//   engaged   s=10|30|60|180                     seconds of active reading
//   reading   experience, projects, skills, contact, top, top_s, items
//                                                one summary of where the reading time went,
//                                                sent when the visitor leaves (see "Where that time went")
//   story     id=pipeline|sync|...               a story is opened with "more" (once per visit)
//   detail    mode=short|full                    the Short / Full switch
//   doodle    on=yes|no                          doodle mode switched
//   keys                                         the shortcuts list is opened
//   shortcut  key=r|g|l|e|s|f|d                  a keyboard shortcut is used
//   konami                                       the Konami code
// Links carry their event in data-t, e.g. data-t="contact via=email".
//
// On localhost, or a page opened from disk, nothing is sent: each event is shown
// in a small log in the corner instead, so the tracking can be tested.
(() => {
  "use strict";

  const local = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const queue = [];

  /* ---------- Sending ---------- */
  const flush = () => {
    if (!window.umami) return;
    while (queue.length) {
      const [name, data] = queue.shift();
      window.umami.track(name, data);
    }
  };
  document.getElementById("umami")?.addEventListener("load", flush);

  const track = (name, data) => {
    if (name === "story") { lastStory = data.id; storiesRead += 1; }
    if (local) return show(name, data);
    queue.push([name, data]);
    if (queue.length > 40) queue.shift(); // blocked tracker: don't grow forever
    flush();
  };
  window.track = track; // site.js reports story, mode and shortcut events through this

  /* ---------- What the visitor was reading when they clicked out ----------
     at:   the story, project or section in the middle of the screen at the click. Only for
           sidebar and keyboard clicks: a link inside the page already says where it was.
     last: the last story they opened with "more" (none if they opened none)
     read: how many stories they opened before the click (0, 1, 2 or 3+)
     time: seconds of active reading before the click (under 10, 10-30, 30-60, 60-180, 180+) */
  let lastStory = "none";
  let storiesRead = 0;
  const idOf = (el) => {
    if (el.matches(".story")) return [...el.classList].find((c) => c.startsWith("s-"))?.slice(2);
    if (el.matches("section")) return el.id;
    return el.querySelector("[data-t^='project ']")?.dataset.t.split("=")[1];
  };
  const inView = () => {
    const mid = innerHeight / 2;
    const crosses = (el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top <= mid && r.bottom >= mid; };
    // Most specific first: an open or closed story, then a project, then the section.
    for (const sel of [".story", "#projects .list > li", "main > section[id]"]) {
      const hit = [...document.querySelectorAll(sel)].find(crosses);
      if (hit) return idOf(hit) || "top";
    }
    return "top";
  };
  const bucket = (s) => (s < 10 ? "under 10" : s < 30 ? "10-30" : s < 60 ? "30-60" : s < 180 ? "60-180" : "180+");
  const context = (away) => ({
    ...(away ? { at: inView() } : {}),
    last: lastStory,
    read: storiesRead >= 3 ? "3+" : String(storiesRead),
    time: bucket(active),
  });
  const WITH_CONTEXT = new Set(["resume", "contact", "project", "aether"]);

  /* ---------- Clicks on tagged links ----------
     data-t="contact via=email" sends the event "contact" with { via: "email" }.
     A sidebar or Contact link also says where it was; a keyboard shortcut "clicks"
     the link from script, which shows up as an untrusted event. */
  const fromLink = (e) => {
    const a = e.target.closest?.("[data-t]");
    if (!a) return;
    if (e.type === "auxclick" && e.button !== 1) return;
    const [name, ...pairs] = a.dataset.t.split(" ");
    const data = Object.fromEntries(pairs.map((p) => p.split("=")));
    if (name === "resume" || name === "contact") {
      data.from = !e.isTrusted ? "key" : a.closest("#contact") ? "contact" : "sidebar";
    }
    const away = !e.isTrusted || !!a.closest(".side");
    if (WITH_CONTEXT.has(name)) Object.assign(data, context(away));
    track(name, Object.keys(data).length ? data : undefined);
  };
  document.addEventListener("click", fromLink, true);
  document.addEventListener("auxclick", fromLink, true);

  /* ---------- How far down the page people get ---------- */
  const seen = new Set();
  const reached = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    track("section", { id });
  };
  const sections = [...document.querySelectorAll("main > section[id]")];
  if ("IntersectionObserver" in window && sections.length) {
    // A section counts once its top passes the middle of the screen.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { reached(e.target.id); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
    // The last section may never reach the middle: the bottom of the page counts too.
    addEventListener("scroll", () => {
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) reached(sections[sections.length - 1].id);
    }, { passive: true });
  }

  /* ---------- Time actually spent reading ----------
     The clock runs only while the tab is visible and the visitor has done something
     (scrolled, moved, typed, touched) in the last 30 seconds. */
  const marks = [10, 30, 60, 180];
  let active = 0;
  let lastActivity = Date.now();
  const touch = () => { lastActivity = Date.now(); };
  ["scroll", "pointermove", "pointerdown", "keydown", "touchstart", "wheel"].forEach((t) =>
    addEventListener(t, touch, { passive: true }));
  document.addEventListener("visibilitychange", touch);
  setInterval(() => {
    if (document.hidden || Date.now() - lastActivity > 30000) return;
    active += 1;
    count();
    if (local) showClock(active);
    if (active === marks[0]) track("engaged", { s: String(marks.shift()) });
  }, 1000);

  /* ---------- Where that time went ----------
     Each second of active reading is credited to the section in the middle of the screen
     (or "intro" above the first one), and to the story or project there, if any.
     When the visitor leaves (closes the tab, switches away or locks the phone), one
     "reading" event sends the totals, in ranges so the dashboard can group them:
       experience, projects, skills, contact   0, 1-5, 5-15, 15-30, 30-60, 60-120 or 120+ seconds
       top      the story or project read longest (none if no item got 5 seconds)
       top_s    how long that was, in the same ranges
       items    how many stories and projects got at least 5 seconds: 0, 1-2, 3-5 or 6+
     It is sent once, the first time the page is left, and not for visits under 3 seconds. */
  const perSection = { experience: 0, projects: 0, skills: 0, contact: 0 };
  const perItem = {};
  const range = (s) => (s === 0 ? "0" : s <= 5 ? "1-5" : s <= 15 ? "5-15" : s <= 30 ? "15-30" : s <= 60 ? "30-60" : s <= 120 ? "60-120" : "120+");
  const middle = (sel) => {
    const mid = innerHeight / 2;
    return [...document.querySelectorAll(sel)].find((el) => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && r.top <= mid && r.bottom >= mid;
    });
  };
  function count() {
    const section = middle("main > section[id]");
    if (section && section.id in perSection) perSection[section.id] += 1;
    const item = middle(".story") || middle("#projects .list > li");
    const id = item && idOf(item);
    if (id) perItem[id] = (perItem[id] || 0) + 1;
  }
  const summary = () => {
    const ranked = Object.entries(perItem).sort((a, b) => b[1] - a[1]);
    const held = ranked.filter(([, s]) => s >= 5).length;
    const [top, topS] = ranked[0] && ranked[0][1] >= 5 ? ranked[0] : ["none", 0];
    return {
      ...Object.fromEntries(Object.entries(perSection).map(([k, v]) => [k, range(v)])),
      top,
      top_s: range(topS),
      items: held === 0 ? "0" : held <= 2 ? "1-2" : held <= 5 ? "3-5" : "6+",
    };
  };
  let summarised = false;
  const leave = () => {
    if (summarised || active < 3) return;
    summarised = true;
    track("reading", summary());
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) leave(); });
  addEventListener("pagehide", leave);

  /* ---------- Your own visits: ?me turns counting off in this browser, ?me=off back on ---------- */
  try {
    const me = sessionStorage.getItem("stats-me");
    if (me) {
      sessionStorage.removeItem("stats-me");
      note(me === "off" ? "Visits from this browser are counted again." : "Visits from this browser are no longer counted.");
    }
  } catch (e) {}

  function note(text) {
    const box = document.createElement("div");
    box.setAttribute("role", "status");
    box.textContent = text;
    box.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:50;" +
      "background:#1a1a1a;color:#fff;font:14px/1.4 var(--sans,sans-serif);padding:10px 14px;border-radius:8px";
    document.body.append(box);
    setTimeout(() => box.remove(), 4000);
  }

  /* ---------- Local test log ---------- */
  let log, list, clockEl, unitsEl, whereEl, units = 1; // the pageview itself is 1

  function panel() {
    if (log) return;
    log = document.createElement("aside");
    log.setAttribute("aria-label", "Analytics test log");
    log.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:60;width:300px;max-height:45vh;" +
      "display:flex;flex-direction:column;background:#111;color:#eee;border-radius:10px;" +
      "font:12px/1.45 'IBM Plex Mono',ui-monospace,monospace;box-shadow:0 6px 24px rgba(0,0,0,.25)";
    log.innerHTML =
      '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid #333">' +
      '<strong style="font-weight:500">Analytics test · not sent</strong><button type="button" style="all:unset;cursor:pointer;color:#aaa">hide</button></div>' +
      '<div style="padding:6px 10px;color:#aaa;border-bottom:1px solid #333">reading time <span data-clock>0s</span> · units <span data-units>1</span>' +
      '<div data-where style="color:#9ad1ff"></div>' +
      '<button type="button" data-leave style="all:unset;cursor:pointer;color:#ffd166;text-decoration:underline">send the leaving summary now</button></div>' +
      '<ol style="list-style:none;margin:0;padding:6px 10px;overflow:auto;display:flex;flex-direction:column-reverse"></ol>';
    list = log.querySelector("ol");
    clockEl = log.querySelector("[data-clock]");
    unitsEl = log.querySelector("[data-units]");
    whereEl = log.querySelector("[data-where]");
    log.querySelector("[data-leave]").addEventListener("click", () => {
      const was = summarised;
      summarised = false;
      leave();
      summarised = was || summarised;
    });
    const btn = log.querySelector("button");
    btn.addEventListener("click", () => {
      const hidden = list.style.display === "none";
      list.style.display = hidden ? "" : "none";
      btn.textContent = hidden ? "hide" : "show";
    });
    document.body.append(log);
    add("pageview", { url: location.pathname + location.search });
  }

  function add(name, data) {
    const li = document.createElement("li");
    li.style.cssText = "padding:3px 0;border-bottom:1px dashed #2a2a2a";
    const time = new Date().toLocaleTimeString([], { hour12: false });
    const props = data ? Object.entries(data).map(([k, v]) => `${k}=${v}`).join(" ") : "";
    li.innerHTML = `<span style="color:#777">${time}</span> <span style="color:#ffd166">${name}</span> <span style="color:#9ad1ff"></span>`;
    li.lastChild.textContent = props;
    list.prepend(li);
  }

  function show(name, data) {
    panel();
    add(name, data);
    units += 1 + (data ? Object.keys(data).length : 0);
    unitsEl.textContent = units;
    console.info("[analytics]", name, data || "");
  }

  function showClock(s) {
    panel();
    clockEl.textContent = `${s}s`;
    const top = Object.entries(perItem).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}s`).join(", ");
    whereEl.textContent = Object.entries(perSection).map(([k, v]) => `${k.slice(0, 4)} ${v}s`).join(" · ") + (top ? ` — ${top}` : "");
  }

  if (local) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", panel);
    else panel();
  }
})();

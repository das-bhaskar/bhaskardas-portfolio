// Everything here is optional: the page reads the same with JavaScript off.
(() => {
  "use strict";

  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const track = (name, data) => { if (typeof window.track === "function") window.track(name, data); };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} },
  };

  /* ---------- Demo video: load YouTube only when someone presses play ---------- */
  document.querySelectorAll("a.video[data-yt]").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      const frame = document.createElement("iframe");
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.yt)}?autoplay=1&rel=0`;
      frame.title = link.dataset.title || "Video";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      const box = document.createElement("div");
      box.className = "video";
      box.appendChild(frame);
      link.replaceWith(box);
      frame.focus();
    });
  });

  /* ---------- The crew blinks now and then ---------- */
  const blinkers = [];
  document.querySelectorAll("img[data-blink]").forEach((img) => {
    const open = img.getAttribute("src");
    const shut = img.dataset.blink;
    const blink = () => {
      if (!document.hidden && !still.matches) {
        img.setAttribute("src", shut);
        setTimeout(() => img.setAttribute("src", open), 140);
      }
      setTimeout(blink, 2500 + Math.random() * 4000);
    };
    blinkers.push(() => {
      new Image().src = shut; // warm the cache so the first blink doesn't flash
      setTimeout(blink, 1500 + Math.random() * 3000);
    });
  });
  addEventListener("load", () => blinkers.forEach((start) => start()), { once: true });

  /* ---------- Mark the section you're reading ---------- */
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const sections = navLinks.map((a) => document.querySelector(a.hash)).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    const setCurrent = (id) => navLinks.forEach((a) => {
      if (a.hash === "#" + id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    // A click marks its section straight away, even when the page can't scroll to it
    // (the last sections share the screen). The pick holds until the visitor scrolls themselves.
    let picked = false;
    const release = () => { picked = false; };
    ["wheel", "touchmove"].forEach((t) => addEventListener(t, release, { passive: true }));
    addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) release();
    });
    navLinks.forEach((a) => a.addEventListener("click", () => {
      setCurrent(a.hash.slice(1));
      picked = true;
    }));

    const io = new IntersectionObserver((entries) => {
      if (picked) return;
      entries.forEach((e) => { if (e.isIntersecting) setCurrent(e.target.id); });
    }, { rootMargin: "-35% 0px -60% 0px" });
    sections.forEach((s) => io.observe(s));
    // At the very bottom the last section may never cross the line.
    addEventListener("scroll", () => {
      if (picked) return;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) setCurrent(sections[sections.length - 1].id);
    }, { passive: true });
  }

  /* ---------- Stories: open one at a time ----------
     Each short line becomes a button that unfolds its full story in place.
     The Short / Full switch still opens or closes them all. */
  const stories = [...document.querySelectorAll(".story")];
  const fullMode = () => document.getElementById("d-full")?.checked;
  const opened = new Set();
  const storyId = (story) => [...story.classList].find((c) => c.startsWith("s-"))?.slice(2);
  const openStory = (story) => {
    setOpen(story, true, true);
    const id = storyId(story);
    if (id && !opened.has(id)) { opened.add(id); track("story", { id }); }
  };

  const setOpen = (story, open, focus) => {
    const btn = story.querySelector(".unfold");
    const full = story.querySelector(".full");
    if (!btn || story.classList.contains("open") === open) return;
    const from = story.offsetHeight;
    story.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    if (!still.matches && story.animate) {
      const to = story.offsetHeight;
      story.style.overflow = "hidden";
      const anim = story.animate([{ height: `${from}px` }, { height: `${to}px` }],
        { duration: 380, easing: "cubic-bezier(.2, .7, .2, 1)" });
      anim.onfinish = anim.oncancel = () => { story.style.overflow = ""; };
    }
    if (focus) (open ? full : btn).focus({ preventScroll: true });
  };

  stories.forEach((story, i) => {
    const short = story.querySelector(".short");
    const full = story.querySelector(".full");
    if (!short || !full) return;
    full.id = full.id || `story-${i + 1}`;
    full.tabIndex = -1;

    // A span, not a <button>: browsers won't let a button flow inline with the text.
    const btn = document.createElement("span");
    btn.setAttribute("role", "button");
    btn.tabIndex = 0;
    btn.className = "unfold";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", full.id);
    btn.append(...short.childNodes);
    const more = document.createElement("span");
    more.className = "more";
    more.textContent = "more";
    btn.append(more);
    short.append(btn);
    btn.addEventListener("click", () => openStory(story));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openStory(story); }
    });

    const fold = document.createElement("button");
    fold.type = "button";
    fold.className = "fold";
    fold.textContent = "less";
    fold.setAttribute("aria-controls", full.id);
    (full.lastElementChild || full).append(fold);
    fold.addEventListener("click", () => setOpen(story, false, true));
  });

  // Picking Short or Full resets any story opened on its own.
  document.querySelectorAll('input[name="detail"]').forEach((r) => r.addEventListener("change", () => {
    track("detail", { mode: r.value });
    stories.forEach((s) => {
      s.classList.remove("open");
      s.querySelector(".unfold")?.setAttribute("aria-expanded", String(!!fullMode()));
    });
  }));

  /* ---------- Doodle mode ---------- */
  const doodleBtn = document.querySelector(".doodle-btn");
  const crew = [
    { name: "buzz", flip: false },
    { name: "doze", flip: false },
    { name: "nosh", flip: true }, // Nosh and Peek face left in the drawings,
    { name: "peek", flip: true }, // and every walker heads right
  ];
  let walkTimer = 0;
  let walker = null; // { img, anim, step }

  const stopWalking = () => {
    clearTimeout(walkTimer);
    if (walker) {
      const { img, anim, step } = walker;
      walker = null;
      anim.onfinish = anim.oncancel = null;
      anim.cancel();
      clearInterval(step);
      img.remove();
    }
  };

  const walk = () => {
    stopWalking();
    if (!root.classList.contains("doodle-on") || still.matches) return;
    if (document.hidden) { walkTimer = setTimeout(walk, 8000); return; }
    const who = crew[Math.floor(Math.random() * crew.length)];
    const frames = [1, 2].map((n) => `assets/crew/${who.name}-walk-${n}.webp`);
    frames.forEach((f) => { new Image().src = f; });
    const img = document.createElement("img");
    img.className = "walker";
    img.alt = "";
    img.src = frames[0];
    img.setAttribute("aria-hidden", "true");
    document.body.append(img);

    let i = 0;
    const step = setInterval(() => { i ^= 1; img.src = frames[i]; }, 220);
    const flip = who.flip ? " scaleX(-1)" : "";
    const width = innerWidth;
    const anim = img.animate(
      [{ transform: `translateX(-90px)${flip}` }, { transform: `translateX(${width + 90}px)${flip}` }],
      { duration: Math.max(9000, width * 11), easing: "linear" }
    );
    walker = { img, anim, step };
    anim.onfinish = () => {
      stopWalking();
      walkTimer = setTimeout(walk, 14000 + Math.random() * 16000);
    };
  };

  const setDoodle = (on) => {
    if (on !== root.classList.contains("doodle-on")) track("doodle", { on: on ? "yes" : "no" });
    root.classList.toggle("doodle-on", on);
    store.set("mode", on ? "doodle" : null);
    if (doodleBtn) doodleBtn.setAttribute("aria-pressed", String(on));
    stopWalking();
    if (on) walkTimer = setTimeout(walk, 1200);
  };

  if (doodleBtn) {
    doodleBtn.hidden = false;
    doodleBtn.setAttribute("aria-pressed", String(root.classList.contains("doodle-on")));
    doodleBtn.addEventListener("click", () => setDoodle(!root.classList.contains("doodle-on")));
  }
  if (root.classList.contains("doodle-on")) walkTimer = setTimeout(walk, 1500);

  /* ---------- Keyboard shortcuts ---------- */
  const dialog = document.getElementById("keys");
  const keysBtn = document.querySelector(".keys-btn");
  const keysToggle = document.querySelector(".keys-toggle");
  let keysOn = store.get("keys") !== "off";

  const showKeysState = () => {
    if (keysToggle) keysToggle.textContent = keysOn ? "Turn shortcuts off" : "Turn shortcuts on";
  };
  const openKeys = () => {
    if (dialog && typeof dialog.showModal === "function" && !dialog.open) { dialog.showModal(); track("keys"); }
  };

  if (dialog && typeof dialog.showModal === "function") {
    if (keysBtn) {
      keysBtn.hidden = false;
      keysBtn.addEventListener("click", openKeys);
    }
    showKeysState();
    keysToggle.addEventListener("click", () => {
      keysOn = !keysOn;
      store.set("keys", keysOn ? null : "off");
      showKeysState();
    });
    // A click on the backdrop, outside the box, closes it.
    dialog.addEventListener("click", (e) => {
      const r = dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (e.target === dialog && !inside && e.detail > 0) dialog.close();
    });
  }

  const typing = (el) =>
    el instanceof HTMLElement &&
    (el.isContentEditable || el.matches("textarea, select, input:not([type=radio]):not([type=checkbox]):not([type=button])"));

  const pick = (id) => {
    const radio = document.getElementById(id);
    if (radio && !radio.checked) {
      radio.checked = true;
      radio.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  // Up up down down left right left right B A
  const konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let progress = 0;

  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target)) return;
    const key = e.key.toLowerCase();

    progress = key === konami[progress] ? progress + 1 : key === konami[0] ? 1 : 0;
    if (progress === konami.length) {
      progress = 0;
      track("konami");
      setDoodle(!root.classList.contains("doodle-on"));
      return;
    }

    if (!keysOn || (dialog && dialog.open)) return;
    if (key === "?" || (e.code === "Slash" && e.shiftKey)) { e.preventDefault(); openKeys(); return; }
    if (e.shiftKey) return;

    const link = document.querySelector(`a[data-key="${CSS.escape(key)}"]`);
    if (link) { track("shortcut", { key }); link.click(); return; }
    if (!["s", "f", "d"].includes(key)) return;
    track("shortcut", { key });
    if (key === "s") pick("d-short");
    else if (key === "f") pick("d-full");
    else setDoodle(!root.classList.contains("doodle-on"));
  });
})();

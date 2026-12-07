(() => {
  const cfg = window.INVITE_CONFIG;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const params = new URLSearchParams(location.search);
  const guest = (params.get("to") || "").trim().slice(0, 80);
  const storageKey = `rsvp:${guest.toLowerCase() || "guest"}`;

  const storage = {
    get: () => {
      try { return localStorage.getItem(storageKey); } catch { return null; }
    },
    set: (value) => {
      try { localStorage.setItem(storageKey, value); } catch { /* private mode or storage blocked */ }
    },
    clear: () => {
      try { localStorage.removeItem(storageKey); } catch { /* private mode or storage blocked */ }
    },
  };

  const parseLocal = (s) => {
    const [d, t = "00:00"] = s.split("T");
    const [y, m, day] = d.split("-").map(Number);
    const [h, min] = t.split(":").map(Number);
    return new Date(y, m - 1, day, h, min);
  };

  const start = parseLocal(cfg.partyStart);
  const end = parseLocal(cfg.partyEnd);
  const fmtDate = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const fmtTime = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
  const calStamp = (s) => {
    const [d, t = "00:00"] = s.split("T");
    const [h = "00", m = "00", sec = "00"] = t.split(":");
    return `${d.replace(/-/g, "")}T${h.padStart(2, "0")}${m.padStart(2, "0")}${sec.padStart(2, "0")}`;
  };

  const ordinal = (n) => {
    const teen = n % 100 >= 11 && n % 100 <= 13;
    return `${n}${teen ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
  };
  const title = `${cfg.childName}'s ${ordinal(cfg.age)} Birthday`;

  // ---------- Fill in the card ----------

  $("stage-to").textContent = guest || "You!";
  $("pocket-name").textContent = guest ? `For ${guest}` : "";
  $("child-name").textContent = cfg.childName;
  $("age").textContent = cfg.age;
  $("when-date").textContent = fmtDate(start);
  $("when-time").textContent = `${fmtTime(start)} – ${fmtTime(end)}`;
  $("venue").textContent = cfg.venueName;
  $("address").textContent = cfg.address;
  $("address").href = `https://maps.google.com/?q=${encodeURIComponent(cfg.address)}`;
  $("note").textContent = cfg.note;
  $("note").hidden = !cfg.note;
  $("rsvp-by").textContent = `Please RSVP by ${fmtDate(parseLocal(cfg.rsvpBy))}`;
  $("from").textContent = cfg.hosts ? `Can't wait to see you! — ${cfg.hosts}` : "";
  if (guest) $("name").value = guest;

  const gcal = new URL("https://calendar.google.com/calendar/render");
  gcal.search = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${calStamp(cfg.partyStart)}/${calStamp(cfg.partyEnd)}`,
    ctz: cfg.timeZone,
    location: `${cfg.venueName}, ${cfg.address}`,
    ...(cfg.note && { details: cfg.note }),
  }).toString();
  $("gcal").href = gcal.toString();

  // ---------- Envelope ----------

  const stage = $("stage");
  const invite = $("invite");
  const card = invite.querySelector(".card");
  const envCard = $("env-card");
  let opened = false;

  // The card inside the envelope is a scaled copy of the real one, so the
  // reveal can grow it into place without a visible swap.
  const miniCard = card.cloneNode(true);
  miniCard.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  miniCard.querySelectorAll("a").forEach((a) => a.removeAttribute("href"));
  miniCard.inert = true;
  envCard.append(miniCard);

  const focusInvite = () => $("child-name").closest("h2").focus({ preventScroll: true });
  if (reduceMotion) document.querySelectorAll("svg").forEach((svg) => svg.pauseAnimations?.());

  const inviteZoom = () => parseFloat(getComputedStyle(invite).zoom) || 1;

  const fitMiniCard = () => {
    const layoutWidth = Math.min(innerWidth / inviteZoom(), 480) - 32;
    miniCard.style.width = `${layoutWidth}px`;
    miniCard.style.transform = `scale(${envCard.clientWidth / layoutWidth})`;
  };
  fitMiniCard();
  addEventListener("resize", fitMiniCard);

  const showInvite = () => {
    stage.hidden = true;
    invite.hidden = false;
    window.scrollTo(0, 0);
    focusInvite();
  };

  const confetti = () => {
    const colors = ["#F6B21A", "#F28C28", "#2B2B2B", "#FFD54A", "#8D5A2B"];
    const box = $("confetti");
    for (let i = 0; i < 70; i++) {
      const piece = document.createElement("i");
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty("--dur", `${2.2 + Math.random() * 1.8}s`);
      piece.style.setProperty("--delay", `${Math.random() * 0.5}s`);
      piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 200}px`);
      piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 1080}deg`);
      if (i % 3 === 0) piece.style.borderRadius = "50%";
      box.appendChild(piece);
    }
    setTimeout(() => box.replaceChildren(), 5000);
  };

  const growCardIntoPlace = () => {
    stage.classList.add("is-overlay");
    const from = envCard.getBoundingClientRect();
    invite.hidden = false;
    invite.classList.add("revealing");
    window.scrollTo(0, 0);

    const to = card.getBoundingClientRect();
    const zoom = inviteZoom();
    const scale = from.width / to.width;
    const shownHeight = from.height / scale / zoom;
    const clipBottom = Math.max(0, to.height / zoom - shownHeight);

    envCard.style.visibility = "hidden";
    card.style.transformOrigin = "0 0";
    card.animate(
      [
        {
          transform: `translate(${(from.left - to.left) / zoom}px, ${(from.top - to.top) / zoom}px) scale(${scale})`,
          clipPath: `inset(0 0 ${clipBottom}px 0 round ${8 / scale}px)`,
        },
        { transform: "none", clipPath: "inset(0 0 0 0 round 14px)" },
      ],
      { duration: 950, easing: "cubic-bezier(.2, .8, .2, 1)" },
    );

    stage.classList.add("leaving");
    setTimeout(confetti, 550);
    setTimeout(() => {
      stage.hidden = true;
      stage.classList.remove("is-overlay");
      focusInvite();
    }, 1000);
  };

  const open = () => {
    if (opened) return;
    opened = true;
    if (reduceMotion) {
      showInvite();
      return;
    }
    stage.classList.add("opening");
    setTimeout(() => stage.classList.add("flap-back", "card-out"), 650);
    setTimeout(growCardIntoPlace, 1750);
  };

  $("open-btn").addEventListener("click", open);
  $("envelope").addEventListener("click", open);

  // ---------- RSVP ----------

  const form = $("rsvp");
  const ifYes = $("if-yes");
  const error = $("error");
  const submit = $("submit");

  const syncAttending = () => {
    ifYes.classList.toggle("is-hidden", form.attending.value === "no");
  };
  form.addEventListener("change", (e) => {
    if (e.target.name === "attending") syncAttending();
  });

  form.querySelectorAll(".stepper button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = btn.parentElement.querySelector("input");
      const next = (Number(input.value) || 0) + Number(btn.dataset.step);
      input.value = Math.min(20, Math.max(0, next));
    });
  });

  const fields = ["name", "attending", "adults", "kids", "kidNames", "phone", "email", "notes"];

  const readForm = () => {
    const data = Object.fromEntries(fields.map((f) => [f, String(form[f].value || "").trim()]));
    if (data.attending === "no") {
      data.adults = "0";
      data.kids = "0";
      data.kidNames = "";
    }
    return data;
  };

  const fillForm = (data) => {
    fields.forEach((f) => {
      if (data[f] == null) return;
      if (f === "attending") {
        const radio = form.querySelector(`input[name="attending"][value="${data[f] === "no" ? "no" : "yes"}"]`);
        if (radio) radio.checked = true;
      } else {
        form[f].value = data[f];
      }
    });
    syncAttending();
  };

  const showThanks = (data, confirmed) => {
    const coming = data.attending === "yes";
    $("thanks-title").textContent = coming ? "You're on the crew!" : "We'll miss you!";
    const message = coming ? `See you ${fmtDate(start)}. Hard hats on!` : "Thanks for letting us know.";
    $("thanks-text").textContent = confirmed
      ? message
      : `${message} If you don't hear from us, text us to double-check we got it.`;
    form.hidden = true;
    $("thanks").hidden = false;
    $("thanks").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    $("thanks-title").focus({ preventScroll: true });
  };

  class RsvpRejected extends Error {}

  const postWithTimeout = async (options) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      return await fetch(cfg.rsvpEndpoint, { method: "POST", ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  // Resolves true when the Sheet confirmed the save, false when the reply
  // could not be read and the save is only likely.
  const send = async (data) => {
    const body = new URLSearchParams({ ...data, invite: guest });
    try {
      const res = await postWithTimeout({ body });
      const json = await res.json();
      if (!json.ok) throw new RsvpRejected(json.error || "Not saved");
      return true;
    } catch (err) {
      if (err instanceof RsvpRejected || err.name === "AbortError") throw err;
      // Apps Script answers through a redirect some browsers won't let the page
      // read; a no-cors retry still delivers it, but the reply stays unreadable.
      await postWithTimeout({ body: new URLSearchParams({ ...data, invite: guest }), mode: "no-cors" });
      return false;
    }
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    error.hidden = true;
    const data = readForm();
    const problem =
      !data.name ? "Please add your name." :
      !data.attending ? "Let us know if you can make it." :
      data.attending === "yes" && Number(data.adults) + Number(data.kids) <= 0 ? "How many people are coming?" :
      data.email && !form.email.checkValidity() ? "That email doesn't look right." :
      data.attending === "yes" && (Number(data.adults) < 0 || Number(data.kids) < 0) ? "Counts can't be negative." :
      !cfg.rsvpEndpoint ? "RSVPs open soon. Please check back in a day or two!" :
      "";
    if (problem) {
      error.textContent = problem;
      error.hidden = false;
      return;
    }
    submit.disabled = true;
    submit.textContent = "Sending…";
    let confirmed;
    try {
      confirmed = await send(data);
    } catch {
      error.textContent = "Something went wrong sending that. Please try again.";
      error.hidden = false;
      return;
    } finally {
      submit.disabled = false;
      submit.textContent = "Send RSVP";
    }
    storage.set(JSON.stringify(data));
    showThanks(data, confirmed);
  });

  $("edit-rsvp").addEventListener("click", () => {
    $("thanks").hidden = true;
    form.hidden = false;
    $("already").hidden = false;
  });

  const saved = storage.get();
  if (saved) {
    try {
      fillForm(JSON.parse(saved));
      $("already").hidden = false;
    } catch {
      storage.clear();
    }
  }

  if (params.has("og")) {
    document.body.classList.add("og");
    $("stage-kicker").textContent = "You're invited!";
    $("stage-to").textContent = `${cfg.childName} is turning ${cfg.age}`;
    $("pocket-name").textContent = "";
    stage.classList.add("flap-back", "card-out");
    envCard.style.transition = "none";
    document.querySelector(".env-flap").style.cssText = "transform: rotateX(180deg); background: var(--liner)";
    $("open-btn").hidden = true;
    fitMiniCard();
  }

  if (params.has("open")) {
    opened = true;
    showInvite();
  }
})();

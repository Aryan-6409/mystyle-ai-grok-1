/* ═══════════════════════════════════════════════════════════════
   MyStyle AI — Production Daily-Use Product
   High-tech • Modern • Helpful for everyone
═══════════════════════════════════════════════════════════════ */

const API_BASE = "https://mystyle-ai-2.onrender.com";

// ─── Utilities ───
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function toast(msg, type = "info") {
  const c = document.getElementById("toasts");
  if (!c) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function formatDate(d) {
  return new Date(d).toLocaleDateString(undefined, {
    weekday: "short", month: "short", day: "numeric"
  });
}

// ─── Navigation ───
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll("[data-page]").forEach(a => a.classList.remove("active"));
  const page = document.getElementById(`page-${id}`);
  if (page) page.classList.add("active");
  document.querySelectorAll(`[data-page="${id}"]`).forEach(a => a.classList.add("active"));
  document.getElementById("mobileNav")?.classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Lazy load page data
  const loaders = {
    home: updateHomeDashboard,
    wardrobe: renderWardrobe,
    studio: populateStudioSelects,
    daily: initDailyPage,
    tryon: () => {},
    dna: renderDNA,
    saved: renderSaved,
    profile: loadProfileForm,
    packing: renderPackingLists
  };
  if (loaders[id]) loaders[id]();
}

document.addEventListener("click", (e) => {
  const link = e.target.closest("[data-page]");
  if (link) {
    e.preventDefault();
    showPage(link.dataset.page);
  }
});

document.getElementById("menuBtn")?.addEventListener("click", () => {
  document.getElementById("mobileNav").classList.add("open");
});
document.getElementById("closeMenu")?.addEventListener("click", () => {
  document.getElementById("mobileNav").classList.remove("open");
});

// ═══════════════════════════════════════
// HOME DASHBOARD (Daily-use focus)
// ═══════════════════════════════════════
async function updateHomeDashboard() {
  const clothes = await Storage.getClothes();
  const outfits = await Storage.getOutfits();
  const profile = await Storage.getProfile();

  // Stats
  const piecesEl = document.getElementById("homePieces");
  const looksEl = document.getElementById("homeLooks");
  if (piecesEl) piecesEl.textContent = clothes.length;
  if (looksEl) looksEl.textContent = outfits.length;

  // Greeting
  const hour = new Date().getHours();
  let greet = "Good evening";
  if (hour < 12) greet = "Good morning";
  else if (hour < 17) greet = "Good afternoon";
  const name = profile?.name ? `, ${profile.name.split(" ")[0]}` : "";
  const greetEl = document.getElementById("homeGreeting");
  if (greetEl) greetEl.textContent = `${greet}${name}`;

  // Quick daily suggestion if wardrobe has items
  const quick = document.getElementById("homeQuickLook");
  if (quick && clothes.length >= 2) {
    const tops = clothes.filter(c => c.category === "top");
    const bottoms = clothes.filter(c => c.category === "bottom");
    if (tops.length && bottoms.length) {
      const t = tops[Math.floor(Math.random() * tops.length)];
      const b = bottoms[Math.floor(Math.random() * bottoms.length)];
      quick.innerHTML = `
        <div class="quick-look-preview">
          <img src="${t.image}" alt="${t.name}">
          <img src="${b.image}" alt="${b.name}">
        </div>
        <p class="quick-look-text">Quick idea: <strong>${t.name}</strong> + <strong>${b.name}</strong></p>
        <button class="btn btn-secondary btn-sm" data-page="daily">Refine in Daily Look</button>
      `;
    }
  }
}

// ═══════════════════════════════════════
// WARDROBE
// ═══════════════════════════════════════
let wardrobeFilter = "all";

async function renderWardrobe() {
  const grid = document.getElementById("wardrobeGrid");
  const empty = document.getElementById("wardrobeEmpty");
  const countEl = document.getElementById("wardrobeCount");
  let clothes = await Storage.getClothes();

  if (wardrobeFilter !== "all") {
    clothes = clothes.filter(c => c.category === wardrobeFilter);
  }

  if (countEl) countEl.textContent = `${clothes.length} piece${clothes.length !== 1 ? "s" : ""}`;

  if (!clothes.length) {
    grid.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");

  grid.innerHTML = clothes.map(c => `
    <div class="clothing-item" data-id="${c.id}">
      <img src="${c.image}" alt="${c.name}" loading="lazy">
      <div class="info">
        <div class="name">${c.name}</div>
        <div class="cat">${c.category}${c.color ? " · " + c.color : ""}</div>
      </div>
      <div class="actions">
        <button class="icon-btn" onclick="deleteCloth('${c.id}')" title="Remove">✕</button>
      </div>
    </div>
  `).join("");
}

function setWardrobeFilter(cat) {
  wardrobeFilter = cat;
  document.querySelectorAll(".filter-chip").forEach(ch => {
    ch.classList.toggle("active", ch.dataset.filter === cat);
  });
  renderWardrobe();
}

document.getElementById("addClothingForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("clothName").value.trim();
  const category = document.getElementById("clothCategory").value;
  const color = document.getElementById("clothColor").value.trim();
  const file = document.getElementById("clothFile").files[0];

  if (!name || !category || !file) {
    toast("Please complete all fields", "error");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    toast("Image must be under 8 MB", "error");
    return;
  }

  const image = await fileToDataURL(file);
  const item = {
    id: uid(),
    name,
    category,
    color,
    image,
    addedAt: Date.now()
  };
  await Storage.saveClothing(item);
  await Storage.addTimeline({
    id: uid(),
    date: new Date().toISOString(),
    text: `Added “${name}”`
  });
  toast("Added to wardrobe", "success");
  e.target.reset();
  document.getElementById("clothPreview")?.classList.add("hidden");
  renderWardrobe();
  updateHomeDashboard();
});

document.getElementById("clothFile")?.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const prev = document.getElementById("clothPreview");
  if (prev) {
    prev.src = URL.createObjectURL(file);
    prev.classList.remove("hidden");
  }
});

async function deleteCloth(id) {
  if (!confirm("Remove this piece?")) return;
  await Storage.deleteClothing(id);
  toast("Removed", "success");
  renderWardrobe();
  populateStudioSelects();
  updateHomeDashboard();
}

// ═══════════════════════════════════════
// OUTFIT STUDIO
// ═══════════════════════════════════════
let currentOutfit = { top: null, bottom: null, shoes: null, outer: null };

async function populateStudioSelects() {
  const clothes = await Storage.getClothes();
  const groups = { top: [], bottom: [], shoes: [], outer: [] };
  clothes.forEach(c => {
    if (groups[c.category]) groups[c.category].push(c);
  });

  ["top", "bottom", "shoes", "outer"].forEach(cat => {
    const sel = document.getElementById(`sel-${cat}`);
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = `<option value="">${cat === "outer" ? "None" : "Choose…"}</option>` +
      groups[cat].map(c => `<option value="${c.id}">${c.name}</option>`).join("");
    if (current) sel.value = current;
  });
}

async function setLayer(cat, id) {
  const slot = document.getElementById(`layer-${cat}`);
  if (!slot) return;
  if (!id) {
    currentOutfit[cat] = null;
    slot.classList.remove("has-item");
    slot.innerHTML = `<span>${cat}</span>`;
    return;
  }
  const clothes = await Storage.getClothes();
  const item = clothes.find(c => c.id === id);
  if (!item) return;
  currentOutfit[cat] = item;
  slot.classList.add("has-item");
  slot.innerHTML = `
    <img src="${item.image}" alt="${item.name}">
    <button class="remove" onclick="clearLayer('${cat}')">✕</button>
  `;
}

function clearLayer(cat) {
  const sel = document.getElementById(`sel-${cat}`);
  if (sel) sel.value = "";
  setLayer(cat, null);
}

["top", "bottom", "shoes", "outer"].forEach(cat => {
  document.getElementById(`sel-${cat}`)?.addEventListener("change", (e) => {
    setLayer(cat, e.target.value);
  });
});

document.getElementById("saveOutfitBtn")?.addEventListener("click", async () => {
  const name = document.getElementById("outfitName")?.value.trim() || "Untitled Look";
  if (!currentOutfit.top && !currentOutfit.bottom) {
    toast("Add at least a top or bottom", "error");
    return;
  }
  const outfit = {
    id: uid(),
    name,
    pieces: { ...currentOutfit },
    createdAt: Date.now(),
    occasion: document.getElementById("outfitOccasion")?.value || "everyday"
  };
  await Storage.saveOutfit(outfit);
  await Storage.addTimeline({
    id: uid(),
    date: new Date().toISOString(),
    text: `Created “${name}”`
  });
  toast("Look saved", "success");
  if (document.getElementById("outfitName")) document.getElementById("outfitName").value = "";
});

// ═══════════════════════════════════════
// DAILY LOOK — Core daily product feature
// ═══════════════════════════════════════
let selectedMood = null;
let selectedOccasion = "everyday";

async function initDailyPage() {
  updateWeatherHint();
  // Restore last mood if any
  document.querySelectorAll(".mood-btn").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.mood === selectedMood);
  });
}

async function updateWeatherHint() {
  const el = document.getElementById("weatherHint");
  if (!el) return;
  try {
    const res = await fetch("https://wttr.in/?format=j1");
    const data = await res.json();
    const cur = data.current_condition[0];
    const temp = cur.temp_C;
    const desc = cur.weatherDesc[0].value;
    const feels = cur.FeelsLikeC;
    el.innerHTML = `<span class="weather-icon">◎</span> ${temp}°C · ${desc} <span class="muted">(feels ${feels}°C)</span>`;
    window._lastWeather = { temp: +temp, desc, feels: +feels };
  } catch {
    el.textContent = "Weather unavailable — suggestions still work offline";
    window._lastWeather = null;
  }
}

document.querySelectorAll(".mood-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedMood = btn.dataset.mood;
  });
});

document.querySelectorAll(".occasion-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".occasion-chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    selectedOccasion = chip.dataset.occasion;
  });
});

document.getElementById("generateDaily")?.addEventListener("click", async () => {
  const clothes = await Storage.getClothes();
  if (clothes.length < 2) {
    toast("Add at least 2 pieces to your wardrobe first", "error");
    return;
  }

  const tops = clothes.filter(c => c.category === "top");
  const bottoms = clothes.filter(c => c.category === "bottom");
  const shoes = clothes.filter(c => c.category === "shoes");
  const outers = clothes.filter(c => c.category === "outer");

  const pick = arr => arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;

  // Weather-aware bias
  let preferOuter = false;
  let preferLight = false;
  if (window._lastWeather) {
    if (window._lastWeather.temp < 18) preferOuter = true;
    if (window._lastWeather.temp > 28) preferLight = true;
  }

  let top = pick(tops);
  let bottom = pick(bottoms);
  let shoe = pick(shoes);
  let outer = preferOuter ? pick(outers) : null;

  // Simple mood influence (unique)
  const moodNote = {
    confident: "Strong, clean lines for presence.",
    calm: "Soft textures and easy silhouettes.",
    creative: "Unexpected pairing — trust the mix.",
    romantic: "Fluid shapes and softer tones.",
    powerful: "Structured pieces that command space."
  };

  const result = document.getElementById("dailyResult");
  if (!result) return;

  const pieces = [outer, top, bottom, shoe].filter(Boolean);

  result.innerHTML = `
    <div class="daily-result-card">
      <div class="daily-result-header">
        <h3>Today’s Look</h3>
        <span class="badge">${selectedOccasion}</span>
      </div>
      ${selectedMood ? `<p class="mood-note">${moodNote[selectedMood] || ""}</p>` : ""}
      <div class="daily-pieces">
        ${pieces.map(p => `
          <div class="daily-piece">
            <img src="${p.image}" alt="${p.name}">
            <span>${p.name}</span>
            <small>${p.category}</small>
          </div>
        `).join("")}
      </div>
      <div class="daily-actions">
        <button class="btn btn-primary" onclick="saveDailyAsOutfit()">Save this look</button>
        <button class="btn btn-secondary" onclick="document.getElementById('generateDaily').click()">Another idea</button>
      </div>
    </div>
  `;

  // Store temporarily for save
  window._lastDaily = { top, bottom, shoes: shoe, outer, mood: selectedMood, occasion: selectedOccasion };
  toast("Look generated", "success");
});

async function saveDailyAsOutfit() {
  const d = window._lastDaily;
  if (!d) return;
  const name = `Daily · ${formatDate(Date.now())}`;
  await Storage.saveOutfit({
    id: uid(),
    name,
    pieces: { top: d.top, bottom: d.bottom, shoes: d.shoes, outer: d.outer },
    createdAt: Date.now(),
    occasion: d.occasion || "everyday",
    fromDaily: true
  });
  toast("Saved to your looks", "success");
  await Storage.addTimeline({
    id: uid(),
    date: new Date().toISOString(),
    text: `Saved daily look “${name}”`
  });
}

// ═══════════════════════════════════════
// AI TRY-ON
// ═══════════════════════════════════════
document.getElementById("personFile")?.addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const img = document.getElementById("personPrev");
  if (img) {
    img.src = URL.createObjectURL(f);
    img.classList.remove("hidden");
  }
  document.querySelector("#personBox .placeholder")?.classList.add("hidden");
});

document.getElementById("garmentFile")?.addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const img = document.getElementById("garmentPrev");
  if (img) {
    img.src = URL.createObjectURL(f);
    img.classList.remove("hidden");
  }
  document.querySelector("#garmentBox .placeholder")?.classList.add("hidden");
});

document.getElementById("tryonForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const person = document.getElementById("personFile")?.files[0];
  const garment = document.getElementById("garmentFile")?.files[0];
  if (!person || !garment) {
    toast("Upload both photos", "error");
    return;
  }

  const btn = document.getElementById("tryonBtn");
  const msg = document.getElementById("tryonMsg");
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Generating…`;
  if (msg) msg.textContent = "Connecting to AI engine…";

  const fd = new FormData();
  fd.append("person_image", person);
  fd.append("garment_image", garment);
  fd.append("description", document.getElementById("garmentDesc")?.value || "clothing");

  try {
    const res = await fetch(`${API_BASE}/tryon`, { method: "POST", body: fd });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Generation failed. Try again.");
    }
    const blob = await res.blob();
    if (!blob.type.startsWith("image/")) throw new Error("Invalid response from server");
    const url = URL.createObjectURL(blob);
    const resultImg = document.getElementById("tryonResultImg");
    if (resultImg) resultImg.src = url;
    document.getElementById("tryonResult")?.classList.remove("hidden");
    if (msg) msg.textContent = "Ready";
    toast("Try-on complete", "success");

    const reader = new FileReader();
    reader.onload = async () => {
      await Storage.saveTryon({ id: uid(), image: reader.result, createdAt: Date.now() });
    };
    reader.readAsDataURL(blob);
  } catch (err) {
    if (msg) msg.textContent = err.message;
    toast(err.message, "error");
  }

  btn.disabled = false;
  btn.textContent = "Generate Try-On";
});

// ═══════════════════════════════════════
// STYLE DNA + HEALTH + TIMELINE
// ═══════════════════════════════════════
async function renderDNA() {
  const clothes = await Storage.getClothes();
  const outfits = await Storage.getOutfits();
  const quiz = await Storage.getQuiz();
  const timeline = await Storage.getTimeline();

  const total = clothes.length;
  const cats = {};
  clothes.forEach(c => { cats[c.category] = (cats[c.category] || 0) + 1; });

  const diversity = Math.min(100, Object.keys(cats).length * 18);
  const volume = Math.min(100, total * 7);
  const creativity = Math.min(100, outfits.length * 12 + (quiz ? 25 : 0));
  const consistency = total > 4 ? Math.min(100, 55 + outfits.length * 6) : 35;
  const overall = Math.round((diversity + volume + creativity + consistency) / 4);

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const setW = (id, val) => { const el = document.getElementById(id); if (el) el.style.width = val + "%"; };

  set("dnaScore", overall);
  set("dnaLabel", overall >= 80 ? "Refined" : overall >= 60 ? "Developing" : overall >= 40 ? "Emerging" : "Starting");
  setW("traitDiversity", diversity);
  setW("traitVolume", volume);
  setW("traitCreativity", creativity);
  setW("traitConsistency", consistency);
  set("valDiversity", diversity);
  set("valVolume", volume);
  set("valCreativity", creativity);
  set("valConsistency", consistency);

  set("healthPieces", total);
  set("healthLooks", outfits.length);
  set("healthCats", Object.keys(cats).length);
  set("healthEvents", timeline.length);

  // Capsule insight (unique)
  const insight = document.getElementById("capsuleInsight");
  if (insight) {
    if (total === 0) {
      insight.textContent = "Start by adding your most-worn pieces.";
    } else if (total < 8) {
      insight.textContent = "Building phase — focus on versatile neutrals and 1–2 statement items.";
    } else if (Object.keys(cats).length < 3) {
      insight.textContent = "Good volume. Add more category variety for better daily options.";
    } else {
      insight.textContent = "Solid foundation. You can now focus on quality over quantity.";
    }
  }

  // Timeline
  const tl = document.getElementById("styleTimeline");
  if (tl) {
    const sorted = (timeline || []).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
    if (!sorted.length) {
      tl.innerHTML = `<p class="muted">Your style story appears here as you use the app.</p>`;
    } else {
      tl.innerHTML = sorted.map(t => `
        <div class="timeline-item">
          <div class="date">${formatDate(t.date)}</div>
          <p>${t.text}</p>
        </div>
      `).join("");
    }
  }
}

// ═══════════════════════════════════════
// STYLE QUIZ
// ═══════════════════════════════════════
const quizQuestions = [
  { q: "Your ideal everyday outfit feels…", options: ["Relaxed & soft", "Sharp & clean", "Creative & unexpected", "Classic & reliable"] },
  { q: "When you open your closet you usually…", options: ["Reach for the same trusted pieces", "Like to experiment", "Feel a bit stuck", "Know exactly what you want"] },
  { q: "Colors that feel most like you:", options: ["Neutrals & earth", "Bold & saturated", "Soft pastels", "Mostly black / monochrome"] },
  { q: "You care most about:", options: ["Comfort first", "Making a quiet statement", "Quality & longevity", "Looking current"] }
];

let quizStep = 0;
let quizAnswers = [];

function startQuiz() {
  quizStep = 0;
  quizAnswers = [];
  document.getElementById("quizStart")?.classList.add("hidden");
  document.getElementById("quizArea")?.classList.remove("hidden");
  document.getElementById("quizResult")?.classList.add("hidden");
  showQuizQuestion();
}

function showQuizQuestion() {
  const q = quizQuestions[quizStep];
  document.getElementById("quizQ").textContent = q.q;
  document.getElementById("quizOpts").innerHTML = q.options.map((o, i) =>
    `<button class="mood-btn full" onclick="answerQuiz(${i})">${o}</button>`
  ).join("");
  document.getElementById("quizProgress").textContent = `${quizStep + 1} / ${quizQuestions.length}`;
}

async function answerQuiz(idx) {
  quizAnswers.push(idx);
  quizStep++;
  if (quizStep >= quizQuestions.length) finishQuiz();
  else showQuizQuestion();
}

async function finishQuiz() {
  const sum = quizAnswers.reduce((a, b) => a + b, 0);
  let archetype, desc;
  if (sum <= 3) {
    archetype = "The Quiet Minimalist";
    desc = "You prefer refined neutrals, excellent fit, and pieces that last. Less noise, more presence.";
  } else if (sum <= 6) {
    archetype = "The Thoughtful Classic";
    desc = "Timeless silhouettes with personal twists. Quality and subtle distinction matter most.";
  } else if (sum <= 9) {
    archetype = "The Expressive Curator";
    desc = "You enjoy mixing and storytelling through clothes. Your wardrobe feels uniquely yours.";
  } else {
    archetype = "The Bold Visionary";
    desc = "Fashion is expression. Strong shapes, confident energy, and statement pieces.";
  }

  await Storage.saveQuiz({ archetype, desc, answers: quizAnswers, at: Date.now() });
  document.getElementById("quizArea")?.classList.add("hidden");
  document.getElementById("quizResult")?.classList.remove("hidden");
  document.getElementById("archetypeName").textContent = archetype;
  document.getElementById("archetypeDesc").textContent = desc;
  toast("Style profile unlocked", "success");
  renderDNA();
}

// ═══════════════════════════════════════
// SAVED LOOKS
// ═══════════════════════════════════════
async function renderSaved() {
  const grid = document.getElementById("savedGrid");
  const empty = document.getElementById("savedEmpty");
  const outfits = await Storage.getOutfits();

  if (!outfits.length) {
    if (grid) grid.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");

  grid.innerHTML = outfits
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(o => {
      const imgs = Object.values(o.pieces || {}).filter(Boolean).slice(0, 4);
      return `
        <div class="clothing-item">
          <div class="look-mosaic cols-${Math.min(imgs.length, 2)}">
            ${imgs.map(p => `<img src="${p.image}" alt="">`).join("")}
          </div>
          <div class="info">
            <div class="name">${o.name}</div>
            <div class="cat">${o.occasion || "look"} · ${formatDate(o.createdAt)}</div>
          </div>
          <div class="actions">
            <button class="icon-btn" onclick="deleteOutfit('${o.id}')">✕</button>
          </div>
        </div>
      `;
    }).join("");
}

async function deleteOutfit(id) {
  if (!confirm("Delete this look?")) return;
  await Storage.deleteOutfit(id);
  toast("Deleted", "success");
  renderSaved();
  updateHomeDashboard();
}

// ═══════════════════════════════════════
// PROFILE
// ═══════════════════════════════════════
async function loadProfileForm() {
  const p = await Storage.getProfile();
  if (!p) return;
  const set = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.value = val; };
  set("profName", p.name);
  set("profGender", p.gender);
  set("profAge", p.age);
  set("profHeight", p.height);
  set("profStyle", p.style);
  set("profNotes", p.notes);
}

document.getElementById("profileForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const profile = {
    name: document.getElementById("profName")?.value.trim(),
    gender: document.getElementById("profGender")?.value,
    age: document.getElementById("profAge")?.value,
    height: document.getElementById("profHeight")?.value,
    style: document.getElementById("profStyle")?.value,
    notes: document.getElementById("profNotes")?.value.trim(),
    updatedAt: Date.now()
  };
  await Storage.saveProfile(profile);
  toast("Profile saved", "success");
  await Storage.addTimeline({
    id: uid(),
    date: new Date().toISOString(),
    text: "Updated profile"
  });
  updateHomeDashboard();
});

// ═══════════════════════════════════════
// PACKING LIST (Unique daily-use feature)
// ═══════════════════════════════════════
async function renderPackingLists() {
  const list = document.getElementById("packingList");
  const empty = document.getElementById("packingEmpty");
  const items = await Storage.getPackingLists();

  if (!items.length) {
    if (list) list.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");

  list.innerHTML = items.map(p => `
    <div class="card packing-card">
      <div class="packing-header">
        <h4>${p.name}</h4>
        <button class="icon-btn" onclick="deletePacking('${p.id}')">✕</button>
      </div>
      <p class="muted">${p.destination || "Trip"} · ${p.days || "?"} days</p>
      <ul class="packing-items">
        ${(p.items || []).map(i => `<li>${i}</li>`).join("")}
      </ul>
    </div>
  `).join("");
}

document.getElementById("createPackingBtn")?.addEventListener("click", async () => {
  const name = document.getElementById("packName")?.value.trim();
  const dest = document.getElementById("packDest")?.value.trim();
  const days = document.getElementById("packDays")?.value;
  if (!name) {
    toast("Give the list a name", "error");
    return;
  }

  // Smart suggestions based on wardrobe + days
  const clothes = await Storage.getClothes();
  const suggestions = [];
  const tops = clothes.filter(c => c.category === "top").slice(0, Math.min(4, +days || 3));
  const bottoms = clothes.filter(c => c.category === "bottom").slice(0, 2);
  const shoes = clothes.filter(c => c.category === "shoes").slice(0, 2);
  const outer = clothes.filter(c => c.category === "outer").slice(0, 1);

  [...tops, ...bottoms, ...shoes, ...outer].forEach(c => suggestions.push(c.name));
  if (suggestions.length < 3) {
    suggestions.push("Underwear & socks", "Toiletries", "Phone charger");
  }

  await Storage.savePacking({
    id: uid(),
    name,
    destination: dest,
    days: days || "3",
    items: suggestions,
    createdAt: Date.now()
  });
  toast("Packing list created", "success");
  document.getElementById("packName").value = "";
  document.getElementById("packDest").value = "";
  document.getElementById("packDays").value = "";
  renderPackingLists();
});

async function deletePacking(id) {
  await Storage.deletePacking(id);
  toast("List removed", "success");
  renderPackingLists();
}

// ═══════════════════════════════════════
// INIT
// ═══════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  showPage("home");
  // Soft check backend
  fetch(`${API_BASE}/health`).then(r => r.ok).catch(() => {});
});

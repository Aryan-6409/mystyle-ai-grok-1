/* MyStyle AI — Production Storage Layer */

const DB_NAME = "mystyleAI_pro_v1";
const DB_VERSION = 3;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      const stores = ["clothes", "outfits", "profile", "tryons", "timeline", "quiz", "settings", "packing"];
      stores.forEach(name => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: "id" });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function put(store, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(item);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function getAll(store) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => { db.close(); resolve(req.result || []); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function get(store, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readonly");
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => { db.close(); resolve(req.result); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

async function remove(store, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

const Storage = {
  // Clothes
  saveClothing: (item) => put("clothes", item),
  getClothes: () => getAll("clothes"),
  deleteClothing: (id) => remove("clothes", id),

  // Outfits
  saveOutfit: (item) => put("outfits", item),
  getOutfits: () => getAll("outfits"),
  deleteOutfit: (id) => remove("outfits", id),

  // Profile
  saveProfile: (item) => put("profile", { ...item, id: "main" }),
  getProfile: () => get("profile", "main"),

  // Try-ons
  saveTryon: (item) => put("tryons", item),
  getTryons: () => getAll("tryons"),

  // Timeline
  addTimeline: (item) => put("timeline", item),
  getTimeline: () => getAll("timeline"),

  // Quiz
  saveQuiz: (item) => put("quiz", { ...item, id: "result" }),
  getQuiz: () => get("quiz", "result"),

  // Settings
  saveSettings: (item) => put("settings", { ...item, id: "user" }),
  getSettings: () => get("settings", "user"),

  // Packing lists
  savePacking: (item) => put("packing", item),
  getPackingLists: () => getAll("packing"),
  deletePacking: (id) => remove("packing", id),
};

window.Storage = Storage;

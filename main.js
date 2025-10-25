class Game {
  constructor() {
    this.knights = 0;
    this.kpc = 1;
    this.kps = 0;
    this.critChance = 0.05;
    this.critMult = 3;
    this.items = [];
    this.lastSave = Date.now();

    this.initElements();
    this.load();
    this.initShop();
    this.addEventListeners();
    this.loop();
  }

  initElements() {
    this.elKnights = document.getElementById("knights");
    this.elKpc = document.getElementById("kpc");
    this.elKps = document.getElementById("kps");
    this.elBreed = document.getElementById("breedBtn");
    this.elProgress = document.getElementById("progressBar");
    this.elShop = document.getElementById("shopList");
  }

  initShop() {
    this.items = [
      new Upgrade("training", "Training Grounds", "+1 KPC", 20, (g) => g.kpc += 1),
      new Upgrade("barracks", "Barracks", "+0.2 KPS", 50, (g) => g.kps += 0.2),
      new Upgrade("stables", "Stables", "KPC + 20%", 120, (g) => g.kpc *= 1.2),
      new Upgrade("blacksmith", "Blacksmith", "KPS + 20%", 150, (g) => g.kps *= 1.2),
      new Upgrade("standard", "Royal Standard", "+2% crit chance", 200, (g) => g.critChance = Math.min(0.5, g.critChance + 0.02)),
    ];
    this.renderShop();
  }

  addEventListeners() {
    this.elBreed.addEventListener("click", () => this.breed());
    this.elShop.addEventListener("click", (e) => {
      const btn = e.target.closest("button.buy");
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      this.buyUpgrade(idx);
    });

    document.getElementById("saveBtn").addEventListener("click", () => this.save());
    document.getElementById("resetBtn").addEventListener("click", () => this.reset());
    document.getElementById("exportBtn").addEventListener("click", () => this.export());
    document.getElementById("importBtn").addEventListener("click", () => this.import());
  }

  breed() {
    const crit = Math.random() < this.critChance;
    const gain = crit ? this.kpc * this.critMult : this.kpc;
    this.knights += gain;

    this.renderStats();
    this.renderShop();
  }

  buyUpgrade(index) {
    const item = this.items[index];
    if (this.knights < item.cost) return;

    this.knights -= item.cost;
    item.buy(this);
    this.renderShop();
    this.renderStats();
  }

  renderStats() {
    this.elKnights.textContent = this.format(this.knights);
    this.elKpc.textContent = this.kpc.toFixed(2);
    this.elKps.textContent = this.kps.toFixed(2);

    const mod = this.knights % 100;
    this.elProgress.style.width = `${mod}%`;
  }

  renderShop() {
    this.elShop.innerHTML = "";
    this.items.forEach((item, i) => {
      const li = document.createElement("li");
      const canAfford = this.knights >= item.cost;
      li.className = "shop-item";
      li.innerHTML = `
        <div class="left">
          <div class="title">${item.name} <span class="level">Lv ${item.level}</span></div>
          <div class="desc">${item.desc}</div>
        </div>
        <div class="right">
          <div class="price">${this.format(item.cost)}</div>
          <button class="buy" ${canAfford ? "" : "disabled"} data-idx="${i}">Buy</button>
        </div>
      `;
      this.elShop.appendChild(li);
    });
  }

  format(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + "B";
    if (num >= 1e6) return (num / 1e6).toFixed(2) + "M";
    if (num >= 1e3) return (num / 1e3).toFixed(1) + "k";
    return Math.floor(num);
  }

  save() {
    localStorage.setItem("knightBreederSave", JSON.stringify(this));
    alert("Game saved!");
  }

  load() {
    const data = localStorage.getItem("knightBreederSave");
    if (data) {
      const obj = JSON.parse(data);
      Object.assign(this, obj);
      this.items = obj.items.map((i) =>
        new Upgrade(i.key, i.name, i.desc, i.baseCost, eval(i.effect), i.level, i.cost)
      );
    }
  }

  export() {
    const data = localStorage.getItem("knightBreederSave");
    const code = btoa(data);
    navigator.clipboard.writeText(code);
    alert("Save copied to clipboard!");
  }

  import() {
    const code = prompt("Paste your save code:");
    if (!code) return;
    try {
      const json = atob(code);
      localStorage.setItem("knightBreederSave", json);
      alert("Imported! Reloading...");
      location.reload();
    } catch {
      alert("Import failed!");
    }
  }

  reset() {
    if (confirm("Reset your progress?")) {
      localStorage.removeItem("knightBreederSave");
      location.reload();
    }
  }

  loop() {
    let last = performance.now();
    const tick = (t) => {
      const dt = (t - last) / 1000;
      last = t;
      this.knights += this.kps * dt;
      this.renderStats();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}

class Upgrade {
  constructor(key, name, desc, baseCost, effect, level = 0, cost = baseCost) {
    this.key = key;
    this.name = name;
    this.desc = desc;
    this.baseCost = baseCost;
    this.effect = effect;
    this.level = level;
    this.cost = cost;
  }

  buy(game) {
    this.effect(game);
    this.level++;
    this.cost = Math.ceil(this.baseCost * Math.pow(1.2, this.level));
  }
}

// Start game
window.addEventListener("DOMContentLoaded", () => new Game());

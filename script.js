const ONLINE_ISSUES_URL = "http://localhost:3000/online_issues";

let commonIssues = [];
let rules = [];
let brands = {};
let engines = {};
let models = {};

async function loadData() {
  try {
    commonIssues = await fetch("data/common_issues.json").then(r => r.json());
    rules = await fetch("data/rules.json").then(r => r.json());
    brands = await fetch("data/brands.json").then(r => r.json());
    engines = await fetch("data/engines.json").then(r => r.json());
    models = await fetch("data/models.json").then(r => r.json());

    // offline source
    commonIssues.forEach(c => c.source = "offline");

    console.log("Offline veriler yüklendi");

    // Online kronikler
    try {
      const onlineData = await fetch(ONLINE_ISSUES_URL).then(r => r.json());
      if (Array.isArray(onlineData)) {
        onlineData.forEach(d => d.source = "online");
        commonIssues = commonIssues.concat(onlineData);
        console.log("Online kronikler yüklendi:", onlineData);
      }
    } catch (err) {
      console.error("Online kronik yükleme hatası:", err);
    }
  } catch (err) {
    console.error("Veri yükleme hatası:", err);
  }
}

window.onload = loadData;

document.getElementById("carForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const brand = document.getElementById("brand").value.trim();
  const model = document.getElementById("model").value.trim();
  const year = parseInt(document.getElementById("year").value);
  const fuel = document.getElementById("fuel").value.trim();
  const gearbox = document.getElementById("gearbox").value.trim();
  const engineCode = document.getElementById("engineCode").value.trim();
  const turbo = document.getElementById("turbo").checked;

  if (!brand || !model || !year) {
    document.getElementById("result").innerHTML = `
      <p style="color:red;font-weight:bold">
        ⚠️ Marka, model ve model yılı zorunludur
      </p>
    `;
    return;
  }

  analyzeCar({ brand, model, year, fuel, gearbox, engineCode, turbo });
});

function analyzeCar({ brand, model, year, fuel, gearbox, engineCode, turbo }) {
  let risks = [];
  let score = 0;

  rules.forEach(rule => {
    let match = true;
    if(rule.condition.fuel && rule.condition.fuel.toLowerCase() !== fuel.toLowerCase()) match = false;
    if(rule.condition.gearbox && !rule.condition.gearbox.map(g => g.toLowerCase()).includes(gearbox.toLowerCase())) match = false;
    if(match) {
      risks.push({...rule, source: "offline"});
      score += rule.score;
    }
  });

  if(brands[brand]) {
    brands[brand].risks.forEach(r => {
      risks.push({...r, source: "offline"});
      score += r.score;
    });
  }

  if(models[brand] && models[brand][model] && year) {
    let matchedBlocks = models[brand][model].filter(e => year >= e.years[0] && year <= e.years[1]);
    if(matchedBlocks.length > 0) {
      matchedBlocks.sort((a,b) => (a.years[1]-a.years[0]) - (b.years[1]-b.years[0]));
      matchedBlocks[0].risks.forEach(r => {
        risks.push({...r, source: "offline"});
        score += r.score;
      });
    }
  }

  if(engineCode && engines[engineCode]) {
    const e = engines[engineCode];
    risks.push({
      ...e.details,
      risk: e.risk,
      source: "offline"
    });
    score += e.details.score;
  }

  commonIssues.forEach(issue => {
    let match = true;
    if(issue.trigger.fuel && issue.trigger.fuel.toLowerCase() !== fuel.toLowerCase()) match = false;
    if(issue.trigger.gearbox && issue.trigger.gearbox.toLowerCase() !== gearbox.toLowerCase()) match = false;
    if(issue.trigger.turbo !== undefined && issue.trigger.turbo !== turbo) match = false;
    if(match) {
      risks.push(issue);
      score += issue.score;
    }
  });

  const unique = [];
  const seen = new Set();
  risks.forEach(r => {
    const key = r.risk || r.issue;
    if(!seen.has(key)) {
      seen.add(key);
      unique.push(r);
    }
  });

  let riskLevel = "Düşük";
  if(score >= 20) riskLevel = "Yüksek";
  else if(score >= 10) riskLevel = "Orta";

  document.getElementById("result").innerHTML = `
    <h2>Analiz Sonucu</h2>
    <p><strong>Genel Risk:</strong> ${riskLevel} (${score} puan)</p>
    ${unique.map(r => `
      <div class="${r.source === "online" ? "online" : "offline"}">
        <strong>[${r.level || "Bilgi"}] ${r.risk || r.issue} ${r.source === "online" ? "<span class='tick'>✔️</span>" : ""}</strong>
        ${r.symptoms ? `<ul>${r.symptoms.map(s => `<li>${s}</li>`).join("")}</ul>` : ""}
        ${r.recommendations ? `<ul>${r.recommendations.map(o => `<li>${o}</li>`).join("")}</ul>` : ""}
      </div>
    `).join("")}
  `;
}











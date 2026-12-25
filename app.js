
const $ = s => document.querySelector(s);

const labels = {
  alotHaShachar: ["Alot hacha'har", "Aube"],
  misheyakir: ["Michéyakir", "Téfilines et talit"],
  misheyakirMachmir: ["Michéyakir (strict)", "Horaire complémentaire"],
  sunrise: ["Nets hachama", "Lever du soleil"],
  sofZmanShma: ["Fin du Chéma", "Selon le Gra"],
  sofZmanShmaMGA: ["Fin du Chéma", "Selon le Maguen Avraham"],
  sofZmanTfilla: ["Fin de la Téfila", "Selon le Gra"],
  sofZmanTfillaMGA: ["Fin de la Téfila", "Selon le Maguen Avraham"],
  chatzot: ["Hatsot", "Milieu du jour"],
  minchaGedola: ["Min'ha Guedola", ""],
  minchaKetana: ["Min'ha Ketana", ""],
  plagHaMincha: ["Plag Hamin'ha", ""],
  sunset: ["Chki'a", "Coucher du soleil"],
  tzeit7083deg: ["Tzeit hakochavim", "Fin de journée selon le calcul indiqué"]
};

let currentTimes = [];

function fmt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (isNaN(date)) return null;

  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris"
  }).format(date);
}

function render(data) {
  const raw = data.times || data.zmanim || data;
  currentTimes = [];

  Object.entries(labels).forEach(([key, meta]) => {
    if (raw[key]) {
      const time = fmt(raw[key]);
      if (time) {
        currentTimes.push({
          key,
          name: meta[0],
          desc: meta[1],
          time,
          stamp: new Date(raw[key]).getTime()
        });
      }
    }
  });

  currentTimes.sort((a, b) => a.stamp - b.stamp);

  $("#times").innerHTML = currentTimes.length
    ? currentTimes.map(x => `
      <div class="time-row">
        <div>
          <div class="time-name">${x.name}</div>
          <div class="time-desc">${x.desc}</div>
        </div>
        <div class="time-value">${x.time}</div>
      </div>
    `).join("")
    : "<p>Les horaires reçus ne sont pas reconnus.</p>";

  const next = currentTimes.find(x => x.stamp > Date.now());

  $("#next-name").textContent = next ? next.name : "Aucun horaire restant";
  $("#next-time").textContent = next ? next.time : "—";

  scheduleWhileOpen();
}

async function load(lat, lon) {
  const date = new Date().toLocaleDateString("en-CA");

  const params = new URLSearchParams({
    cfg: "json",
    latitude: String(lat),
    longitude: String(lon),
    tzid: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris",
    date
  });

  const url = "https://www.hebcal.com/zmanim?" + params;

  $("#status").textContent = "Récupération des horaires…";

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Erreur Hebcal");

    const data = await response.json();

    localStorage.setItem("zmanim-cache", JSON.stringify({
      data,
      at: Date.now(),
      lat,
      lon
    }));

    render(data);

    $("#status").textContent = "Horaires actualisés.";
    $("#place").textContent = "Position GPS";

  } catch (error) {
    const cached = localStorage.getItem("zmanim-cache");

    if (cached) {
      const saved = JSON.parse(cached);
      render(saved.data);
      $("#status").textContent =
        "Hors connexion : derniers horaires enregistrés. Vérifiez leur date et leur position.";
    } else {
      $("#status").textContent =
        "Impossible de récupérer les horaires. Vérifiez la connexion et la localisation.";
    }
  }
}

function gps() {
  if (!navigator.geolocation) {
    $("#status").textContent = "Géolocalisation indisponible.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => load(position.coords.latitude, position.coords.longitude),
    () => {
      $("#status").textContent =
        "Localisation refusée. Activez-la dans les réglages.";
    },
    {
      enableHighAccuracy: true,
      timeout: 12000
    }
  );
}

$("#gps").addEventListener("click", gps);
$("#refresh").addEventListener("click", gps);

document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab =>
      tab.classList.toggle("active", tab === button)
    );

    document.querySelectorAll(".panel").forEach(panel =>
      panel.hidden = panel.id !== button.dataset.tab
    );
  });
});

$("#today").textContent = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(new Date());

let notifyAllowed = false;
let timers = [];

$("#notify").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("Notifications non prises en charge.");
    return;
  }

  const permission = await Notification.requestPermission();
  notifyAllowed = permission === "granted";

  $("#notify").textContent = notifyAllowed ? "Autorisées" : "Réessayer";
  scheduleWhileOpen();
});

function scheduleWhileOpen() {
  timers.forEach(clearTimeout);
  timers = [];

  if (!notifyAllowed) return;

  const lead = Number($("#lead").value || 0) * 60000;

  currentTimes.forEach(item => {
    const delay = item.stamp - lead - Date.now();

    if (delay > 0 && delay < 86400000) {
      timers.push(setTimeout(() => {
        new Notification("Mon Siddour · " + item.name, {
          body: "Il est temps de consulter votre siddour."
        });
      }, delay));
    }
  });
}

$("#lead").addEventListener("change", scheduleWhileOpen);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let installPrompt;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("#install").hidden = false;
});

$("#install").addEventListener("click", async () => {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $("#install").hidden = true;
  }
});

const cached = localStorage.getItem("zmanim-cache");

if (cached) {
  try {
    render(JSON.parse(cached).data);
    $("#status").textContent =
      "Derniers horaires enregistrés — actualisation nécessaire.";
  } catch (error) {}
}

gps();

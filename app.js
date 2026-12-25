
const $ = s => document.querySelector(s);

const labels = {
  alotHaShachar: ["עלות השחר", "תחילת היום"],
  misheyakir: ["משיכיר", "זמן תפילין וטלית"],
  misheyakirMachmir: ["משיכיר (לחומרא)", "זמן מחמיר"],
  sunrise: ["הנץ החמה", "זריחת השמש"],
  sofZmanShma: ["סוף זמן קריאת שמע", "לפי הגר״א"],
  sofZmanShmaMGA: ["סוף זמן קריאת שמע", "לפי המגן אברהם"],
  sofZmanTfilla: ["סוף זמן תפילה", "לפי הגר״א"],
  sofZmanTfillaMGA: ["סוף זמן תפילה", "לפי המגן אברהם"],
  chatzot: ["חצות היום", "אמצע היום"],
  minchaGedola: ["מנחה גדולה", ""],
  minchaKetana: ["מנחה קטנה", ""],
  plagHaMincha: ["פלג המנחה", ""],
  sunset: ["שקיעת החמה", "שקיעת השמש"],
  tzeit7083deg: ["צאת הכוכבים", "לפי שיטת החישוב המוצגת"]
};

let currentTimes = [];

function fmt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (isNaN(date)) return null;

  return new Intl.DateTimeFormat("he-IL", {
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
      <div class="time-row" dir="rtl">
        <div>
          <div class="time-name">${x.name}</div>
          <div class="time-desc">${x.desc}</div>
        </div>
        <div class="time-value">${x.time}</div>
      </div>
    `).join("")
    : "<p dir='rtl'>לא ניתן לזהות את הזמנים שהתקבלו.</p>";

  const next = currentTimes.find(x => x.stamp > Date.now());

  $("#next-name").textContent = next ? next.name : "אין זמנים נוספים להיום";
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

  $("#status").textContent = "מעדכן את זמני היום…";

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Hebcal error");

    const data = await response.json();

    localStorage.setItem("zmanim-cache", JSON.stringify({
      data,
      at: Date.now(),
      lat,
      lon
    }));

    render(data);

    $("#status").textContent = "הזמנים עודכנו בהצלחה.";
    $("#place").textContent = "מיקום GPS";

  } catch (error) {
    const cached = localStorage.getItem("zmanim-cache");

    if (cached) {
      const saved = JSON.parse(cached);
      render(saved.data);
      $("#status").textContent =
        "אין חיבור לאינטרנט. מוצגים הזמנים האחרונים שנשמרו. יש לבדוק את התאריך והמיקום.";
    } else {
      $("#status").textContent =
        "לא ניתן לקבל את הזמנים. יש לבדוק את החיבור ואת הגדרות המיקום.";
    }
  }
}

function gps() {
  if (!navigator.geolocation) {
    $("#status").textContent = "שירות המיקום אינו זמין.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => load(position.coords.latitude, position.coords.longitude),
    () => {
      $("#status").textContent =
        "הגישה למיקום נדחתה. יש לאפשר גישה בהגדרות.";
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

$("#today").textContent = new Intl.DateTimeFormat("he-IL", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
}).format(new Date());

let notifyAllowed = false;
let timers = [];

$("#notify").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    alert("ההתראות אינן נתמכות במכשיר זה.");
    return;
  }

  const permission = await Notification.requestPermission();
  notifyAllowed = permission === "granted";

  $("#notify").textContent = notifyAllowed ? "ההתראות אושרו" : "נסה שוב";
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
        new Notification("סידור תפילה · " + item.name, {
          body: "הגיע הזמן לעיין בסידור התפילה."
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
      "הזמנים האחרונים נשמרו. יש לרענן כדי לקבל זמנים מעודכנים.";
  } catch (error) {}
}

gps();

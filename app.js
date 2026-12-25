const prayers = {
  shacharit: {
    title: "תפילת שחרית",
    sections: [
      {
        title: "מודה אני",
        text: `מוֹדֶה אֲנִי לְפָנֶיךָ מֶלֶךְ חַי וְקַיָּם,
שֶׁהֶחֱזַרְתָּ בִּי נִשְׁמָתִי בְּחֶמְלָה,
רַבָּה אֱמוּנָתֶךָ.`
      },
      {
        title: "ברכות השחר",
        text: `בָּרוּךְ אַתָּה יְיָ אֱלֹהֵינוּ מֶלֶךְ הָעוֹלָם,
אֲשֶׁר נָתַן לַשֶּׂכְוִי בִינָה לְהַבְחִין בֵּין יוֹם וּבֵין לָיְלָה.`
      },
      {
        title: "קריאת שמע",
        text: `שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד.

בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.

וְאָהַבְתָּ אֵת יְיָ אֱלֹהֶיךָ
בְּכָל לְבָבְךָ וּבְכָל נַפְשְׁךָ וּבְכָל מְאֹדֶךָ.`
      }
    ]
  },

  mincha: {
    title: "תפילת מנחה",
    sections: [
      {
        title: "אשרי",
        text: `אַשְׁרֵי יוֹשְׁבֵי בֵיתֶךָ
עוֹד יְהַלְלוּךָ סֶּלָה.

אַשְׁרֵי הָעָם שֶׁכָּכָה לּוֹ
אַשְׁרֵי הָעָם שֶׁיְיָ אֱלֹהָיו.`
      },
      {
        title: "קריאת שמע",
        text: `שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד.

בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.`
      }
    ]
  },

  arvit: {
    title: "תפילת ערבית",
    sections: [
      {
        title: "קריאת שמע",
        text: `שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד.

בָּרוּךְ שֵׁם כְּבוֹד מַלְכוּתוֹ לְעוֹלָם וָעֶד.

וְאָהַבְתָּ אֵת יְיָ אֱלֹהֶיךָ
בְּכָל לְבָבְךָ וּבְכָל נַפְשְׁךָ וּבְכָל מְאֹדֶךָ.`
      }
    ]
  },

  tehilim: {
    title: "תהילים",
    sections: [
      {
        title: "תהילים פרק א׳",
        text: `אַשְׁרֵי הָאִישׁ אֲשֶׁר לֹא הָלַךְ
בַּעֲצַת רְשָׁעִים
וּבְדֶרֶךְ חַטָּאִים לֹא עָמָד
וּבְמוֹשַׁב לֵצִים לֹא יָשָׁב.

כִּי אִם בְּתוֹרַת יְיָ חֶפְצוֹ
וּבְתוֹרָתוֹ יֶהְגֶּה יוֹמָם וָלָיְלָה.`
      }
    ]
  }
};

const content = document.querySelector("#prayer-content");
const tabs = document.querySelectorAll(".prayer-tab");

function showPrayer(key) {
  const prayer = prayers[key];

  content.innerHTML = `
    <h1>${prayer.title}</h1>
    ${prayer.sections.map(section => `
      <article>
        <h2>${section.title}</h2>
        <div class="prayer-text">${section.text}</div>
      </article>
    `).join("")}
  `;

  tabs.forEach(tab => {
    const active = tab.dataset.prayer === key;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", active ? "true" : "false");
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    showPrayer(tab.dataset.prayer);
  });
});

showPrayer("shacharit");

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
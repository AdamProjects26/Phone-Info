(() => {
  const $ = id => document.getElementById(id);
  const startedAt = Date.now();
  const translations = {
    en: {
      live:"LIVE", time:"CURRENT TIME", battery:"BATTERY", runtimeTitle:"RUNTIME",
      runtimeDesc:"Time since this page was opened", batteryChecking:"Checking battery…",
      batteryUnavailable:"Battery information is not available in this browser",
      charging:"Charging", notCharging:"Not charging", settingsTitle:"Settings",
      preferences:"PREFERENCES", keep:"Keep screen on", wakeOff:"Prevent the screen from sleeping",
      wakeOn:"Screen wake lock is active", wakeUnsupported:"Screen wake lock is not supported",
      wakeNeedsTap:"Tap the switch again to enable screen wake lock", dark:"Dark mode",
      darkDesc:"Use a darker appearance", languageTitle:"Language",
      languageDesc:"Choose your language", scrollHint:"Scroll down for Settings"
    },
    pl: {
      live:"NA ŻYWO", time:"AKTUALNY CZAS", battery:"BATERIA", runtimeTitle:"CZAS DZIAŁANIA",
      runtimeDesc:"Czas od otwarcia tej strony", batteryChecking:"Sprawdzanie baterii…",
      batteryUnavailable:"Informacje o baterii są niedostępne w tej przeglądarce",
      charging:"Ładowanie", notCharging:"Nie ładuje", settingsTitle:"Ustawienia",
      preferences:"PREFERENCJE", keep:"Nie wygaszaj ekranu", wakeOff:"Zapobiegaj usypianiu ekranu",
      wakeOn:"Blokada wygaszania ekranu jest aktywna",
      wakeUnsupported:"Blokada wygaszania nie jest obsługiwana",
      wakeNeedsTap:"Dotknij przełącznika ponownie, aby włączyć blokadę",
      dark:"Tryb ciemny", darkDesc:"Użyj ciemniejszego wyglądu",
      languageTitle:"Język", languageDesc:"Wybierz język",
      scrollHint:"Przewiń w dół do ustawień"
    }
  };
  const languageSelect = $("language"), darkToggle = $("darkToggle"), wakeToggle = $("wakeToggle");
  let wakeLock = null, batteryManager = null;
  const lang = () => languageSelect.value || "en";

  function applyLanguage(code) {
    const chosen = translations[code] ? code : "en";
    document.documentElement.lang = chosen;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      if (translations[chosen][key]) el.textContent = translations[chosen][key];
    });
    if (wakeToggle.checked && !wakeLock) $("wakeStatus").textContent = translations[chosen].wakeNeedsTap;
  }
  function updateClock() {
    const now = new Date();
    $("clock").textContent = now.toLocaleTimeString(undefined, {hour12:false});
    $("date").textContent = now.toLocaleDateString(lang()==="pl" ? "pl-PL" : "en-GB",
      {weekday:"long",day:"numeric",month:"long",year:"numeric"});
  }
  function updateRuntime() {
    let seconds = Math.floor((Date.now()-startedAt)/1000);
    const days = Math.floor(seconds/86400); seconds %= 86400;
    const hours = Math.floor(seconds/3600); seconds %= 3600;
    const minutes = Math.floor(seconds/60); seconds %= 60;
    const clock = [hours,minutes,seconds].map(n=>String(n).padStart(2,"0")).join(":");
    $("runtime").textContent = days ? days+"d "+clock : clock;
  }
  function updateBattery(battery) {
    const level = Math.round(battery.level*100);
    $("percent").textContent = level+"%";
    $("fill").style.width = level+"%";
    $("batteryIcon").textContent = battery.charging ? "⚡" : "▰";
    $("batteryStatus").textContent = translations[lang()][battery.charging ? "charging" : "notCharging"];
  }
  async function initBattery() {
    if (!navigator.getBattery) {
      $("batteryStatus").textContent = translations[lang()].batteryUnavailable; return;
    }
    try {
      batteryManager = await navigator.getBattery();
      const refresh = () => updateBattery(batteryManager);
      refresh();
      batteryManager.addEventListener("levelchange",refresh);
      batteryManager.addEventListener("chargingchange",refresh);
    } catch { $("batteryStatus").textContent = translations[lang()].batteryUnavailable; }
  }
  async function enableWakeLock() {
    if (!navigator.wakeLock) {
      $("wakeStatus").textContent = translations[lang()].wakeUnsupported;
      wakeToggle.checked = false; return;
    }
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      $("wakeStatus").textContent = translations[lang()].wakeOn;
      wakeLock.addEventListener("release",() => {
        wakeLock = null;
        if (wakeToggle.checked) $("wakeStatus").textContent = translations[lang()].wakeNeedsTap;
      });
    } catch {
      wakeLock = null; wakeToggle.checked = false;
      $("wakeStatus").textContent = translations[lang()].wakeNeedsTap;
    }
  }
  async function disableWakeLock() {
    if (wakeLock) { try { await wakeLock.release(); } catch {} wakeLock = null; }
    $("wakeStatus").textContent = translations[lang()].wakeOff;
  }

  // Theme: apply before interaction and persist the user's selection.
  let savedTheme = null;
  try { savedTheme = localStorage.getItem("redmi-dashboard-theme"); } catch (e) {}
  const initialTheme = savedTheme === "light" || savedTheme === "dark"
    ? savedTheme
    : ((window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark");

  function setTheme(theme, save = true) {
    const selected = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", selected);
    darkToggle.checked = selected === "dark";
    const metaTheme = document.getElementById("themeColor");
    if (metaTheme) metaTheme.setAttribute("content", selected === "dark" ? "#101116" : "#f2f3f7");
    if (save) {
      try { localStorage.setItem("redmi-dashboard-theme", selected); } catch (e) {}
    }
  }

  setTheme(initialTheme, false);
  darkToggle.addEventListener("change", () => {
    setTheme(darkToggle.checked ? "dark" : "light");
  });
  languageSelect.value = (navigator.language||"en").toLowerCase().startsWith("pl") ? "pl" : "en";
  languageSelect.addEventListener("change",() => {
    applyLanguage(lang()); updateClock();
    if (batteryManager) updateBattery(batteryManager);
  });
  wakeToggle.addEventListener("change",() => wakeToggle.checked ? enableWakeLock() : disableWakeLock());
  document.addEventListener("visibilitychange",() => {
    if (document.visibilityState==="visible" && wakeToggle.checked && !wakeLock) enableWakeLock();
  });
  applyLanguage(lang()); updateClock(); updateRuntime(); initBattery();
  setInterval(updateClock,1000); setInterval(updateRuntime,1000);
})();

// Both extension pages reflect the same local preferences and library sizes.
(() => {
  const storage = globalThis.chrome?.storage;
  const icon = document.getElementById("headerIcon");
  const toggle = document.getElementById("themeToggle");

  function applyTheme(theme) {
    const dark = theme === "dark";
    document.body.classList.toggle("dark", dark);
    icon.src = dark ? icon.dataset.darkIcon : icon.dataset.lightIcon;
    toggle.setAttribute("aria-pressed", String(dark));
  }

  function render(values) {
    if ("theme" in values) applyTheme(values.theme);
    for (const [key, id] of [
      ["passwordHistory", "historyCount"],
      ["passwordFavorites", "savedCount"],
    ]) {
      if (key in values) {
        document.getElementById(id).textContent = String(values[key]?.length ?? 0);
      }
    }
  }

  toggle.addEventListener("click", () => {
    const theme = document.body.classList.contains("dark") ? "light" : "dark";
    applyTheme(theme);
    storage?.local.set({ theme });
  });
  storage?.local.get(["theme", "passwordHistory", "passwordFavorites"], render);
  storage?.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    render(Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value.newValue])));
  });
})();

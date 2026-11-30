(() => {
  "use strict";
  const languageButton = document.querySelector(".language-toggle");
  const translations = [...document.querySelectorAll("[data-zh]")].map(node => ({
    node, en: node.textContent, zh: node.dataset.zh,
  }));
  const translatedAttributes = [
    ["[data-zh-label]", "aria-label", "zhLabel"],
    ["[data-zh-alt]", "alt", "zhAlt"],
    ["[data-zh-title]", "title", "zhTitle"],
    ["[data-zh-content]", "content", "zhContent"],
    ["[data-zh-href]", "href", "zhHref"],
  ].flatMap(([selector, attribute, key]) => [...document.querySelectorAll(selector)].map(node => ({
    node, attribute, en: node.getAttribute(attribute), zh: node.dataset[key],
  })));
  let language = "en";
  function applyLanguage(nextLanguage) {
    language = nextLanguage === "zh" ? "zh" : "en";
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    translations.forEach(item => { item.node.textContent = item[language]; });
    translatedAttributes.forEach(item => {
      if (item.node.hasAttribute(item.attribute)) item.node.setAttribute(item.attribute, item[language]);
    });
    document.querySelectorAll("[data-blog-link][href], [data-learning-link][href]").forEach(link => {
      const url = new URL(link.href);
      url.searchParams.set("lang", language);
      link.href = url.href;
    });
    languageButton.textContent = language === "en" ? "中文" : "English";
    languageButton.lang = language === "en" ? "zh-CN" : "en";
    languageButton.setAttribute("aria-label", language === "en" ? "Switch to Chinese" : "切换至英文");
  }
  applyLanguage(new URLSearchParams(location.search).get("lang"));
  languageButton.hidden = false;
  languageButton.addEventListener("click", () => {
    const nextLanguage = language === "en" ? "zh" : "en";
    const pageUrl = new URL(location.href);
    if (nextLanguage === "zh") pageUrl.searchParams.set("lang", "zh");
    else pageUrl.searchParams.delete("lang");
    history.replaceState(null, "", pageUrl);
    applyLanguage(nextLanguage);
  });
  function configuredUrl(value) {
    try {
      const configured = value?.trim();
      if (!configured) return;
      const parsed = new URL(configured, location.href);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
    } catch { /* Keep an unconfigured link unavailable. */ }
  }
  for (const [selector, value] of [
    ["[data-blog-link]", window.HOME_CONFIG?.blogUrl],
    ["[data-learning-link]", window.HOME_CONFIG?.learningUrl],
  ]) {
    const url = configuredUrl(value);
    if (!url) continue;
    document.querySelectorAll(selector).forEach(link => {
      link.href = link.dataset.blogPath ? new URL(link.dataset.blogPath, url).href : url;
      link.removeAttribute("aria-disabled");
      link.removeAttribute("title");
      link.removeAttribute("role");
    });
  }
  applyLanguage(language);
  document.querySelectorAll("[data-profile-link]").forEach(link => {
    const url = configuredUrl(window.HOME_CONFIG?.[`${link.dataset.profileLink}Url`]);
    if (!url) return;
    link.href = url;
    link.removeAttribute("aria-disabled");
    link.removeAttribute("title");
    link.removeAttribute("role");
  });
  const projectCount = new Intl.NumberFormat("en-US");
  const projectStats = document.querySelectorAll(".top-project-stats");
  const refreshInterval = 3 * 60 * 1000;
  let nextRefresh = 0;
  let refreshTimer;

  async function updateProjectStats(stats) {
    const repoLink = stats.closest(".top-project").querySelector("h3 a");
    try {
      const response = await fetch(`https://api.github.com/repos${repoLink.pathname}`, {
        cache: "no-cache",
      });
      if (!response.ok) return;
      const { stargazers_count: stars, forks_count: forks } = await response.json();
      if (!Number.isSafeInteger(stars) || !Number.isSafeInteger(forks)) return;
      stats.querySelector("[data-stars]").textContent = projectCount.format(stars);
      stats.querySelector("[data-forks]").textContent = projectCount.format(forks);
    } catch { /* Keep the last available counts. */ }
  }

  function refreshProjectStats() {
    window.clearTimeout(refreshTimer);
    if (document.hidden) return;
    const now = Date.now();
    if (now >= nextRefresh) {
      nextRefresh = now + refreshInterval;
      projectStats.forEach(updateProjectStats);
    }
    refreshTimer = window.setTimeout(refreshProjectStats, nextRefresh - now);
  }

  if (projectStats.length) {
    refreshProjectStats();
    document.addEventListener("visibilitychange", refreshProjectStats);
  }

  function openLinkedProject() {
    const project = document.getElementById(location.hash.slice(1))?.closest(".top-project");
    const details = project?.querySelector("details");
    if (details) details.open = true;
  }
  openLinkedProject();
  window.addEventListener("hashchange", openLinkedProject);

  const portrait = document.querySelector(".portrait");
  if (portrait) {
    portrait.addEventListener("error", () => { portrait.hidden = true; });
    if (portrait.complete && portrait.naturalWidth === 0) portrait.hidden = true;
  }
  document.querySelector("#year").textContent = String(new Date().getFullYear());
})();

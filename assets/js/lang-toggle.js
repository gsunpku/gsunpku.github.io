// Language Toggle for bilingual support
(function () {
  var STORAGE_KEY = "preferred-lang";
  var DEFAULT_LANG = "en";

  function getLang() {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
  }

  function setLang(lang) {
    localStorage.setItem(STORAGE_KEY, lang);
    applyLang(lang);
  }

  function applyLang(lang) {
    // Toggle content visibility
    document.querySelectorAll(".lang-en").forEach(function (el) {
      el.style.display = lang === "en" ? "" : "none";
    });
    document.querySelectorAll(".lang-zh").forEach(function (el) {
      el.style.display = lang === "zh" ? "" : "none";
    });

    // Update toggle button text
    var btn = document.getElementById("lang-toggle-btn");
    if (btn) {
      btn.textContent = lang === "en" ? "中文" : "EN";
      btn.setAttribute("data-lang", lang);
    }

    // Update nav links text
    var navTranslations = {
      publications: { en: "publications", zh: "发表论文" },
      teaching: { en: "Teaching", zh: "教学" },
      cv: { en: "CV", zh: "简历" },
    };
    document.querySelectorAll("nav a, .navbar a").forEach(function (link) {
      var text = link.textContent.replace(/\(current\)/g, "").trim().toLowerCase();
      Object.keys(navTranslations).forEach(function (key) {
        var t = navTranslations[key];
        if (text === t.en.toLowerCase() || text === t.zh) {
          // Preserve sr-only "(current)" span if present
          var sr = link.querySelector(".sr-only");
          if (sr) {
            // Clear text nodes before the sr-only span
            Array.prototype.forEach.call(link.childNodes, function (n) {
              if (n.nodeType === 3) n.textContent = "";
            });
            sr.insertAdjacentText("beforebegin", t[lang] + " ");
          } else {
            link.textContent = t[lang];
          }
        }
      });
    });

    // Translate page H1 title (CV/teaching/publications <-> Chinese)
    var titleMap = { CV: "简历", teaching: "教学", publications: "发表论文" };
    var reverseTitleMap = {};
    Object.keys(titleMap).forEach(function (en) {
      reverseTitleMap[titleMap[en]] = en;
    });
    document.querySelectorAll(".post-title").forEach(function (el) {
      // Skip titles that already use lang spans (e.g. news)
      if (el.querySelector(".lang-en") || el.querySelector(".lang-zh")) return;
      var raw = el.textContent.trim();
      if (lang === "zh" && titleMap[raw]) el.textContent = titleMap[raw];
      else if (lang === "en" && reverseTitleMap[raw]) el.textContent = reverseTitleMap[raw];
    });
    if (lang === "zh" && document.title.indexOf("简历") === -1) {
      document.title = document.title.replace(/\bCV\b/g, "简历");
    } else if (lang === "en" && document.title.indexOf("简历") !== -1) {
      document.title = document.title.replace(/简历/g, "CV");
    }

    // Update HTML lang attribute
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

    // Translate CV section headers and contact labels
    var cvTranslations = {
      "Contact Information": { zh: "联系方式" },
      "Professional Summary": { zh: "个人简介" },
      "Experience": { zh: "工作经历" },
      "Education": { zh: "教育背景" },
      "Awards": { zh: "获奖与荣誉" },
      "Skills": { zh: "技能" },
      "Languages": { zh: "语言" },
      "Interests": { zh: "研究兴趣" },
      "Name": { zh: "姓名" },
      "Professional Title": { zh: "职称" },
      "Email": { zh: "邮箱" },
      "Location": { zh: "所在地" },
      "Website": { zh: "个人主页" },
      "Present": { zh: "至今" },
    };
    var reverseCv = {};
    Object.keys(cvTranslations).forEach(function (en) {
      reverseCv[cvTranslations[en].zh] = en;
    });
    document.querySelectorAll(".cv h3, .cv .card-title").forEach(function (el) {
      var text = el.textContent.trim();
      if (lang === "zh" && cvTranslations[text]) {
        el.textContent = cvTranslations[text].zh;
      } else if (lang === "en" && reverseCv[text]) {
        el.textContent = reverseCv[text];
      }
    });
    document
      .querySelectorAll(".cv .table-cv td.font-weight-bold, .cv table td b")
      .forEach(function (el) {
        var text = el.textContent.trim();
        if (lang === "zh" && cvTranslations[text]) {
          el.textContent = cvTranslations[text].zh;
        } else if (lang === "en" && reverseCv[text]) {
          el.textContent = reverseCv[text];
        }
      });
    // Translate date badges "Present" -> "至今"
    document.querySelectorAll(".cv .badge").forEach(function (el) {
      if (lang === "zh" && el.textContent.trim() === "Present") {
        el.textContent = "至今";
      } else if (lang === "en" && el.textContent.trim() === "至今") {
        el.textContent = "Present";
      }
    });
  }

  function createToggleButton() {
    var nav =
      document.querySelector("nav") || document.querySelector(".navbar");
    if (!nav) return;

    if (document.getElementById("lang-toggle-btn")) return;

    var btn = document.createElement("button");
    btn.id = "lang-toggle-btn";
    btn.type = "button";
    btn.style.cssText =
      "background:none;border:1px solid rgba(0,0,0,0.2);border-radius:6px;padding:4px 10px;cursor:pointer;font-size:0.85rem;margin-left:8px;color:inherit;font-weight:500;transition:all 0.2s;";
    btn.addEventListener("mouseenter", function () {
      btn.style.background = "rgba(0,0,0,0.05)";
    });
    btn.addEventListener("mouseleave", function () {
      btn.style.background = "none";
    });
    btn.addEventListener("click", function () {
      var current = btn.getAttribute("data-lang");
      setLang(current === "en" ? "zh" : "en");
    });

    var navContainer = nav.querySelector(".nav-right, .navbar-nav, ul, .flex");
    if (navContainer) {
      navContainer.appendChild(btn);
    } else {
      nav.appendChild(btn);
    }
  }

  function init() {
    createToggleButton();
    applyLang(getLang());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

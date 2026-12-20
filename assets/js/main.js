(function () {
  "use strict";

  const DATA = window.MH_DATA || {};

  /* 1. Mobile Navigation */
  function initMobileNav() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    const mq = window.matchMedia("(max-width: 768px)");

    function syncNav() {
      if (mq.matches) {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        nav.hidden = !expanded;
      } else {
        nav.hidden = false;
        toggle.setAttribute("aria-expanded", "false");
      }
    }

    toggle.addEventListener("click", () => {
      const next = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(next));
      nav.hidden = !next;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mq.matches && toggle.getAttribute("aria-expanded") === "true") {
        toggle.setAttribute("aria-expanded", "false");
        nav.hidden = true;
        toggle.focus();
      }
    });

    mq.addEventListener("change", syncNav);
    syncNav();
  }

  /* 2. Language Selector */
  function initLanguageMenu() {
    const btn = document.querySelector("[data-lang-btn]");
    const menu = document.querySelector("[data-lang-menu]");
    const list = document.querySelector("[data-lang-list]");
    const codeEl = document.querySelector("[data-lang-code]");
    const toast = document.querySelector("[data-lang-toast]");
    if (!btn || !menu || !list || !DATA.languages) return;

    let currentLang = "de";
    let toastTimer = null;

    function showToast(text) {
      if (!toast) return;
      toast.textContent = text;
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.hidden = true;
      }, 4500);
    }

    function renderLangs() {
      list.replaceChildren();
      DATA.languages.forEach((lang) => {
        const li = document.createElement("li");
        const opt = document.createElement("button");
        opt.type = "button";
        opt.textContent = lang.label;
        const codeSpan = document.createElement("span");
        codeSpan.textContent = lang.code.toUpperCase();
        codeSpan.style.opacity = "0.65";
        codeSpan.style.fontSize = "0.78rem";
        opt.appendChild(codeSpan);
        if (lang.code === currentLang) {
          opt.setAttribute("aria-current", "true");
        }
        opt.addEventListener("click", () => {
          currentLang = lang.code;
          if (codeEl) codeEl.textContent = lang.code.toUpperCase();
          renderLangs();
          closeMenu();
          if (lang.code !== "de") {
            showToast(
              `Sprache „${lang.label}“ gewählt. Die automatische Übersetzung mit DeepL erfolgt serverseitig auf mh-me.de.`
            );
          } else {
            showToast("Sprache auf Deutsch zurückgesetzt.");
          }
        });
        li.appendChild(opt);
        list.appendChild(li);
      });
    }

    function closeMenu() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
    });

    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.hidden) {
        closeMenu();
        btn.focus();
      }
    });

    renderLangs();
  }

  /* 3. Hero Slideshow (Auswahl MH photos) */
  function initHeroSlideshow() {
    const hero = document.querySelector("[data-hero-slideshow]");
    if (!hero) return;

    const slides = Array.from(hero.querySelectorAll(".hero-slide"));
    const dotsWrap = hero.querySelector("[data-hero-dots]");
    const captionEl = hero.querySelector("[data-hero-caption]");
    const prevBtn = hero.querySelector("[data-hero-prev]");
    const nextBtn = hero.querySelector("[data-hero-next]");
    const toggleBtn = hero.querySelector("[data-hero-toggle]");
    if (!slides.length) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let index = 0;
    let isPaused = prefersReduced;
    let timer = null;
    const INTERVAL_MS = 6500;

    const dots = slides.map((slide, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hero-dot";
      btn.setAttribute("aria-label", `Bild ${i + 1} von ${slides.length} anzeigen`);
      if (i === 0) btn.setAttribute("aria-current", "true");
      btn.addEventListener("click", () => {
        goTo(i);
        restartTimer();
      });
      if (dotsWrap) dotsWrap.appendChild(btn);
      return btn;
    });

    function updateToggleUI() {
      if (!toggleBtn) return;
      toggleBtn.setAttribute("aria-pressed", String(isPaused));
      toggleBtn.setAttribute("aria-label", isPaused ? "Diashow fortsetzen" : "Diashow pausieren");
      toggleBtn.innerHTML = isPaused
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg><span>Abspielen</span>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg><span>Pause</span>`;
      hero.classList.toggle("is-paused", isPaused);
    }

    function goTo(nextIndex) {
      const prevIndex = index;
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === index;
        const leaving = i === prevIndex && prevIndex !== index;
        slide.classList.toggle("is-leaving", leaving);
        if (active) {
          // Reset Ken-Burns animation cleanly on re-entry
          const img = slide.querySelector("img");
          if (img) {
            img.style.animation = "none";
            void img.offsetWidth;
            img.style.animation = "";
          }
        }
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });
      dots.forEach((dot, i) => {
        if (i === index) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
      if (captionEl) {
        const cap = slides[index].getAttribute("data-caption") || "";
        const num = String(index + 1).padStart(2, "0");
        const total = String(slides.length).padStart(2, "0");
        captionEl.textContent = `${num} / ${total} · ${cap}`;
      }
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function startTimer() {
      stopTimer();
      if (isPaused) return;
      timer = setInterval(() => {
        goTo(index + 1);
      }, INTERVAL_MS);
    }

    function restartTimer() {
      if (!isPaused) startTimer();
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        goTo(index - 1);
        restartTimer();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        goTo(index + 1);
        restartTimer();
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        isPaused = !isPaused;
        updateToggleUI();
        if (isPaused) {
          stopTimer();
        } else {
          startTimer();
        }
      });
    }

    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        goTo(index - 1);
        restartTimer();
      } else if (e.key === "ArrowRight") {
        goTo(index + 1);
        restartTimer();
      }
    });

    goTo(0);
    updateToggleUI();
    startTimer();
  }

  /* 4. Maschinen Overview Page */
  function initMachinesPage() {
    const currentGrid = document.querySelector("[data-current-machines]");
    const soldGrid = document.querySelector("[data-sold-machines]");
    if (!currentGrid || !soldGrid || !DATA.currentMachines) return;

    const tabCurrent = document.getElementById("tab-aktuell");
    const tabSold = document.getElementById("tab-verkauft");
    const panelCurrent = document.getElementById("panel-aktuell");
    const panelSold = document.getElementById("panel-verkauft");
    const filterWrap = document.querySelector("[data-category-filters]");
    const soldSearch = document.getElementById("sold-search");
    const soldCountLabel = document.querySelector("[data-sold-visible]");

    const params = new URLSearchParams(window.location.search);
    let activeCategory = params.get("kategorie") || "Alle";

    const categories = ["Alle", ...Array.from(new Set(DATA.currentMachines.map((m) => m.kategorie)))];

    function renderFilters() {
      if (!filterWrap) return;
      filterWrap.replaceChildren();
      categories.forEach((cat) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-pill";
        btn.textContent = cat;
        btn.setAttribute("aria-pressed", String(cat === activeCategory));
        btn.addEventListener("click", () => {
          activeCategory = cat;
          renderFilters();
          renderCurrent();
        });
        filterWrap.appendChild(btn);
      });
    }

    function renderCurrent() {
      const list =
        activeCategory === "Alle"
          ? DATA.currentMachines
          : DATA.currentMachines.filter((m) => m.kategorie === activeCategory);

      currentGrid.replaceChildren();
      if (!list.length) {
        const empty = document.createElement("p");
        empty.textContent = `Derzeit sind in der Kategorie „${activeCategory}“ keine Angebote gelistet. Sprechen Sie uns gerne direkt an.`;
        currentGrid.appendChild(empty);
        return;
      }

      list.forEach((m) => {
        const card = document.createElement("a");
        card.className = "machine-card";
        card.href = `maschine.html?id=${m.id}`;
        card.innerHTML = `
          <div class="machine-thumb">
            <img src="${m.thumb}" alt="${escapeHtml(m.titel)}" loading="lazy" width="400" height="300">
          </div>
          <div class="machine-body">
            <span class="machine-cat">${escapeHtml(m.kategorie)}</span>
            <h3>${escapeHtml(m.titel)}</h3>
            <div class="machine-meta">
              <span>Baujahr ${escapeHtml(m.baujahr)}</span>
              <span class="machine-price">${escapeHtml(m.preis)}</span>
            </div>
          </div>
        `;
        currentGrid.appendChild(card);
      });
    }

    function renderSold(query = "") {
      const q = query.trim().toLowerCase();
      const filtered = (DATA.soldMachines || []).filter((name) =>
        name.toLowerCase().includes(q)
      );
      soldGrid.replaceChildren();
      filtered.forEach((name) => {
        const article = document.createElement("article");
        article.className = "sold-card";
        article.innerHTML = `
          <span class="sold-badge">Verkauft</span>
          <h3>${escapeHtml(name)}</h3>
        `;
        soldGrid.appendChild(article);
      });
      if (soldCountLabel) {
        soldCountLabel.textContent = `${filtered.length} von ${(DATA.soldMachines || []).length} Einträgen`;
      }
    }

    function activateTab(which) {
      const showSold = which === "verkauft";
      tabCurrent.setAttribute("aria-selected", String(!showSold));
      tabSold.setAttribute("aria-selected", String(showSold));
      panelCurrent.hidden = showSold;
      panelSold.hidden = !showSold;
    }

    if (tabCurrent && tabSold) {
      tabCurrent.addEventListener("click", () => {
        activateTab("aktuell");
        if (window.location.hash === "#verkauft") {
          history.replaceState(null, "", window.location.pathname + window.location.search);
        }
      });
      tabSold.addEventListener("click", () => {
        activateTab("verkauft");
        history.replaceState(null, "", "#verkauft");
      });
      if (window.location.hash === "#verkauft") {
        activateTab("verkauft");
      }
    }

    if (soldSearch) {
      soldSearch.addEventListener("input", () => renderSold(soldSearch.value));
    }

    renderFilters();
    renderCurrent();
    renderSold();
  }

  /* 5. Machine Detail Page */
  function initMachineDetailPage() {
    const root = document.querySelector("[data-machine-detail]");
    if (!root || !DATA.currentMachines) return;

    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get("id")) || 54;
    const machine =
      DATA.currentMachines.find((m) => m.id === id) || DATA.currentMachines[0];

    document.title = `${machine.titel} | Gebrauchte Werkzeugmaschinen`;

    const catEl = document.querySelector("[data-detail-cat]");
    const titleEl = document.querySelector("[data-detail-title]");
    const priceEl = document.querySelector("[data-detail-price]");
    const specBody = document.querySelector("[data-detail-specs]");
    const descEl = document.querySelector("[data-detail-desc]");
    const mainImg = document.querySelector("[data-gallery-main]");
    const thumbsWrap = document.querySelector("[data-gallery-thumbs]");
    const msgField = document.getElementById("anfrage-nachricht");

    if (catEl) catEl.textContent = machine.kategorie;
    if (titleEl) titleEl.textContent = machine.titel;
    if (priceEl) priceEl.textContent = machine.preis;
    if (descEl) descEl.textContent = machine.beschreibung;
    if (msgField) msgField.value = machine.anfrageText;

    if (specBody) {
      specBody.replaceChildren();
      machine.specs.forEach(([label, val]) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(val)}</td>`;
        specBody.appendChild(tr);
      });
    }

    if (mainImg && thumbsWrap && machine.images.length) {
      let currentIdx = 0;

      function setImage(idx) {
        currentIdx = idx;
        mainImg.src = machine.images[idx];
        mainImg.alt = `${machine.titel} — Ansicht ${idx + 1} von ${machine.images.length}`;
        Array.from(thumbsWrap.querySelectorAll("button")).forEach((b, i) => {
          if (i === idx) {
            b.setAttribute("aria-current", "true");
          } else {
            b.removeAttribute("aria-current");
          }
        });
      }

      thumbsWrap.replaceChildren();
      machine.images.forEach((src, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gallery-thumb";
        btn.setAttribute("aria-label", `Foto ${i + 1} von ${machine.images.length} anzeigen`);
        btn.innerHTML = `<img src="${src}" alt="" loading="lazy">`;
        btn.addEventListener("click", () => setImage(i));
        thumbsWrap.appendChild(btn);
      });

      setImage(0);
    }
  }

  /* 6. Accessible Form Validation (Static Frontend Feedback) */
  function initForms() {
    const forms = document.querySelectorAll("form[data-mh-form]");
    forms.forEach((form) => {
      const status = form.querySelector("[data-form-status]");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          if (status) {
            status.hidden = false;
            status.className = "form-status is-error";
            status.textContent =
              "Bitte füllen Sie alle mit * gekennzeichneten Pflichtfelder vollständig aus und stimmen Sie der Datenschutzerklärung zu.";
          }
          return;
        }
        if (status) {
          status.hidden = false;
          status.className = "form-status is-success";
          status.textContent =
            "Vielen Dank! Ihre Angaben wurden vollständig geprüft. Hinweis: In dieser lokalen Vorschau ist kein E-Mail-Server angebunden – für echte Anfragen nutzen Sie bitte info@mh-me.de oder Tel. +49 (0) 1520 9857925.";
        }
      });
    });
  }

  /* 7. Two-Click Google Maps (DSGVO) */
  function initMapConsent() {
    const btn = document.querySelector("[data-load-map]");
    const wrap = document.querySelector("[data-map-wrap]");
    if (!btn || !wrap) return;

    btn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.className = "map-frame";
      iframe.title = "Standort Maschinenhandel M. Ercetin, Klompenweg 8, 41363 Jüchen";
      iframe.loading = "lazy";
      iframe.referrerPolicy = "no-referrer-when-downgrade";
      iframe.src =
        "https://maps.google.com/maps?q=Klompenweg%208,%2041363%20J%C3%BCchen&t=&z=14&ie=UTF8&iwloc=&output=embed";
      wrap.replaceChildren();
      wrap.appendChild(iframe);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* 8. Datasheet Print with Embedded-Webview Fallback */
  function initPrintSheet() {
    const printBtn = document.querySelector("[data-print-sheet]");
    const hint = document.querySelector("[data-print-hint]");
    if (!printBtn) return;

    function buildDatasheetHtml() {
      const title = document.querySelector("[data-detail-title]")?.textContent || "Maschinen-Datenblatt";
      const cat = document.querySelector("[data-detail-cat]")?.textContent || "";
      const price = document.querySelector("[data-detail-price]")?.textContent || "";
      const specsHtml = document.querySelector("[data-detail-specs]")?.innerHTML || "";
      const desc = document.querySelector("[data-detail-desc]")?.textContent || "";
      return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><title>${escapeHtml(title)} – Datenblatt</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;max-width:820px;margin:2rem auto;padding:0 1.25rem;color:#16222c;line-height:1.55}h1{font-size:1.6rem;margin:0 0 .25rem;color:#112a3e}.meta{color:#4b5d6b;margin:0 0 1.25rem}table{width:100%;border-collapse:collapse;margin:1rem 0 1.5rem}th,td{text-align:left;padding:.5rem .6rem;border-bottom:1px solid #d0d8e0}th{width:40%;color:#4b5d6b}pre{white-space:pre-wrap;font-family:inherit;font-size:.95rem}.foot{margin-top:2rem;padding-top:1rem;border-top:1px solid #d0d8e0;font-size:.85rem;color:#4b5d6b}</style></head><body><h1>${escapeHtml(title)}</h1><p class="meta">${escapeHtml(cat)} · ${escapeHtml(price)}</p><table><tbody>${specsHtml}</tbody></table><h2>Beschreibung &amp; Technische Details</h2><pre>${escapeHtml(desc)}</pre><div class="foot">Maschinenhandel M. Ercetin · Klompenweg 8, DE-41363 Jüchen · Tel. +49 (0) 1520 9857925 · info@mh-me.de</div></body></html>`;
    }

    printBtn.addEventListener("click", () => {
      const start = Date.now();
      let opened = false;
      const onBeforePrint = () => { opened = true; };
      window.addEventListener("beforeprint", onBeforePrint, { once: true });

      try {
        window.print();
      } catch (_) {
        opened = false;
      }

      setTimeout(() => {
        window.removeEventListener("beforeprint", onBeforePrint);
        const elapsed = Date.now() - start;
        if (!opened && elapsed < 200 && hint) {
          const title = (document.querySelector("[data-detail-title]")?.textContent || "datenblatt")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
          const blob = new Blob([buildDatasheetHtml()], { type: "text/html;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          hint.hidden = false;
          hint.className = "form-status is-success";
          hint.innerHTML = `In diesem eingebetteten Vorschau-Browser ist der System-Druckdialog deaktiviert (in Safari/Chrome öffnet sich hier direkt der PDF-Druckdialog). <a href="${url}" download="${escapeHtml(title)}-datenblatt.html" style="font-weight:700; color:inherit;">Datenblatt stattdessen herunterladen</a>`;
        }
      }, 250);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initMobileNav();
    initLanguageMenu();
    initHeroSlideshow();
    initMachinesPage();
    initMachineDetailPage();
    initForms();
    initMapConsent();
    initPrintSheet();
  });
})();

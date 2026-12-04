const revealEls = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);

revealEls.forEach((el, index) => {
  el.style.transitionDelay = `${Math.min(index * 70, 350)}ms`;
  observer.observe(el);
});

const isNestedCoursePage = /\/pages\/courses\/[^/]+\.html?$/.test(window.location.pathname);
const isPagesPath = /\/pages\/[^/]+\.html?$/.test(window.location.pathname);
const basePrefix = isNestedCoursePage ? "../../" : isPagesPath ? "../" : "";

function resolveFromRoot(relativePath) {
  return `${basePrefix}${relativePath}`;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function setupMobileNav() {
  const toggle = document.getElementById("menuToggle");
  const nav = document.getElementById("siteNav");
  if (!toggle || !nav) {
    return;
  }

  const closeMenu = () => {
    toggle.classList.remove("is-open");
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    if (!nav.contains(target) && !toggle.contains(target)) {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 800) {
      closeMenu();
    }
  });
}

function setupTimelineInteractions() {
  const steps = Array.from(document.querySelectorAll(".timeline-step"));
  const panels = Array.from(document.querySelectorAll(".timeline-panel"));
  if (steps.length === 0 || panels.length === 0) {
    return;
  }

  const activateStep = (targetStep) => {
    const panelId = targetStep.dataset.panel;
    if (!panelId) {
      return;
    }

    steps.forEach((step) => {
      const isActive = step === targetStep;
      step.classList.toggle("is-active", isActive);
      step.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    panels.forEach((panel) => {
      const isActive = panel.id === panelId;
      panel.classList.toggle("is-active", isActive);
      panel.hidden = !isActive;
    });
  };

  steps.forEach((step, index) => {
    step.addEventListener("click", () => activateStep(step));
    step.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {
        return;
      }
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (index + direction + steps.length) % steps.length;
      const nextStep = steps[nextIndex];
      nextStep.focus();
      activateStep(nextStep);
    });
  });
}

function setupPublicationFilters() {
  const filterWrap = document.getElementById("pubFilter");
  const table = document.getElementById("allPublicationsTable");
  if (!filterWrap || !table) {
    return;
  }

  const rows = Array.from(table.querySelectorAll("tbody tr[data-publication-type]"));
  if (rows.length === 0) {
    return;
  }

  const applyFilter = (filter) => {
    let visibleIndex = 1;
    rows.forEach((row) => {
      const isVisible = filter === "all" || row.dataset.publicationType === filter;
      row.hidden = !isVisible;
      if (isVisible) {
        const indexCell = row.querySelector("td");
        if (indexCell) {
          indexCell.textContent = `[${visibleIndex}]`;
        }
        visibleIndex += 1;
      }
    });
  };

  applyFilter("all");

  filterWrap.querySelectorAll("button[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter || "all";
      filterWrap.querySelectorAll("button").forEach((btn) => btn.classList.remove("is-active"));
      button.classList.add("is-active");
      applyFilter(filter);
    });
  });
}

function extractTextFromHtml(htmlText) {
  const holder = document.createElement("div");
  holder.innerHTML = htmlText;
  return (holder.textContent || "").trim();
}

function extractLinkedinFromHtml(htmlText) {
  const holder = document.createElement("div");
  holder.innerHTML = htmlText;
  const anchor = holder.querySelector("a[href]");
  if (!anchor) {
    return "";
  }
  const href = anchor.getAttribute("href") || "";
  return href.includes("linkedin.com") ? href : "";
}

function initialsFromName(name) {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderMembersCards(members) {
  const membersGrid = document.getElementById("membersGrid");
  if (!membersGrid) {
    return;
  }

  let html = "";
  members.forEach((item) => {
    const displayName = extractTextFromHtml(item.memberHtml);
    const linkedinUrl = extractLinkedinFromHtml(item.memberHtml);
    const initials = initialsFromName(displayName);
    const resolvedPhotoPath = item.photoPath ? resolveFromRoot(item.photoPath) : "";
    const memberPhoto = item.photoPath
      ? `<img class="member-photo" src="${escapeHtml(resolvedPhotoPath)}" alt="${escapeHtml(displayName)}" loading="lazy" />`
      : `<div class="member-photo-placeholder">${escapeHtml(initials)}</div>`;
    const linkedinBadge = linkedinUrl
      ? `<a class="member-linkedin" href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noreferrer" aria-label="LinkedIn profile of ${escapeHtml(displayName)}">
           <img src="${escapeHtml(resolveFromRoot("assets/images/linkedin-logo.png"))}" alt="LinkedIn" />
         </a>`
      : "";

    html +=
      `<article class="member-card card">
        <div class="member-photo-wrap">${memberPhoto}</div>
        <div class="member-content">
          <div class="member-name">
            <span>${escapeHtml(displayName)}</span>
            ${linkedinBadge}
          </div>
          <div class="member-degree">${escapeHtml(item.degree)}</div>
          <div class="member-area">${escapeHtml(item.researchArea)}</div>
        </div>
      </article>`;
  });
  membersGrid.innerHTML = html;
}

async function loadMembersTable() {
  try {
    const rows = await fetch(resolveFromRoot("data/current-members.json")).then((response) => response.json());
    const normalized = rows.map((item) => ({
      memberHtml: String(item.Members ?? "").trim(),
      degree: String(item.Degree ?? "").trim(),
      researchArea: String(item["Research Area"] ?? "").trim(),
      photoPath: item.Photo ? String(item.Photo).trim() : "",
    }));
    renderMembersCards(normalized);
  } catch (error) {
    const membersGrid = document.getElementById("membersGrid");
    if (membersGrid) {
      membersGrid.innerHTML = "<p>Could not load current members data.</p>";
    }
  }
}

setupPublicationFilters();
loadMembersTable();
setupMobileNav();
setupTimelineInteractions();

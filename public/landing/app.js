const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const SERVERPOCALYPSE = 84;
const exhibitButtons = $$("[data-exhibit]");
const featured = new Map(exhibitButtons.map(({ dataset }) => [Number(dataset.exhibit), dataset]));
const order = [...featured.keys()];
const state = {
  selected: order[0],
  view: "artwork",
  theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  filter: "all",
  year: "all",
  collectionView: "grid",
  preview: null,
  visible: 6,
  paused: matchMedia("(prefers-reduced-motion: reduce)").matches,
};
const dialog = $("#project-dialog");
const projects = JSON.parse($("#collection-data").textContent);
state.preview = projects[0]?.number ?? null;
let scene;
let scenePromise;
let modeRequest = 0;
let dialogOpener;
let collectionStatus = "ready";
document.addEventListener("site:theme-change", (event) => {
  state.theme = event.detail;
  scene?.setTheme(state.theme);
});

function selectExhibit(number) {
  const copy = featured.get(number);
  if (!copy) return;
  state.selected = number;
  const index = order.indexOf(number);
  $$("[data-object]").forEach((button) => {
    const id = Number(button.dataset.object);
    const offset = (order.indexOf(id) - index + order.length) % order.length;
    const before = offset === order.length - 1;
    button.classList.toggle("is-active", offset === 0);
    button.classList.toggle("is-after", offset === 1);
    button.classList.toggle("is-before", before);
    button.setAttribute("aria-hidden", String(offset > 1 && !before));
    button.tabIndex = offset === 0 ? 0 : -1;
    button.setAttribute(
      "aria-label",
      `${offset === 0 ? "Open" : "Select"} ${featured.get(id).title}`,
    );
  });
  exhibitButtons.forEach((button) =>
    button.setAttribute(
      "aria-pressed",
      String(Number(button.dataset.exhibit) === number),
    ),
  );
  $("#stage-number").textContent = String(number).padStart(3, "0");
  $("#featured-event").textContent =
    `${String(number).padStart(3, "0")} / ${copy.event}`;
  $("#featured-title").textContent = copy.title;
  $("#featured-description").textContent = copy.description;
  $("#gallery-canvas").setAttribute(
    "aria-label",
    number === SERVERPOCALYPSE
      ? "Serverpocalypse battlefield. Scroll or use Page Up and Page Down to scout. Drag or use arrow keys to rotate."
      : `Interactive 3D concept object for ${copy.title}. Drag or use arrow keys to rotate.`,
  );
  updateGalleryHint();
  scene?.setProject(number);
}

function moveExhibit(delta) {
  selectExhibit(
    order[
      (order.indexOf(state.selected) + delta + order.length) % order.length
    ],
  );
}

function updateGalleryHint() {
  $("#gallery-hint").textContent = state.view === "artwork"
    ? "DRAG TO EXPLORE · SELECT TO OPEN"
    : state.selected === SERVERPOCALYPSE
      ? "SCROLL TO SCOUT · DRAG TO ROTATE"
      : "DRAG TO ROTATE · ARROW KEYS TO TURN";
}

function updateView(view) {
  state.view = view;
  document.documentElement.dataset.view = view;
  $("#artwork-stage").hidden = view !== "artwork";
  $("#three-stage").hidden = view !== "3d";
  $$("[data-view-mode]").forEach((button) =>
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.viewMode === view),
    ),
  );
  updateGalleryHint();
  scene?.setActive(view === "3d" && !dialog.open);
}

function fallback() {
  modeRequest += 1;
  const sceneHadFocus = $("#three-stage").contains(document.activeElement);
  updateView("artwork");
  scene?.dispose();
  scene = undefined;
  scenePromise = undefined;
  $("#mode-status").textContent =
    "3D is unavailable in this browser. The artwork and all project stories are still available.";
  if (sceneHadFocus) $("#artwork-mode").focus();
}

async function changeView(view) {
  const request = ++modeRequest;
  if (view === "artwork") {
    updateView(view);
    $("#mode-status").textContent = "";
    return;
  }
  if (scene) {
    updateView(view);
    return;
  }
  $("#mode-status").textContent = "Opening the 3D gallery…";
  $("#three-mode").setAttribute("aria-busy", "true");
  try {
    if (!scenePromise) {
      scenePromise = Promise.all([
        import("./scene.js"),
        import("./models.js"),
        import("./artifacts/serverpocalypse.js"),
        import("./artifacts/astranium.js"),
      ]).then(async ([{ createGalleryScene }, gallery, battlefield, garden]) => {
        await garden.prepareArtifact?.();
        return createGalleryScene({
          canvas: $("#gallery-canvas"),
          container: $("#three-stage"),
          onError: fallback,
          theme: state.theme,
          initialProject: state.selected,
          projectIds: new Set(order),
          artifactFactory: (THREE, number) => number === 85
            ? garden.createArtifact(THREE)
            : number === SERVERPOCALYPSE
            ? battlefield.createArtifact(THREE)
            : gallery.createArtifact(THREE, number),
        });
      });
    }
    const readyScene = await scenePromise;
    scene = readyScene;
    scene.setTheme(state.theme);
    scene.setProject(state.selected);
    scene.setPaused(state.paused);
    if (request !== modeRequest) return;
    updateView("3d");
    $("#mode-status").textContent = "";
  } catch {
    scenePromise = undefined;
    if (request === modeRequest) fallback();
  } finally {
    $("#three-mode").removeAttribute("aria-busy");
  }
}

$$("[data-view-mode]").forEach((button) =>
  button.addEventListener("click", () => changeView(button.dataset.viewMode)),
);
exhibitButtons.forEach((button) =>
  button.addEventListener("click", () =>
    selectExhibit(Number(button.dataset.exhibit)),
  ),
);
$("#previous-exhibit").addEventListener("click", () => moveExhibit(-1));
$("#next-exhibit").addEventListener("click", () => moveExhibit(1));
$("#reset-view").addEventListener("click", () => scene?.resetView());
function updatePauseLabel() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("#pause-motion").disabled = reduced;
  $("#pause-motion").textContent = reduced
    ? "Reduced motion on"
    : state.paused
      ? "Resume motion"
      : "Pause motion";
  $("#pause-motion").setAttribute("aria-pressed", String(state.paused));
}
$("#pause-motion").addEventListener("click", () => {
  state.paused = !state.paused;
  updatePauseLabel();
  scene?.setPaused(state.paused);
});
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (event) => {
    state.paused = event.matches;
    updatePauseLabel();
    scene?.setPaused(state.paused);
  },
);

// Artwork gestures change the exhibit. 3D gestures are owned by the renderer.
const stage = $("#artwork-stage");
let pointer;
let suppressClickUntil = 0;
stage.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  pointer = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    captured: false,
  };
});
stage.addEventListener("pointermove", (event) => {
  if (!pointer || event.pointerId !== pointer.id) return;
  if (event.pointerType === "mouse" && !event.buttons) {
    pointer = undefined;
    stage.classList.remove("is-dragging");
    return;
  }
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
    pointer.captured = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  }
});
stage.addEventListener("pointerup", (event) => {
  if (!pointer || event.pointerId !== pointer.id) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (pointer.captured) suppressClickUntil = Date.now() + 400;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy))
    moveExhibit(dx < 0 ? 1 : -1);
  pointer = undefined;
  stage.classList.remove("is-dragging");
  if (stage.hasPointerCapture(event.pointerId))
    stage.releasePointerCapture(event.pointerId);
});
for (const name of ["pointercancel", "lostpointercapture"])
  stage.addEventListener(name, () => {
    pointer = undefined;
    stage.classList.remove("is-dragging");
  });
stage.addEventListener("pointerleave", () => {
  if (pointer && !pointer.captured) pointer = undefined;
});
stage.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  moveExhibit(event.key === "ArrowRight" ? 1 : -1);
  stage.querySelector(".is-active").focus({ preventScroll: true });
});
$$("[data-object]").forEach((button) =>
  button.addEventListener("click", () => {
    if (Date.now() < suppressClickUntil) return;
    const number = Number(button.dataset.object);
    if (number === state.selected) openProject(number);
    else selectExhibit(number);
  }),
);
$("#open-story").addEventListener("click", () => openProject(state.selected));

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function openProject(number) {
  const project = projects.find((item) => item.number === Number(number));
  if (!project) {
    $("#mode-status").textContent =
      "Project records are still loading or unavailable. Please try again shortly.";
    return;
  }
  $("#dialog-number").textContent =
    `ATTEMPT ${String(project.number).padStart(3, "0")} / ${project.dateLabel}`;
  $("#dialog-title").textContent = project.title;
  $("#dialog-event").textContent = [project.event, project.country].filter(Boolean).join(" · ");
  $("#dialog-solution").textContent =
    project.solution || "A project from the collection.";
  $("#dialog-tags").replaceChildren(
    ...[...new Set([...(project.categories || []), ...(project.tags || [])])].map((category) => {
      const tag = document.createElement("span");
      tag.textContent = category;
      return tag;
    }),
  );
  const facts = [
    ["Duration", project.duration && project.durationUnit ? `${project.duration} ${project.durationUnit}` : ""],
    ["Location", [project.location, project.country].filter(Boolean).join(", ")],
    ["Team", (project.members || []).join(" · ")],
    ["Organizer", (project.organizers || []).join(" · ")],
    ["Client", project.client],
  ].filter(([, value]) => value);
  $("#dialog-facts").replaceChildren(...facts.map(([label, value]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  }));
  $("#dialog-facts").hidden = facts.length === 0;
  const resources = [
    ["Source code", project.githubUrl],
    ["Event page", project.eventUrl],
    ...Object.entries(project.socialLinks || {}).flatMap(([platform, urls]) =>
      urls.map((url, index) => [`${platform[0].toUpperCase()}${platform.slice(1)} post${urls.length > 1 ? ` ${index + 1}` : ""}`, url])),
  ].filter(([, url]) => safeUrl(url));
  $("#dialog-resources").replaceChildren(...resources.map(([label, url]) => {
    const link = document.createElement("a");
    link.href = safeUrl(url);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${label} ↗`;
    return link;
  }));
  $("#dialog-resources").hidden = resources.length === 0;
  $("#dialog-award").textContent = project.award
    ? `Recognition: ${project.award}`
    : "";
  $("#dialog-award").hidden = !project.award;
  $("#dialog-link").href = `/hackathons/${project.number}/?from=landing`;
  $("#dialog-link").textContent = "View hackathon details ↗";
  dialogOpener = document.activeElement;
  dialog.showModal();
  scene?.setActive(false);
}

function matchingProjects() {
  const term = $("#search").value.toLowerCase().trim();
  const year = state.year;
  return projects.filter((project) =>
    (state.filter !== "awarded" || project.award) &&
    (year === "all" || (project.startDate || "").slice(0, 4) === year) &&
    [project.title, project.event, project.startDate, project.solution,
      ...(project.tags || []), ...(project.categories || [])]
      .join(" ").toLowerCase().includes(term),
  );
}

function previewAttempt(number) {
  const project = projects.find((item) => item.number === number);
  if (!project) return;
  state.preview = number;
  $("#preview-number").textContent = String(number).padStart(3, "0");
  $("#preview-date").textContent = `${project.dateLabel} / ${project.country}`;
  $("#preview-title").textContent = project.title;
  $("#preview-description").textContent = project.solution || "A project from the collection.";
  $("#preview-award").textContent = project.award || "";
  $("#preview-award").hidden = !project.award;
  $("#preview-open").href = `/hackathons/${project.number}/?from=landing`;
  $("#preview-state").textContent = number === Math.max(...projects.map(p => p.number))
    ? "CURRENT" : project.award ? "◇ AWARDED" : "COMPLETED";
  $$(".attempt-tile[data-number]").forEach((tile) => {
    tile.setAttribute("aria-pressed", String(Number(tile.dataset.number) === number));
  });
}

function renderAttemptGrid(selected) {
  const matching = new Set(selected.map((project) => project.number));
  const byNumber = new Map(projects.map((project) => [project.number, project]));
  const latest = Math.max(0, ...byNumber.keys());
  const fragment = document.createDocumentFragment();
  for (let number = 1; number <= Math.max(100, latest); number++) {
    const project = byNumber.get(number);
    const available = project && matching.has(number);
    const tile = document.createElement(available ? "button" : "span");
    tile.className = "attempt-tile";
    tile.textContent = String(number).padStart(2, "0");
    if (!project) {
      tile.classList.add("is-ahead");
      tile.setAttribute("aria-label", `Attempt ${number}: still ahead`);
    } else {
      tile.classList.toggle("is-awarded", Boolean(project.award));
      tile.classList.toggle("is-current", number === latest);
      if (!available) {
        tile.classList.add("is-filtered");
        tile.setAttribute("aria-hidden", "true");
      } else {
        tile.type = "button";
        tile.dataset.number = number;
        tile.setAttribute("aria-label", `Attempt ${number}: ${project.title}${project.award ? ", awarded" : ""}${number === latest ? ", current" : ""}`);
        tile.addEventListener("pointerenter", (event) => {
          if (event.pointerType === "mouse") previewAttempt(number);
        });
        tile.addEventListener("focus", () => previewAttempt(number));
        tile.addEventListener("click", () => {
          previewAttempt(number);
          openProject(number);
        });
      }
    }
    fragment.append(tile);
  }
  $("#attempt-grid").replaceChildren(fragment);
  $(".attempt-preview").hidden = selected.length === 0;
  if (selected.length) previewAttempt(matching.has(state.preview) ? state.preview : selected[0].number);
}

$("#preview-open").addEventListener("click", (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openProject(state.preview);
});

$("#attempt-grid").addEventListener("keydown", (event) => {
  const tile = event.target.closest("button[data-number]");
  if (!tile) return;
  const buttons = $$("#attempt-grid button");
  const index = buttons.indexOf(tile);
  const columns = getComputedStyle($("#attempt-grid")).gridTemplateColumns.split(" ").length;
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
  if (step === undefined && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();
  let target;
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    let number = Number(tile.dataset.number) + step;
    while (number >= 1 && number <= 100) {
      target = buttons.find((button) => Number(button.dataset.number) === number);
      if (target) break;
      number += step;
    }
  } else {
    target = buttons[event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : Math.max(0, Math.min(buttons.length - 1, index + step))];
  }
  target?.focus({ preventScroll: true });
});
$$("[data-collection-view]").forEach((button) => button.addEventListener("click", () => {
  state.collectionView = button.dataset.collectionView;
  $$("[data-collection-view]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  renderCollection();
}));

function renderCollection() {
  if (collectionStatus !== "ready") {
    $("#result-status").textContent =
      collectionStatus === "failed"
        ? "The archive could not load. Refresh to try again, or visit the main website."
        : "Opening the collection…";
    $("#load-more").hidden = true;
    return;
  }
  const selected = matchingProjects();
  $("#surprise").disabled = selected.length === 0;
  const gridView = state.collectionView === "grid";
  $("#grid-collection").hidden = !gridView;
  const list = $("#project-list");
  list.hidden = gridView;
  if (gridView) {
    renderAttemptGrid(selected);
    $("#result-status").textContent = selected.length
      ? `${selected.length} of ${projects.length} recorded attempts · ${Math.max(0, 100 - projects.length)} still to come`
      : "No attempts found. Try another year, filter, or search.";
    $("#load-more").hidden = true;
    return;
  }
  list.replaceChildren();
  for (const project of selected.slice(0, state.visible)) {
    const row = document.createElement("a");
    row.href = `/hackathons/${project.number}/?from=landing`;
    row.className = "project-row";
    row.setAttribute(
      "aria-label",
      `Explore attempt ${project.number}: ${project.title}`,
    );
    const number = document.createElement("span");
    number.className = "number";
    number.textContent = String(project.number).padStart(3, "0");
    const info = document.createElement("span");
    const title = document.createElement("h3");
    title.textContent = project.title;
    const event = document.createElement("p");
    event.textContent = project.event;
    info.append(title, event);
    const meta = document.createElement("span");
    meta.className = "project-meta";
    meta.textContent = project.dateLabel;
    if (project.award) {
      const badge = document.createElement("span");
      badge.className = "award-label";
      badge.textContent = "↗ Awarded";
      meta.append(badge);
    }
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    row.append(number, info, meta, arrow);
    row.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openProject(project.number);
    });
    list.append(row);
  }
  $("#result-status").textContent = selected.length
    ? `${Math.min(state.visible, selected.length)} of ${selected.length} attempts on display`
    : "No attempts found. Try a different search.";
  $("#load-more").hidden = state.visible >= selected.length;
}
$$("[data-filter]").forEach((button) =>
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    state.visible = 6;
    $$("[data-filter]").forEach((item) =>
      item.setAttribute("aria-pressed", String(item === button)),
    );
    renderCollection();
  }),
);
$("#search").addEventListener("input", () => {
  state.visible = 6;
  renderCollection();
});
$("#load-more").addEventListener("click", () => {
  const previousCount = $("#project-list").children.length;
  state.visible += 12;
  renderCollection();
  $("#project-list").children[previousCount]?.focus({ preventScroll: true });
});
$("#surprise").addEventListener("click", () => {
  const matching = matchingProjects();
  if (matching.length) {
    const project = matching[Math.floor(Math.random() * matching.length)];
    previewAttempt(project.number);
    openProject(project.number);
  }
});
$("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  scene?.setActive(state.view === "3d");
  dialogOpener?.focus({ preventScroll: true });
});
dialog.addEventListener("click", (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  )
    dialog.close();
});

selectExhibit(state.selected);
updatePauseLabel();
const yearChoices = ["all", ...new Set(projects.map(project => (project.startDate || "").slice(0, 4)).filter(Boolean).sort().reverse())];
yearChoices.forEach(year => {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.yearFilter = year;
  button.setAttribute("aria-pressed", String(year === "all"));
  const count = year === "all" ? projects.length : projects.filter(project => project.startDate?.startsWith(year)).length;
  button.append(document.createTextNode(year === "all" ? "All years" : year));
  const badge = document.createElement("span");
  badge.textContent = count;
  button.append(badge);
  button.addEventListener("click", () => {
    state.year = year;
    $$("[data-year-filter]").forEach(item => item.setAttribute("aria-pressed", String(item.dataset.yearFilter === year)));
    state.visible = 6;
    renderCollection();
  });
  $("#collection-years").append(button);
});
renderCollection();

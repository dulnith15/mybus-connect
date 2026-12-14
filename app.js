export function parseRecords(source) {
  const headings = [...source.matchAll(/🔵\s*(LBG-\d{3})/gu)];
  return headings.map((heading, index) => {
    const start = heading.index;
    const end = headings[index + 1]?.index ?? source.length;
    const text = source.slice(start, end).trim();
    const titleMatch = text.match(/^🔵\s*LBG-\d{3}(?:\s+–\s+(.+?))?(?=\s+මාර්ගය:|\s+මාර්ග:|\s+සේවා ආයතනය:|$)/u);
    const operatorMatch = text.match(/සේවා ආයතනය:\s*(.+?)(?=\s+(?:මාර්ගය|මාර්ග|දුරකථන අංකය|සේවා වර්ගය):|$)/u);
    const routeMatch = text.match(/මාර්ග(?:ය)?:\s*(.+?)(?=\s+(?:සේවා වර්ගය|සීමිත නැවතුම්|ධාවනය|දුර|ගමන් කාලය|දුරකථන අංකය|ගමන් මාර්ගය|කාලසටහන|කාලසටහන්|සම්පූර්ණ|උපරිම|අන්වර්ථ නාමය|ගාස්තුව|ගාස්තුව\/Contact):|$)/u);
    const times = text.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM)\b/giu) ?? [];
    return {
      id: heading[1],
      operator: (titleMatch?.[1] || operatorMatch?.[1] || "සේවා ආයතනය සඳහන් නැත").trim(),
      route: (routeMatch?.[1] || "මාර්ග විස්තර සඳහන් නැත").trim(),
      text,
      timeCount: times.length,
      searchable: text.toLocaleLowerCase()
    };
  });
}

export function filterRecords(records, { from = "", to = "", keyword = "" } = {}) {
  const origin = from.trim().toLocaleLowerCase();
  const destination = to.trim().toLocaleLowerCase();
  const query = keyword.trim().toLocaleLowerCase();
  return records.filter(record =>
    (!origin || record.searchable.includes(origin)) &&
    (!destination || record.searchable.includes(destination)) &&
    (!query || record.searchable.includes(query))
  );
}

function formatRecordText(text) {
  return text
    .replace(/\s*⸻\s*/gu, "\n\n────────────\n\n")
    .replace(/\s+•\s*/gu, "\n  • ")
    .replace(/[ \t]{2,}/gu, "\n")
    .trim();
}

function makeRouteCard(record) {
  const button = document.createElement("button");
  button.className = "route-card";
  button.type = "button";
  button.setAttribute("aria-label", `${record.id}: ${record.route}. විස්තර බලන්න`);

  const top = document.createElement("div");
  top.className = "route-card-top";
  const id = document.createElement("span");
  id.className = "route-id";
  id.textContent = record.id;
  const schedule = document.createElement("span");
  schedule.className = `schedule-chip${record.timeCount ? "" : " missing"}`;
  schedule.textContent = record.timeCount ? `වේලා ${record.timeCount}ක් සඳහන්` : "කාලසටහන සඳහන් නැත";
  top.append(id, schedule);

  const route = document.createElement("h3");
  route.textContent = record.route;
  const operator = document.createElement("p");
  operator.className = "route-operator";
  operator.textContent = record.operator;

  const bottom = document.createElement("div");
  bottom.className = "route-card-bottom";
  const meta = document.createElement("span");
  meta.className = "route-meta";
  meta.textContent = "මූලාශ්‍ර දත්ත · තහවුරු නොකළ";
  const detail = document.createElement("span");
  detail.className = "detail-link";
  detail.textContent = "විස්තර බලන්න →";
  bottom.append(meta, detail);

  button.append(top, route, operator, bottom);
  button.addEventListener("click", () => showDetails(record));
  return button;
}

function showDetails(record) {
  const dialog = document.querySelector("#route-dialog");
  const content = document.querySelector("#dialog-content");
  const body = document.createElement("div");
  body.className = "dialog-body";

  const id = document.createElement("span");
  id.className = "route-id";
  id.textContent = record.id;
  const route = document.createElement("h2");
  route.textContent = record.route;
  const operator = document.createElement("p");
  operator.className = "route-operator";
  operator.textContent = record.operator;
  const warning = document.createElement("p");
  warning.className = "dialog-warning";
  warning.textContent = "මෙම විස්තර ලබාදුන් ලේඛනයෙන් උපුටා ඇත. වේලාවන් සහ මාර්ග නිල වශයෙන් තහවුරු කර නොමැත.";
  const text = document.createElement("pre");
  text.className = "record-text";
  text.textContent = formatRecordText(record.text);

  body.append(id, route, operator, warning, text);
  content.replaceChildren(body);
  dialog.showModal();
}

async function startApp() {
  const list = document.querySelector("#route-list");
  const count = document.querySelector("#results-count");
  const empty = document.querySelector("#empty-state");
  const fromInput = document.querySelector("#from-input");
  const toInput = document.querySelector("#to-input");
  const keywordInput = document.querySelector("#keyword-input");
  const sortSelect = document.querySelector("#sort-select");
  const coverageNote = document.querySelector("#coverage-note");

  try {
    const response = await fetch("./data/timetables.txt");
    if (!response.ok) throw new Error(`Timetable data request failed: ${response.status}`);
    const source = await response.text();
    const records = parseRecords(source);
    if (!records.length) throw new Error("No timetable records were found in the supplied text.");

    const render = () => {
      const matches = filterRecords(records, {
        from: fromInput.value,
        to: toInput.value,
        keyword: keywordInput.value
      });
      matches.sort((a, b) => sortSelect.value === "id"
        ? a.id.localeCompare(b.id)
        : a.route.localeCompare(b.route, "si"));
      list.replaceChildren(...matches.map(makeRouteCard));
      count.textContent = `(${matches.length})`;
      empty.hidden = matches.length > 0;
    };

    const lastId = records.reduce((latest, record) => Math.max(latest, Number(record.id.slice(4))), 0);
    coverageNote.hidden = false;
    coverageNote.textContent = `දත්ත ආවරණය: වාර්තා ${records.length}ක් (${records[0].id}–LBG-${lastId}). මුල් ලේඛනයේ 221–272 ලෙස සඳහන් වුවද, ලබාදුන් කොටස 267 න් අවසන් වේ; අතුරුදන් වාර්තා තිබිය හැක.`;
    [fromInput, toInput, keywordInput, sortSelect].forEach(input => input.addEventListener("input", render));
    sortSelect.addEventListener("change", render);
    render();
  } catch (error) {
    console.error("Could not load bus timetable data:", error);
    count.textContent = "(දෝෂයක්)";
    empty.hidden = false;
    empty.querySelector("h3").textContent = "දත්ත පූරණය කළ නොහැකි විය";
    empty.querySelector("p").textContent = "පිටුව නැවත පූරණය කරන්න. ගැටලුව පවතී නම් පසුව නැවත උත්සාහ කරන්න.";
  }

  document.querySelector("#clear-button").addEventListener("click", () => {
    fromInput.value = "";
    toInput.value = "";
    keywordInput.value = "";
    sortSelect.value = "route";
    fromInput.dispatchEvent(new Event("input"));
  });

  const dialog = document.querySelector("#route-dialog");
  document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch(error => {
      console.error("Offline support could not be enabled:", error);
    });
  }

  let installPrompt;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    const button = document.querySelector("#install-button");
    button.hidden = false;
    button.addEventListener("click", async () => {
      if (!installPrompt) return;
      await installPrompt.prompt();
      installPrompt = undefined;
      button.hidden = true;
    }, { once: true });
  });
}

if (typeof document !== "undefined") startApp();

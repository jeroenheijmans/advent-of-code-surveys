const baseUrl = ".";
const currentYear = "2026";
const years = [
  { nr: "2018", bgColor: "rgba(214, 58, 82, 0.2)", borderColor: "rgb(214, 58, 82, 0.75)", borderColorDimmed: "rgb(214, 58, 82, 0.25)", pointStyle: 'line' },
  { nr: "2019", bgColor: "rgba(224, 122, 42, 0.2)", borderColor: "rgb(224, 122, 42, 0.75)", borderColorDimmed: "rgb(224, 122, 42, 0.25)", pointStyle: 'crossRot' },
  { nr: "2020", bgColor: "rgba(212, 184, 38, 0.2)", borderColor: "rgb(212, 184, 38, 0.75)", borderColorDimmed: "rgb(212, 184, 38, 0.25)", pointStyle: 'dash' },
  { nr: "2021", bgColor: "rgba(122, 194, 48, 0.2)", borderColor: "rgb(122, 194, 48, 0.75)", borderColorDimmed: "rgb(122, 194, 48, 0.25)", pointStyle: 'star' },
  { nr: "2022", bgColor: "rgba(42, 178, 128, 0.2)", borderColor: "rgb(42, 178, 128, 0.75)", borderColorDimmed: "rgb(42, 178, 128, 0.25)", pointStyle: 'rect' },
  { nr: "2023", bgColor: "rgba(48, 168, 218, 0.2)", borderColor: "rgb(48, 168, 218, 0.75)", borderColorDimmed: "rgb(48, 168, 218, 0.25)", pointStyle: 'cross' },
  { nr: "2024", bgColor: "rgba(68, 98, 224, 0.2)", borderColor: "rgb(68, 98, 224, 0.75)", borderColorDimmed: "rgb(68, 98, 224, 0.25)", pointStyle: 'triangle' },
  { nr: "2025", bgColor: "rgba(148, 78, 214, 0.2)", borderColor: "rgb(148, 78, 214, 0.75)", borderColorDimmed: "rgb(148, 78, 214, 0.25)", pointStyle: 'rectRot' },
  { nr: "2026", bgColor: "rgba(218, 78, 164, 0.2)", borderColor: "rgb(218, 78, 164, 0.75)", borderColorDimmed: "rgb(218, 78, 164, 0.25)", pointStyle: 'circle' },
];

Chart.register(ChartDataLabels);

Chart.defaults.color = "#E0DEDE";
Chart.defaults.scale.grid.color = "rgba(255, 255, 255, 0.1)";
Chart.defaults.maintainAspectRatio = false; // Sizes come from the .chart-canvas wrapper's CSS, which follows viewport resizes
Chart.defaults.plugins.tooltip.callbacks.label = (context) => {
  let label = context.dataset.label || "";
  if (label) label += ": ";
  if (context.parsed.y !== null) label += context.formattedValue;
  if (context.dataset.data[context.dataIndex].isPercentage) label += "%";
  return label;
};
Chart.defaults.plugins.tooltip.callbacks.afterLabel = (context) => context.dataset.data[context.dataIndex].note ?? "";

// Helpers
const getById = (id) => document.getElementById(id);
const createElement = (tag, text = "") => { const el = document.createElement(tag); el.innerText = text; return el; }

function sluggify() {
  if (arguments.length === 0) throw new Error("Function requires at least one argument.");
  return [...arguments].map(a => `${a}`.toLowerCase().replace(/\s+/g, '-')).join('-');
}

function visibleYearDatasetCount(chart) {
  return chart.data.datasets.filter((ds, i) => !ds.isStackedPart && chart.isDatasetVisible(i)).length;
}

function datalabelsYFormatter(options = { withLabel: false, alwaysShow: false }) {
  return {
    datalabels: {
      anchor: (context) => visibleYearDatasetCount(context.chart) <= 1 ? "end" : "center",
      align: (context) => visibleYearDatasetCount(context.chart) <= 1 ? "end" : "center",
      display: (context) => options.alwaysShow || visibleYearDatasetCount(context.chart) <= 3,
      color: "rgba(255, 255, 255, 0.8)",
      textAlign: "center",
      rotation: (context) => {
        if (options.alwaysShow) return 0;
        const visibleDataSets = visibleYearDatasetCount(context.chart)
        return visibleDataSets <= 1 ? 0 : visibleDataSets <= 3 ? -90 : 0
      },
      formatter: (value, ctx) => {
        if (value.hasStackedPart) return ""; // The top part of the stack shows the total
        const y = value.total ?? value.y;
        return y
          ? (value.isPercentage ? y.toFixed(1) + "%" : y)
            + (options.withLabel ? `\n(${ctx.dataset.label})` : "")
          : "";
      },
    }
  };
}

function chartTitle(text, subtitle) {
  return {
    title: {
      display: true,
      font: { size: 24, weight: "normal", },
      text,
    },
    subtitle: {
      display: !!subtitle,
      text: subtitle,
    },
  };
}

function tickLabelWithParenthesesOnNewLine(value) {
  return this.getLabelForValue(value).split(/ (?=\([^()]*\)$)/);
}

function scaleWithText(text) {
  return {
    title: {
      display: true,
      font: { size: 14, },
      text,
    }
  };
}

// Diagonal stripes in `stripeColor` on top of `fillColor`, as a (canvas) pattern fill
function hatchPattern(fillColor, stripeColor) {
  const size = 8;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = stripeColor;
  ctx.globalAlpha = 0.2; // Halves the stripe color's own alpha, to keep the stripes subtle
  ctx.lineWidth = 3;
  ctx.beginPath();
  // Three segments so the diagonal tiles seamlessly:
  ctx.moveTo(-2, size + 2); ctx.lineTo(size + 2, -2);
  ctx.moveTo(-2, 2); ctx.lineTo(2, -2);
  ctx.moveTo(size - 2, size + 2); ctx.lineTo(size + 2, size - 2);
  ctx.stroke();
  return ctx.createPattern(canvas, "repeat");
}

function heatmapColor(t) {
  const hue = 215 - t * 115;
  const opacity = 0.2 + 0.8 * Math.pow(t, 0.8);
  return `hsla(${hue.toFixed(0)}, 70%, 38%, ${opacity.toFixed(2)})`;
}

function wireUpHeatmapHover(table) {
  const clear = () => table.querySelectorAll(".hover-col").forEach(cell => cell.classList.remove("hover-col"));
  table.addEventListener("mouseover", (event) => {
    const cell = event.target.closest("td, th");
    clear();
    if (!cell || cell.cellIndex === 0) return;
    [...table.rows].forEach(row => row.cells[cell.cellIndex]?.classList.add("hover-col"));
  });
  table.addEventListener("mouseleave", clear);
}

function yearDatasetDefaults(year) {
  return {
    label: year.nr,
    backgroundColor: year.bgColor,
    borderColor: year.borderColor,
    borderWidth: 1,
    hidden: year.nr !== currentYear,
    radius: 4,
    pointStyle: year.pointStyle,
  };
}

function singleAnswerReducer(key) {
  return (result, current) => {
    let item = result.find(i => i.x === current[key]);
    if (!item) {
      item = { x: current[key], y: 0 };
      result.push(item);
    }
    item.y++;
    return result;
  };
}

function multiAnswerReducer(key) {
  return (result, current) => {
    current[key].forEach(value => {
      let item = result.find(i => i.x === value);
      if (!item) {
        item = { x: value, y: 0 };
        result.push(item);
      }
      item.y++;
    });
    return result;
  };
}

function percentageMapperFor(year) {
  return point => {
    point.absolute = point.y;
    point.isPercentage = true;
    point.y = point.y / year.responses.length * 100;
    return point;
  };
}

function ySorterWithFixedEndItems(endItems = []) {
  return (a, b) => {
    if (a.x === b.x) return 0;
    if (endItems.includes(a.x)) return 1;
    if (endItems.includes(b.x)) return -1;
    const delta = b.y - a.y;
    return delta !== 0 ? delta : a.x.localeCompare(b.x);
  };
}

function ySorter() {
  return ySorterWithFixedEndItems([]);
}

function xSorter() {
  return (a, b) => a.x.localeCompare(b.x);
}

function xSorterNumeric() {
  return (a, b) => parseInt(a.x) - parseInt(b.x);
}

const topBarsPlugin = {
  id: "topBars",
  defaults: { yThreshold: 0, maxBars: 13, minBars: 0 },
  beforeUpdate(chart, _args, { yThreshold, maxBars, minBars }) {
    const value = point => point?.total ?? point?.y ?? 0;
    const yearDatasets = chart.data.datasets.filter(ds => ds.sourceData);
    const visible = yearDatasets.filter(ds => chart.isDatasetVisible(chart.data.datasets.indexOf(ds)));
    const considered = visible.length ? visible : yearDatasets;

    const scores = new Map();
    considered.forEach(ds => ds.sourceData.forEach(point =>
      scores.set(point.x, Math.max(scores.get(point.x) ?? 0, value(point)))
    ));

    const shown = [...scores]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .filter(([_x, score], index) => score > yThreshold || index < minBars)
      .slice(0, maxBars)
      .map(([x]) => x);

    const newest = considered.at(-1).sourceData;
    const newestValue = x => value(newest.find(point => point.x === x));
    const labels = shown.toSorted((a, b) => newestValue(b) - newestValue(a) || scores.get(b) - scores.get(a) || a.localeCompare(b));

    yearDatasets.forEach(ds => {
      ds.data = ds.sourceData.filter(point => shown.includes(point.x));
      const rest = ds.sourceData.filter(point => !shown.includes(point.x));
      if (rest.length > 0) {
        const restCount = ds.responseAnswers.filter(answers => answers.some(answer => !shown.includes(answer))).length;
        ds.data.push({
          x: "Other...",
          y: restCount / ds.responseAnswers.length * 100,
          absolute: restCount,
          isPercentage: true,
          note: "Respondents with any answer not shown as its own bar",
        });
      }
    });

    const hasOther = considered.some(ds => ds.data.some(point => point.x === "Other..."));
    chart.data.labels = hasOther ? [...labels, "Other..."] : labels;
  },
};

// It's nice to have nearly no dependencies, but wow building some html
// without a framework or templating library is cumbersome. Anyways, it
// keeps things simple for now, so...
function wireUpDataTableFor(chartData, title, subject, filterFn = () => true) {
  // Cheap clone setup, because we want our own private copy of this data:
  chartData = JSON.parse(JSON.stringify(chartData));

  const container = getById(`${subject}Dump`);
  const button = container.appendChild(createElement("button", "Toggle data table..."));
  let tableGenerated = false;
  let scrollWrapper = null;
  
  function generateTable() {
    scrollWrapper = container.appendChild(createElement("div"));
    scrollWrapper.classList.add("datatable-scroll-wrapper");
    scrollWrapper.style.display = "none";

    scrollWrapper.style.maxWidth = (container.offsetWidth - 4) + "px";

    const table = scrollWrapper.appendChild(createElement("table"));

    table.classList.add("datatable");
  
    chartData.datasets.forEach(ds => ds.data.sort(ySorter()));
  
    let thead = table.appendChild(createElement("thead"));
    let tbody = table.appendChild(createElement("tbody"));
    let tr = thead.appendChild(createElement("tr"));
    let th = tr.appendChild(createElement("th", title));
  
    years.filter(filterFn).forEach(year => {
      let thYear = tr.appendChild(createElement("th", year.nr + (year.nr === currentYear ? " ⬇" : "")));
      const responseCount = chartData.datasets.find(ds => ds.label === year.nr)?.responseCount;
      if (responseCount) {
        let responseCountSpan = thYear.appendChild(createElement("p", `N=${responseCount}`))
        responseCountSpan.style.fontSize = "0.7rem";
        responseCountSpan.style.whiteSpace = "nowrap";
        responseCountSpan.style.opacity = 0.6;
        responseCountSpan.style.marginTop = 0;
      }
    });
    
    const rows = {};
  
    chartData.datasets.toSorted((a, b) => b.label.localeCompare(a.label)).forEach(ds => ds.data.forEach(i => {
      if (!rows.hasOwnProperty(i.x)) {
        let row = { tr: tbody.appendChild(createElement("tr")) };
        let rowTh = row.tr.appendChild(createElement("th", i.x));

        // No worry for injection we only set innerText. But as a workaround we
        // do want to sniff out entries with super long "words" (usually hrefs)
        // and let the browser then break it more agressively, so the table will
        // render nicely on small devices.
        if (i.x.match(/\S{16,}/)) rowTh.style.wordBreak = "break-all";

        years.filter(filterFn).forEach(year => {
          row[year.nr] = row.tr.appendChild(createElement("td")).appendChild(createElement("div"));
          row[year.nr].classList.add("rawdata")
        });
        rows[i.x] = row;
      }
      
      rows[i.x][ds.label].appendChild(createElement("span", i.absolute));
      rows[i.x][ds.label].appendChild(createElement("span", `${i.y.toFixed(1)}%`));
    }));

    tableGenerated = true;

    const bottomButton = scrollWrapper.appendChild(createElement("button", "Collapse data table..."));
    bottomButton.style.marginTop = "10px";
    bottomButton.addEventListener("click", () => {
      scrollWrapper.style.display = scrollWrapper.style.display === "none" ? "block" : "none";
    });
  }

  button.addEventListener("click", () => {
    if (!tableGenerated) {
      generateTable();
    }
    scrollWrapper.style.display = scrollWrapper.style.display === "none" ? "block" : "none";
  });
}

window.addEventListener("DOMContentLoaded", async () => {
  const alldata = [];

  try {
    // TODO: Parallelize fetches
    await Promise.all(years.map(async year => {
      const response = await fetch(`${baseUrl}/${year.nr}/results-sanitized.json`);
      if (response.status >= 400) {
        throw new Error(`Loading data for ${year.nr} returned with status ${response.status} (${response.statusText})`);
      }
      alldata.push({
        ...year,
        responses: await response.json(),
      })
    }));
  } catch (error) {
    getById("error").style.display = "block";
    getById("charts1").style.display = "none";
    getById("charts2").style.display = "none";
    return;
  }

  alldata.sort((a, b) => a.nr.localeCompare(b.nr));

  // Amend data
  alldata.forEach(year => 
    year.responses.forEach(r =>
      r.utcResponseDay = parseInt(r["Timestamp"].match(/\d\d\d\d-\d\d-(\d\d)T.+/)[1], 10)
    )
  );

  const charts = {};
  let data = null; // TODO: These variable is a good indication of some missing encapsulation :-)

  ////////////////////////////////////////////////////////////////////////////////
  // language
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseAnswers: year.responses.map(r => r.Languages), // For topBarsPlugin's "Other..."
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Languages"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Language", "language");
  data.datasets.forEach(ds => ds.sourceData = ds.data);

  charts["language"] = new Chart(getById("language").getContext("2d"), {
    type: "bar",
    data,
    plugins: [topBarsPlugin],
    options: {
      plugins: {
        topBars: { yThreshold: 2 },
        ...chartTitle("Primary Language(s)", "multi-select"),
        ...datalabelsYFormatter(),
      },
      scales: {
        x: { ticks: { autoSkip: false, } }
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // ide
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseAnswers: year.responses.map(r => r.IDEs), // For topBarsPlugin's "Other..."
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("IDEs"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "IDE", "ide");
  data.datasets.forEach(ds => ds.sourceData = ds.data);

  charts["ide"] = new Chart(getById("ide").getContext("2d"), {
    type: "bar",
    data,
    plugins: [topBarsPlugin],
    options: {
      plugins: {
        topBars: { yThreshold: 2 },
        ...chartTitle("Primary IDE(s)", "multi-select"),
        ...datalabelsYFormatter(),
      },
      scales: {
        x: { ticks: { autoSkip: false, } }
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // languageIde (combinations heatmap, summed over the selected years)
  const languageIdeWrapper = getById("languageIde");

  // Own year selection, like a Chart.js legend: starts from the header checkboxes, and
  // header changes are applied to it (a header change matching the local state is a no-op).
  const languageIdeYears = new Set([...document.querySelectorAll("input[name=years]:checked")].map(input => input.value));
  const languageIdeLegend = getById("languageIdeLegend");
  const languageIdeCount = getById("languageIdeCount");
  const languageIdeChips = alldata.map(year => {
    const chip = languageIdeLegend.appendChild(createElement("button"));
    chip.type = "button";
    chip.className = "year-chip";
    chip.style.setProperty("--chip-bg", year.bgColor);
    chip.style.setProperty("--chip-border", year.borderColor);
    chip.appendChild(createElement("span")).className = "year-chip-swatch";
    chip.append(year.nr);
    chip.addEventListener("click", () => setLanguageIdeYear(year.nr, !languageIdeYears.has(year.nr)));
    return { nr: year.nr, chip };
  });

  function setLanguageIdeYear(nr, included) {
    if (languageIdeYears.has(nr) === included) return;
    if (included) languageIdeYears.add(nr);
    else languageIdeYears.delete(nr);
    renderLanguageIdeHeatmap();
  }

  function renderLanguageIdeHeatmap() {
    const responses = alldata.filter(year => languageIdeYears.has(year.nr)).flatMap(year => year.responses);
    languageIdeChips.forEach(({ nr, chip }) => chip.setAttribute("aria-pressed", `${languageIdeYears.has(nr)}`));
    languageIdeCount.innerText = `N = ${responses.length.toLocaleString("en")} respondents`;
    languageIdeWrapper.replaceChildren();

    if (responses.length === 0) {
      languageIdeWrapper.appendChild(createElement("p", "Select at least one survey year to see this heatmap.")).className = "chart-description centered";
      updateLanguageIdeToggle();
      return;
    }

    const minTotal = Math.max(3, Math.ceil(responses.length * 0.001));
    const keysAboveCutoff = (key) => {
      const totals = new Map();
      responses.forEach(r => r[key].forEach(value => totals.set(value, (totals.get(value) ?? 0) + 1)));
      return [...totals]
        .filter(([_value, total]) => total >= minTotal)
        .map(([value]) => value)
        .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
    };
    const languages = keysAboveCutoff("Languages");
    const ides = keysAboveCutoff("IDEs");

    const counts = new Map(languages.map(language => [language, new Map()]));
    responses.forEach(r => r.Languages.forEach(language => {
      const row = counts.get(language);
      if (!row) return;
      r.IDEs.forEach(ide => row.set(ide, (row.get(ide) ?? 0) + 1));
    }));
    const maxCount = Math.max(1, ...[...counts.values()].flatMap(row => ides.map(ide => row.get(ide) ?? 0)));

    const table = createElement("table");
    table.className = "heatmap combo-heatmap";

    const headRow = table.createTHead().insertRow();
    const corner = headRow.appendChild(createElement("th"));
    corner.appendChild(createElement("span", "Language (rows) and IDE (columns)")).className = "sr-only";
    ides.forEach(ide => {
      const th = headRow.appendChild(createElement("th"));
      th.scope = "col";
      th.appendChild(createElement("span", ide));
    });

    const body = table.createTBody();
    languages.forEach(language => {
      const row = body.insertRow();
      const th = row.appendChild(createElement("th", language));
      th.scope = "row";
      ides.forEach(ide => {
        const cell = row.insertCell();
        const count = counts.get(language).get(ide) ?? 0;
        if (count === 0) return;
        cell.innerText = count;
        cell.title = `${language} + ${ide}: ${count} respondent${count === 1 ? "" : "s"}`;
        // Log scale, because the top combination (by far) would otherwise wash out everything else
        cell.style.backgroundColor = heatmapColor(maxCount > 1 ? Math.log(count) / Math.log(maxCount) : 1);
      });
    });

    wireUpHeatmapHover(table);
    languageIdeWrapper.appendChild(table);
    updateLanguageIdeToggle();
  }

  // Collapsed to a fixed height (with a fade-out), until "Show more..." animates it open
  const languageIdeClip = getById("languageIdeClip");
  const languageIdeToggle = getById("languageIdeToggle");
  let languageIdeExpanded = false;

  function updateLanguageIdeToggle() {
    const fits = !languageIdeExpanded && languageIdeClip.scrollHeight <= languageIdeClip.clientHeight;
    languageIdeClip.classList.toggle("fits", fits);
    languageIdeToggle.style.display = fits ? "none" : "";
  }

  languageIdeClip.addEventListener("transitionend", (event) => {
    if (event.propertyName === "max-height" && languageIdeExpanded) {
      languageIdeClip.style.maxHeight = "none"; // So re-renders (year toggles) can grow freely
    }
  });

  languageIdeToggle.addEventListener("click", () => {
    languageIdeExpanded = !languageIdeExpanded;
    languageIdeClip.style.maxHeight = `${languageIdeClip.scrollHeight}px`;
    if (!languageIdeExpanded) {
      languageIdeClip.offsetHeight; // Force reflow, so collapsing animates from the full height
      languageIdeClip.style.maxHeight = "";
      languageIdeClip.scrollIntoView({ block: "nearest" });
    }
    languageIdeClip.classList.toggle("expanded", languageIdeExpanded);
    languageIdeToggle.innerText = languageIdeExpanded ? "Show less..." : "Show more...";
    languageIdeToggle.setAttribute("aria-expanded", `${languageIdeExpanded}`);
  });

  renderLanguageIdeHeatmap();
  document.querySelectorAll("input[name=years]").forEach(input =>
    input.addEventListener("change", () => setLanguageIdeYear(input.value, input.checked))
  );

  ////////////////////////////////////////////////////////////////////////////////
  // aiTools (new since 2026)
  data = {
    datasets: alldata.filter(year => year.nr >= "2026").map(year => ({
      ...yearDatasetDefaults(year),
      hidden: false,
      responseAnswers: year.responses.map(r => r.AI_Tools), // For topBarsPlugin's "Other..."
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("AI_Tools"), [])
        .map(percentageMapperFor(year))
    }))
  };

  wireUpDataTableFor(data, "AI Tools", "aiTools");
  data.datasets.forEach(ds => ds.sourceData = ds.data);

  charts["aiTools"] = new Chart(getById("aiTools").getContext("2d"), {
    type: "bar",
    data,
    plugins: [topBarsPlugin],
    options: {
      plugins: {
        topBars: { yThreshold: 3, minBars: 5 },
        ...chartTitle("Primary AI Tool(s)", "multi-select; question available since 2026 only"),
        ...datalabelsYFormatter(),
      },
      scales: {
        x: { ticks: { autoSkip: false, callback: tickLabelWithParenthesesOnNewLine } },
        y: { min: 0, max: 100 },
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // operatingSystem
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseAnswers: year.responses.map(r => [r.OS === "WSL" ? "Windows" : r.OS]), // For topBarsPlugin's "Other..."
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(singleAnswerReducer("OS"), [])
        .map(percentageMapperFor(year))
    }))
  };

  wireUpDataTableFor(data, "Operating System", "operatingSystem");

  // "WSL" gets merged into the "Windows" bar (as the top part of a stack) for every
  // year. First we fold WSL into Windows, so sorting and the "Other..." threshold
  // work on the combined total. We remember the WSL part so we can split it again.
  data.datasets.forEach(ds => {
    const wslIndex = ds.data.findIndex(i => i.x === "WSL");
    if (wslIndex === -1) return;
    const [wsl] = ds.data.splice(wslIndex, 1);
    let windows = ds.data.find(i => i.x === "Windows");
    if (!windows) {
      windows = { x: "Windows", y: 0, absolute: 0, isPercentage: wsl.isPercentage };
      ds.data.push(windows);
    }
    windows.y += wsl.y;
    windows.absolute += wsl.absolute;
    windows.wslPart = { y: wsl.y, absolute: wsl.absolute };
  });

  // Now split into stacks: each year is one stack, with the Windows bar having an
  // extra (hatched) top part for WSL. Everything else is a stack of 1. The topBars
  // plugin picks bars from the base datasets' sourceData (by `total` for Windows).
  data.datasets = data.datasets.flatMap(ds => {
    const windows = ds.data.find(i => i.wslPart);
    const base = {
      ...ds,
      stack: ds.label,
      sourceData: ds.data.map(point => point.wslPart
        ? { ...point, y: point.y - point.wslPart.y, absolute: point.absolute - point.wslPart.absolute, total: point.y, hasStackedPart: true }
        : point),
    };
    if (!windows) return [base];
    const wslPart = {
      ...ds,
      isStackedPart: true,
      stack: ds.label,
      backgroundColor: hatchPattern(ds.backgroundColor, ds.borderColor),
      datalabels: { anchor: "end", align: "end" },
      data: [{ x: "Windows", y: windows.wslPart.y, absolute: windows.wslPart.absolute, isPercentage: windows.isPercentage, total: windows.y }],
    };
    return [base, wslPart];
  });

  charts["operatingSystem"] = new Chart(getById("operatingSystem").getContext("2d"), {
    type: "bar",
    data,
    plugins: [topBarsPlugin],
    options: {
      plugins: {
        topBars: { yThreshold: 0.5 },
        ...chartTitle("Primary OS", "single select"),
        ...datalabelsYFormatter(),
        legend: {
          // Only years in the legend (not the WSL parts), toggling a year toggles both parts
          labels: { filter: (item, chartData) => !chartData.datasets[item.datasetIndex].isStackedPart },
          onClick: (_event, item, legend) => {
            const chart = legend.chart;
            const visible = !chart.isDatasetVisible(item.datasetIndex);
            chart.data.datasets.forEach((ds, i) => {
              if (ds.label === item.text) chart.setDatasetVisibility(i, visible);
            });
            chart.update();
          },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const point = context.dataset.data[context.dataIndex];
              const suffix = point.isPercentage ? "%" : "";
              const what = context.dataset.isStackedPart ? " (WSL part)" : point.hasStackedPart ? " (excluding WSL)" : "";
              return `${context.dataset.label}${what}: ${context.formattedValue}${suffix}`;
            },
            afterLabel: (context) => {
              const point = context.dataset.data[context.dataIndex];
              return point.total !== undefined ? `Windows total, including WSL: ${point.total.toFixed(1)}${point.isPercentage ? "%" : ""}` : "";
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          ticks: {
            // The "Windows" bar includes WSL as the hatched top part of the stack
            callback: function(value) {
              const label = this.getLabelForValue(value);
              return label === "Windows" ? ["Windows (+WSL)", "Windows (plain)"] : label;
            },
          },
        },
        y: { ...scaleWithText("Number of responses"), stacked: true },
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // participationReason
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseAnswers: year.responses.map(r => r.Reason_for_participating), // For topBarsPlugin's "Other..."
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Reason_for_participating"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Reason for participating", "participationReason");
  data.datasets.forEach(ds => ds.sourceData = ds.data);

  charts["participationReason"] = new Chart(getById("participationReason").getContext("2d"), {
    type: "bar",
    data,
    plugins: [topBarsPlugin],
    options: {
      plugins: {
        topBars: { yThreshold: 2 },
        ...chartTitle("I participate in Advent of Code...", "multi-select"),
        ...datalabelsYFormatter(),
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // leaderboardsPrivate
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(singleAnswerReducer("Private_Leaderboard_Count"), [])
        .map(percentageMapperFor(year))
        .filter(i => !!i.x)
    }))
  };
  
  wireUpDataTableFor(data, "Number of Private Leaderboards", "leaderboardsPrivate");
  data.datasets.forEach(ds => ds.data.sort(xSorter()));

  charts["leaderboardsPrivate"] = new Chart(getById("leaderboardsPrivate").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("Private Leaderboards", "Single-select; how many *private* leaderboards are you active in?"),
        ...datalabelsYFormatter(),
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // participationTiming
  const participationQuestions = [
    { key: "Participates_in_2015", label: "2015" },
    { key: "Participates_in_2016", label: "2016" },
    { key: "Participates_in_2017", label: "2017" },
    { key: "Participates_in_2018", label: "2018" },
    { key: "Participates_in_2019", label: "2019" },
    { key: "Participates_in_2020", label: "2020" },
    { key: "Participates_in_2021", label: "2021" },
    { key: "Participates_in_2022", label: "2022" },
    { key: "Participates_in_2023", label: "2023" },
    { key: "Participates_in_2024", label: "2024" },
    { key: "Participates_in_2025", label: "2025" },
    { key: "Participates_in_2026", label: "2026" },
  ];

  // Rows are the AoC (puzzle event) years, columns are the survey years.
  const participationWrapper = getById("participationTiming");
  const participationTable = createElement("table");
  participationTable.className = "heatmap";

  // The header row lives at the bottom (a tfoot).
  const participationFoot = participationTable.createTFoot();
  const headRow = participationFoot.insertRow();
  const cornerCell = headRow.appendChild(createElement("th"));
  cornerCell.appendChild(createElement("span", "Puzzle event year and survey year")).className = "sr-only";
  alldata.forEach(year => {
    const columnHeader = headRow.appendChild(createElement("th"));
    columnHeader.append(year.nr, document.createElement("br"), "survey");
    if (year.nr === currentYear) columnHeader.classList.add("current");
  });

  const participationCells = [];
  const participationBody = participationTable.createTBody();
  [...participationQuestions].reverse().forEach(question => { // Latest year at the top
    const row = participationBody.insertRow();
    row.appendChild(createElement("th", `${question.label} event`));

    alldata.forEach(year => {
      const cell = row.insertCell();
      if (parseInt(question.label) > parseInt(year.nr)) {
        cell.classList.add("empty");
        return;
      }
      // Pre-2026 data may still have the old answers (Dec, Later, Involved otherwise);
      // those all mean "Yes" now, so anything non-empty that isn't "No" counts.
      const yes = year.responses.filter(r => r[question.key] && r[question.key] !== "No").length;
      const no = year.responses.filter(r => r[question.key] === "No").length;
      const answered = yes + no;
      if (answered === 0) {
        cell.classList.add("empty");
        return;
      }
      const percentage = yes / answered * 100;
      cell.innerText = `${percentage.toFixed(0)}%`;
      participationCells.push({ cell, percentage });
      cell.title = `Survey ${year.nr}, AoC ${question.label}: ${yes} of ${answered} respondents (${percentage.toFixed(1)}%)`;
    });
  });

  // Color is normalized to the range actually present in the data (so an empty 0-20%
  // doesn't eat up the gradient).
  const participationPercentages = participationCells.map(c => c.percentage);
  const minPercentage = Math.min(...participationPercentages);
  const maxPercentage = Math.max(...participationPercentages);
  participationCells.forEach(({ cell, percentage }) => {
    const t = maxPercentage > minPercentage ? (percentage - minPercentage) / (maxPercentage - minPercentage) : 1;
    cell.style.backgroundColor = heatmapColor(t);
  });

  wireUpHeatmapHover(participationTable);
  participationWrapper.appendChild(participationTable);

  ////////////////////////////////////////////////////////////////////////////////
  // responsesPerDay
  const defaultDataPoints = () => [...Array(25).keys()].map(day => ({ x: day + 1, y: 0 }));
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      borderColor: year.nr === currentYear ? year.borderColor : year.borderColorDimmed,
      responseCount: year.responses.length,
      hidden: false,
      showLine: true,
      borderWidth: 2,
      data: year
        .responses
        .reduce(singleAnswerReducer("utcResponseDay"), defaultDataPoints())
    }))
  };
  
  data.datasets.forEach(ds => {
    ds.data.sort((a, b) => a.x - b.x);
    for (let i = 1; i < 25; i++) {
      ds.data[i].y += ds.data[i-1].y;
    }
    ds.data.unshift({ x: 0, y: 0 });
  });

  charts["responsesPerDay"] = new Chart(getById("responsesPerDay").getContext("2d"), {
    type: "scatter",
    data,
    options: {
      plugins: {
        ...chartTitle("Survey response per (UTC) day in December"),
        legend: { labels: { usePointStyle: true } },
        datalabels: {
          display: false,
        },
      },
      scales: {
        x: {
          min: 0,
          max: 25,
          ticks: {
            stepSize: 1,
            callback: val => !!val ? val : "",
          },
        }
      },
    },
  });


  ////////////////////////////////////////////////////////////////////////////////
  // Emotions Overview Graph
  const emotions = [
    { questionKey: "Emotions_EcstasyJoy",             questionTitle: "😁 Ecstasy and/or Joy 😁",            },
    { questionKey: "Emotions_AdmirationTrust",        questionTitle: "🤩 Admiration and/or Trust 🤩",       },
    { questionKey: "Emotions_TerrorFear",             questionTitle: "😱 Terror and/or Fear 😱",            },
    { questionKey: "Emotions_AmazementSurprise",      questionTitle: "😲 Amazement and/or Surprise 😲",     },
    { questionKey: "Emotions_GriefSadnessc",          questionTitle: "😭 Grief and/or Sadness 😭",          },
    { questionKey: "Emotions_LoathingDisgust",        questionTitle: "🤮 Loathing and/or Disgust 🤮",       },
    { questionKey: "Emotions_RageAnger",              questionTitle: "😡 Rage and/or Anger 😡",             },
    { questionKey: "Emotions_VigilanceAnticipation",  questionTitle: "😬 Vigilance and/or Anticipation 😬", },
  ];

  const emotionYears = alldata
    .filter(year => year.responses.some(r => r[emotions[0].questionKey] !== undefined))
    .toSorted((a, b) => b.nr.localeCompare(a.nr));
  const latestEmotionYear = emotionYears[0]?.nr;
  const emotionSetCount = 3;
  const minCohortSize = 2;

  const filterOptions = ["OS", "Languages", "IDEs"]
    .map(group => emotionYears
      .flatMap(year => year.responses.flatMap(r => [r[group]].flat()).map(key => ({ year: year.nr, key })))
      .reduce((result, { year, key }) => {
        const label = `${key}`;
        let wrapper = result.find(i => i.label === label);
        if (!wrapper) {
          wrapper = {
            counts: {},
            group,
            label,
            key: sluggify(group, label),
            func: (response) => Array.isArray(response[group]) ? response[group].includes(key) : response[group] === key,
          };
          result.push(wrapper);
        }
        wrapper.counts[year] = (wrapper.counts[year] || 0) + 1;
        return result;
      }, [])
      .filter(i => Object.values(i.counts).some(count => count >= minCohortSize))
      .toSorted((a, b) => a.label.localeCompare(b.label))
    )
    .flat();

  const totalCounts = Object.fromEntries(emotionYears.map(year => [year.nr, year.responses.length]));

  filterOptions.unshift({
    label: "Everyone",
    group: "",
    key: "everyone",
    counts: totalCounts,
    func: (_response) => true,
  });

  filterOptions.unshift({
    label: "(hidden)",
    group: "",
    key: "hidden",
    counts: totalCounts,
    isPlaceholder: true,
    func: (_response) => false,
  });

  const emotionsPalette = [
    { backgroundColor: "rgba(80, 150, 250, 0.7)" },
    { backgroundColor: "rgba(255, 126, 0, 0.7)" },
    { backgroundColor: "rgba(90, 225, 0, 0.7)" },
  ];

  function getEmotionsDatasetFor({ questionKey, yearNr, filterOption, backgroundColor }) {
    const yearData = emotionYears.find(year => year.nr === yearNr);
    const responses = yearData.responses.filter(filterOption.func).filter(r => r[questionKey] !== "");
    const set = {
      label: filterOption.label,
      backgroundColor: yearNr === latestEmotionYear ? backgroundColor : hatchPattern(backgroundColor, "rgba(0, 0, 0, 1)"),
      borderColor: "rgba(0, 0, 0, 0.5)",
      borderWidth: 1,
      responseCount: responses.length,
      hidden: !!filterOption.isPlaceholder,
      isPlaceholder: !!filterOption.isPlaceholder,
      data: responses
        .reduce(singleAnswerReducer(questionKey), [])
        .map(percentageMapperFor({responses}))
        .sort(xSorterNumeric())
    };
    const avg = set.data.reduce((result, next) => result + (parseInt(next.x) * next.y / 100), 0);
    set.label = `${yearNr} · ${set.label} (avg = ${avg.toFixed(1)})`
    return set;
  }

  emotions.forEach(({ questionKey, questionTitle }) => {
    if (!latestEmotionYear) return;

    charts[`emotionsOverview_${questionKey}`] = new Chart(getById(`emotionsOverview_${questionKey}`).getContext("2d"), {
      type: "bar",
      data: {
        datasets: [
          // Gets set later on using defaults or URL Search Params
        ]
      },
      options: {
        scales: { 
          x: { display: true, labels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], },
          y: { suggestedMax: 80 },
        },
        plugins: {
          ...chartTitle(questionTitle, "'How intensely do you experience this while doing AoC?'"),
          datalabels: { display: false },
          legend: {
            labels: {
              filter: (legendItem, data) => !data.datasets[legendItem.datasetIndex].isPlaceholder,
            }
          },
        },
      },
    });
  });

  function updateEmotionSet(i) {
    const yearNr = getById(`emotionYear${i}`).value;
    const filterOption = filterOptions.find(o => o.key === getById(`emotionFilter${i}`).value);
    getById(`emotionYear${i}`).disabled = !!filterOption.isPlaceholder;
    emotions.forEach(({questionKey}) => {
      const chart = charts[`emotionsOverview_${questionKey}`];
      chart.data.datasets[i] = getEmotionsDatasetFor({
        questionKey,
        yearNr,
        filterOption,
        backgroundColor: emotionsPalette[i].backgroundColor,
      });
      chart.update();
    });
  }

  function refreshCohortOptions(i) {
    const yearNr = getById(`emotionYear${i}`).value;
    getById(`emotionFilter${i}`).querySelectorAll("option").forEach(optionElement => {
      const option = filterOptions.find(o => o.key === optionElement.value);
      if (option.isPlaceholder) return;
      const count = option.counts[yearNr] || 0;
      optionElement.innerText = `${option.label} - (${count} respondents)`;
      optionElement.disabled = count < minCohortSize;
    });
  }

  for (let i = 0; i < emotionSetCount && latestEmotionYear; i++) {
    const wrapperForDropdown = createElement("div");
    const filterLabel = createElement("label", `Set ${i + 1}:`)
    const yearDropdown = createElement("select");
    const filterDropdown = createElement("select");

    wrapperForDropdown.appendChild(filterLabel);
    wrapperForDropdown.appendChild(yearDropdown);
    wrapperForDropdown.appendChild(filterDropdown);
    wrapperForDropdown.classList = "emotions-wrapper";

    yearDropdown.id = `emotionYear${i}`;
    yearDropdown.setAttribute("aria-label", `Set ${i + 1} survey year`);
    filterLabel.setAttribute("for", `emotionYear${i}`);
    emotionYears.forEach(year => {
      const optionElement = createElement("option", year.nr);
      optionElement.value = year.nr;
      yearDropdown.appendChild(optionElement);
    });

    filterDropdown.classList ="glowing";
    filterDropdown.id = `emotionFilter${i}`;
    filterDropdown.setAttribute("aria-label", `Set ${i + 1} respondent group`);

    let optGroup = null;

    filterOptions.forEach(option => {
      if (option.group !== "" && optGroup?.label !== option.group) {
        optGroup = createElement("optgroup");
        optGroup.label = option.group;
        filterDropdown.appendChild(optGroup);
      }
      const optionElement = createElement("option", option.label);
      optionElement.value = option.key;

      if (option.group === "") filterDropdown.appendChild(optionElement);
      else optGroup.appendChild(optionElement);
    });

    filterDropdown.addEventListener("focus", _ => {
      setTimeout(() => document.querySelectorAll(".glowing").forEach(el => el.classList.remove("glowing")), 2000);
    });

    yearDropdown.addEventListener("change", () => {
      refreshCohortOptions(i);
      updateEmotionSet(i);
      setQueryParam(`ey${i}`, yearDropdown.value, "section-emotions");
    });

    filterDropdown.addEventListener("change", () => {
      updateEmotionSet(i);
      setQueryParam(`ef${i}`, filterDropdown.value, "section-emotions");
    });

    getById("emotion-selects").appendChild(wrapperForDropdown);
  }

  const params = new URLSearchParams(window.location.search);

  function getParam(name) {
    const value = params.get(name)?.toLowerCase();
    return filterOptions.find(o => o.key === value) ? value : null;
  }

  function getYearParam(name) {
    const value = params.get(name);
    return emotionYears.find(year => year.nr === value) ? value : null;
  }

  function setQueryParam(name, value, hashFragment = null) {
    const url = new URL(window.location);
    const params = url.searchParams;
    if (value === null || value === undefined) params.delete(name);
    else params.set(name, value);
    if (hashFragment !== null && hashFragment !== undefined) url.hash = hashFragment.startsWith('#') ? hashFragment : `#${hashFragment}`;
    window.history.pushState({}, '', url.toString());
  }
  
  const hasEmotionParams = [...params.keys()].some(key => /^e[fy]\d$/.test(key));
  const defaultEmotionSets = hasEmotionParams
    ? [{ filter: "everyone", year: latestEmotionYear }]
    : emotionYears.slice(0, 2).map(year => ({ filter: "everyone", year: year.nr }));

  for (let i = 0; i < emotionSetCount && latestEmotionYear; i++) {
    getById(`emotionYear${i}`).value = getYearParam(`ey${i}`) || defaultEmotionSets[i]?.year || latestEmotionYear;
    getById(`emotionFilter${i}`).value = getParam(`ef${i}`) || defaultEmotionSets[i]?.filter || "hidden";
    refreshCohortOptions(i);
    updateEmotionSet(i);
  }

  ////////////////////////////////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////////

  function toggleYear(year, visible) {
    for (let key in charts) {
      if (key === "responsesPerDay") continue; // Allows for indivindual toggling
      charts[key].data.datasets.forEach((dataset) =>{
        if (dataset.label === year) {
          const idx = charts[key].data.datasets.indexOf(dataset);
          charts[key].setDatasetVisibility(idx, visible);
        }
      });
      charts[key].update();
    }
  }

  document.querySelectorAll("input[name=years]").forEach(input => {
    input.addEventListener("change", () => {
      toggleYear(input.value, input.checked);
    });
  });

});
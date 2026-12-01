const baseUrl = "";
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
Chart.defaults.aspectRatio = Math.min(screen.width, window.innerWidth) < 960 ? 1.00 : 1.75; // TODO: Evaluate this on screen resize
Chart.defaults.plugins.tooltip.callbacks.label = (context) => {
  let label = context.dataset.label || "";
  if (label) label += ": ";
  if (context.parsed.y !== null) label += context.formattedValue;
  if (context.dataset.data[context.dataIndex].isPercentage) label += "%";
  return label;
};

// Helpers
const getById = (id) => document.getElementById(id);
const createElement = (tag, text = "") => { const el = document.createElement(tag); el.innerText = text; return el; }

function sluggify() {
  if (arguments.length === 0) throw new Error("Function requires at least one argument.");
  return [...arguments].map(a => `${a}`.toLowerCase().replace(/\s+/g, '-')).join('-');
}

function datalabelsYFormatter(options = { withLabel: false, alwaysShow: false }) {
  return {
    datalabels: {
      anchor: (context) => context.chart.getVisibleDatasetCount() <= 1 ? "end" : "center",
      align: (context) => context.chart.getVisibleDatasetCount() <= 1 ? "end" : "center",
      display: (context) => options.alwaysShow || context.chart.getVisibleDatasetCount() <= 3,
      color: "rgba(255, 255, 255, 0.8)",
      textAlign: "center",
      rotation: (context) => {
        if (options.alwaysShow) return 0;
        const visibleDataSets = context.chart.getVisibleDatasetCount()
        return visibleDataSets <= 1 ? 0 : visibleDataSets <= 3 ? -90 : 0
      },
      formatter: (value, ctx) => value.y
        ? (value.isPercentage ? value.y.toFixed(1) + "%" : value.y) 
          + (options.withLabel ? `\n(${ctx.dataset.label})` : "")
        : "",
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

function scaleWithText(text) {
  return {
    title: {
      display: true,
      font: { size: 14, },
      text,
    }
  };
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

function llmQuestionSorter() {
  const order = [
    "AI is horrible for AoC",
    "AI is bad for AoC",
    "Not again with AI",
    "Uses zero AI",
    "Uses some AI",
    "AI is good for AoC",
    "Uses lots of AI",
    "AI is great for AoC",
    "Submitted to our new AI overlords",
    "Don't know what AI/LLM means",
    "Other...",
  ];

  return (a, b) => {
    if (a.x === b.x) return 0;
    return order.indexOf(a.x) - order.indexOf(b.x);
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

// Apologies for this name, and apologies for such a "mutable" (mutant?) method
// TODO: Wrangle some JavaScript to make this nicer, more functional...
function mutateDataSetsToGroupRestItemsUnderYValue(data, yThreshold) {
  const shownDataPoints = data.datasets.map(ds => ds.data.filter(i => i.y > yThreshold).map(i => i.x)).flat();
  data.datasets.forEach(ds => ds.data = ds.data.reduce((result, current) => {
    if (!shownDataPoints.includes(current.x)) {
      let item = result.find(i => i.x === "Other...");
      if (!item) {
        item = { x: "Other...", y: 0, isPercentage: current.isPercentage };
        result.push(item);
      }
      item.y += current.y;
    } else {
      result.push(current);
    }
    return result;
  }, []));
}

// We sort datasets LTR from lowest year to most recent year. This causes
// bars to appear in the order they are given in the lowest year, but it
// might be hidden by default so we prefer forcing a sort by explicitly
// setting labels from the most recent year.
//
// Items that cleared the threshold in an earlier year but are absent in the most
// recent year (e.g. "Atom" for IDEs) are not in that year's data at all. If we
// left them out of the labels, Chart.js would append them after everything else,
// even after "Other...". So we slot them in just before "Other..." (or at the very
// end if there is no "Other..."), ordered by their highest value in any year.
function mutateDataAddLabelsToForceOrderForMostRecentYear(data) {
  const labels = data.datasets.at(-1).data.map(point => point.x);

  const extras = data.datasets
    .flatMap(ds => ds.data)
    .filter(point => !labels.includes(point.x))
    .reduce((result, point) => {
      const existing = result.find(i => i.x === point.x);
      if (existing) existing.y = Math.max(existing.y, point.y);
      else result.push({ x: point.x, y: point.y });
      return result;
    }, [])
    .toSorted((a, b) => b.y - a.y || a.x.localeCompare(b.x))
    .map(i => i.x);

  const otherIndex = labels.indexOf("Other...");
  labels.splice(otherIndex === -1 ? labels.length : otherIndex, 0, ...extras);
  data.labels = labels;
}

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
    getById("charts3").style.display = "none";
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
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Languages"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Language", "language");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 2);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["language"] = new Chart(getById("language").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("Language", "Multi-select: what languages do you use?"),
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
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("IDEs"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "IDE", "ide");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 2);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["ide"] = new Chart(getById("ide").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("IDE", "Multi-select: which IDEs do you use?"),
        ...datalabelsYFormatter(),
      },
      scales: {
        x: { ticks: { autoSkip: false, } }
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // aiTools (new since 2026)
  data = {
    datasets: alldata.filter(year => year.nr >= "2026").map(year => ({
      ...yearDatasetDefaults(year),
      hidden: false,
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("AI_Tools"), [])
        .map(percentageMapperFor(year))
    }))
  };

  wireUpDataTableFor(data, "AI Tools", "aiTools");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 1);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["aiTools"] = new Chart(getById("aiTools").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("[2026] AI Tools", "Multi-select: which AI tools (if any) do you use?"),
        ...datalabelsYFormatter(),
        legend: false,
      },
      scales: {
        x: { ticks: { autoSkip: false, } }
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // operatingSystem
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(singleAnswerReducer("OS"), [])
        .map(percentageMapperFor(year))
    }))
  };

  wireUpDataTableFor(data, "Operating System", "operatingSystem");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 0.5);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  
  charts["operatingSystem"] = new Chart(getById("operatingSystem").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("Operating System", "Single select: primary Operating System."),
        ...datalabelsYFormatter(),
      },
      scales: {
        y: scaleWithText("Number of responses"),
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // participationReason
  data = {
    datasets: alldata.map(year => ({
      ...yearDatasetDefaults(year),
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Reason_for_participating"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Reason for participating", "participationReason");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 2);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["participationReason"] = new Chart(getById("participationReason").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("Reason for participating", "Multi-select: why do you participate?"),
        ...datalabelsYFormatter(),
      },
    },
  });

  ////////////////////////////////////////////////////////////////////////////////
  // leaderboardsGlobal
  data = {
    datasets: alldata.filter(year => year.nr < "2025").map(year => ({
      ...yearDatasetDefaults(year),
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(singleAnswerReducer("Global_Leaderboard_Participation"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Global Leaderboard Participation", "leaderboardsGlobal", year => year.nr < "2025");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 0.5);
  data.datasets.forEach(ds => ds.data.sort(ySorterWithFixedEndItems(["Other..."])));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["leaderboardsGlobal"] = new Chart(getById("leaderboardsGlobal").getContext("2d"), {
    type: "bar",
    data,
    options: {
      scales: { y: { suggestedMax: 50 } },
      plugins: {
        ...chartTitle("[2024 and before] Global Leaderboard Participation", "Why you are (not) participating on the global leaderboard."),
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
        ...chartTitle("Private Leaderboards", "Number of private leaderboards you're active on"),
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

  const participationOptions = [
    { bgColor: "rgba(255,  64,  64, 0.6)", borderColor: "rgba(155,  32,  32, 0.9)", key: "No", },
    { bgColor: "rgba(  0, 128,   0, 0.6)", borderColor: "rgba(  0, 128,   0, 0.9)", key: "Yes", },
  ];

  data = {
    datasets: participationOptions.map(answer => ({
      label: answer.key,
      backgroundColor: answer.bgColor,
      borderColor: answer.borderColor,
      borderWidth: 2,
      data: alldata.find(y => y.nr === currentYear)
        .responses
        .reduce((result, current) => {
          participationQuestions.forEach(question => {
            if (current[question.key] === answer.key) {
              let item = result.find(i => i.x === question.label);
              if (!item) {
                item = { x: question.label, y: 0 };
                result.push(item);
              }
              item.y++;
            }
          })
          return result;
        }, [])
    }))
  };

  data.datasets.forEach(ds => ds.data.sort(xSorter()));

  charts["participationTiming"] = new Chart(getById("participationTiming").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("Previous years: did you participate?", ` ⚠ Showing data from ${currentYear} only!`),
        ...datalabelsYFormatter({ withLabel: true, alwaysShow: true }),
      },
      scales: {
        x: { stacked: true, },
        y: { stacked: true, },
      }
    },
  });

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
  // 2024 Specific Question
  const colorsForLLMQuestion = {
    positive: "rgb(40, 188, 86, 0.75)",
    neutral: "rgb(188, 188, 86, 0.75)",
    negative: "rgb(188, 40, 86, 0.75)",
    other: "rgb(60, 106, 208, 0.75)",
  }
  data = {
    datasets: alldata.filter(year => year.nr === "2024").map(year => ({
      ...yearDatasetDefaults(year),
      hidden: false,
      borderColor: "rgba(0, 0, 0, 0.8)",
      backgroundColor: [
        // Hard-coded, the 2024 data won't change anymore anyways
        colorsForLLMQuestion.negative, // ai is horrible
        colorsForLLMQuestion.negative, // ai is bad
        colorsForLLMQuestion.negative, // not again
        colorsForLLMQuestion.neutral, // zero ai
        colorsForLLMQuestion.positive, // use some
        colorsForLLMQuestion.positive, // ai is good
        colorsForLLMQuestion.positive, // use lots
        colorsForLLMQuestion.positive, // ai is great
        colorsForLLMQuestion.other, // what does it mean
        colorsForLLMQuestion.other, // submitted
        colorsForLLMQuestion.other, // other
      ],
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Year_specific_2024_AI_and_LLM_thoughts"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Thoughts about AI and LLM's", "yearSpecificQuestion2024");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 0.5);
  data.datasets.forEach(ds => ds.data.sort(llmQuestionSorter()));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["yearSpecificQuestion2024"] = new Chart(getById("yearSpecificQuestion2024").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("[2024] Thoughts on AI and LLM's", "Multi-select: anno 2024 in context of AoC, what are your thoughts on AI and LLM's?"),
        ...datalabelsYFormatter(),
        legend: false,
      },
    },
  });


  ////////////////////////////////////////////////////////////////////////////////
  // 2023 Specific Question
  data = {
    datasets: alldata.filter(year => year.nr === "2023").map(year => ({
      ...yearDatasetDefaults(year),
      hidden: false,
      borderColor: "rgba(0, 0, 0, 0.8)",
      backgroundColor: [
        // Hard-coded, the 2024 data won't change anymore anyways
        colorsForLLMQuestion.negative, // ai is horrible
        colorsForLLMQuestion.negative, // ai is bad
        colorsForLLMQuestion.negative, // not again
        colorsForLLMQuestion.neutral, // zero ai
        colorsForLLMQuestion.positive, // use some
        colorsForLLMQuestion.positive, // ai is good
        colorsForLLMQuestion.positive, // use lots
        colorsForLLMQuestion.positive, // ai is great
        colorsForLLMQuestion.other, // what does it mean
        colorsForLLMQuestion.other, // submitted
        colorsForLLMQuestion.other, // other
      ],
      responseCount: year.responses.length,
      data: year
        .responses
        .reduce(multiAnswerReducer("Year_specific_2023_AI_and_LLM_thoughts"), [])
        .map(percentageMapperFor(year))
    }))
  };
  
  wireUpDataTableFor(data, "Thoughts about AI and LLM's", "yearSpecificQuestion2023");
  mutateDataSetsToGroupRestItemsUnderYValue(data, 0.5);
  data.datasets.forEach(ds => ds.data.sort(llmQuestionSorter()));
  mutateDataAddLabelsToForceOrderForMostRecentYear(data);

  charts["yearSpecificQuestion2023"] = new Chart(getById("yearSpecificQuestion2023").getContext("2d"), {
    type: "bar",
    data,
    options: {
      plugins: {
        ...chartTitle("[2023] Thoughts on AI and LLM's", "Multi-select: anno 2023 in context of AoC, what are your thoughts on AI and LLM's?"),
        ...datalabelsYFormatter(),
        legend: false,
      },
    },
  });


  ////////////////////////////////////////////////////////////////////////////////
  // Emotions Overview Graph
  const emotions = [
    { questionKey: "Emotions_EcstasyJoy",             questionTitle: "😁 [2026] Ecstasy and/or Joy 😁",            },
    { questionKey: "Emotions_AdmirationTrust",        questionTitle: "🤩 [2026] Admiration and/or Trust 🤩",       },
    { questionKey: "Emotions_TerrorFear",             questionTitle: "😱 [2026] Terror and/or Fear 😱",            },
    { questionKey: "Emotions_AmazementSurprise",      questionTitle: "😲 [2026] Amazement and/or Surprise 😲",     },
    { questionKey: "Emotions_GriefSadnessc",          questionTitle: "😭 [2026] Grief and/or Sadness 😭",          },
    { questionKey: "Emotions_LoathingDisgust",        questionTitle: "🤮 [2026] Loathing and/or Disgust 🤮",       },
    { questionKey: "Emotions_RageAnger",              questionTitle: "😡 [2026] Rage and/or Anger 😡",             },
    { questionKey: "Emotions_VigilanceAnticipation",  questionTitle: "😬 [2026] Vigilance and/or Anticipation 😬", },
  ];

  const year2026Data = alldata.find(year => year.nr === "2026");

  const filterOptions = ["OS", "Languages", "IDEs"]
    .map(group => year2026Data.responses
      .map(r => r[group])
      .flat()
      .reduce((result, key) => {
        const label = `${key}`;
        let wrapper = result.find(i => i.label === label);
        if (!wrapper) {
          wrapper = {
            count: 0,
            group,
            label,
            key: sluggify(group, label),
            func: (response) => Array.isArray(response[group]) ? response[group].includes(key) : response[group] === key,
          };
          result.push(wrapper);
        }
        wrapper.count++;
        return result;
      }, [])
      .filter(i => i.count >= 2)
      .toSorted((a, b) => a.label.localeCompare(b.label))
    )
    .flat();

  filterOptions.unshift({
    label: "Everyone",
    group: "",
    key: "everyone",
    count: year2026Data.responses.length,
    func: (_response) => true,
  });

  filterOptions.unshift({
    label: "(hidden)",
    group: "",
    key: "hidden",
    count: year2026Data.responses.length,
    func: (_response) => false,
  });

  const emotionsPalette = [
    { backgroundColor: "rgba(80, 150, 250, 0.7)" },
    { backgroundColor: "rgba(255, 126, 0, 0.7)" },
    { backgroundColor: "rgba(90, 225, 0, 0.7)" },
  ];

  function getEmotionsDatasetFor({ questionKey, label, backgroundColor, func}) {
    const responses = year2026Data.responses.filter(func).filter(r => r[questionKey] !== "");
    const set = {
      label,
      backgroundColor,
      borderColor: "rgba(0, 0, 0, 0.5)",
      borderWidth: 1,
      responseCount: responses.length,
      hidden: label === "(hidden)",
      data: responses
        .reduce(singleAnswerReducer(questionKey), [])
        .map(percentageMapperFor({responses}))
        .sort(xSorterNumeric())
    };
    const avg = set.data.reduce((result, next) => result + (parseInt(next.x) * next.y / 100), 0);
    set.label = `${set.label} (avg = ${avg.toFixed(1)})`
    return set;
  }

  emotions.forEach(({ questionKey, questionTitle }) => {
    if (!year2026Data) return;
    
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
              filter: function(legendItem, data) {
                return !legendItem.text.startsWith("(hidden)");
              }
            }
          },
        },
      },
    });
  });

  function toggleEmotionOption(targetOption, dataSetIndex) {
    const i = dataSetIndex;
    emotions.forEach(({questionKey}) => {
      const filterOption = filterOptions.find(o => o.key === targetOption);
      const chart = charts[`emotionsOverview_${questionKey}`];
      chart.data.datasets[i] = getEmotionsDatasetFor({
        questionKey,
        label: filterOption.label,
        backgroundColor: emotionsPalette[i].backgroundColor,
        func: filterOption.func
      });
      chart.update();
    });
  }

  for (let i = 0; i < 3; i++) {
    const wrapperForDropdown = createElement("div");
    const filterLabel = createElement("label", `Set ${i + 1}:`)
    const filterDropdown = createElement("select");

    wrapperForDropdown.appendChild(filterLabel);
    wrapperForDropdown.appendChild(filterDropdown);
    wrapperForDropdown.classList = "emotions-wrapper";

    filterDropdown.classList ="glowing";
    filterDropdown.id = `emotionFilter${i}`;
    filterLabel.setAttribute("for", `emotionFilter${i}`);

    let optGroup = null;

    filterOptions.forEach(option => {
      if (option.group !== "" && optGroup?.label !== option.group) {
        optGroup = createElement("optgroup");
        optGroup.label = option.group;
        filterDropdown.appendChild(optGroup);
      }
      const optionElement = createElement("option", option.label.startsWith("(hidden)") ? "(hidden)" : `${option.label} - (${option.count} respondents)`);
      optionElement.value = option.key;
      
      if (option.group === "") filterDropdown.appendChild(optionElement);
      else optGroup.appendChild(optionElement);
    });

    filterDropdown.addEventListener("focus", _ => {
      setTimeout(() => document.querySelectorAll(".glowing").forEach(el => el.classList.remove("glowing")), 2000);
    });

    filterDropdown.addEventListener("change", event => {
      const targetOption = event.target.value;
      toggleEmotionOption(targetOption, i);
      setQueryParam(`ef${i}`, targetOption, "section-emotions");
    });

    if (i === 0) filterDropdown.value = "Everyone"

    getById("emotion-selects").appendChild(wrapperForDropdown);
  }

  const params = new URLSearchParams(window.location.search);

  function getParam(name) {
    const value = params.get(name)?.toLowerCase();
    return filterOptions.find(o => o.key === value) ? value : null;
  }

  function setQueryParam(name, value, hashFragment = null) {
    const url = new URL(window.location);
    const params = url.searchParams;
    if (value === null || value === undefined) params.delete(name);
    else params.set(name, value);
    if (hashFragment !== null && hashFragment !== undefined) url.hash = hashFragment.startsWith('#') ? hashFragment : `#${hashFragment}`;
    window.history.pushState({}, '', url.toString());
  }
  
  const filter0 = getParam("ef0") || "everyone";
  const filter1 = getParam("ef1") || "hidden";
  const filter2 = getParam("ef2") || "hidden";

  function initializeEmotionFilter(i, key) {
    const select = getById(`emotionFilter${i}`);
    select.value = key;
    toggleEmotionOption(key, i);
  }

  initializeEmotionFilter(0, filter0);
  initializeEmotionFilter(1, filter1);
  initializeEmotionFilter(2, filter2);

  ////////////////////////////////////////////////////////////////////////////////
  ////////////////////////////////////////////////////////////////////////////////

  function toggleYear(year, visible) {
    for (let key in charts) {
      if (key === "responsesPerDay") continue; // Allows for indivindual toggling
      if (key === "yearSpecificQuestion2023") continue; // Never toggle 2023-specific question
      if (key === "yearSpecificQuestion2024") continue; // Never toggle 2024-specific question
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
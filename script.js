(function () {
  const storageKey = "world-cup-score-predictor:v1";
  const resultText = {
    home: "主胜",
    draw: "平局",
    away: "客胜",
  };

  const seedMatches = [
    { homeTeam: "阿根廷", awayTeam: "葡萄牙", kickoffTime: "18:00" },
    { homeTeam: "巴西", awayTeam: "法国", kickoffTime: "21:00" },
    { homeTeam: "英格兰", awayTeam: "西班牙", kickoffTime: "23:30" },
  ];

  const state = {
    matches: loadMatches(),
  };

  const todayLabel = document.querySelector("#todayLabel");
  const tomorrowLabel = document.querySelector("#tomorrowLabel");
  const completeCount = document.querySelector("#completeCount");
  const matchCount = document.querySelector("#matchCount");
  const matchList = document.querySelector("#matchList");
  const emptyState = document.querySelector("#emptyState");
  const summaryBody = document.querySelector("#summaryBody");
  const template = document.querySelector("#matchTemplate");
  const form = document.querySelector("#matchForm");

  const today = new Date();
  const tomorrow = addDays(today, 1);
  todayLabel.textContent = formatDate(today);
  tomorrowLabel.textContent = formatDate(tomorrow);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    addMatch({
      homeTeam: String(formData.get("homeTeam")).trim(),
      awayTeam: String(formData.get("awayTeam")).trim(),
      kickoffTime: String(formData.get("kickoffTime")),
    });
    form.reset();
    document.querySelector("#kickoffTime").value = "20:00";
  });

  document.querySelector("#seedButton").addEventListener("click", () => {
    seedMatches.forEach(addMatch);
    showToast("示例赛程已载入，可直接修改预测。");
  });

  document.querySelector("#clearButton").addEventListener("click", () => {
    if (!state.matches.length) return;
    state.matches = [];
    saveMatches();
    render();
    showToast("已清空当前预测。");
  });

  document.querySelector("#exportButton").addEventListener("click", async () => {
    const text = buildExportText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("预测单已复制到剪贴板。");
    } catch (error) {
      showToast(text);
    }
  });

  render();

  function addMatch(match) {
    if (!match.homeTeam || !match.awayTeam || !match.kickoffTime) return;
    state.matches.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      kickoffTime: match.kickoffTime,
      result: "",
      homeScore: 1,
      awayScore: 0,
      confidence: 3,
    });
    saveMatches();
    render();
  }

  function render() {
    matchList.innerHTML = "";
    state.matches
      .slice()
      .sort((a, b) => a.kickoffTime.localeCompare(b.kickoffTime))
      .forEach((match) => matchList.appendChild(renderMatch(match)));
    emptyState.hidden = state.matches.length > 0;
    matchCount.textContent = state.matches.length;
    completeCount.textContent = state.matches.filter((match) => match.result).length;
    renderSummary();
  }

  function renderMatch(match) {
    const node = template.content.firstElementChild.cloneNode(true);
    node.querySelector(".kickoff").textContent = `${formatDate(tomorrow)} ${match.kickoffTime}`;
    node.querySelector(".home-name").textContent = match.homeTeam;
    node.querySelector(".away-name").textContent = match.awayTeam;

    node.querySelector(".remove-match").addEventListener("click", () => {
      state.matches = state.matches.filter((item) => item.id !== match.id);
      saveMatches();
      render();
    });

    node.querySelectorAll(".pick-button").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.result === match.result);
      button.addEventListener("click", () => updateMatch(match.id, { result: button.dataset.result }));
    });

    const homeScore = node.querySelector(".home-score");
    const awayScore = node.querySelector(".away-score");
    homeScore.value = match.homeScore;
    awayScore.value = match.awayScore;
    homeScore.addEventListener("input", () => updateMatch(match.id, { homeScore: cleanScore(homeScore.value) }));
    awayScore.addEventListener("input", () => updateMatch(match.id, { awayScore: cleanScore(awayScore.value) }));

    const confidence = node.querySelector(".confidence-range");
    const confidenceValue = node.querySelector(".confidence-value");
    confidence.value = match.confidence;
    confidenceValue.textContent = `${match.confidence}星`;
    confidence.addEventListener("input", () => {
      confidenceValue.textContent = `${confidence.value}星`;
      updateMatch(match.id, { confidence: Number(confidence.value) });
    });

    return node;
  }

  function renderSummary() {
    summaryBody.innerHTML = "";
    if (!state.matches.length) {
      const row = document.createElement("tr");
      row.innerHTML = '<td colspan="5">暂无预测</td>';
      summaryBody.appendChild(row);
      return;
    }

    state.matches
      .slice()
      .sort((a, b) => a.kickoffTime.localeCompare(b.kickoffTime))
      .forEach((match) => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${match.kickoffTime}</td>
          <td>${escapeHtml(match.homeTeam)} vs ${escapeHtml(match.awayTeam)}</td>
          <td>${match.result ? resultText[match.result] : "未选择"}</td>
          <td>${match.homeScore}:${match.awayScore}</td>
          <td>${match.confidence}星</td>
        `;
        summaryBody.appendChild(row);
      });
  }

  function updateMatch(id, patch) {
    state.matches = state.matches.map((match) => (match.id === id ? { ...match, ...patch } : match));
    saveMatches();
    renderSummary();
    completeCount.textContent = state.matches.filter((match) => match.result).length;
  }

  function buildExportText() {
    const lines = [`世界杯比分预测`, `预测日期：${formatDate(today)}`, `比赛日期：${formatDate(tomorrow)}`, ""];
    state.matches
      .slice()
      .sort((a, b) => a.kickoffTime.localeCompare(b.kickoffTime))
      .forEach((match) => {
        lines.push(
          `${match.kickoffTime} ${match.homeTeam} vs ${match.awayTeam} | ${match.result ? resultText[match.result] : "未选择"} | ${match.homeScore}:${match.awayScore} | ${match.confidence}星`
        );
      });
    return lines.join("\n");
  }

  function loadMatches() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch (error) {
      return [];
    }
  }

  function saveMatches() {
    localStorage.setItem(storageKey, JSON.stringify(state.matches));
  }

  function addDays(date, amount) {
    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + amount);
    return nextDate;
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    }).format(date);
  }

  function cleanScore(value) {
    const number = Number.parseInt(value, 10);
    if (Number.isNaN(number) || number < 0) return 0;
    return Math.min(number, 20);
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, (char) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };
      return entities[char];
    });
  }

  function showToast(message) {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }
})();

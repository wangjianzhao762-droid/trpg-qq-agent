const typeNames = {
  worlds: "世界观",
  characters: "角色卡",
  events: "事件",
  locations: "地点",
  rules: "规则",
  items: "道具",
  npcs: "NPC"
};

const typeHints = {
  worlds: "写入背景、势力、时代、禁忌、核心冲突等内容。",
  characters: "写入角色姓名、身份、属性、技能、背景、秘密与关系。",
  events: "写入事件触发条件、经过、线索、后果和可选分支。",
  locations: "写入地点氛围、布局、NPC、线索、危险和可互动元素。",
  rules: "写入判定规则、投骰方式、失败代价、战斗或调查流程。",
  items: "写入道具外观、来源、效果、限制、代价和持有者。",
  npcs: "写入 NPC 姓名、性格、说话风格、背景故事、秘密与关系。"
};

const state = {
  type: "worlds",
  projectId: "",
  projects: [],
  entries: [],
  query: "",
  selectedId: "",
  chatHistory: []
};

const els = {
  tabs: [...document.querySelectorAll(".tab")],
  statusDot: document.querySelector("#statusDot"),
  statusText: document.querySelector("#statusText"),
  formTitle: document.querySelector("#formTitle"),
  formHint: document.querySelector("#formHint"),
  countText: document.querySelector("#countText"),
  form: document.querySelector("#entryForm"),
  entryId: document.querySelector("#entryId"),
  title: document.querySelector("#titleInput"),
  summary: document.querySelector("#summaryInput"),
  tags: document.querySelector("#tagsInput"),
  content: document.querySelector("#contentInput"),
  statsLabel: document.querySelector("#statsLabel"),
  stats: document.querySelector("#statsInput"),
  saveTip: document.querySelector("#saveTip"),
  newBtn: document.querySelector("#newBtn"),
  deleteBtn: document.querySelector("#deleteBtn"),
  projectSelect: document.querySelector("#projectSelect"),
  projectName: document.querySelector("#projectNameInput"),
  createProjectBtn: document.querySelector("#createProjectBtn"),
  search: document.querySelector("#searchInput"),
  list: document.querySelector("#entryList"),
  chatForm: document.querySelector("#chatForm"),
  chatInput: document.querySelector("#chatInput"),
  chatMessages: document.querySelector("#chatMessages"),
  clearChatBtn: document.querySelector("#clearChatBtn"),
  providerForm: document.querySelector("#providerForm"),
  baseUrl: document.querySelector("#baseUrlInput"),
  model: document.querySelector("#modelInput"),
  modelSelect: document.querySelector("#modelSelect"),
  apiKey: document.querySelector("#apiKeyInput"),
  systemPrompt: document.querySelector("#systemPromptInput"),
  providerTip: document.querySelector("#providerTip"),
  refreshModelsBtn: document.querySelector("#refreshModelsBtn")
};

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "content-type": "application/json" },
    ...options
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }
  return response.json();
}

async function checkHealth() {
  try {
    const health = await api("/api/health");
    els.statusDot.className = "dot ok";
    els.statusText.textContent = `已连接，OneBot：${health.oneBotClients}`;
  } catch {
    els.statusDot.className = "dot bad";
    els.statusText.textContent = "连接失败";
  }
}

async function loadEntries() {
  const query = state.projectId ? `?projectId=${encodeURIComponent(state.projectId)}` : "";
  state.entries = await api(`/api/library/${state.type}${query}`);
  if (state.selectedId) {
    const selected = state.entries.find((entry) => entry.id === state.selectedId);
    if (selected) fillForm(selected, false);
  }
  render();
}

async function loadProjects() {
  state.projects = await api("/api/projects");
  els.projectSelect.innerHTML = `<option value="">全部资料</option>${state.projects
    .map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`)
    .join("")}`;
  els.projectSelect.value = state.projectId;
}

function render() {
  const name = typeNames[state.type];
  els.formTitle.textContent = `${els.entryId.value ? "编辑" : "新增"}${name}`;
  els.formHint.textContent = typeHints[state.type];

  const isCharacter = state.type === "characters";
  els.statsLabel.style.display = isCharacter ? "block" : "none";

  const filtered = state.entries.filter(matchQuery);
  els.countText.textContent = `${filtered.length} 个条目`;

  if (filtered.length === 0) {
    els.list.innerHTML = `<div class="empty">暂无${name}文件</div>`;
    return;
  }

  els.list.innerHTML = filtered.map(renderEntry).join("");
}

function matchQuery(entry) {
  const query = state.query.trim().toLowerCase();
  if (!query) return true;
  return [entry.title, entry.summary, entry.content, ...(entry.tags || [])]
    .join("\n")
    .toLowerCase()
    .includes(query);
}

function renderEntry(entry) {
  const tags = (entry.tags || []).slice(0, 3).map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("");
  const active = entry.id === state.selectedId ? " active" : "";
  const statsHint = entry.stats ? `<span class="stats-badge">数值</span>` : "";
  return `
    <article class="file-item${active}" data-open="${entry.id}">
      <h3>${escapeHtml(entry.title)} ${statsHint}</h3>
      <p>${escapeHtml(entry.summary || "没有简述")}</p>
      <div class="tags">${tags}</div>
    </article>
  `;
}

function renderChat() {
  if (state.chatHistory.length === 0) {
    els.chatMessages.innerHTML = `<div class="message assistant">选择或创建一个资料文件，然后在下方和 AI 讨论、扩写或整理设定。</div>`;
    return;
  }

  els.chatMessages.innerHTML = state.chatHistory
    .map(
      (message) => `
      <div class="message ${message.role}">
        ${escapeHtml(message.content)}
      </div>
    `
    )
    .join("");
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

function resetForm() {
  state.selectedId = "";
  els.entryId.value = "";
  els.form.reset();
  els.saveTip.textContent = "";
  render();
}

function fillForm(entry, scroll = true) {
  state.selectedId = entry.id;
  els.entryId.value = entry.id;
  els.title.value = entry.title || "";
  els.summary.value = entry.summary || "";
  els.tags.value = (entry.tags || []).join(" ");
  els.content.value = entry.content || "";
  els.stats.value = entry.stats ? JSON.stringify(entry.stats, null, 2) : "";
  els.saveTip.textContent = "正在编辑已有条目";
  if (scroll) els.content.focus();
  render();
}

async function saveEntry(event) {
  event.preventDefault();
  const payload = {
    title: els.title.value,
    summary: els.summary.value,
    tags: els.tags.value,
    content: els.content.value,
    projectId: state.projectId
  };

  if (state.type === "characters" && els.stats.value.trim()) {
    try {
      payload.stats = JSON.parse(els.stats.value);
    } catch {
      els.saveTip.textContent = "数值系统 JSON 格式不正确";
      return;
    }
  }

  const id = els.entryId.value;
  if (id) {
    await api(`/api/library/${state.type}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    els.saveTip.textContent = "已更新";
  } else {
    await api(`/api/library/${state.type}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    els.saveTip.textContent = "已保存";
  }

  resetForm();
  await loadEntries();
}

async function createProject() {
  const name = els.projectName.value.trim();
  if (!name) return;
  const project = await api("/api/projects", {
    method: "POST",
    body: JSON.stringify({ name })
  });
  state.projectId = project.id;
  els.projectName.value = "";
  await loadProjects();
  resetForm();
  await loadEntries();
}

async function deleteEntry(id) {
  const entry = state.entries.find((item) => item.id === id);
  if (!entry) return;
  if (!confirm(`确定删除「${entry.title}」吗？`)) return;
  await api(`/api/library/${state.type}/${id}`, { method: "DELETE" });
  if (els.entryId.value === id) resetForm();
  await loadEntries();
}

async function loadProviderSettings() {
  const settings = await api("/api/ai/settings");
  els.baseUrl.value = settings.baseUrl || "";
  els.model.value = settings.model || "";
  els.systemPrompt.value = settings.systemPrompt || "";
  els.providerTip.textContent = settings.hasApiKey ? "已保存 Key" : "未保存 Key";
  const bypassInput = document.querySelector("#bypassInput");
  if (bypassInput) bypassInput.value = settings.bypassPreset || "";
}

async function saveProviderSettings(event) {
  event.preventDefault();
  const bypassInput = document.querySelector("#bypassInput");
  await api("/api/ai/settings", {
    method: "PUT",
    body: JSON.stringify({
      baseUrl: els.baseUrl.value,
      model: els.model.value,
      apiKey: els.apiKey.value,
      systemPrompt: els.systemPrompt.value,
      bypassPreset: bypassInput ? bypassInput.value : ""
    })
  });
  els.apiKey.value = "";
  els.providerTip.textContent = "接口已保存";
}

async function refreshModels() {
  els.providerTip.textContent = "正在获取模型列表";
  const result = await api("/api/ai/models");
  const models = result.models || [];
  els.modelSelect.innerHTML = models.length
    ? `<option value="">选择一个模型</option>${models.map((model) => `<option value="${escapeHtml(model.id)}">${escapeHtml(model.id)}</option>`).join("")}`
    : `<option value="">没有返回模型</option>`;
  els.providerTip.textContent = `已获取 ${models.length} 个模型`;
}

async function sendChat(event) {
  event.preventDefault();
  const message = els.chatInput.value.trim();
  if (!message) return;

  const context = currentContext();
  state.chatHistory.push({ role: "user", content: message });
  renderChat();
  els.chatInput.value = "";

  try {
    const result = await api("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({
        message,
        history: state.chatHistory.slice(0, -1),
        context
      })
    });
    state.chatHistory.push({ role: "assistant", content: result.reply });
  } catch (error) {
    state.chatHistory.push({ role: "assistant", content: `请求失败：${error.message}` });
  }
  renderChat();
}

function currentContext() {
  const entry = state.entries.find((item) => item.id === state.selectedId);
  if (!entry) return "";
  const lines = [
    `类型：${typeNames[entry.type] || typeNames[state.type]}`,
    `标题：${entry.title}`,
    `简述：${entry.summary}`,
    `标签：${(entry.tags || []).join("、")}`,
    `正文：\n${entry.content}`
  ];
  if (entry.stats) {
    lines.push(`数值系统：\n${JSON.stringify(entry.stats, null, 2)}`);
  }
  return lines.join("\n");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

els.tabs.forEach((tab) => {
  tab.addEventListener("click", async () => {
    state.type = tab.dataset.type;
    els.tabs.forEach((item) => item.classList.toggle("active", item === tab));
    resetForm();
    await loadEntries();
  });
});

els.form.addEventListener("submit", (event) => {
  saveEntry(event).catch((error) => {
    els.saveTip.textContent = `保存失败：${error.message}`;
  });
});

els.newBtn.addEventListener("click", resetForm);

els.deleteBtn.addEventListener("click", () => {
  if (!els.entryId.value) return;
  deleteEntry(els.entryId.value).catch((error) => alert(`删除失败：${error.message}`));
});

els.search.addEventListener("input", () => {
  state.query = els.search.value;
  render();
});

els.projectSelect.addEventListener("change", async () => {
  state.projectId = els.projectSelect.value;
  resetForm();
  await loadEntries();
});

els.createProjectBtn.addEventListener("click", () => {
  createProject().catch((error) => alert(`创建项目失败：${error.message}`));
});

els.list.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const item = target.closest("[data-open]");
  if (item instanceof HTMLElement) {
    const entry = state.entries.find((row) => row.id === item.dataset.open);
    if (entry) fillForm(entry);
  }
});

els.chatForm.addEventListener("submit", (event) => {
  sendChat(event).catch((error) => {
    state.chatHistory.push({ role: "assistant", content: `请求失败：${error.message}` });
    renderChat();
  });
});

els.clearChatBtn.addEventListener("click", () => {
  state.chatHistory = [];
  renderChat();
});

els.providerForm.addEventListener("submit", (event) => {
  saveProviderSettings(event).catch((error) => {
    els.providerTip.textContent = `保存失败：${error.message}`;
  });
});

els.refreshModelsBtn.addEventListener("click", () => {
  refreshModels().catch((error) => {
    els.providerTip.textContent = `获取失败：${error.message}`;
  });
});

els.modelSelect.addEventListener("change", () => {
  if (els.modelSelect.value) els.model.value = els.modelSelect.value;
});

const gmPersonaInput = document.querySelector("#gmPersonaInput");
const savePersonaBtn = document.querySelector("#savePersonaBtn");
const clearPersonaBtn = document.querySelector("#clearPersonaBtn");
const personaTip = document.querySelector("#personaTip");

async function loadGmPersona() {
  try {
    const data = await api("/api/gm-persona");
    gmPersonaInput.value = data.gmPersona || "";
  } catch { /* ignore */ }
}

savePersonaBtn.addEventListener("click", async () => {
  try {
    await api("/api/gm-persona", {
      method: "PUT",
      body: JSON.stringify({ gmPersona: gmPersonaInput.value })
    });
    personaTip.textContent = "人设已保存";
  } catch (error) {
    personaTip.textContent = `保存失败：${error.message}`;
  }
});

clearPersonaBtn.addEventListener("click", async () => {
  gmPersonaInput.value = "";
  try {
    await api("/api/gm-persona", {
      method: "PUT",
      body: JSON.stringify({ gmPersona: "" })
    });
    personaTip.textContent = "人设已清除";
  } catch (error) {
    personaTip.textContent = `清除失败：${error.message}`;
  }
});

loadGmPersona();

const bypassInput = document.querySelector("#bypassInput");
const saveBypassBtn = document.querySelector("#saveBypassBtn");
const clearBypassBtn = document.querySelector("#clearBypassBtn");
const bypassTip = document.querySelector("#bypassTip");

saveBypassBtn.addEventListener("click", async () => {
  try {
    await api("/api/ai/settings", {
      method: "PUT",
      body: JSON.stringify({ bypassPreset: bypassInput.value })
    });
    bypassTip.textContent = "预设已保存";
  } catch (error) {
    bypassTip.textContent = `保存失败：${error.message}`;
  }
});

clearBypassBtn.addEventListener("click", () => {
  bypassInput.value = "";
  bypassTip.textContent = "已清空，保存接口时生效";
});

checkHealth();
loadProjects().catch(() => {});
loadEntries().catch((error) => {
  els.list.innerHTML = `<div class="empty">加载失败：${escapeHtml(error.message)}</div>`;
});
loadProviderSettings().catch((error) => {
  els.providerTip.textContent = `加载失败：${error.message}`;
});
setInterval(checkHealth, 5000);

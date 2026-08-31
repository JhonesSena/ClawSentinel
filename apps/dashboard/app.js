const API = "/api";
const $ = (id) => document.getElementById(id);
let apiKey = localStorage.getItem("clawsentinel_api_key") || "";

async function api(path, init = {}) {
  if (!apiKey) throw new Error("missing_api_key");
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-clawsentinel-key": apiKey,
      ...(init.headers || {}),
    },
  });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

function runtimeBadge(status) {
  const cls = status === "online" ? "online" : status === "not_provisioned" ? "" : "warn";
  return `<span class="badge ${cls}">${status || "unknown"}</span>`;
}

async function loadHealth() {
  try {
    const res = await fetch(`${API}/health`);
    if (!res.ok) throw new Error("down");
    $("health").textContent = "API healthy";
    $("health").className = "pill ok";
  } catch {
    $("health").textContent = "API unavailable";
    $("health").className = "pill bad";
  }
}

async function loadData() {
  if (!apiKey) {
    $("keyDialog").showModal();
    return;
  }

  try {
    const [agents, events, approvals] = await Promise.all([
      api("/v1/agents"),
      api("/v1/events?limit=20"),
      api("/v1/approvals"),
    ]);

    $("s-agents").textContent = agents.length;
    $("s-online").textContent = agents.filter((a) => a.runtime_status === "online").length;
    $("s-fallbacks").textContent = agents.filter((a) => a.configured_model && a.effective_model && a.configured_model !== a.effective_model).length;
    $("s-approvals").textContent = approvals.filter((a) => a.status === "pending").length;

    $("agentRows").innerHTML = agents.length ? agents.map((a) => `
      <tr>
        <td><strong>${escapeHtml(a.name)}</strong><small>${escapeHtml(a.agent_key)}</small></td>
        <td><span class="badge">${escapeHtml(a.business_status)}</span></td>
        <td>${runtimeBadge(a.runtime_status)}</td>
        <td>${escapeHtml(a.configured_model || "—")}</td>
        <td>${a.configured_model && a.effective_model && a.configured_model !== a.effective_model ? `<span class="badge warn">${escapeHtml(a.effective_model)}</span>` : escapeHtml(a.effective_model || "—")}</td>
        <td><span class="badge">${escapeHtml(a.control_mode || "normal")}</span></td>
      </tr>`).join("") : `<tr><td colspan="6" class="empty">No agents registered yet.</td></tr>`;

    $("eventList").innerHTML = events.length ? events.map((e) => `
      <div class="event">
        <time>${new Date(e.occurred_at).toLocaleTimeString()}</time>
        <div><strong>${escapeHtml(e.event_type)}</strong><small>${escapeHtml(e.agent_key)}${e.tool ? ` · ${escapeHtml(e.tool)}` : ""}${e.model ? ` · ${escapeHtml(e.model)}` : ""}</small></div>
        <span class="cost">$${Number(e.cost_usd || 0).toFixed(4)}</span>
      </div>`).join("") : `<p class="empty">No events recorded yet.</p>`;

    const pending = approvals.filter((a) => a.status === "pending");
    $("approvalList").innerHTML = pending.length ? pending.map((a) => `
      <div class="approval">
        <div><strong>#${a.id}</strong><small>${escapeHtml(a.agent_key)}</small></div>
        <div><strong>${escapeHtml(a.action)}</strong><small>${escapeHtml(a.tool || "no tool")} · ${escapeHtml(a.risk_level)}</small></div>
        <span class="badge warn">pending</span>
      </div>`).join("") : `<p class="empty">No pending approvals.</p>`;
  } catch (error) {
    if (String(error.message).includes("401") || String(error.message).includes("missing")) {
      apiKey = "";
      localStorage.removeItem("clawsentinel_api_key");
      $("keyDialog").showModal();
    }
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
}

$("refresh").addEventListener("click", loadData);
$("health").addEventListener("click", loadHealth);
$("saveKey").addEventListener("click", () => {
  const value = $("apiKey").value.trim();
  if (value) {
    apiKey = value;
    localStorage.setItem("clawsentinel_api_key", value);
    setTimeout(loadData, 50);
  }
});

loadHealth();
loadData();

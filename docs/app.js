// =========================================================================
// n8n AI & Data Automation Suite — Live Interactive Workflow Simulator
// =========================================================================

const WORKFLOWS = {
  lead: {
    filename: "01_ai_lead_qualifier_crm.json",
    repoUrl: "https://raw.githubusercontent.com/federicomoza/n8n-ai-automation-suite/main/workflows/01_ai_lead_qualifier_crm.json",
    descEs: "Califica leads entrantes por Webhook usando lógica Code + clasificador AI LLM y enruta a Slack/PostgreSQL CRM (Hot) o Email (Warm/Cold).",
    descEn: "Qualifies incoming Webhook leads via Code + AI LLM classifier and routes to Slack/PostgreSQL CRM (Hot) or Nurture Email (Warm/Cold).",
    presets: [
      {
        label: "🔥 Hot Enterprise Lead",
        payload: { company: "FinTech Bogota SAS", email: "cto@fintechbogota.co", budget_usd: 12000, team_size: 25, timeline: "immediate" },
      },
      {
        label: "❄️ Cold Small Lead",
        payload: { company: "Tienda Local", email: "info@tiendalocal.co", budget_usd: 400, team_size: 2, timeline: "exploring" },
      },
    ],
    linearNodes: [
      { id: "wh", type: "Webhook", name: "Webhook Lead Intake" },
      { id: "code", type: "Code JS", name: "Normalize & Pre-Score" },
      { id: "ai", type: "AI LLM", name: "AI Lead Classifier" },
      { id: "if", type: "IF Branch", name: "IF Score >= 75" },
    ],
    trueBranch: [
      { id: "slack", type: "Slack", name: "Slack Sales Alert" },
      { id: "pg", type: "PostgreSQL", name: "Postgres CRM Upsert" },
    ],
    falseBranch: [
      { id: "email", type: "Email", name: "Send Nurture Email" },
    ],
    evaluate(input) {
      const budget = Number(input.budget_usd || 0);
      const size = Number(input.team_size || 1);
      const score = Math.min(100, Math.round((budget >= 5000 ? 45 : 15) + (size >= 10 ? 30 : 10) + (input.timeline === "immediate" ? 20 : 5)));
      const isHot = score >= 75;
      const tier = isHot ? "HOT" : score >= 45 ? "WARM" : "COLD";
      return {
        branch: isHot ? "true" : "false",
        outputs: {
          wh: { received: true, payload: input },
          code: { ...input, baseScore: score, normalized_at: new Date().toISOString() },
          ai: { classification: tier, confidence: 0.94, recommended_pitch: isHot ? "Schedule Cloud & AI architecture call" : "Send starter guide" },
          if: { condition: "baseScore >= 75", baseScore: score, result: isHot },
          slack: { channel: "#sales-hot-leads", posted: true, text: `🔥 Hot Lead: ${input.company} (Score ${score})` },
          pg: { table: "crm_leads", operation: "UPSERT", status: "COMMITTED", lead_tier: tier },
          email: { to: input.email, template: "cloud_ai_nurture", queued: true },
        },
      };
    },
  },
  dq: {
    filename: "02_cloud_data_quality_monitor.json",
    repoUrl: "https://raw.githubusercontent.com/federicomoza/n8n-ai-automation-suite/main/workflows/02_cloud_data_quality_monitor.json",
    descEs: "Monitorea cada 6h la API de RetailGuard AI. Si el puntaje de Data Quality cae < 95% o hay pico de fraude, genera RCA con IA y alerta en Slack.",
    descEn: "Polls RetailGuard AI KPIs every 6h. If Data Quality drops < 95% or fraud spikes, generates an AI root-cause summary & Slack alert.",
    presets: [
      {
        label: "🚨 DQ Drop + Fraud Spike",
        payload: { dq_score_pct: 91.4, blocked_count: 14, gmv_cop: 575217191, top_city: "Bogota" },
      },
      {
        label: "✅ Healthy Medallion Run",
        payload: { dq_score_pct: 98.8, blocked_count: 3, gmv_cop: 612000000, top_city: "Medellin" },
      },
    ],
    linearNodes: [
      { id: "cron", type: "Schedule", name: "Every 6 Hours" },
      { id: "http", type: "HTTP GET", name: "Fetch RetailGuard KPIs" },
      { id: "eval", type: "Code JS", name: "Evaluate DQ & Fraud" },
      { id: "if", type: "IF Branch", name: "IF Anomaly Detected" },
    ],
    trueBranch: [
      { id: "rca", type: "AI LLM", name: "AI Root-Cause Summary" },
      { id: "slack", type: "Slack", name: "Slack Incident Alert" },
    ],
    falseBranch: [
      { id: "s3", type: "AWS S3", name: "Archive Healthy Snapshot" },
    ],
    evaluate(input) {
      const dq = Number(input.dq_score_pct ?? 95);
      const blocked = Number(input.blocked_count ?? 0);
      const anomaly = dq < 95 || blocked >= 10;
      return {
        branch: anomaly ? "true" : "false",
        outputs: {
          cron: { triggered_at: new Date().toISOString(), timezone: "America/Bogota" },
          http: { statusCode: 200, endpoint: "/kpis/executive", body: input },
          eval: { dq_score_pct: dq, blocked_count: blocked, anomaly },
          if: { condition: "dq < 95 || blocked >= 10", anomaly },
          rca: { root_cause: "Duplicate tx_id burst + velocity spike in Bogota", action: "Inspect dq_quarantine & enforce rate-limit" },
          slack: { channel: "#data-ops-alerts", severity: "HIGH", notified: true },
          s3: { bucket: "retailguard-ai-prod-medallion", key: "dq_snapshots/healthy.json", stored: true },
        },
      };
    },
  },
  rag: {
    filename: "03_rag_document_ingestion_pipeline.json",
    repoUrl: "https://raw.githubusercontent.com/federicomoza/n8n-ai-automation-suite/main/workflows/03_rag_document_ingestion_pipeline.json",
    descEs: "Ingesta automática de documentos Markdown hacia el backend FastAPI RAG (/ingest) con división en chunks y notificación en Slack.",
    descEn: "Automated Markdown document ingestion into the FastAPI RAG backend (/ingest) with chunking and Slack team confirmation.",
    presets: [
      {
        label: "📄 Cloud Runbook Doc",
        payload: { source: "aws_security_runbook.md", content: "Always enable SSE-S3 encryption.\n\nBlock public bucket access.\n\nUse least-privilege IAM roles." },
      },
      {
        label: "⚠️ Empty Payload",
        payload: { source: "blank_draft.md", content: "" },
      },
    ],
    linearNodes: [
      { id: "wh", type: "Webhook", name: "Webhook Doc Trigger" },
      { id: "chunk", type: "Code JS", name: "Clean & Chunk Text" },
      { id: "post", type: "HTTP POST", name: "POST FastAPI /ingest" },
      { id: "if", type: "IF Branch", name: "IF Chunks Added > 0" },
    ],
    trueBranch: [
      { id: "slack", type: "Slack", name: "Slack Knowledge Synced" },
    ],
    falseBranch: [
      { id: "warn", type: "Code JS", name: "Log Empty Warning" },
    ],
    evaluate(input) {
      const content = String(input.content || "").trim();
      const chunks = content ? content.split(/\n\s*\n/).filter(Boolean).length : 0;
      return {
        branch: chunks > 0 ? "true" : "false",
        outputs: {
          wh: { source: input.source, bytes: content.length },
          chunk: { source: input.source, chunk_estimate: chunks, content },
          post: { endpoint: "/ingest", chunks_added: chunks, total_chunks: 18 + chunks },
          if: { condition: "chunks_added > 0", chunks_added: chunks, result: chunks > 0 },
          slack: { channel: "#ai-knowledge-ops", message: `📚 Indexed ${chunks} chunks from ${input.source}` },
          warn: { status: "SKIPPED_EMPTY", source: input.source },
        },
      };
    },
  },
};

const i18n = {
  es: {
    subtitle: "Simulador interactivo de flujos n8n con IA, Webhooks, PostgreSQL y AWS",
    portfolio: "Portafolio",
    triggerTitle: "Trigger Payload & Escenarios",
    downloadJson: "⬇ Descargar .json",
    payloadLbl: "JSON de Entrada (Editable)",
    runBtn: "▶ Execute Workflow",
    inspectorTitle: "Inspector de Nodo (Input → Output JSON)",
  },
  en: {
    subtitle: "Interactive n8n workflow simulator with AI, Webhooks, PostgreSQL & AWS",
    portfolio: "Portfolio",
    triggerTitle: "Trigger Payload & Scenarios",
    downloadJson: "⬇ Download .json",
    payloadLbl: "Input JSON (Editable)",
    runBtn: "▶ Execute Workflow",
    inspectorTitle: "Node Inspector (Input → Output JSON)",
  },
};

let lang = "es";
let activeWfKey = "lead";
let lastOutputs = {};

function renderWorkflowUI() {
  const wf = WORKFLOWS[activeWfKey];
  document.getElementById("wfDesc").textContent = lang === "es" ? wf.descEs : wf.descEn;
  document.getElementById("canvasTitle").textContent = wf.filename;

  const presetRow = document.getElementById("presetRow");
  presetRow.innerHTML = wf.presets
    .map((p, idx) => `<button class="chip-btn" data-preset-idx="${idx}" type="button">${p.label}</button>`)
    .join("");
  presetRow.querySelectorAll("[data-preset-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById("payloadEditor").value = JSON.stringify(wf.presets[Number(btn.dataset.presetIdx)].payload, null, 2);
    });
  });

  document.getElementById("payloadEditor").value = JSON.stringify(wf.presets[0].payload, null, 2);

  const nodeHtml = (n) => `
    <button class="n8n-node" id="node-${n.id}" data-node-id="${n.id}" type="button">
      <span class="node-type">${n.type}</span>
      <span class="node-name">${n.name}</span>
      <span class="node-ms" id="ms-${n.id}">ready</span>
    </button>`;

  document.getElementById("nodeCanvas").innerHTML = `
    <div class="flow-row">${wf.linearNodes.map(nodeHtml).join('<span class="arrow">→</span>')}</div>
    <div class="branch-split">
      <div class="branch-lane">
        <span class="lane-tag">TRUE BRANCH</span>
        ${wf.trueBranch.map(nodeHtml).join("")}
      </div>
      <div class="branch-lane">
        <span class="lane-tag">FALSE BRANCH</span>
        ${wf.falseBranch.map(nodeHtml).join("")}
      </div>
    </div>`;

  document.querySelectorAll(".n8n-node").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".n8n-node").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      const nid = btn.dataset.nodeId;
      document.getElementById("inspectedNodeName").textContent = btn.querySelector(".node-name").textContent;
      document.getElementById("nodeInspector").textContent = JSON.stringify(lastOutputs[nid] || { status: "Click Execute Workflow to inspect live output" }, null, 2);
    });
  });

  executeWorkflow();
}

function executeWorkflow() {
  const wf = WORKFLOWS[activeWfKey];
  let parsed = {};
  try {
    parsed = JSON.parse(document.getElementById("payloadEditor").value);
  } catch (err) {
    document.getElementById("execStatus").textContent = "INVALID JSON";
    return;
  }

  const res = wf.evaluate(parsed);
  lastOutputs = res.outputs;
  const activeBranch = res.branch === "true" ? wf.trueBranch : wf.falseBranch;
  const skippedBranch = res.branch === "true" ? wf.falseBranch : wf.trueBranch;
  const seq = [...wf.linearNodes, ...activeBranch];

  document.querySelectorAll(".n8n-node").forEach((el) => {
    el.classList.remove("done", "running", "skipped", "selected");
  });
  skippedBranch.forEach((n) => {
    document.getElementById(`node-${n.id}`)?.classList.add("skipped");
    const msEl = document.getElementById(`ms-${n.id}`);
    if (msEl) msEl.textContent = "skipped";
  });

  let totalMs = 0;
  seq.forEach((n, idx) => {
    const ms = 18 + ((idx * 27 + n.name.length * 7) % 65);
    totalMs += ms;
    setTimeout(() => {
      const el = document.getElementById(`node-${n.id}`);
      if (!el) return;
      el.classList.add("done");
      document.getElementById(`ms-${n.id}`).textContent = `✓ ${ms} ms`;
      if (idx === seq.length - 1) {
        el.classList.add("selected");
        document.getElementById("inspectedNodeName").textContent = n.name;
        document.getElementById("nodeInspector").textContent = JSON.stringify(lastOutputs[n.id], null, 2);
        document.getElementById("execSummary").textContent = `${totalMs} ms · ${seq.length} nodes (${res.branch.toUpperCase()})`;
        const st = document.getElementById("execStatus");
        st.textContent = "SUCCESS";
        st.classList.add("ok");
      }
    }, idx * 140);
  });
}

document.querySelectorAll(".wf-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".wf-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeWfKey = btn.dataset.wf;
    renderWorkflowUI();
  });
});

document.getElementById("runWorkflowBtn").addEventListener("click", executeWorkflow);

document.getElementById("downloadJsonBtn").addEventListener("click", () => {
  const wf = WORKFLOWS[activeWfKey];
  window.open(wf.repoUrl, "_blank", "noopener,noreferrer");
});

document.getElementById("langBtn").addEventListener("click", () => {
  lang = lang === "es" ? "en" : "es";
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (i18n[lang][k]) el.textContent = i18n[lang][k];
  });
  document.getElementById("wfDesc").textContent = lang === "es" ? WORKFLOWS[activeWfKey].descEs : WORKFLOWS[activeWfKey].descEn;
});

renderWorkflowUI();

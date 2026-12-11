# ⚡ n8n AI & Data Automation Suite

> **ES:** Suite de automatización de workflows en **n8n** lista para importar y auto-hospedar con **Docker Compose + PostgreSQL**. Incluye **3 workflows JSON reales** (*AI Lead Qualifier & CRM*, *Cloud Data Quality & Fraud Monitor*, y *RAG Document Ingestion*), validador automático de esquemas y secretos en CI, y un **Simulador Interactivo de Workflows en vivo**.  
> **EN:** Production **n8n** AI & Data automation suite ready to import and self-host via **Docker Compose + PostgreSQL**. Includes **3 importable workflow JSONs** (*AI Lead Qualifier & CRM*, *Cloud DQ & Fraud Monitor*, *RAG Document Ingestion*), automated Python CI schema/graph/secret validation, and a **Live Interactive Workflow Simulator**.

🚀 **Live Interactive n8n Simulator / Probar Workflows en vivo:** **https://federicomoza.github.io/n8n-ai-automation-suite/**

![n8n](https://img.shields.io/badge/n8n-Workflows-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4479A1?style=for-the-badge&logo=postgresql&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

---

## 🏗️ Arquitectura de Automatización / Automation Architecture

```mermaid
flowchart LR
    W1["01 Webhook Lead Intake"] --> C1["Normalize & Score"] --> AI1["AI Classifier (LLM)"] --> IF1{"Score >= 75?"}
    IF1 -->|True| SLK1["Slack Sales Alert + Postgres CRM"]
    IF1 -->|False| EML1["Nurture Email"]

    CRON["02 Schedule (6h)"] --> API2["GET RetailGuard /kpis/executive"] --> IF2{"DQ < 95% or Spike?"}
    IF2 -->|True| AI2["AI Root-Cause + Slack Incident"]
    IF2 -->|False| S3["Archive S3 Snapshot"]

    W3["03 Webhook Doc Trigger"] --> CH3["Chunk Markdown"] --> RAG3["POST FastAPI /ingest"] --> SLK3["Slack Synced"]
```

---

## 📦 Workflows Importables / Importable Workflows

| Workflow | Trigger | Integraciones / Integrations | Archivo / File |
| :--- | :--- | :--- | :--- |
| **01 · AI Lead Qualifier & CRM** | Webhook `POST /lead-intake` | OpenAI LLM, IF Branch, Slack, PostgreSQL | [`01_ai_lead_qualifier_crm.json`](workflows/01_ai_lead_qualifier_crm.json) |
| **02 · Cloud DQ & Fraud Monitor** | Schedule (Every 6h) | RetailGuard FastAPI, AI RCA, Slack, AWS S3 | [`02_cloud_data_quality_monitor.json`](workflows/02_cloud_data_quality_monitor.json) |
| **03 · RAG Document Ingestion** | Webhook `POST /rag-ingest` | Markdown Chunker, FastAPI RAG `/ingest`, Slack | [`03_rag_document_ingestion_pipeline.json`](workflows/03_rag_document_ingestion_pipeline.json) |

---

## 🚀 Inicio Rápido / Quickstart

### 1. Auto-hospedar n8n + PostgreSQL / Self-host locally
```bash
cp .env.example .env
docker compose up -d
# Abrir n8n / Open n8n: http://localhost:5678
# Importa cualquiera de los JSON desde ./workflows
```

### 2. Validar workflows y correr pruebas / Validate & test
```bash
python -m unittest discover -s tests -v
python scripts/validate_workflows.py
```

---

## 👤 Autor / Author

**Federico Moza (Federico Molano)** — Junior Developer · Cloud Engineer (AWS) · AI Engineer · Data & Power BI Engineer  
🎓 Egresado — Universidad Sergio Arboleda · 🌐 [federicomoza.github.io](https://federicomoza.github.io)

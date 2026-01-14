# Task Summarizer 📝✨

A full-stack web app that turns messy task lists into clean, structured summaries using **local LLMs via Ollama**.

Users can paste tasks (or pull them from Google Docs / Sheets), and the app extracts:
- Actionable tasks
- Deadlines (if present)
- Priority groupings
- Suggested next steps  
—all formatted in readable markdown.

---

## 🚀 Features

- 🧠 **AI-powered task summarization** (LLaMA 3 via Ollama)
- 📄 Import tasks from **Google Docs**
- 📊 Import tasks from **Google Sheets**
- ⚡ Local inference (no cloud API calls required)
- 🖥️ React frontend + Node/Express backend
- 🔐 OAuth-based Google authentication

---

## 🛠 Tech Stack

**Frontend**
- React
- Axios

**Backend**
- Node.js
- Express
- Google APIs (Docs & Sheets)
- Ollama (LLaMA 3)
- node-fetch

---

## 📦 Prerequisites

- Node.js (v18+)
- Ollama installed locally  
  👉 https://ollama.com
- LLaMA 3 pulled locally:
  ```bash
  ollama pull llama3

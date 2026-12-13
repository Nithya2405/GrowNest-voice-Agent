# GrowNest Voice Agent

An AI-powered voice assistant and conversational CRM platform designed for real-time call handling, automated transcript logging, lead extraction, and customer intelligence.

## 📸 Application Screenshots

### Dashboard & Overview
![Dashboard Overview](./public/assets/aistudio/v2-dashboard.png)

### Live Voice Call Interface
| Live Call Session | Active Agent Interaction |
| :---: | :---: |
| ![Live Call View](./public/assets/aistudio/v2-live-call.png) | ![Live Call Controls](./public/assets/aistudio/r4-live-call.png) |

### Voice & Agent Configuration
| Voice & Audio Settings | Agent Focus & Style |
| :---: | :---: |
| ![Voice Settings](./public/assets/aistudio/r6-settings-voice.png) | ![Focus Style](./public/assets/aistudio/r7-focus-style.png) |

---

## ✨ Key Features

- **Real-Time Voice Agent (`LiveCallScreen`)**: Conduct interactive voice calls with real-time audio visualization, live transcription, and dynamic conversation tracking.
- **Automated Lead Extraction**: Automatically captures, scores, and extracts qualified leads from call transcripts into a structured pipeline (`LeadsScreen`, `LeadDetailScreen`).
- **Customer Relationship Management**: Full CRUD management for customer profiles, interaction timelines, and call logs (`CustomersScreen`, `CustomerDetailScreen`).
- **Call History & Transcripts**: Searchable archive of past calls with detailed dialog views, audio playback metadata, and full conversation transcripts (`CallHistoryScreen`, `CallDetailDialog`).
- **Analytics & Performance Insights**: Visual dashboards tracking call volumes, outcome distributions, lead conversion metrics, and agent performance (`AnalyticsScreen`).
- **Customizable Agent Behavior**: Configure voice profiles, conversational focus styles, and system parameters directly from the UI (`SettingsScreen`).

---

## 🛠️ Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend / Server**: Node.js / Bun (`server.ts`)
- **Data & Domain Utilities**: Python helper modules for call, customer, lead, and transcript extraction (`public/assets/aistudio/`)
- **Package Manager**: Bun (`bun.lock`) / npm

---

## 📂 Project Structure

```text
GrowNest-voice-Agent-main/
├── public/
│   └── assets/aistudio/        # UI screenshots & Python extraction/data modules
├── src/
│   ├── components/
│   │   ├── calls/              # Call rows & transcript detail modals
│   │   ├── charts/             # Analytics donut & volume performance charts
│   │   ├── customers/          # Add & edit customer modals
│   │   ├── layout/             # AppShell, Sidebar, and TopBar navigation
│   │   └── ui/                 # Reusable primitives (ScoreRing, StatusPill, KpiStatCard)
│   ├── data/                   # Mock datasets & seed records
│   ├── screens/                # Core views (Dashboard, LiveCall, Leads, Customers, Analytics, Settings)
│   ├── types/                  # TypeScript domain models
│   └── utils/                  # API clients, formatters, storage & unit tests
├── server.ts                   # Backend API & real-time server entry point
├── package.json
└── vite.config.ts

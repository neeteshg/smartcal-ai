# SmartCal.ai 📅🧠

**An AI-powered calendar companion for students that goes far beyond scheduling.**

🔗 **Live Demo:** [smartcalai.lovable.app](https://smartcalai.lovable.app/)

SmartCal.ai sits on top of your existing Google Calendar and transforms it from a passive notebook into a proactive, intelligent time-management co-pilot — complete with voice input, conflict resolution, burnout prevention, and smart meal/study planning.

---

## ✨ Key Features

| Feature | What It Does |
| :--- | :--- |
| 🎙️ **Voice Event Creation** | Say *"Study Bio tomorrow at 5 PM"* — the NLP engine parses title, date, time, and event type automatically |
| ⚔️ **AI Conflict Resolution** | Detects scheduling overlaps in real-time and offers one-tap fixes: reschedule, shorten, or force-add |
| 🔋 **Calendar Health Score** | A live `/10` score that tracks focus blocks, break frequency, and recovery time to prevent burnout |
| 🍔 **Smart Meal Planner** | Analyzes schedule gaps, matches dietary preferences, and suggests campus dining locations with walk times |
| 📚 **Study Planner** | Turns empty time into structured review sessions with spaced-repetition and Pomodoro scheduling |
| 🔄 **Two-Way Google Sync** | Full bidirectional sync — events created here appear in Google Calendar, and vice versa |
| 📱 **Unified Responsive UI** | One codebase, one layout — desktop panels become mobile slide-overs seamlessly |
| ✅ **Task Manager** | Integrated task board with priority levels, due dates, and calendar event linking |

---

## 🏗️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 18 + TypeScript |
| **Build** | Vite |
| **Styling** | Tailwind CSS + shadcn/ui |
| **Animations** | Framer Motion |
| **State** | Zustand |
| **Auth & Backend** | Supabase (OAuth, DB) |
| **Calendar API** | Google Calendar v3 (REST) |
| **Voice** | Web Speech Recognition API |

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 18 and npm

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/lahiry-star-trojan/shounak.git
cd shounak

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

### Environment

The project uses Supabase for authentication and Google Calendar sync. The Supabase client is pre-configured in `src/integrations/supabase/client.ts`. To connect your own Supabase instance, update the URL and anon key there.

---

## 📂 Project Structure

```
src/
├── components/       # UI components (DayView, WeekView, AppLayout, VoiceCommandButton, etc.)
├── hooks/            # Custom React hooks (use-mobile, use-toast)
├── integrations/     # Supabase client configuration
├── lib/              # Core logic (conflict detection, health score, Google Calendar API, scheduling)
├── pages/            # Route-level pages (Index, Auth)
└── store/            # Zustand stores (calendar, tasks, profile, notifications, meals)
```

---

## 🧪 Testing

```bash
npm test          # Run tests once
npm run test:watch  # Watch mode
```

---

## 📄 License

This project is private.

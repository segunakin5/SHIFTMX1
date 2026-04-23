<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# ShiftMX Pro — Operational Infrastructure for Institutions

> Optimized workforce logistics and operational infrastructure for institutions — industry-agnostic scheduling, policy-vetted coordination, and institution-grade governance in one layer.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF.svg)](https://vitejs.dev/)
[![CI](https://github.com/Trvllr1/ShiftMX/actions/workflows/ci.yml/badge.svg)](https://github.com/Trvllr1/ShiftMX/actions)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## 📋 Overview

ShiftMX Pro is the operational backbone institutions run their workforce on. It unifies scheduling, shift exchange, absence management, equipment tracking, bulletins, meetings, time logging, and departmental scoping into a single layer — governed by your institution's policies and audited end-to-end.

Healthcare systems are the primary deployment vertical today. The same industry-agnostic core runs for school districts, higher-education departments, multi-site operators, and public-sector teams — no forks, no vertical rewrites. You configure policies; the engine enforces them.

**Module surface:** Schedule · Trades · RTO (Leave) · PickX (Claiming) · Equipment · Bulletin · Meetings · Time Log · Departments/Sites · Social Lounge.

### Key Features

- **🏛️ Institutional Governance Engine** — Pay-period boundaries, rest-hour minimums, blackout dates, trade caps, approval automation, and a full override audit trail. Your institution's rules, enforced automatically.
- **🏢 Multi-Department / Multi-Site by Design** — Scope access, policies, and views by department, site, or school. Not an add-on — a core primitive.
- **📊 Institution-wide Schedule Grid** — Interactive calendar views (week/month) across every department in one live surface.
- **🔄 Policy-Vetted Shift Exchange** — AI-assisted trade analysis checks each request against your ruleset; compliant swaps auto-approve, edge cases surface for review.
- **🏖️ Absence & Leave Management (RTO)** — Streamlined PTO, FMLA, sick, and bereavement workflows with live coverage-gap analysis.
- **📈 Command Dashboard** — Workforce analytics, coverage metrics, and compliance telemetry for administrators.
- **🔔 Real-Time Operational Telemetry** — Instant signal on trades, claims, approvals, and schedule changes.
- **🔐 Institutional Security** — Row-level data isolation per organization, encryption at rest and in transit, audit trail, SOC 2-aligned operational practices, XSS protection, TypeScript strict mode.

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** v18+
- **npm** v9+
- A **Supabase** project (free tier works)

### Installation

```bash
git clone https://github.com/Trvllr1/ShiftMX.git
cd ShiftMX
npm install
```

### Environment Setup

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_APP_ENV=development
```

### Development

```bash
npm run dev          # Start dev server on http://localhost:3000
npm run typecheck    # Run TypeScript strict checks
npm run lint         # ESLint
npm run test         # Vitest
npm run test:watch   # Vitest in watch mode
```

### Production Build

```bash
npm run build        # TypeScript check + Vite build
npm run preview      # Preview production build locally
```

---

## 🏗️ Technology Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 19** | UI framework with hooks and concurrent features |
| **TypeScript 5.8** | Strict-mode type safety |
| **Vite 6** | Build tool with HMR |
| **Tailwind CSS 4** | Utility-first styling via `@tailwindcss/vite` |
| **React Router 7** | Client-side routing with lazy loading |
| **TanStack React Query 5** | Server state management with caching |
| **Font Awesome 6** | Icon library |

### Backend & Auth
| Technology | Purpose |
|---|---|
| **Supabase** | PostgreSQL database, auth, edge functions |
| **Custom JWT** | Authentication via Supabase Auth |
| **Row Level Security** | Database access control |

### Quality & DevOps
| Technology | Purpose |
|---|---|
| **ESLint 9** | Flat config with TypeScript + React Hooks plugins |
| **Vitest 4** | Unit tests with React Testing Library |
| **GitHub Actions** | CI pipeline: lint → typecheck → test → build |
| **Docker** | Multi-stage build (Node → nginx) |
| **nginx** | Production serving with security headers |

---

## 📖 Usage Guide

### User Roles

| Role | Permissions |
|---|---|
| **EMPLOYEE** | View schedule, request trades, submit time off |
| **LEAD** | + Approve team requests |
| **MANAGER** | Full access: assignments, approvals, settings |
| **CI** | Limited management (Charge In-training) |
| **TRAVELER** | Contract employees, temporary access |
| **PER_DIEM** | On-call staff, flexible scheduling |

### Core Modules

#### 1. Dashboard
Coverage metrics for morning/evening/night shifts, availability monitoring, recent notifications, department statistics.

#### 2. Schedule Management
- **Week/Month Views** with date navigation
- **Search** to filter by employee name
- **Right-click Context Menu** for shift actions
- **Color Coding**: Green (available), Red (busy), Gray (normal)
- **Export**: Personal calendar (ICS) or department manifest (CSV)

#### 3. Shift Trading
1. Right-click a shift → "Request Shift Trade"
2. AI analyzes for labor law compliance, policy adherence, fatigue risk
3. Results: SAFE / WARNING / BLOCKED
4. Target employee notified → Manager approves

#### 4. Time Off Requests (RTO)
PTO, Vacation, FMLA, UTO, Sick Leave, Jury Duty, Bereavement — with date validation, conflict detection, and manager approval workflow.

#### 5. PickX (Free Shifts)
Browse and claim open shifts with instant confirmation.

#### 6. Notifications
Trade proposals, manager decisions, schedule updates — mark as read/unread.

---

## ⚙️ Configuration

### Swap Rules (Settings Tab)

```typescript
{
  minLeadTimeHours: 24,
  allowHolidaySwaps: false,
  allowCrossGroupSwaps: true,
  requireLeadApproval: true,
  nonTradableLocations: ['On-Call']
}
```

---

## 📁 Project Structure

```
ShiftMX/
├── App.tsx                    # Main application component
├── index.tsx                  # Entry point (providers, routing)
├── index.html                 # HTML shell
├── types.ts                   # Core TypeScript interfaces
├── constants.ts               # Mock data & configuration
├── components/                # UI components
│   ├── ContextMenu.tsx
│   ├── ErrorBoundary.tsx      # (src/)
│   ├── LoadingSpinner.tsx     # (src/)
│   ├── Toast.tsx              # (src/)
│   └── ...modals
├── services/
│   └── geminiService.ts       # AI trade analysis (local fallback)
├── src/
│   ├── contexts/AuthContext.tsx
│   ├── hooks/useQueries.ts    # React Query hooks
│   ├── lib/supabase.ts        # Supabase client
│   ├── pages/LoginPage.tsx
│   ├── services/api.ts        # Supabase API layer
│   ├── styles/app.css         # Tailwind entry
│   ├── test/                  # Vitest tests
│   ├── types/database.ts      # Supabase DB types
│   └── utils/sanitize.ts      # Input sanitization
├── .github/workflows/ci.yml   # GitHub Actions CI
├── Dockerfile                 # Multi-stage Docker build
├── nginx.conf                 # Production server config
├── eslint.config.js           # ESLint 9 flat config
├── vitest.config.ts           # Test configuration
└── vite.config.ts             # Build config + Tailwind plugin
```

---

## 🔐 Security

- **No API keys in client bundle** — Gemini key server-side only
- **Input sanitization** — HTML stripping, XSS prevention, regex escaping
- **TypeScript strict mode** — No implicit any, strict null checks
- **nginx security headers** — X-Frame-Options, X-Content-Type-Options, CSP
- **Supabase RLS** — Row-level security for database access
- **Auth gate** — All routes require authentication

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Standards
- TypeScript strict mode
- Functional components with hooks
- WCAG 2.1 AA accessibility
- Descriptive commit messages (conventional commits)

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 🗺️ Roadmap

- [ ] Split App.tsx into page components
- [ ] Add Font Awesome via npm (replace CDN)
- [ ] Supabase Edge Function for AI analysis
- [ ] Multi-language support (i18n)
- [ ] Dark/Light theme toggle
- [ ] Email & SMS notifications
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Integration with HR systems

---

<div align="center">
  <strong>Built with ❤️ for teams everywhere</strong>
  <br />
  <sub>Making shift management smarter, one swap at a time.</sub>
</div>
# Product Requirements Document: BanKing

**Version:** 1.0
**Status:** Draft
**Last Updated:** 2026-01-23

---

## 1. Product Overview

**BanKing** is a secure, local-only personal finance dashboard for German banking customers. It syncs account data from DKB via API (and later supports other banks), persists data locally using Next.js server-side file storage, and provides rich analytics with zero cloud dependency.

### 1.1 Design Philosophy

- **Privacy-first:** All data stays on the user's machine. No cloud, no external database.
- **Minimal configuration:** User pastes API credentials into a local config file; no login UI.
- **Extensible:** Clean unified banking interface allows adding new bank integrations without touching core logic.
- **Modern UX:** The Vivid design system (calm dark-first surfaces, one violet accent, colour tied to meaning) with responsive design (mobile & desktop). Spec: [DESIGN-SYSTEM.md](design/redesign/DESIGN-SYSTEM.md).

---

## 2. Functional Requirements

### 2.1 Core Features

| ID  | Feature                 | Description                                                                                      |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| F1  | Multi-Bank Support      | DKB (primary, multiple accounts) + Deutsche Bank (future)                                        |
| F2  | Auto-Sync               | Fetch accounts, transactions, and balances from DKB API on app start                             |
| F3  | Balance History         | Store balances on each sync to build historical chart data                                       |
| F4  | Total Balance           | Aggregated balance across all accounts                                                           |
| F5  | Balance History Chart   | Line/area chart showing balance over time                                                        |
| F6  | Income vs Expenses      | Breakdown of money in vs money out per period                                                    |
| F7  | Spending Categorization | Auto-categorize transactions (groceries, bills, rent, etc.)                                      |
| F8  | Transaction Filtering   | Filter by date range, category, account, amount                                                  |
| F9  | Date Range Selection    | Flexible custom date picker with presets (7d, 30d, This Month, Last Month, This Year, Last Year) |
| F10 | Average Monthly Metrics | Rolling averages for income, expenses, savings                                                   |
| F11 | Demo Mode               | UI toggle to explore dashboard with sample data (no DKB connection needed)                       |
| F12 | Local Persistence       | LowDB file-based storage via Next.js server actions                                              |
| F13 | Global Account Filter   | KPIs and Charts respect a global "Account Context" (All, Single, or Multi-select)                |

### 2.2 Extended KPI Metrics (Research-Driven)

Based on personal finance analytics research, the following additional metrics provide significant value:

| ID  | Metric                    | Definition                                   | Calculation                                   | Visualization                             |
| --- | ------------------------- | -------------------------------------------- | --------------------------------------------- | ----------------------------------------- |
| K1  | Monthly Cash Flow         | Net surplus/deficit per month                | Income - Expenses                             | **Trend Bar Chart** (Green/Red bars)      |
| K2  | Savings Rate              | % of income retained                         | (Income - Expenses) / Income \* 100           | **Radial Progress / Donut** (Target: 20%) |
| K3  | Personal Burn Rate        | Speed of spending beyond earnings            | Expenses - Income (when negative cash flow)   | **Sparkline / Text Alert** (Red text)     |
| K4  | Emergency Fund Coverage   | Months of expenses covered by liquid balance | Total Balance / Avg Monthly Expenses          | **Gauge Widget** (Green zone > 3 months)  |
| K5  | Expense Volatility        | Stability of monthly spending                | Std deviation of monthly expenses             | **Line Chart** (Variance area)            |
| K6  | Income Stability          | Consistency of income sources                | Std deviation of monthly income               | **Line Chart** (Stability trend)          |
| K7  | Top Spending Categories   | Ranked breakdown of where money goes         | Category totals, sorted descending            | **Horizontal Bar Chart / List**           |
| K8  | Recurring Expenses Ratio  | % of spend that is fixed/recurring           | Recurring / Total Expenses \* 100             | **Stacked Bar** (Fixed vs. Variable)      |
| K9  | Discretionary Spend Ratio | % of spend that is optional                  | Discretionary / Total Expenses \* 100         | **Pie Chart**                             |
| K10 | Month-over-Month Trend    | Spending trajectory                          | (This Month - Last Month) / Last Month \* 100 | **Indicator Arrow** (Green/Red %)         |
| K11 | Largest Single Expense    | Biggest transaction in period                | max(transaction.amount) where amount < 0      | **Text Highight / Card**                  |
| K12 | Daily Average Spend       | Average daily outflow                        | Total Expenses / Days in Period               | **Big Number Display**                    |

### 2.3 Behavioral Insights Metrics (New)

These metrics focus on user habits, timing, and financial resilience, visualized in the "Insights" view.

| ID  | Metric                         | Definition                                    | Calculation                                                   | Visualization                                 |
| --- | ------------------------------ | --------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------- |
| B1  | Weekend vs. Weekday Spender    | Spending intensity comparison                 | Sat/Sun Total vs. Mon-Fri Total (Normalized by day count)     | **Bar Chart / Heatmap** (2 bars side-by-side) |
| B2  | Financial Pulse (Payday Spike) | Spending velocity relative to income arrival  | Daily spend graph overlaid with income events                 | **Sparkline** with peak markers               |
| B3  | Safety Net Coverage            | How long you can survive on current liquidity | Total Liquid Assets / (Avg Monthly Expenses - Discretionary)  | **Gauge / Shield Icon** (Months)              |
| B4  | Recurring Expense Ratio        | "Subscription Bloat" indicator                | (Recurring Transactions + Subscriptions) / Total Expenses     | **Stacked Bar** (Fixed vs. Variable)          |
| B5  | Impulse Purchase Potential     | High-value transactions in "Wants" categories | Count/Sum of transactions > X EUR in discretionary categories | **Scatter Plot** (Amount vs. Time)            |

### 2.3 Demo Mode

- Toggle accessible from settings/header
- Generates realistic sample data: 2 accounts, 6 months of transactions
- Covers all categories with natural variance
- Allows full dashboard exploration without real credentials

### 2.4 AI Financial Assistant

A conversational analyst over the user's own local transaction data, available at `/assistant`. Bring-your-own-key (BYOK): the user configures a provider and model in Settings, and the assistant is unavailable until that's done.

| ID  | Feature                       | Description                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F14 | AI Chat Interface             | `/assistant` page: streaming conversational UI with 6 starter questions, message history persisted locally, Markdown-formatted answers, tool-activity indicators, and error recovery.                                                                                                                                                                                                               |
| F15 | Provider Configuration (BYOK) | Settings card to choose a provider (OpenAI, Anthropic, Google Gemini, or Ollama, which runs fully local/offline only when its Base URL points at a local instance — a remote Ollama Base URL sends requests over the network) and model, with a "Test Connection" check. Stored only in the local, gitignored `banking.config.json` — never committed, never sent anywhere but the chosen provider. |
| F16 | Generative Visualization      | The assistant can embed inline charts/tables in its replies, constrained to 5 validated spec types (bar, line, pie, stat, table) rendered with the app's existing ECharts theme — never arbitrary code or markup.                                                                                                                                                                                   |
| F17 | Read-Only Tool Access         | The assistant answers only by calling 15 read-only "tool" functions (account balances, category breakdowns, cash flow, recurring expenses, savings rate, etc.) over the local database — it has no ability to modify data, and every number it states must come from a tool result.                                                                                                                 |

---

## 3. Technical Architecture

### 3.1 Stack

| Layer         | Technology                                                                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | Next.js 16.1.4 (App Router, React 19)                                                                                                                          |
| Language      | TypeScript 5 (strict mode)                                                                                                                                     |
| Styling       | Tailwind CSS 4, shadcn/ui                                                                                                                                      |
| Validation    | Zod                                                                                                                                                            |
| Database      | LowDB (file-based JSON)                                                                                                                                        |
| CSV Parsing   | PapaParse (future, for Deutsche Bank)                                                                                                                          |
| Charts        | ECharts (via echarts-for-react)                                                                                                                                |
| Date Handling | date-fns                                                                                                                                                       |
| Currency      | currency.js or Intl.NumberFormat                                                                                                                               |
| Animations    | Framer Motion (motion)                                                                                                                                         |
| AI Assistant  | Vercel AI SDK (`ai` v7, `@ai-sdk/react` v4) + provider adapters (`@ai-sdk/openai` v4, `@ai-sdk/anthropic` v4, `@ai-sdk/google` v4, `ollama-ai-provider-v2` v4) |

### 3.2 Data Flow

```
┌─────────────────────────────────────────────────────────┐
│                    APP START                              │
│                                                          │
│  1. Read credentials from local config                   │
│  2. Call DKB API endpoints (server-side only)            │
│  3. Map DKB responses → Unified Interface (via Zod)     │
│  4. Persist to LowDB (accounts, transactions, balances) │
│  5. Serve dashboard via server components                │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                   UNIFIED INTERFACE                       │
│                                                          │
│  Account { id, name, type, institution, currency }       │
│  Transaction { id, accountId, date, amount, ... }        │
│  Balance { accountId, amount, date, currency }           │
│  Institution { id, name, adapter }                       │
└─────────────────────────────────────────────────────────┘
```

### 3.3 Unified Banking Interface

Inspired by Plaid's API structure but simplified for local use:

```typescript
// Core types (to be defined with Zod)
interface UnifiedAccount {
  id: string;
  externalId: string;
  institutionId: string;
  name: string;
  type: "checking" | "savings" | "credit" | "investment";
  currency: string; // "EUR"
}

interface UnifiedTransaction {
  id: string; // SHA256 hash for deduplication
  accountId: string;
  date: string; // ISO 8601
  amount: number; // Negative = expense, positive = income
  currency: string;
  description: string;
  counterparty: string;
  category?: string;
  raw: Record<string, unknown>; // Original bank data
}

interface UnifiedBalance {
  accountId: string;
  amount: number;
  currency: string;
  fetchedAt: string; // ISO 8601 timestamp
}

interface BankAdapter {
  institutionId: string;
  fetchAccounts(credentials: Credentials): Promise<UnifiedAccount[]>;
  fetchTransactions(
    accountId: string,
    credentials: Credentials
  ): Promise<UnifiedTransaction[]>;
  mapBalance(rawData: unknown): UnifiedBalance;
}
```

### 3.4 Directory Structure (Target)

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                    # Landing / redirect to dashboard
│   ├── (dashboard)/
│   │   ├── page.tsx                # Main dashboard
│   │   └── transactions/page.tsx   # Full transaction list with filters
│   └── api/
│       └── sync/route.ts           # Trigger DKB sync (server-side)
├── components/
│   ├── ui/                         # shadcn/ui primitives
│   ├── layout/                     # Header, Nav, Footer
│   ├── dashboard/                  # Dashboard widgets
│   │   ├── balance-chart.tsx
│   │   ├── income-expense-chart.tsx
│   │   ├── category-breakdown.tsx
│   │   ├── kpi-cards.tsx
│   │   ├── transaction-list.tsx
│   │   └── date-range-picker.tsx
│   └── filters/                    # Filter components
├── lib/
│   ├── db/
│   │   ├── index.ts                # LowDB setup
│   │   ├── schema.ts               # Database schema (Zod)
│   │   ├── backup.ts               # Pre-sync backup & OperationResult type
│   │   ├── storage.ts              # DB file path constants
│   │   └── seed.ts                 # Demo mode sample data
│   ├── banking/
│   │   ├── types.ts                # Unified interface types
│   │   ├── adapters/
│   │   │   ├── index.ts            # Adapter registry
│   │   │   └── dkb/
│   │   │       ├── api.ts          # DKB API client
│   │   │       ├── mapper.ts       # DKB → Unified mapping (Zod)
│   │   │       └── types.ts        # DKB-specific types
│   │   └── sync.ts                 # Orchestrates fetch + persist
│   ├── stats/
│   │   ├── calculations.ts         # KPI computations
│   │   └── categories.ts           # Category classification logic
│   └── utils.ts                    # Shared utilities
├── actions/
│   ├── sync.actions.ts             # Sync bank data
│   ├── transactions.actions.ts     # Query transactions
│   ├── accounts.actions.ts         # Query accounts
│   └── stats.actions.ts            # Compute statistics
├── hooks/
│   └── use-date-range.ts           # Date range state
├── types/
│   └── index.ts                    # Shared TypeScript types
└── config/
    └── credentials.ts              # Read local credentials file
```

### 3.5 Security Constraints

1. **Credential entry via local Settings UI only** - The `/settings` page allows the user to paste a fresh DKB session cookie and optional XSRF token, which a server action writes to the local `banking.config.json`. The privacy posture is fully preserved: the app runs on localhost only, the config file is gitignored and never leaves the machine, credentials are never transmitted to any cloud service, and the stored cookie is never read back into the UI (the field is write-only; only a masked status indicator is displayed).
2. **Server-side only sync** - DKB API calls happen exclusively in server actions/route handlers
3. **No data transmission** - Zero network calls except to DKB API during sync and during server-side connection testing (Test Connection)
4. **Local storage only** - LowDB 8 writes to project-local `data/db.jsonl` (an existing lowdb 7 `data/db.json` is migrated once and kept as `data/db.json.lowdb7-backup`)
5. **No cloud deployment** - App runs on `localhost` only

---

## 4. DKB API Integration

### 4.1 Required Endpoints

The following DKB API endpoints are needed (user to provide specifics):

1. **Accounts List** - Fetch all accounts for the user
2. **Account Balance** - Current balance per account
3. **Transactions** - Transaction history per account (with date range params)

### 4.2 Authentication

- Token-based auth (user provides token in config file)
- Token refresh mechanism (if applicable)

### 4.3 Sync Strategy

1. On app start (or manual trigger), fetch all accounts
2. **Create backup of current DB state** (snapshot the in-memory data to `data/db-backup.jsonl`)
3. For each account, fetch transactions since last sync date
4. Map responses through DKB adapter (Zod validation)
5. Deduplicate by SHA256 hash of key fields
6. Persist new transactions + current balances to LowDB

### 4.4 Backup & Recovery

- **Automatic pre-sync backup**: Before each sync, the current database is snapshotted to `data/db-backup.jsonl` (a lowdb 7 `data/db-backup.json` is still accepted by restore)
- **Schema-validated restore**: `restoreFromBackup()` server action validates backup against `DatabaseSchema` before accepting
- **Non-blocking**: Backup failures log a warning but never prevent sync from proceeding
- **Single-slot**: Only the most recent pre-sync state is preserved (last sync's backup)

---

## 5. UI/UX Requirements

### 5.1 Pages

| Page         | Purpose                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Dashboard    | Primary view with all charts, KPIs, and summary                                                                              |
| Transactions | Full searchable/filterable transaction table                                                                                 |
| Assistant    | Conversational AI financial analyst (`/assistant`) — streaming chat with inline charts/tables over the user's own local data |

### 5.2 Dashboard Layout

```
┌────────────────────────────────────────────────┐
│  Header: Logo | Nav | Demo Toggle | Theme      │
├────────────────────────────────────────────────┤
│  Date Range Picker | Account Context Selector  │
├────────────────────────────────────────────────┤
│  KPI Cards Row:                                │
│  [Balance] [Income] [Expenses] [Savings Rate]  │
├──────────────────────┬─────────────────────────┤
│  Balance History     │  Income vs Expenses     │
│  (Area Chart)        │  (Bar Chart)            │
├──────────────────────┼─────────────────────────┤
│  Spending by         │  Recent Transactions    │
│  Category (Donut)    │  (List with filters)    │
├──────────────────────┴─────────────────────────┤
│  Extended KPIs:                                │
│  [Cash Flow] [Burn Rate] [Emergency Coverage]  │
│  [Expense Volatility] [Daily Avg Spend]        │
└────────────────────────────────────────────────┘
```

### 5.3 Design System

- Vivid design system, version 2.2: [DESIGN-SYSTEM.md](design/redesign/DESIGN-SYSTEM.md) (tokens in `src/app/globals.css`, component styles as `.bk-*` classes in `src/styles/bk/`)
- Typefaces: Sora for display and numbers, DM Sans for body and tables
- shadcn/ui components as base, restyled to the spec
- Responsive: Mobile-first, 1-col stacked on small screens
- Motion: restrained and functional (see DESIGN-SYSTEM.md §10); no decorative entrance animations
- Averages and projections use complete months only (§5.5 of the spec)

### 5.3 App Structure & Navigation

The application uses a sidebar navigation (desktop) / bottom tab bar (mobile) structure:

1.  **Dashboard (Home)**
    - _Primary Goal:_ Instant financial health check.
    - _Included KPIs:_
      - **K1 Monthly Cash Flow** (Trend Bar)
      - **K2 Savings Rate** (Radial)
      - **K10 MoM Trend** (Indicator)
      - **K12 Daily Average** (Stat card)
    - _Components:_ Total Balance Chart, Recent Activity List.
2.  **Accounts**
    - _Primary Goal:_ Manage sources of funds.
    - _Components:_ List of bank connections, individual account balances/details.
3.  **Transactions**
    - _Primary Goal:_ Deep dive and categorization.
    - _Included KPIs:_
      - **K7 Top Spending Categories** (Filter view)
      - **K11 Largest Single Expense** (Highlight)
    - _Components:_ Searchable table, filters (Date, Category, Account), Bulk editing.
4.  **Insights (New)**
    - _Primary Goal:_ Behavioral analysis and trends.
    - _Included KPIs:_
      - **K3 Personal Burn Rate**
      - **K4 Emergency Fund Coverage** (Gauge)
      - **K5 Expense Volatility**
      - **K6 Income Stability**
      - **K8 Recurring Expenses Ratio**
      - **K9 Discretionary Spend Ratio**
      - **B1-B5** (All Behavioral Metrics: Weekend vs Weekday, Financial Pulse, etc.)
    - _Components:_ Weekend vs Weekday analysis, Category Breakdown (3D Donut), Recurring Expenses list, Safety Net Gauge.
5.  **Sandbox**
    - _Primary Goal:_ Explore "what-if" scenarios without touching real data.
    - _Components:_ What-If Financial Scenario Playground (adjustable income/expense assumptions, projected outcomes).
6.  **Assistant**
    - _Primary Goal:_ Ask natural-language questions about your own finances and get answers backed by real data, with optional inline charts/tables.
    - _Components:_ Streaming chat, starter-question chips, provider-error recovery, generative visualizations (F14, F16).
7.  **Settings**
    - _Primary Goal:_ Configuration.
    - _Components:_ App Preferences, Data Management (Reset/Export), Theme Toggle, AI Assistant provider configuration (F15).

### 5.4 UI Mockups

**Dashboard Concept**
![Dashboard Mockup](assets/dashboard-mockup.png)

**Insights & Analytics Concept**
![Insights Mockup](assets/insights-mockup.png)

---

## 6. Non-Functional Requirements

| Requirement     | Target                                                   |
| --------------- | -------------------------------------------------------- |
| Performance     | Dashboard renders < 1s with 10k transactions             |
| Data Size       | Support up to 50k transactions per account               |
| Browser Support | Modern browsers (Chrome, Firefox, Safari, Edge)          |
| Accessibility   | WCAG 2.1 AA for interactive elements                     |
| Offline         | Fully functional after initial sync (no internet needed) |

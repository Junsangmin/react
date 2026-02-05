# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Korean-language customer relationship management (CRM) mobile application called "고객 맥락 메모" (Customer Context Memo) built for sales tracking. The app is designed as a React + TypeScript + Vite project with Capacitor for Android deployment.

## Development Commands

### Core Development
- `npm run dev` - Start Vite dev server with HMR
- `npm run build` - Type check with `tsc -b` then build with Vite
- `npm run lint` - Run ESLint on all files
- `npm run preview` - Preview production build locally

### Capacitor (Android)
- `npx cap sync android` - Sync web assets and Capacitor plugins to Android project
- `npx cap open android` - Open Android project in Android Studio
- `npx cap run android` - Build and run on connected Android device/emulator

## Architecture

### Layer Structure (Repository Pattern)

The codebase follows a clean architecture with clear separation:

1. **Domain Layer** ([src/domain/models.ts](src/domain/models.ts))
   - Pure TypeScript types: `Customer`, `Reminder`, `TagId`, `ListOptions`
   - No dependencies on frameworks or data layer

2. **Data Layer** ([src/data/](src/data/))
   - **Repository Interfaces** ([repos.ts](src/data/repos.ts)): `CustomerRepo`, `ReminderRepo` - abstract contracts
   - **IndexedDB Implementation** ([indexeddb.ts](src/data/indexeddb.ts)): Concrete repo implementation using `idb` library
   - **Backup/Export** ([backup.ts](src/data/backup.ts)): JSON import/export functionality
   - Database: `customer_memo_db` with stores: `customers`, `reminders`, `tags`, `meta`

3. **UI Layer** ([src/pages/](src/pages/), [src/ui/](src/ui/))
   - Pages: `Home`, `Customers`, `CustomerDetail`, `CustomerNew`, `Settings`
   - App-level routing in [App.tsx](src/App.tsx) using state-based navigation (no router library)
   - Shared UI utilities in [src/ui/tags.ts](src/ui/tags.ts)

### Key Architectural Patterns

- **Repository Pattern**: Data access abstracted through interfaces, enabling testability and potential backend swaps
- **Soft Deletes**: Both `Customer` and `Reminder` use `deletedAt` timestamps instead of hard deletes
- **Client-Side First**: All data stored locally in IndexedDB using the `idb` wrapper library
- **State-Based Routing**: Navigation handled via discriminated union type `Page` in App.tsx, no external router
- **Normalized Phone**: Phone numbers stored as digit-only strings (e.g., "01012345678")

### Data Flow

```
Pages → createIndexedDbRepos() → IndexedDB (idb)
        ↓ (returns CustomerRepo + ReminderRepo)
        ↓
    Direct repo calls in components
```

Components directly instantiate `const repos = createIndexedDbRepos()` and call async methods. State management is local React `useState`/`useEffect`.

### Navigation System

The app uses a type-safe, state-based navigation without external routing libraries:
- Union type `Page` defines all possible screens
- `setPage()` function navigates between views
- Tabbar shows 3 main sections: Reminders (Home), Customers, Settings

## Important Notes

- **Language**: All UI text is in Korean. Customer-facing labels should remain in Korean.
- **Tags**: Predefined tag system in `TAGS` array ([indexeddb.ts](src/data/indexeddb.ts)) - modify carefully as it affects database initialization
- **Capacitor Config**: App ID is `com.yourname.customermemo` in [capacitor.config.ts](capacitor.config.ts) - change before production deployment
- **TypeScript**: Strict mode enabled with `noUnusedLocals` and `noUnusedParameters` - clean up unused code during refactors

# Tool share — Implementation Plan

## 1. Goal

**Problem Statement:** A neighbourhood tool-lending app. Residents list rarely used tools such as drills, ladders and pressure washers, neighbours request them for a day or weekend with a small deposit, and the app handles return reminders, condition photos and simple rating.

**Application Outcome:** Neighbours save money by borrowing rarely used tools instead of buying them. Deposits, return reminders and condition photos keep lending safe and simple.

**App Name:** `Tool share`
**Flutter Working Folder:** `Source-Code/`
**Package / Project Name:** `tool_share` (`com.example.tool_share`)
**Platforms:** Android & Web (Chrome) — offline-first, no login required.

---

## 2. Screens & Navigation

### Bottom Navigation Items (4 tabs)
1. **Browse** — Search, filter by category/availability, and explore nearby tools with deposit amounts and owner ratings.
2. **Borrows** — Track outgoing borrow requests, active loans, return due dates, deposit hold/refund status, and quick handover/return actions.
3. **My Tools** — Manage listed tools, add/edit listings, toggle availability, and approve or decline incoming neighbour requests.
4. **Reminders** — Consolidated return reminders (due soon, due today, overdue, pending ratings, deposit updates), snooze/dismiss controls, and quick app settings (theme + demo resident switcher).

### Secondary / Pushed Screens & Sheets
- **Tool Detail Screen** — Full tool description, neighbourhood area, daily/weekend terms, refundable deposit summary, condition photo gallery, owner rating, and "Request to Borrow" button.
- **Borrow Request Sheet / Screen** — Choose duration (`1 Day` or `Weekend`), pick start date, view refundable deposit & savings estimate, add pickup note, and submit request.
- **Add / Edit Tool Screen** — Form to list or update a tool (name, category, description, condition label, refundable deposit, optional daily fee, neighbourhood block, optional listing photo).
- **Loan Detail & Handover Screen** — Full loan lifecycle timeline, deposit status badge (`Held`, `Refund Pending`, `Refunded`), before/after condition photo capture and notes, return reminder toggle, and mark picked-up / mark returned actions.
- **Rate Experience Dialog** — Simple 1–5 star rating with optional short comment after return (updates average rating for the tool/neighbour).
- **Settings Sheet** — Switch theme mode (`System` / `Light` / `Dark`), switch active resident profile (to test both borrower and lender sides offline), or reset sample data.

---

## 3. Data Model & Offline-First Persistence

All data is stored locally on device using `shared_preferences` (JSON-encoded collections) behind a `ToolShareRepository` abstraction. Unit and widget tests use an in-memory implementation. No backend or authentication server is needed.

### Core Models
- **`Resident`**: `id`, `name`, `streetArea`, `ratingAvg`, `ratingCount`
- **`ToolItem`**: `id`, `ownerId`, `name`, `category` (`drill`, `ladder`, `washer`, `sander`, `garden`, `handTool`, `other`), `description`, `conditionLabel`, `depositAmount`, `suggestedDayPrice`, `estimatedBuyPrice`, `areaLabel`, `isAvailable`, `photoData` (optional base64 data URI / asset tag), `ratingAvg`, `ratingCount`, `createdAt`
- **`ConditionPhoto`**: `id`, `stage` (`handover` | `return`), `note`, `imageBase64` (nullable fallback to styled condition card), `capturedAt`
- **`LoanRequest`**: `id`, `toolId`, `borrowerId`, `ownerId`, `durationType` (`day` | `weekend`), `startDate`, `dueDate`, `depositAmount`, `depositStatus` (`none` | `held` | `refunded` | `flagged`), `status` (`requested` | `approved` | `active` | `returned` | `declined`), `note`, `reminderEnabled`, `conditionPhotos`, `borrowerRated`, `ownerRated`, `createdAt`, `updatedAt`
- **`ToolRating`**: `id`, `loanId`, `toolId`, `fromResidentId`, `toResidentId`, `stars` (1–5), `comment`, `createdAt`
- **`ReminderItem`**: `id`, `loanId`, `title`, `message`, `dueAt`, `kind` (`dueTomorrow` | `dueToday` | `overdue` | `ratePending` | `requestUpdate`), `isDismissed`, `snoozedUntil`

### Seed Data
Pre-seeded with realistic neighbourhood listings (cordless hammer drill, 20ft extension ladder, electric pressure washer, orbital sander, cordless hedge trimmer, torque wrench), 3 neighbour profiles, and sample active/returned loans so deposits, reminders, condition photos, and ratings are immediately visible on first launch.

### Condition Photos Strategy
- Use `image_picker` (works on Android camera/gallery and Chrome file picker) to attach real photos when available, stored as resized base64 strings inside local JSON (kept small for `shared_preferences` limits).
- Provide a clean built-in sample/tag fallback if no file is picked or a platform cannot open a picker, so lending workflows remain testable and never crash.

---

## 4. Theme & File Structure

### Material 3 Theme (`Light` + `Dark`)
- `useMaterial3: true` with `ColorScheme.fromSeed(seedColor: Color(0xFF0F766E))` (workshop teal) for both `Brightness.light` and `Brightness.dark`.
- Semantic status colors:
  - Amber (`#D97706`) — Deposit held / Due soon reminders
  - Red (`#DC2626`) — Overdue return / Flagged condition
  - Green (`#15803D`) — Available / Returned / Deposit refunded
- Consistent rounded cards, clean `NavigationBar` bottom navigation, readable typography, and clear visual hierarchy.

### Folder Structure under `Source-Code/lib/`
```text
Source-Code/lib/
  main.dart                          # Entry point & app bootstrap
  app.dart                           # MaterialApp, theme mode, AppShell wiring
  core/
    theme/
      app_theme.dart                 # Material 3 light & dark ThemeData + status colors
    constants/
      app_constants.dart             # Categories, durations, currency formatting helpers
    utils/
      date_helpers.dart              # Day/weekend range math, due labels, overdue checks
  models/
    resident.dart                    # Resident model + JSON serialization
    tool_item.dart                   # ToolItem & ToolCategory enum + JSON
    condition_photo.dart             # ConditionPhoto & HandoverStage + JSON
    loan_request.dart                # LoanRequest, LoanStatus, DepositStatus + JSON
    tool_rating.dart                 # ToolRating model + JSON
    reminder_item.dart               # ReminderItem model + JSON
  data/
    local_storage.dart               # Abstract KeyValueStore + SharedPrefs & InMemory impls
    seed_data.dart                   # Realistic neighbourhood tools, residents, loans
    tool_share_repository.dart       # Offline CRUD, conflict checks, deposit/rating updates
  state/
    tool_share_controller.dart       # ChangeNotifier managing app state & persistence
  widgets/
    status_badge.dart                # Reusable pill badges for loan/deposit/reminder state
    tool_card.dart                   # Browse & My Tools summary card
    condition_photo_tile.dart        # Thumbnail/preview/fallback card for condition photos
    rating_stars.dart                # Read-only & interactive 1-5 star selector
    empty_state.dart                 # Friendly empty states
    settings_sheet.dart              # Theme mode + resident profile switcher + reset data
  screens/
    app_shell.dart                   # Scaffold with 4-tab NavigationBar & reminder badge
    browse/
      browse_screen.dart             # Search, category chips, availability filter, tool list
      tool_detail_screen.dart        # Tool info, deposit summary, photos, request CTA
      borrow_request_sheet.dart      # 1-day/weekend selector, date picker, deposit breakdown
    borrows/
      borrows_screen.dart            # Borrower loans grouped by active/requested/past
      loan_detail_screen.dart        # Timeline, deposit state, condition photos, return CTA
    my_tools/
      my_tools_screen.dart           # Listed tools + incoming requests with approve/decline
      add_edit_tool_screen.dart      # Create/edit tool form with photo attachment
    reminders/
      reminders_screen.dart          # Return reminders, overdue alerts, snooze/dismiss
```

---

## 5. Milestones (M1 – M6) & Screenshot Mapping

| Milestone | Deliverable | Screenshot |
| :--- | :--- | :--- |
| **M1** | App scaffold, Material 3 light/dark theme, 4-tab `NavigationBar` shell, data models, seed data, and offline repository/controller. | `assets/screenshots/01-browse-shell.png` |
| **M2** | Browse screen with search, category filter chips, availability toggle, estimated savings badge, and `Tool Detail` screen. | `assets/screenshots/02-tool-detail.png` |
| **M3** | Borrow request flow (1-day vs weekend, date picker, deposit breakdown, conflict validation) wired to the `Borrows` tab. | `assets/screenshots/03-borrow-request.png` |
| **M4** | `My Tools` lender screen: Add/Edit tool form, availability toggle, incoming borrow request approval/decline with deposit hold. | `assets/screenshots/04-my-tools.png` |
| **M5** | `Loan Detail` screen: handover & return condition photo capture/preview with notes, deposit refund/flag status, and simple 1–5 star rating dialog. | `assets/screenshots/05-condition-rating.png` |
| **M6** | `Reminders` tab (due tomorrow/today/overdue, snooze/dismiss, badge count), settings sheet (theme switcher, resident switcher, reset data), dark-mode polish. | `assets/screenshots/06-reminders-dark.png` |

*Target commit cadence:* 2 commits per checkpoint (primary change + `docs(changelog): record progression for <hash>`), across Step 1–5 + M1–M6 (~20 commits total when all checkpoints are executed; no empty/padding commits).

---

## 6. Verification Plan (Every Milestone)

From `Source-Code/`:
1. `flutter analyze` — must report **0 errors** (fix any warnings introduced).
2. `flutter test` — unit tests (repository, date/weekend math, deposit transitions, rating averages, reminder generation) and widget smoke tests (navigation, filtering, borrow request, add tool, rating dialog).
3. Launch on Chrome (`flutter run -d chrome --web-port=8080`) and capture screenshot to `assets/screenshots/NN-short-name.png` using PowerShell screen capture. If capture fails or tools are unavailable, record `"screenshot not captured"` without fabricating anything.

---

## 7. Risks & Open Questions

1. **Missing CLI tools on this machine (from Step 1 audit):** `flutter`, `adb`, `python` / `py`, and the `opencode` CLI are currently missing from `PATH` (only WindowsApps Python stubs exist). Flutter SDK (plus Android SDK for APK/AAB builds) must be installed and added to `PATH` before `flutter create`, `flutter analyze`, `flutter test`, Chrome runs, or APK/AAB builds can execute.
2. **Nested git repository layout:** Workspace root (`c:/Users/asang/Desktop/mobile-application`) is an empty git repo (`master`, no remote), while `test-application/` is a separate git repo pointing to `https://github.com/SOCS-Elite-WR-2027/Common-Template.git`. Confirm:
   - Should we work inside `test-application/`?
   - What `origin` remote URL should receive pushes (do not push app commits directly to the shared `Common-Template.git` unless intended)?
3. **Keylogger / Python changelog helper:** `update_changelog.py` needs Python, and the Windows keylogger binary needs to be built with MSVC ("Desktop development with C++"). Until Python is available, changelog entries can be prepended manually in the exact same format.
4. **Photo storage limits on Web:** `shared_preferences` maps to `localStorage` on Chrome (~5 MB quota), so uploaded condition photos must be compressed/resized or kept small with a graceful fallback.
5. **Local notifications vs. in-app reminders:** Since the app is offline-first and targets both Android and Web without server push, return reminders are generated and displayed dynamically in-app (with badge counts and due status cards) rather than requiring OS-level push permissions.

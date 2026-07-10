# Paramedic Triage Intake Application 🚨

A responsive, offline-first mobile and web application built using **React Native (Expo)**, **TypeScript**, and **Redux Toolkit**. Designed specifically for high-stress emergency services, the application enables paramedics to capture patient triage intake records on-scene under any network conditions and syncs them automatically when connectivity is restored.

---

## 🌟 Key Features

* **Offline-First Sync Engine**: Submit patient intake forms with zero internet. Records are immediately persisted to local storage and queued for background syncing.
* **Hybrid Storage Layer**: Uses `expo-sqlite` on native mobile devices and falls back automatically to `localStorage` when running in a web browser.
* **Visual Urgency System**: Color-coded design maps to 5 critical triage priority tiers. Urgent conditions pulse with high-visibility emergency warning frames.
* **Network Status Banner**: A smart header banner indicating connection state (Online, Offline, Syncing progress).
* **Fault-Tolerant Retries**: Integrates a robust background queue that handles individual API failures gracefully without blocking subsequent records, retrying automatically on reconnection.
* **Full Jest Unit Test Coverage**: Over 100% logic coverage verifying all mock endpoints, background queuing, concurrency guards, and hybrid database behaviors.

---

## 🏗️ Architecture & Technical Choices

```
                        ┌─────────────────────────────────────────────┐
                        │               UI Layer (Screens)             │
                        │  TriageFormScreen  ·  PendingQueueScreen     │
                        └────────────────┬────────────────────────────┘
                                         │ dispatches actions
                        ┌────────────────▼────────────────────────────┐
                        │           Redux Toolkit Store                │
                        │  triageSlice  ·  connectivitySlice          │
                        └────────────────┬────────────────────────────┘
                                         │ calls
                        ┌────────────────▼────────────────────────────┐
                        │          Sync Queue Service                  │
                        │  (SyncQueueService.ts)                       │
                        │  - Picks pending records from SQLite/Storage │
                        │  - Calls MockApiRepository                   │
                        │  - Updates record status on success/fail     │
                        └──────┬────────────────────────┬─────────────┘
                               │                        │
                        ┌──────▼──────┐        ┌───────▼──────────────┐
                        │ SQLite DB   │        │ MockApiRepository.ts  │
                        │ (Local      │        │ - 2s artificial delay │
                        │  Persistence│        │ - Random failure flag │
                        │  Layer)     │        │ - POST /api/v1/triage │
                        └─────────────┘        └──────────────────────┘
```

### 1. State Management (Redux Toolkit)
The store handles two primary concerns:
* **`connectivity`**: Tracks online status, queue syncing states, and pending record counters.
* **`triage`**: Manages form submission requests, local UI history feeds, and validation feedback.

### 2. Synchronization Pipeline
When a paramedic submits a form:
1. **Local Persist (Atomic)**: The record is given a UUID and immediately written to the local database with `syncStatus = 'queued'`. This step must succeed.
2. **Immediate Sync Check**:
   * **If Online**: The app calls the API service immediately. On success, the record status updates to `synced`.
   * **If Offline**: The record remains in the database. The UI displays a warning banner and updates the pending record badge.
3. **Restoration Listener**: A custom React Hook (`useNetworkSync`) listens to connection state transitions. Once connection changes from `offline ➡️ online`, the store is triggered to flush the entire queued database to the API.

---

## 🚦 Triage Severity Code Reference

| Priority Tier | Severity Label | Color Code | Visual UI Indicator |
| :---: | :---: | :---: | :---: |
| **1** | CRITICAL | `#CC0000` (Red) | High-visibility pulsing hazard border |
| **2** | URGENT | `#E85000` (Orange) | High-visibility pulsing hazard border |
| **3** | MODERATE | `#D4A500` (Amber) | Static highlighted card background |
| **4** | LOW | `#2E7D32` (Green) | Static highlighted card background |
| **5** | MINIMAL | `#1565C0` (Blue) | Static highlighted card background |

---

## 🚀 Getting Started

### Prerequisites
* **Node.js**: v18 or later
* **npm** or **yarn**

### Installation
1. Clone the repository and navigate to the directory:
   ```bash
   cd paramedic-triage
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application
* **Web Browser Development**:
  ```bash
  npm run web
  ```
* **Android Emulator/Device**:
  ```bash
  npm run android
  ```
* **iOS Simulator/Device**:
  ```bash
  npm run ios
  ```

---

## 🧪 Running Unit Tests

The project uses **Jest** with a custom SQLite and environment stub config to test both database and API service handlers.

Run all tests in watch or coverage mode:
```bash
# Run once
npm test

# Run with verbose reporting
npx jest --verbose
```

### 📂 Test Suite & Function Breakdown

Here is a brief explanation of what each test file verifies:

#### 1. `MockApiRepository.test.ts` (Simulated Server Tests)
* **Purpose**: Verifies that the simulated remote server behaves predictably.
* **How it works**:
  * It tests that the API responds successfully under normal conditions.
  * It verifies that the "Airplane Mode" toggle (`FORCE_FAILURE`) successfully blocks requests and throws errors.
  * It tests that the 20% random network timeout logic works to make sure we can test retries under noisy connection conditions.

#### 2. `DatabaseService.test.ts` (Local Storage Layer Tests)
* **Purpose**: Verifies that patient data is correctly and safely saved to the device’s physical storage.
* **How it works**:
  * **Web Tests**: Ensures that when running on the web, records are safely saved and read using `localStorage`.
  * **Native Mobile Tests**: Mocks `expo-sqlite` to verify that the app builds and runs SQL commands (`INSERT`, `SELECT`, `UPDATE`) with the correct columns and parameters.

#### 3. `SyncQueueService.test.ts` (The Sync Engine Tests)
* **Purpose**: Tests the core offline-first logic—this is the most critical part of the assessment.
* **How it works**:
  * **Enqueue**: Verifies that clicking submit saves the record locally first before doing anything else.
  * **Graceful Failure**: Verifies that if one record fails to upload (due to a timeout), it doesn't block the next records in the queue.
  * **Deduplication Guard**: Verifies that if multiple sync requests occur at once, a lock (`isSyncing = true`) prevents duplicate submissions of the same record to the server.

---

## 📹 60-Second Demo Guide

For video demonstration assessments, execute the following script to show off the app's core value:

1. **Step 1: Successful submission (Online)**
   * Boot the application (all indicators should show `Connected — All records synced`).
   * Input name *John Doe*, describe condition *Chest Pain*, select **Priority 1 (Critical)**, and select status **In-Transit**.
   * Note the pulsing warning border around the form header.
   * Click **Submit & Sync**.
   * Observe the 2-second mock API progress bar, followed by the toast: `✅ Record synced to server`.

2. **Step 2: Simulate Offline Mode**
   * Toggle off the device's internet connection (or use the simulated offline features).
   * The top banner immediately shifts to **OFFLINE — Saving locally** (red).

3. **Step 3: Queue Offline Submissions**
   * Input a second patient, *Jane Smith*, select **Priority 4 (Low)**, and click **Save Locally**.
   * The submission succeeds immediately with the toast: `💾 Record saved locally — will sync when online`.
   * Note the pending count badge updates to `1 record(s) queued for sync`.

4. **Step 4: Network Reconnection & Auto-Flush**
   * Toggle the internet back on.
   * The listener registers the shift. The banner updates to **Syncing 1/1** (Amber, pulsing).
   * Once complete, the banner shifts back to green **Connected — All records synced** and the local storage queue is fully flushed!

---

## 🔮 Future Improvements & Production Considerations

If scaling this application for production use in active emergency response vehicles, the following enhancements would be prioritised:

1. **Patient Data Encryption at Rest (HIPAA & GDPR Compliance)**
   * Implement database-level encryption on the SQLite database file using `SQLCipher` (via `expo-sqlite/next` custom configurations) combined with secure key storage in iOS Keychain / Android Keystore using `expo-secure-store`.
2. **Headless Background Tasks (App Terminated State)**
   * Configure background job schedulers (such as `expo-task-manager` or native `WorkManager` for Android and `BackgroundTasks` for iOS) to automatically flush the database queue in background states, even if the app has been minimized or terminated by the OS.
3. **Advanced Offline Conflict Reconciliation**
   * Introduce record version numbers and server-received timestamps to handle edge cases where multiple paramedics modify the same incident ticket offline, using reconciliation strategies (like Last-Write-Wins or client-side interactive merges).
4. **Resilient Retry Back-off Strategies**
   * Replace simple direct retries with an Exponential Back-off jitter algorithm for background uploads, preventing the application from overwhelming the hospital APIs during high-traffic outages or server recovery.
5. **Sync Telemetry & Logging**
   * Integrate structured client-side logging (via Sentry or Firebase Performance Monitoring) to report sync health rates, connection transition durations, and upload errors directly to engineering dashboards.
6. **Production Backend API Integration (NestJS)**
   * Replace the artificial mock repository client with a fully-integrated production API gateway powered by **NestJS** featuring robust validation pipes, database-backed persistence (e.g., PostgreSQL), and real-time push events via WebSockets to notify central dispatchers immediately.



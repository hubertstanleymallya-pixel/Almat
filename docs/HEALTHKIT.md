# Apple Health (HealthKit) integration

**Status: not connected.** A web app cannot access HealthKit, and ALMAT never simulates a connection. The web app shows "Not connected", and the Sync button stays disabled until the native app exists.

## Plan
The native iOS app is a SwiftUI shell around the same product. It has two options for the UI:
- **Option A (fastest):** a `WKWebView` hosting the ALMAT web app, with a JS↔Swift message bridge for HealthKit, local notifications, the camera barcode scanner, widgets and Live Activities.
- **Option B (best UX):** fully native SwiftUI screens that share the backend (Phase 2 Postgres API).

`native/ios/HealthKitManager.swift` is a starting implementation: authorisation, today's sums, anchored workout import with duplicate prevention, and writing meals, water and workouts. **It has not been compiled or tested.** It needs Xcode on macOS and a real device, since the Simulator has limited Health data.

## Xcode configuration
1. Target → Signing & Capabilities → **+ HealthKit**. Tick **Background Delivery** if you use `enableBackgroundDelivery()`.
2. `Info.plist`:
   - `NSHealthShareUsageDescription`: "ALMAT reads steps, workouts, heart rate, sleep and body weight to personalise your plans and weekly reports. This data stays on your iPhone unless you choose to share summaries."
   - `NSHealthUpdateUsageDescription`: "ALMAT saves the meals, water, workouts and weight you log to Apple Health."
3. Request permission from a clear screen that explains each category. Call `requestAuthorization()` only after the user taps **Connect**.
4. HealthKit hides whether *read* access was denied. Show "No data available" (missing data), never zero.

## Duplicate prevention
- Imported workouts are keyed by the `HKWorkout.uuid` (`activity_records.external_id`, unique per user).
- Workouts ALMAT wrote itself are filtered out on import by checking the source bundle ID.
- When a manual entry overlaps a device workout in time, mark it `superseded_by`. Device energy takes priority over MET estimates.
- Meal samples carry `HKMetadataKeyExternalUUID`, so editing a meal replaces its samples instead of adding new ones.

## Privacy rules (App Review 5.1.3 and the product spec)
- No Health data for advertising, data brokers or profiling.
- Raw Health data stays on the device. Only aggregates (e.g. "7,200 steps") go to ALMAT AI, and only when "Share log summaries with ALMAT AI" is on.
- Do not store Health data in iCloud or on the backend without separate, explicit consent (`privacy_permissions.healthkit_upload`).

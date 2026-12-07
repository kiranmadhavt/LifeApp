# LifeApp

A personal, native iPhone life planner. Phase 1 is an offline-first SwiftUI foundation with local tasks and reminders, Apple Calendar handoff, and Apple Maps place search.

## Open and run

1. Open `LifeApp.xcodeproj` in Xcode 15 or later on macOS.
2. Select the **LifeApp** scheme and an iPhone simulator (iOS 17+).
3. Press **Run**.

Tasks are stored on the device using `UserDefaults`; no account, server, API key, or third-party package is required. Reminders use iOS notifications. Calendar access is requested only when you add a task to Apple Calendar. Place search uses MapKit and opens directions in Apple Maps.

## GitHub Actions

The workflow builds the app for the iOS Simulator and uploads a 14-day artifact. That artifact is for Simulator, not an installable iPhone IPA. An iPhone install from GitHub Actions requires Apple code-signing credentials and a provisioning profile; keep those in GitHub Actions Secrets, never in source control.

## Phase 1 boundaries

- One-person, local-first use; no login, sync, analytics, or remote service.
- Today and Plan screens share a simple local task list.
- Tasks can have an on-device notification reminder and can be added to Apple Calendar.
- Places uses Apple MapKit search and Maps handoff.
- iOS 17+; designed for iPhone first.

The repository is public for now. Keep personal data and signing credentials out of commits.


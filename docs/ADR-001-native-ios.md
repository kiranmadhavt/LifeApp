# ADR 001: Native iOS and local-first development

Status: accepted by user, 2026-12-07.

Use the existing SwiftUI iOS project as the primary LifeApp, Apple frameworks for integrations, local-first storage, and no custom backend initially. Keep the PWA and native histories and any user data intact. The current native baseline stores tasks in UserDefaults; SwiftData is a candidate, not an approved migration. Evaluate it with versioned migration and backup/restore tests before adoption.

The first delivery experiment is GitHub Actions producing an unsigned iPhone-targeted IPA, signed locally using a free-first AltStore workflow. The IPA is not installable until signed and provisioned. HealthKit requires an authorized entitlement; its availability through the chosen account and signer is an explicit device-test gate, not a guarantee. Avoid credentials in source, build logs and unsigned CI artifacts. Paid services require separate user approval.

Use one authoritative native application, while acknowledging external sources such as Apple Health and Calendar own their respective data. User data must be independently backed up and migrated deliberately; Git source backup is not an app-data backup.

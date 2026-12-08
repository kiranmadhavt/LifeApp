# LifeApp project registry

Updated 2026-12-07. This registry describes the current baseline, not a claim that remote permissions or device data have been verified.

- Product: LifeApp, personal life management; native SwiftUI iOS is the approved primary platform.
- Development: Windows, VS Code, GitHub Actions; target iPhone 15 Plus.
- Active source baseline: native `phase-2-healthkit`, initially `270c06a`; this worktree contains Phase 0 changes.
- Repository relationship: `upstream` is https://github.com/kiranmadhavpt/LifeApp (public parent and user-confirmed canonical repository); `origin` is https://github.com/kiranmadhavt/LifeApp (public fork). Authenticated write access remains to be verified.
- `main` on both remotes points to initial commit `df043b2`; it is not the native baseline. PWA and native branches diverge at that commit; do not mechanically merge them.
- Local source backup: `C:/Users/kiran/Documents/ChatGPT/Personal/LifeApp-backups/LifeApp-source-20261207-232836.bundle`, SHA-256 `61a397ebc02f36bdbb04e2bdec1240ae9313428d88fb43fafbbebee2e6a84bd`. Git bundle verification reports complete history and includes both branch heads. This is on the same computer, not an off-device backup, and predates uncommitted Phase 0 changes.
- Source backups do not contain browser localStorage, iPhone app data, signing identities, or user secrets. Inventory and protect device data separately.
- Documents: [roadmap](MASTER_ROADMAP.md), [architecture decision](ADR-001-native-ios.md), [tracker](DEVELOPMENT_TRACKER.md).

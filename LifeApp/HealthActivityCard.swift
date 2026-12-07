import SwiftUI
import UIKit

struct HealthActivityCard: View {
    @EnvironmentObject private var health: HealthActivityStore

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Apple Health")
                        .font(.headline)
                    Text("Today's activity")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                Spacer()

                Button(health.hasAttemptedHealthAuthorization ? "Refresh" : "Connect") {
                    Task {
                        if health.hasAttemptedHealthAuthorization {
                            await health.refresh()
                        } else {
                            await health.connect()
                        }
                    }
                }
                .font(.subheadline.weight(.semibold))
                .disabled(health.isLoading)
            }

            if health.isLoading {
                ProgressView("Reading activity…")
                    .frame(maxWidth: .infinity, alignment: .leading)
            } else if let summary = health.summary {
                HStack(spacing: 8) {
                    metric(value: summary.steps.formatted(.number.precision(.fractionLength(0))), label: "Steps", icon: "figure.walk")
                    metric(value: summary.activeKilocalories.formatted(.number.precision(.fractionLength(0))), label: "Active kcal", icon: "flame")
                    metric(value: summary.exerciseMinutes.formatted(.number.precision(.fractionLength(0))), label: "Exercise min", icon: "clock")
                }
            } else {
                Text("Connect to see steps, active energy, and exercise time recorded today.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            if let errorMessage = health.errorMessage {
                Text(errorMessage)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else if health.hasAttemptedHealthAuthorization && health.summary != nil {
                Text("Read-only; LifeApp does not upload this data. Zero totals can mean no records or Health access is off.")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
        }
        .padding(16)
        .background(.background, in: RoundedRectangle(cornerRadius: 18))
        .task {
            await health.refreshIfRequested()
        }
    }

    private func metric(value: String, label: String, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: icon)
                .font(.caption)
                .foregroundStyle(.tint)
            Text(value)
                .font(.headline.monospacedDigit())
                .lineLimit(1)
                .minimumScaleFactor(0.8)
            Text(label)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(10)
        .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 12))
    }
}

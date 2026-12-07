import Combine
import Foundation
import HealthKit

struct HealthActivitySummary {
    let steps: Double
    let activeKilocalories: Double
    let exerciseMinutes: Double
}

@MainActor
final class HealthActivityStore: ObservableObject {
    @Published private(set) var summary: HealthActivitySummary?
    @Published private(set) var isLoading = false
    @Published private(set) var hasAttemptedHealthAuthorization = UserDefaults.standard.bool(forKey: "lifeapp.health.requested.v1")
    @Published private(set) var errorMessage: String?

    private let healthStore = HKHealthStore()

    private var readableTypes: Set<HKObjectType> {
        var types = Set<HKObjectType>()
        if let steps = HKObjectType.quantityType(forIdentifier: .stepCount) { types.insert(steps) }
        if let energy = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) { types.insert(energy) }
        if let exercise = HKObjectType.quantityType(forIdentifier: .appleExerciseTime) { types.insert(exercise) }
        return types
    }

    func connect() async {
        guard HKHealthStore.isHealthDataAvailable() else {
            errorMessage = "Apple Health data is unavailable on this device."
            return
        }

        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            try await healthStore.requestAuthorization(toShare: [], read: readableTypes)
            hasAttemptedHealthAuthorization = true
            UserDefaults.standard.set(true, forKey: "lifeapp.health.requested.v1")
            await refresh()
        } catch {
            errorMessage = "Health access could not be requested. Please try again."
        }
    }

    func refreshIfRequested() async {
        guard hasAttemptedHealthAuthorization else { return }
        await refresh()
    }

    func refresh() async {
        guard HKHealthStore.isHealthDataAvailable() else {
            errorMessage = "Apple Health data is unavailable on this device."
            return
        }

        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            async let steps = sum(for: .stepCount, unit: .count())
            async let energy = sum(for: .activeEnergyBurned, unit: .kilocalorie())
            async let exercise = sum(for: .appleExerciseTime, unit: .minute())
            let stepTotal = try await steps
            let energyTotal = try await energy
            let exerciseTotal = try await exercise
            summary = HealthActivitySummary(steps: stepTotal, activeKilocalories: energyTotal, exerciseMinutes: exerciseTotal)
        } catch {
            errorMessage = "Today's activity could not be read. Check Apple Health permissions and try again."
        }
    }

    private func sum(for identifier: HKQuantityTypeIdentifier, unit: HKUnit) async throws -> Double {
        guard let quantityType = HKObjectType.quantityType(forIdentifier: identifier) else {
            throw HealthActivityError.unsupportedType
        }

        let start = Calendar.current.startOfDay(for: Date())
        let predicate = HKQuery.predicateForSamples(withStart: start, end: Date(), options: .strictStartDate)

        return try await withCheckedThrowingContinuation { continuation in
            let query = HKStatisticsQuery(
                quantityType: quantityType,
                quantitySamplePredicate: predicate,
                options: .cumulativeSum
            ) { _, statistics, error in
                if let error {
                    continuation.resume(throwing: error)
                    return
                }

                let total = statistics?.sumQuantity()?.doubleValue(for: unit) ?? 0
                continuation.resume(returning: total)
            }

            healthStore.execute(query)
        }
    }
}

private enum HealthActivityError: Error {
    case unsupportedType
}

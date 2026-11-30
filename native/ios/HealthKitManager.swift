// ALMAT — HealthKit bridge for the native iOS app (Phase 3).
// STATUS: written against Apple's documented HealthKit API but NOT compiled or tested
// (no Xcode/macOS in the build environment). Treat as a starting implementation.
//
// Design rules (from the product spec):
// - Ask per-category permission; never assume access (HealthKit hides read-denial).
// - Health data stays on-device by default; only aggregates leave with explicit consent.
// - Anchored queries + sample UUIDs prevent duplicate workouts/energy on re-sync.
// - Never simulate data; missing categories are reported as missing.

import Foundation
import HealthKit

@MainActor
final class HealthKitManager: ObservableObject {
    static let shared = HealthKitManager()
    private let store = HKHealthStore()

    @Published private(set) var lastSuccessfulSync: Date? = UserDefaults.standard.object(forKey: "almat.hk.lastSync") as? Date
    @Published private(set) var isAvailable = HKHealthStore.isHealthDataAvailable()

    // MARK: Types
    private var readTypes: Set<HKObjectType> {
        var s: Set<HKObjectType> = [HKObjectType.workoutType()]
        let q: [HKQuantityTypeIdentifier] = [
            .stepCount, .distanceWalkingRunning, .distanceCycling, .distanceSwimming,
            .activeEnergyBurned, .basalEnergyBurned, .heartRate, .restingHeartRate,
            .bodyMass, .appleExerciseTime, .vo2Max,
        ]
        q.compactMap { HKObjectType.quantityType(forIdentifier: $0) }.forEach { s.insert($0) }
        if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) { s.insert(sleep) }
        return s
    }

    private var writeTypes: Set<HKSampleType> {
        var s: Set<HKSampleType> = [HKObjectType.workoutType()]
        let q: [HKQuantityTypeIdentifier] = [.dietaryEnergyConsumed, .dietaryProtein, .dietaryCarbohydrates, .dietaryFatTotal, .dietaryWater, .bodyMass]
        q.compactMap { HKObjectType.quantityType(forIdentifier: $0) }.forEach { s.insert($0) }
        return s
    }

    // MARK: Authorisation
    func requestAuthorization() async throws {
        guard isAvailable else { throw ALMATHealthError.unavailable }
        try await store.requestAuthorization(toShare: writeTypes, read: readTypes)
    }

    /// Write permission status is knowable; read status is intentionally hidden by HealthKit.
    func canWrite(_ id: HKQuantityTypeIdentifier) -> Bool {
        guard let t = HKObjectType.quantityType(forIdentifier: id) else { return false }
        return store.authorizationStatus(for: t) == .sharingAuthorized
    }

    // MARK: Reading
    func todaySum(_ id: HKQuantityTypeIdentifier, unit: HKUnit) async throws -> Double? {
        guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return nil }
        let start = Calendar.current.startOfDay(for: Date())
        let predicate = HKQuery.predicateForSamples(withStart: start, end: Date(), options: .strictStartDate)
        return try await withCheckedThrowingContinuation { cont in
            let q = HKStatisticsQuery(quantityType: type, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, stats, error in
                if let error = error as? HKError, error.code == .errorNoData { cont.resume(returning: nil); return }
                if let error { cont.resume(throwing: error); return }
                cont.resume(returning: stats?.sumQuantity()?.doubleValue(for: unit)) // nil = missing, not zero
            }
            store.execute(q)
        }
    }

    /// Incremental workout import. The anchor persists so each sync returns only new/deleted samples.
    func syncWorkouts() async throws -> (added: [ImportedWorkout], deletedIDs: [UUID]) {
        let anchorKey = "almat.hk.workoutAnchor"
        var anchor: HKQueryAnchor? = nil
        if let data = UserDefaults.standard.data(forKey: anchorKey) {
            anchor = try? NSKeyedUnarchiver.unarchivedObject(ofClass: HKQueryAnchor.self, from: data)
        }
        let result: ([HKSample], [HKDeletedObject], HKQueryAnchor?) = try await withCheckedThrowingContinuation { cont in
            let q = HKAnchoredObjectQuery(type: .workoutType(), predicate: nil, anchor: anchor, limit: HKObjectQueryNoLimit) { _, samples, deleted, newAnchor, error in
                if let error { cont.resume(throwing: error); return }
                cont.resume(returning: (samples ?? [], deleted ?? [], newAnchor))
            }
            store.execute(q)
        }
        if let a = result.2, let data = try? NSKeyedArchiver.archivedData(withRootObject: a, requiringSecureCoding: true) {
            UserDefaults.standard.set(data, forKey: anchorKey)
        }
        let added = result.0.compactMap { $0 as? HKWorkout }
            // Skip workouts ALMAT itself wrote, so they are not imported back as duplicates.
            .filter { $0.sourceRevision.source.bundleIdentifier != Bundle.main.bundleIdentifier }
            .map { w in
                ImportedWorkout(
                    externalID: w.uuid, activityType: w.workoutActivityType.rawValue, start: w.startDate, end: w.endDate,
                    activeKcal: w.statistics(for: HKQuantityType(.activeEnergyBurned))?.sumQuantity()?.doubleValue(for: .kilocalorie()),
                    sourceName: w.sourceRevision.source.name
                )
            }
        markSynced()
        return (added, result.1.map(\.uuid))
    }

    // MARK: Writing
    func writeMeal(kcal: Double, protein: Double, carbs: Double, fat: Double, date: Date, mealID: String) async throws {
        let meta: [String: Any] = [HKMetadataKeyExternalUUID: mealID] // lets us find/replace on edit
        var samples: [HKQuantitySample] = []
        func add(_ id: HKQuantityTypeIdentifier, _ v: Double, _ u: HKUnit) {
            guard v > 0, let t = HKQuantityType.quantityType(forIdentifier: id), canWrite(id) else { return }
            samples.append(HKQuantitySample(type: t, quantity: HKQuantity(unit: u, doubleValue: v), start: date, end: date, metadata: meta))
        }
        add(.dietaryEnergyConsumed, kcal, .kilocalorie())
        add(.dietaryProtein, protein, .gram())
        add(.dietaryCarbohydrates, carbs, .gram())
        add(.dietaryFatTotal, fat, .gram())
        guard !samples.isEmpty else { return }
        try await deleteSamples(withExternalID: mealID)
        try await store.save(samples)
    }

    func writeWater(ml: Double, date: Date, entryID: String) async throws {
        guard canWrite(.dietaryWater), let t = HKQuantityType.quantityType(forIdentifier: .dietaryWater) else { return }
        try await store.save(HKQuantitySample(type: t, quantity: HKQuantity(unit: .literUnit(with: .milli), doubleValue: ml), start: date, end: date, metadata: [HKMetadataKeyExternalUUID: entryID]))
    }

    func writeWorkout(activity: HKWorkoutActivityType, start: Date, end: Date, activeKcal: Double) async throws {
        let config = HKWorkoutConfiguration(); config.activityType = activity
        let builder = HKWorkoutBuilder(healthStore: store, configuration: config, device: .local())
        try await builder.beginCollection(at: start)
        if let t = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) {
            try await builder.addSamples([HKQuantitySample(type: t, quantity: HKQuantity(unit: .kilocalorie(), doubleValue: activeKcal), start: start, end: end)])
        }
        try await builder.endCollection(at: end)
        _ = try await builder.finishWorkout()
    }

    private func deleteSamples(withExternalID id: String) async throws {
        let pred = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeyExternalUUID, allowedValues: [id])
        for idf in [HKQuantityTypeIdentifier.dietaryEnergyConsumed, .dietaryProtein, .dietaryCarbohydrates, .dietaryFatTotal] {
            guard let t = HKQuantityType.quantityType(forIdentifier: idf) else { continue }
            _ = try? await store.deleteObjects(of: t, predicate: pred)
        }
    }

    private func markSynced() {
        lastSuccessfulSync = Date()
        UserDefaults.standard.set(lastSuccessfulSync, forKey: "almat.hk.lastSync")
    }

    /// Background delivery for workouts (requires the HealthKit background-delivery entitlement).
    func enableBackgroundDelivery() {
        store.enableBackgroundDelivery(for: .workoutType(), frequency: .hourly) { _, _ in }
    }
}

struct ImportedWorkout: Codable, Hashable {
    let externalID: UUID
    let activityType: UInt
    let start: Date
    let end: Date
    let activeKcal: Double?   // device-reported; preferred over MET estimates
    let sourceName: String
}

enum ALMATHealthError: Error { case unavailable }

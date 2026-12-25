import Observation
import SwiftUI
import YoibiCore

@MainActor
@Observable
final class OnboardingModel {
    enum Answer {
        case none
        case searching
        case failed
        case found([PlaceResult])
    }

    struct Comet {
        let start: Double
        let place: Int
        let origin: CGPoint
    }

    private static let crossing = 1.1
    private static let pause = Duration.milliseconds(300)
    private static let searchLimit = Duration.seconds(8)
    private static let locationLimit = 12.0

    private(set) var hasCrossed = false
    private(set) var places: [PlaceSlot: PlaceResult] = [:]
    private(set) var labels: [PlaceSlot: String] = [:]
    private(set) var isLocating = false
    private(set) var locationProblem: PlaceError?
    private(set) var searched: PlaceSlot?
    private(set) var landings = 0
    var festivalCrop = 0.0
    private(set) var isFlying = false
    private(set) var flightEnd = 0.0

    @ObservationIgnored var clock = SceneClock()
    @ObservationIgnored var scale = 1.0
    @ObservationIgnored var townDrop = 0.0
    @ObservationIgnored var wasAway = false
    @ObservationIgnored var isStill = false
    @ObservationIgnored var startCentre = CGPoint(x: 195, y: 768)
    @ObservationIgnored var rowCentres: [PlaceSlot: CGPoint] = [:]
    @ObservationIgnored private(set) var festival = FestivalStage.show
    @ObservationIgnored private(set) var town = TownState.show(arrival: .infinity, origin: .zero)
    @ObservationIgnored private(set) var townState = TownState()
    @ObservationIgnored private(set) var crossed = Double.infinity
    @ObservationIgnored private(set) var comets: [Comet] = []
    @ObservationIgnored private var locating: Task<Void, Never>?

    private let services: OnboardingServices
    private let onFinish: @MainActor (OnboardingOutcome) -> Void

    init(services: OnboardingServices, onFinish: @MainActor @escaping (OnboardingOutcome) -> Void) {
        self.services = services
        self.onFinish = onFinish
    }

    func cross() {
        guard !hasCrossed else { return }
        crossed = clock.now
        townState.arrival = crossed + Self.crossing
        town = TownState.show(arrival: townState.arrival, origin: inTown(startCentre))
        animate(.timingCurve(0.5, 0, 0.15, 1, duration: 0.62)) {
            fly(for: 2.2)
            hasCrossed = true
        }
    }

    func locate(in language: Language) {
        guard !isLocating else { return }
        townState.locating = clock.now
        townState.denied = nil
        animate(.snappy) {
            isLocating = true
            locationProblem = nil
        }
        locating = Task {
            do {
                let started = clock.now
                let found = try await Deadline.answer {
                    try await self.services.locator.currentPlace(language: language)
                } until: {
                    await self.waitOnStage(from: started)
                }
                guard !Task.isCancelled else { return }
                choose(found, for: .home)
            } catch {
                guard !Task.isCancelled else { return }
                refuse(error as? PlaceError ?? .unavailable)
            }
        }
    }

    func openSearch(_ slot: PlaceSlot) {
        if slot == .home {
            stopLocating()
        }
        animate(.smooth(duration: 0.3)) {
            searched = slot
        }
    }

    func closeSearch() {
        animate(.smooth(duration: 0.22)) {
            searched = nil
        }
    }

    func matches(_ text: String, in language: Language) async -> Answer {
        let query = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty else { return .none }
        do {
            try await Task.sleep(for: Self.pause)
            let found = try await Deadline.answer {
                try await self.services.places.places(matching: query, language: language)
            } until: {
                try? await Task.sleep(for: Self.searchLimit)
            }
            return .found(found)
        } catch {
            return .failed
        }
    }

    func choose(_ place: PlaceResult, for slot: PlaceSlot) {
        if searched == slot {
            closeSearch()
        }
        celebrate(slot)
        animate(.snappy) {
            if slot == .home {
                stopLocating()
            }
            places[slot] = place
            locationProblem = slot == .home ? nil : locationProblem
        }
        landings += 1
    }

    func rename(_ slot: PlaceSlot, to name: String) {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        labels[slot] = trimmed.isEmpty ? nil : String(trimmed.prefix(20))
    }

    func comeBack() {
        defer { wasAway = false }
        guard wasAway, locationProblem == .denied else { return }
        townState.denied = nil
        locationProblem = nil
    }

    func land() {
        isFlying = false
    }

    func finish() {
        stopLocating()
        let saved = PlaceSlot.allCases.compactMap { slot in
            places[slot]?.saved(in: slot, label: labels[slot])
        }
        onFinish(OnboardingOutcome(places: saved))
    }

    private func animate(_ animation: Animation, _ change: () -> Void) {
        withAnimation(isStill ? nil : animation, change)
    }

    private func fly(for seconds: Double) {
        flightEnd = max(flightEnd, clock.now + seconds)
        isFlying = !isStill
    }

    private func stopLocating() {
        locating?.cancel()
        townState.locating = nil
        isLocating = false
    }

    private func refuse(_ problem: PlaceError) {
        townState.denied = clock.now
        animate(.snappy) {
            stopLocating()
            locationProblem = problem
        }
    }

    private func waitOnStage(from start: Double) async {
        while !Task.isCancelled, clock.now - start < Self.locationLimit {
            try? await Task.sleep(for: .milliseconds(500))
        }
    }

    private func inTown(_ point: CGPoint) -> CGPoint {
        CGPoint(x: point.x / scale, y: point.y / scale - townDrop)
    }

    private func celebrate(_ slot: PlaceSlot) {
        let now = clock.now
        let index = slot.rawValue - 1
        townState.denied = slot == .home ? nil : townState.denied
        townState.placed[index] = now
        let origin = townState.walks.last?.goal ?? 0
        townState.walks.append(
            .init(start: now + TownState.spark + 0.12, origin: origin, goal: TownState.foxStops[index])
        )
        fly(for: TownState.spark * 1.4 + 0.1)
        let row = rowCentres[slot].map(inTown) ?? CGPoint(x: 42, y: 300)
        comets = comets.suffix(3) + [Comet(start: now, place: index, origin: row)]
        let colours: [ShellColours] = [.coral, .sky, .gold]
        let spot = Spot(TownState.sky.x, TownState.sky.y, 27)
        _ = town.add(
            Launch(
                Recipe(.kiku, colours[index], seed: Int(now * 60)), opens: now + TownState.spark + 0.95,
                at: spot, floor: TownState.floor
            )
        )
    }
}

extension OnboardingModel {
    func ignite(at point: CGPoint) {
        let now = clock.now
        let limit = hasCrossed ? 80.0 : 250
        guard point.y < limit, !hasCrossed || now - crossed > 2 else { return }
        let kinds: [ShellKind] = [.kiku, .botan, .yashi, .senrin, .yanagi]
        let colours: [ShellColours] = [.coral, .sky, .gold]
        let pick = Int(now * 7)
        var launch = Launch(
            Recipe(kinds[pick % kinds.count], colours[pick % 3], seed: pick), opens: now + 1,
            at: Spot(point.x, point.y, hasCrossed ? 20 : 46),
            floor: hasCrossed ? TownState.floor : FestivalStage.stage.floor
        )
        launch.start = now
        launch.rise = 0.92
        _ = hasCrossed ? town.add(launch) : festival.add(launch)
    }
}

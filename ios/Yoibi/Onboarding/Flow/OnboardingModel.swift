import Observation
import SwiftUI

@MainActor
@Observable
final class OnboardingModel {
    struct Comet {
        let start: Double
        let place: Int
        let origin: CGPoint
    }

    static let crossing = 1.1

    private(set) var hasCrossed = false
    private(set) var places: [OnboardingPlace?] = [nil, nil, nil]
    private(set) var isLocating = false
    private(set) var isLocationOff = false
    private(set) var searched: Int?
    private(set) var landings = 0
    var language: OnboardingLanguage

    @ObservationIgnored var clock = SceneClock()
    @ObservationIgnored var festival = FestivalStage.show
    @ObservationIgnored var town = TownState.show(arrival: .infinity, origin: .zero)
    @ObservationIgnored private(set) var townState = TownState()
    @ObservationIgnored private(set) var crossed = Double.infinity
    @ObservationIgnored private(set) var comets: [Comet] = []
    @ObservationIgnored var startCentre = CGPoint(x: 195, y: 768)
    @ObservationIgnored var rowCentres = [CGPoint(x: 42, y: 290), CGPoint(x: 42, y: 420), CGPoint(x: 42, y: 500)]
    @ObservationIgnored private var search: Task<Void, Never>?

    private let finder: any OnboardingPlaceFinding
    private let onFinish: (OnboardingResult) -> Void

    init(
        language: OnboardingLanguage, finder: any OnboardingPlaceFinding,
        onFinish: @escaping (OnboardingResult) -> Void
    ) {
        self.language = language
        self.finder = finder
        self.onFinish = onFinish
    }

    var copy: OnboardingCopy { .text(language) }

    func cross(isStill: Bool) {
        guard !hasCrossed else { return }
        crossed = clock.now
        townState.arrival = crossed + Self.crossing
        town = TownState.show(arrival: townState.arrival, origin: startCentre)
        withAnimation(isStill ? .easeInOut(duration: 0.25) : .timingCurve(0.5, 0, 0.15, 1, duration: 0.62)) {
            hasCrossed = true
        }
    }

    func locate() {
        guard !isLocating else { return }
        townState.locating = clock.now
        townState.denied = nil
        withAnimation(.snappy) {
            isLocating = true
            isLocationOff = false
        }
        search = Task {
            let found = try? await finder.currentPlace(in: language)
            guard !Task.isCancelled, isLocating else { return }
            if let found {
                choose(found, for: 0)
            } else {
                refuse()
            }
        }
    }

    func openSearch(_ place: Int) {
        search?.cancel()
        townState.locating = nil
        isLocating = false
        withAnimation(.smooth(duration: 0.3)) {
            searched = place
        }
    }

    func closeSearch() {
        withAnimation(.smooth(duration: 0.22)) {
            searched = nil
        }
    }

    func matches(_ text: String) async -> [OnboardingPlace] {
        await finder.places(matching: text, in: language)
    }

    func choose(_ place: OnboardingPlace, for index: Int) {
        closeSearch()
        celebrate(index)
        withAnimation(.snappy) {
            places[index] = place
            isLocating = false
            isLocationOff = isLocationOff && index != 0
        }
        landings += 1
    }

    func finish() {
        search?.cancel()
        onFinish(OnboardingResult(language: language, places: places))
    }

    private func refuse() {
        townState.locating = nil
        townState.denied = clock.now
        withAnimation(.snappy) {
            isLocating = false
            isLocationOff = true
        }
    }

    private func celebrate(_ index: Int) {
        let now = clock.now
        townState.locating = nil
        townState.denied = index == 0 ? nil : townState.denied
        townState.placed[index] = now
        let origin = townState.walks.last?.goal ?? 0
        townState.walks.append(
            .init(start: now + TownState.spark + 0.12, origin: origin, goal: TownState.foxStops[index])
        )
        comets = comets.suffix(3) + [Comet(start: now, place: index, origin: rowCentres[index])]
        let colours: [ShellColours] = [.coral, .sky, .gold]
        let spot = Spot(TownState.sky.x, TownState.sky.y, 27)
        _ = town.add(
            Launch(
                .kiku, opens: now + TownState.spark + 0.95, at: spot, floor: TownState.floor,
                seed: Int(now * 60), colours: colours[index]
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
            kinds[pick % kinds.count], opens: now + 1, at: Spot(point.x, point.y, hasCrossed ? 20 : 46),
            floor: hasCrossed ? TownState.floor : FestivalStage.stage.floor, seed: pick, colours: colours[pick % 3]
        )
        launch.start = now
        launch.rise = 0.92
        _ = hasCrossed ? town.add(launch) : festival.add(launch)
    }
}

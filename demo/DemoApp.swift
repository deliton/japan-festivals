import SwiftUI

struct DemoFinder: OnboardingPlaceFinding {
    var refuses = false

    func places(matching text: String, in language: OnboardingLanguage) async -> [OnboardingPlace] {
        let all = [
            OnboardingPlace(id: "1", name: "明石駅", area: "兵庫県明石市", latitude: 34.649, longitude: 134.993),
            OnboardingPlace(id: "2", name: "西明石駅", area: "兵庫県明石市", latitude: 34.666, longitude: 134.960),
            OnboardingPlace(id: "3", name: "三ノ宮駅", area: "兵庫県神戸市", latitude: 34.695, longitude: 135.195),
            OnboardingPlace(id: "4", name: "京都駅", area: "京都府京都市", latitude: 34.985, longitude: 135.758),
        ]
        return text.isEmpty ? all : all.filter { $0.name.contains(text) || $0.area.contains(text) }
    }

    func currentPlace(in language: OnboardingLanguage) async throws -> OnboardingPlace {
        try await Task.sleep(for: .seconds(2.3))
        if refuses { throw CancellationError() }
        return OnboardingPlace(id: "0", name: "明石", area: "兵庫県", latitude: 34.649, longitude: 134.993)
    }
}

@MainActor
final class FrameMeter: NSObject {
    private var link: CADisplayLink?
    private var stamps: [Double] = []

    func start() {
        let link = CADisplayLink(target: self, selector: #selector(tick))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    @objc private func tick(_ link: CADisplayLink) {
        stamps.append(link.timestamp)
        guard stamps.count == 300 else { return }
        let gaps = zip(stamps.dropFirst(), stamps).map { ($0 - $1) * 1000 }.sorted()
        NSLog("METER frames median %.1f ms p95 %.1f ms worst %.1f ms", gaps[150], gaps[284], gaps[298])
        stamps = []
    }
}

@main
struct DemoApp: App {
    @State private var model: OnboardingModel
    private let meter = FrameMeter()

    init() {
        let start = Date.now
        _ = OnboardingArt.shared
        NSLog("METER art loaded in %.1f ms", Date.now.timeIntervalSince(start) * 1000)
        Self.measure()
        let refuses = ProcessInfo.processInfo.environment["DEMO"] == "denied"
        let isEnglish = ProcessInfo.processInfo.environment["DEMO_LANG"] == "en"
        _model = State(initialValue: OnboardingModel(
            language: isEnglish ? .english : .japanese, finder: DemoFinder(refuses: refuses)
        ) { _ in NSLog("METER finished") })
    }

    var body: some Scene {
        WindowGroup {
            OnboardingView(model: model)
                .task { meter.start(); await play() }
        }
    }

    private static func measure() {
        let art = OnboardingArt.shared
        let show = FestivalStage.show
        let start = Date.now
        for index in 0..<200 {
            let time = 2 + Double(index) * 0.05
            let live = show.launches(around: time)
            let mood = CrowdMood(launches: live, time: time, isStill: false)
            let rig = FestivalRig(time: time, isStill: false, camera: 0, strings: art.strings, live: live, light: .none, mood: mood)
            _ = art.festival.place(rig.look)
            _ = FoxRig(time: time, cue: FoxCue(jumps: CrowdMood.jumps(for: live, over: 44))).poses
        }
        NSLog("METER rig %.3f ms per frame", Date.now.timeIntervalSince(start) * 1000 / 200)
    }

    private func play() async {
        let mode = ProcessInfo.processInfo.environment["DEMO"] ?? "full"
        let finder = DemoFinder()
        let all = await finder.places(matching: "", in: .japanese)
        let wait = Double(ProcessInfo.processInfo.environment["DEMO_WAIT"] ?? "13") ?? 13
        try? await Task.sleep(for: .seconds(wait))
        model.cross(isStill: UIAccessibility.isReduceMotionEnabled)
        try? await Task.sleep(for: .seconds(3))
        model.locate()
        try? await Task.sleep(for: .seconds(5.5))
        guard mode == "full" else { return }
        model.openSearch(1)
        try? await Task.sleep(for: .seconds(1.8))
        model.choose(all[2], for: 1)
        try? await Task.sleep(for: .seconds(3.2))
        model.choose(all[3], for: 2)
    }
}

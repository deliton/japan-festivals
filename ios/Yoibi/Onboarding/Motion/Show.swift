import CoreGraphics
import Foundation

struct Stage: Sendable {
    let spots: [Spot]
    let floor: Double
}

struct Show: Sendable {
    static let phrase = 15.0
    static let kinds: [ShellKind] = [.kiku, .botan, .yanagi, .senrin, .yashi, .kiku, .botan]
    static let colours: [ShellColours] = [.coral, .sky, .gold, .pink]

    let stage: Stage
    let opening: [Launch]
    let loopStart: Double
    private var extra: [Launch] = []

    init(stage: Stage, opening: [Launch], loopStart: Double = .infinity) {
        self.stage = stage
        self.opening = opening
        self.loopStart = loopStart
    }

    func launches(around time: Double) -> [Launch] {
        let scripted = (opening + extra).filter { $0.start <= time + 0.1 && $0.ends >= time - 1 }
        guard time >= loopStart else { return scripted }
        let now = Int((time - loopStart) / Self.phrase)
        return scripted + (max(0, now - 1)...now).flatMap(phrase)
    }

    mutating func add(_ launch: Launch) -> Bool {
        let isBusy = launches(around: launch.start + 1.2).contains { abs($0.opens - launch.opens) < 0.4 }
        guard !isBusy else { return false }
        extra = extra.suffix(11) + [launch]
        return true
    }

    private func phrase(_ number: Int) -> [Launch] {
        var time = loopStart + Double(number) * Self.phrase + 0.9
        return (0..<5).map { index in
            let launch = verse(number, index, opens: time)
            let hasRest = index == 1 || index == 3
            time += hasRest ? 3.1 + Motion.hash(launch.seed, 7) * 0.9 : 0.62 + Motion.hash(launch.seed, 8) * 0.75
            return launch
        }
    }

    private func verse(_ number: Int, _ index: Int, opens: Double) -> Launch {
        let seed = number * 41 + index * 7 + 3
        let place = stage.spots[(index * 2 + number + Int(Motion.hash(seed, 1) * 2)) % stage.spots.count]
        let kind = Self.kinds[(number * 5 + index * 3) % Self.kinds.count]
        let isGolden = kind == .yanagi || kind == .yashi
        let colours = isGolden ? .gold : Self.colours[(number + index + Int(Motion.hash(seed, 2) * 2)) % 4]
        let spot = Spot(
            place.centre.x + (Motion.hash(seed, 5) - 0.5) * 24,
            place.centre.y + (Motion.hash(seed, 6) - 0.5) * 18,
            place.radius * (0.84 + 0.3 * Motion.hash(seed, 3)) * (kind == .yanagi ? 1.12 : 1)
        )
        return Launch(kind, opens: opens, at: spot, floor: stage.floor, seed: seed, colours: colours)
    }
}

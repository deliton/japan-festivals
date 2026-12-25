import CoreGraphics
import Foundation

struct TownState {
    struct Walk {
        let start: Double
        let origin: Double
        let goal: Double
    }

    static let spark = 0.3
    static let floor = 108.0
    static let size = CGSize(width: 390, height: 180)
    static let pins = [CGPoint(x: 62, y: 64), CGPoint(x: 185, y: 62), CGPoint(x: 277, y: 88)]
    static let foxStops = [0.0, 84, 118]
    static let sky = CGPoint(x: 330, y: 34)

    var arrival = Double.infinity
    var placed: [Double?] = [nil, nil, nil]
    var locating: Double?
    var denied: Double?
    var walks: [Walk] = []

    func age(of place: Int, at time: Double) -> Double {
        placed[place].map { time - $0 - Self.spark } ?? -1
    }

    func gloom(at time: Double) -> Double {
        guard let denied else { return 0 }
        let age = time - denied
        return Motion.smooth(0, 0.4, age) * (1 - 0.6 * Motion.smooth(1.6, 2.6, age))
    }

    static func show(arrival: Double, origin: CGPoint) -> Show {
        var first = Launch(
            Recipe(.kiku, .coral, seed: 3), opens: arrival, at: Spot(sky.x, sky.y, 25), floor: floor
        )
        first.origin = origin
        first.rise = 1.02
        first.start = arrival - 1.1
        first.isHanded = true
        return Show(stage: Stage(spots: [Spot(330, 34, 22)], floor: floor), opening: [first] + quiet(after: arrival))
    }

    static let stillTime = 20.0
    static let still = [
        Launch(Recipe(.kiku, .coral, seed: 3), opens: stillTime - 0.62, at: Spot(sky.x, sky.y, 25), floor: floor),
        Launch(Recipe(.botan, .sky, seed: 5), opens: stillTime - 0.42, at: Spot(282, 22, 14), floor: floor),
    ]

    private static func quiet(after arrival: Double) -> [Launch] {
        let kinds: [ShellKind] = [.botan, .kiku, .yanagi, .senrin]
        return (0..<40).map { index in
            let seed = 70 + index * 13
            let isLeft = index.isMultiple(of: 2)
            let spot = Spot(
                (isLeft ? 282 : 330) + (Motion.hash(seed, 2) - 0.5) * 14,
                (isLeft ? 26 : 34) + (Motion.hash(seed, 3) - 0.5) * 8,
                isLeft ? 15 : 23
            )
            let colours: ShellColours = index % 4 == 2 ? .willow : isLeft ? .sky : .coral
            return Launch(
                Recipe(kinds[index % 4], colours, seed: seed),
                opens: arrival + 4.6 + Double(index) * 5.2 + Motion.hash(seed, 1) * 1.6, at: spot, floor: floor
            )
        }
    }
}

struct FoxWalk {
    private(set) var place = 0.0
    private(set) var lift = 0.0
    private(set) var jumps: [Double] = []

    init(_ walks: [TownState.Walk], at time: Double) {
        for walk in walks {
            let steps = max(1, Int((abs(walk.goal - walk.origin) / 42).rounded()))
            for step in 0..<steps {
                let start = walk.start + Double(step) * 0.56
                jumps.append(start)
                if time >= start {
                    let part = Double(step) + Motion.smooth(0.15, 0.55, time - start)
                    place = Motion.lerp(walk.origin, walk.goal, part / Double(steps))
                }
                lift = max(lift, Hop(age: time - start).lift)
            }
        }
    }
}

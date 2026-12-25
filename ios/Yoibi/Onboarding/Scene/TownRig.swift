import CoreGraphics
import Foundation

struct TownRig {
    static let rims: [String: Double] = [
        "hillFar": 0.5, "hillNear": 0.3, "torii": 0.8, "home": 0.5, "station": 0.4, "third": 0.6,
    ]

    let state: TownState
    let time: Double
    let isStill: Bool
    let camera: Double
    let light: SkyLight

    var look: SceneLook {
        var look = SceneLook(poses: land, light: light, rims: Self.rims)
        for (index, name) in ["home", "station", "third"].enumerated() {
            look.poses[name] = building(index)
            look.poses["pin\(index)"] = pin(index)
            look.poses["pinMark\(index)"] = mark(index)
        }
        look.glows["place0"] = window(0)
        look.glows["place2"] = window(2)
        look.glows["stationWindow"] = stationWindow
        for index in 0..<2 {
            let level = 1 - 0.55 * gloom + wave(2.6, Double(index) * 2, 0.06) + 0.3 * light.strength
            look.poses["lantern\(index)"] = Pose(down: drop(0.7) / 0.8, turn: wave(1.8, Double(index) * 1.6, 6))
            look.glows["lantern:lantern\(index)"] = GlowLevel(level: level)
            look.glows["halo:lantern\(index)"] = GlowLevel(level: level * (1 + 0.8 * light.strength))
        }
        return look
    }

    var gloom: Double { state.gloom(at: time) }

    func drop(_ depth: Double) -> Double {
        240 * camera * (0.5 + 0.5 * depth)
    }

    func wave(_ speed: Double, _ phase: Double, _ size: Double) -> Double {
        isStill ? 0 : sin(time * speed + phase) * size
    }

    func age(_ place: Int) -> Double {
        isStill ? -1 : state.age(of: place, at: time)
    }

    private var land: Poses {
        [
            "hillFar": Pose(down: drop(0.2)), "hillNear": Pose(down: drop(0.6)), "stand": Pose(down: drop(0.7)),
            "torii": Pose(down: drop(0.7) / 0.62),
        ]
    }

    private func building(_ index: Int) -> Pose {
        let age = age(index)
        let bump = age < 0 ? 0 : exp(-6 * age) * sin(age * 22)
        return Pose(down: drop(0.7), wide: 1 - 0.05 * bump, tall: 1 + 0.09 * bump)
    }

    private func window(_ index: Int) -> GlowLevel {
        let age = age(index)
        let lit = age < 0 ? 0 : 0.75 * Motion.smooth(0.05, 0.25, age) * (1 - Motion.smooth(0.7, 2.2, age))
        return GlowLevel(level: 1 + lit + wave(5 + Double(index), Double(index), 0.02))
    }

    private var stationWindow: GlowLevel {
        let age = age(1)
        let lit = age < 0 ? 0 : Motion.smooth(0.05, 0.25, age) * (1 - Motion.smooth(1.6, 2.8, age))
        return GlowLevel(level: 1 + lit, ink: .gold)
    }

    private func pin(_ index: Int) -> Pose {
        let born = isStill ? 1 : time - (state.arrival + 0.62 + Double(index) * 0.13)
        let size = born <= 0 ? 0 : isStill ? 1 : Motion.spring(born, frequency: 2.1, damping: 7)
        var pose = Pose(down: wave(1.7, Double(index) * 1.4, 1.3), wide: size, tall: size)
        pose.alpha = Motion.clamp(born * 12)
        let age = age(index)
        if age >= 0 {
            land(&pose, age)
        }
        if index == 0, !isStill {
            worry(&pose)
        }
        pose.down += drop(0.7)
        return pose
    }

    private func land(_ pose: inout Pose, _ age: Double) {
        let height = age < 0.2 ? Motion.smooth(0, 0.2, age) : age < 0.36 ? 1 - pow((age - 0.2) / 0.16, 2) : 0
        let landed = age - 0.36
        let squash = landed > 0 ? exp(-7 * landed) * cos(landed * 24) : 0
        pose.down = pose.down * Motion.smooth(0.8, 1.6, age) - 15 * height
        pose.tall *= 1 - 0.28 * squash
        pose.wide *= 1 + 0.2 * squash
    }

    private func worry(_ pose: inout Pose) {
        if let locating = state.locating {
            pose.down -= 2.6 * abs(sin((time - locating) * 2.6))
        }
        if let denied = state.denied {
            let age = time - denied
            let lean = 17 * Motion.smooth(0, 0.3, age) * (1 - Motion.smooth(1.3, 1.9, age))
            pose.turn = lean + 5 * exp(-3 * age) * sin(age * 15)
        }
    }

    private func mark(_ index: Int) -> Pose {
        let age = age(index)
        let pop = age > 0.3 ? 1 + 0.35 * exp(-5 * (age - 0.3)) : 1
        return Pose(wide: pop, tall: pop)
    }
}

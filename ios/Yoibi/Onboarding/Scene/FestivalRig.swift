import CoreGraphics
import Foundation

struct FestivalRig {
    static let rims: [String: Double] = [
        "hills": 0.55, "torii": 0.9, "stallL": 0.7, "stallR": 0.7, "ground": 0.5, "woman": 0.8, "child": 0.8,
        "crowd0": 1, "crowd1": 1, "crowd2": 1, "crowd3": 1, "crowd4": 1,
    ]

    let time: Double
    let isStill: Bool
    let camera: Double
    let strings: [SceneSpec.LanternString]
    let live: [Launch]
    let light: SkyLight
    let mood: CrowdMood

    var look: SceneLook {
        var look = SceneLook(poses: places, light: light, glows: windows, rims: Self.rims)
        look.poses.merge(awnings) { $1 }
        look.poses.merge(crowd) { $1 }
        look.poses.merge(family) { $1 }
        hangLanterns(on: &look)
        return look
    }

    private var intro: Double { isStill ? 0 : 1 - Motion.easeOut(time / 1.7, power: 4) }

    func shift(_ depth: Double) -> Double {
        34 * depth * intro + 520 * camera * (0.35 + 0.65 * depth)
    }

    func wave(_ speed: Double, _ phase: Double, _ size: Double = 1) -> Double {
        isStill ? 0 : sin(time * speed + phase) * size
    }

    func curve(_ side: Int) -> [CGPoint] {
        let points = strings[side].curve.map { CGPoint(x: $0[0], y: $0[1]) }
        let sag = CGPoint(
            x: points[1].x + wave(0.9, Double(side), 2.6) + mood.gust * 4,
            y: points[1].y + wave(1.3, Double(side) * 2, 1.8) + mood.gust * 3.2
        )
        return [points[0], sag, points[2]].map { CGPoint(x: $0.x, y: $0.y + shift(0.5)) }
    }

    private var places: Poses {
        [
            "hills": Pose(down: shift(0.12)), "steps": Pose(down: shift(0.3)), "torii": Pose(down: shift(0.32) / 0.95),
            "stallL": Pose(down: shift(0.62)), "stallR": Pose(down: shift(0.62)), "ground": Pose(down: shift(0.8)),
            "ember": Pose(down: shift(0.8), wide: 1 + wave(2.1, 0, 0.03), tall: 1 + wave(2.1, 0, 0.03)),
        ]
    }

    private var windows: [String: GlowLevel] {
        func window(_ side: Double) -> GlowLevel {
            let opened = isStill ? 1 : Motion.smooth(0.25 + side * 0.22, 0.6 + side * 0.22, time)
            return GlowLevel(level: opened * (1 + 0.035 * wave(8.3, side * 3)))
        }
        return [
            "window:stallL": window(0), "window:stallR": window(1),
            "floor": GlowLevel(level: 1 + wave(2.9, 0, 0.14) + 1.6 * light.strength),
        ]
    }

    private var awnings: Poses {
        var poses: Poses = [:]
        for index in 0..<7 {
            let phase = Double(index) * 0.75
            let pose = Pose(
                tall: 1 + wave(2.4, -phase, 0.06) + 0.13 * mood.gust * cos(Double(index) * 0.6),
                lean: wave(2.4, 0.8 - phase, 3) + mood.gust * 7
            )
            poses["awningL\(index)"] = pose
            poses["awningR\(index)"] = pose
        }
        return poses
    }

    private var crowd: Poses {
        var poses: Poses = [:]
        for index in 0..<5 {
            let place = Double(index)
            let cheer = live.reduce(0.0) { best, launch in
                let age = time - launch.opens - 0.16 - 0.13 * Motion.hash(index, 5)
                guard age > 0, age < 1 else { return best }
                return max(best, sin(age * .pi) * Motion.clamp(launch.radius / 55))
            }
            poses["crowd\(index)"] = Pose(
                down: shift(0.9) + wave(1.4 + 0.3 * place, place * 2.1, 0.8) - (isStill ? 0 : 5 * cheer),
                turn: wave(0.9, place, 1.1)
            )
        }
        return poses
    }

    private var family: Poses {
        let wonder = mood.wonder
        let bounce = isStill ? 0 : pow(abs(sin(time * 3.3)), 0.7)
        return [
            "woman": Pose(down: shift(1), turn: wave(0.8, 0.4, 0.35), tall: 1 + wave(1.7, 0, 0.004)),
            "womanHead": Pose(down: -1.2 * wonder, turn: 4.5 * wonder + wave(0.9, 1, 0.8)),
            "kanzashi": Pose(turn: wave(2.6, 0, 3) + mood.gust * 10),
            "womanArm": Pose(turn: wave(1.1, 0, 0.8) - 1.5 * wonder),
            "child": Pose(
                down: shift(1) - (isStill ? 0 : 6.5 * wonder) + wave(2.2, 1, 0.7),
                turn: wave(1.6, 0, 0.8) - 1.6 * wonder
            ),
            "childHead": Pose(turn: 8 * wonder + wave(1.3, 2, 1.6)),
            "childArm": Pose(turn: wave(2.2, 0.2, 2) - 9 * wonder),
            "yoyo": Pose(
                across: wave(2.2, 0.2, 0.4) - 3 * wonder, down: 6 * bounce - 2 - 6.4 * wonder,
                turn: wave(3.3, 0.8, 7), tall: 1 + 0.05 * (bounce - 0.5)
            ),
        ]
    }

    private func hangLanterns(on look: inout SceneLook) {
        for side in strings.indices {
            let curve = curve(side)
            for (index, lantern) in strings[side].lanterns.enumerated() {
                let spot = Self.point(on: curve, at: lantern.share)
                look.poses[lantern.bone] = Pose(
                    across: (spot.x - lantern.across) / 0.85, down: (spot.y - lantern.down) / 0.85,
                    turn: wave(1.9, Double(index) * 0.9 + Double(side), 4.5) + mood.gust * 13
                )
                light(lantern.bone, index, side, on: &look)
            }
        }
    }

    private static func point(on curve: [CGPoint], at share: Double) -> CGPoint {
        Motion.lerp(Motion.lerp(curve[0], curve[1], share), Motion.lerp(curve[1], curve[2], share), share)
    }

    private func light(_ bone: String, _ index: Int, _ side: Int, on look: inout SceneLook) {
        let order = side == 0 ? index : 4 - index
        let lit = isStill ? 1 : Motion.clamp((time - 0.12 - Double(order) * 0.1) / 0.16)
        let spark = lit > 0 && lit < 1 ? Motion.hash(Int(time * 24), index) : 1
        let breath = wave(2.7, Double(index) * 1.7 + Double(side))
        look.glows["lantern:\(bone)"] = GlowLevel(
            level: lit * (0.55 + 0.45 * spark) + 0.05 * breath + 0.25 * light.strength
        )
        look.glows["halo:\(bone)"] = GlowLevel(level: lit * (1 + 0.22 * breath + 0.8 * light.strength))
    }
}

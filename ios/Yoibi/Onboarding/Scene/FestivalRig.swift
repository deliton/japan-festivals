import CoreGraphics
import Foundation

struct FestivalRig {
    static let rims: [String: Double] = [
        "far": 0.4, "near": 0.5, "shore": 0.5, "boat": 0.7, "roof": 0.9, "deck": 0.35, "postL": 0.8, "postR": 0.8,
        "nobori": 0.6, "bench": 0.6,
    ]
    private static let lanternSize = 1.05

    let time: Double
    let isStill: Bool
    let camera: Double
    let garland: SceneSpec.Garland
    let eaves: Int
    let light: SkyLight
    let mood: SkyMood

    var look: SceneLook {
        var look = SceneLook(poses: land, light: light, glows: windows, rims: Self.rims)
        look.poses.merge(quay) { $1 }
        hangEaves(on: &look)
        hangLanterns(on: &look)
        return look
    }

    var waterShift: Double { shift(0.24) }

    var lit: Double { isStill ? 1 : Motion.smooth(0.2, 0.8, time) }

    var string: [CGPoint] {
        let points = garland.curve.map { CGPoint(x: $0[0], y: $0[1]) }
        guard points.count == 3 else { return [.zero, .zero, .zero] }
        let sag = CGPoint(
            x: points[1].x + wave(0.7, 0, 3) + mood.gust * 5, y: points[1].y + wave(1.2, 0, 2) + mood.gust * 4
        )
        return [points[0], sag, points[2]].map { CGPoint(x: $0.x, y: $0.y + shift(0.85)) }
    }

    var intro: Double { isStill ? 0 : 1 - Motion.easeOut(time / 1.7, power: 4) }

    private func shift(_ depth: Double) -> Double {
        34 * depth * intro + 520 * camera * (0.35 + 0.65 * depth)
    }

    private func wave(_ speed: Double, _ phase: Double, _ size: Double = 1) -> Double {
        isStill ? 0 : sin(time * speed + phase) * size
    }

    private var land: Poses {
        [
            "far": Pose(down: shift(0.1)), "near": Pose(down: shift(0.16)), "shore": Pose(down: waterShift),
            "water": Pose(down: waterShift),
            "boat": Pose(
                across: wave(0.42, 1, 3), down: shift(0.5) + wave(1.25, 0, 1.3) - 1.5 * mood.gust,
                turn: wave(0.9, 0.7, 0.55) + 0.9 * mood.gust
            ),
        ]
    }

    private var quay: Poses {
        let front = Pose(down: shift(0.85))
        return [
            "deck": front, "postL": front, "postR": front, "bench": front,
            "pool": Pose(down: shift(0.85), wide: 1 + wave(2.1, 0, 0.02)),
            "nobori": Pose(
                wide: 1 - 0.03 * abs(mood.gust) + wave(2.2, 0.5, 0.012),
                lean: wave(1.5, 0, 2.6) + wave(3.7, 1, 0.9) + 6 * mood.gust
            ),
        ]
    }

    private var windows: [String: GlowLevel] {
        let cabin = isStill ? 1 : Motion.smooth(0.5, 1, time)
        return [
            "window:shore": GlowLevel(level: lit * (1 + wave(7.3, 0, 0.03))),
            "window:boat": GlowLevel(level: cabin * (1 + wave(6.1, 2, 0.03))),
            "floor": GlowLevel(level: 1 + wave(2.9, 0, 0.12) + 1.4 * light.strength),
        ]
    }

    private func hangEaves(on look: inout SceneLook) {
        for index in 0..<eaves {
            let place = Double(index)
            let glowing = isStill ? 1 : Motion.clamp((time - 0.5 - place * 0.07) / 0.14)
            let breath = wave(2.9, place)
            look.poses["eave\(index)"] = Pose(turn: wave(1.7, place * 0.6, 5) + 12 * mood.gust)
            look.glows["lantern:eave\(index)"] = GlowLevel(level: glowing + 0.05 * breath + 0.2 * light.strength)
            look.glows["halo:eave\(index)"] = GlowLevel(level: glowing * (1 + 0.2 * breath))
        }
    }

    private func hangLanterns(on look: inout SceneLook) {
        let string = string
        for (index, lantern) in garland.lanterns.enumerated() {
            let place = Double(index)
            let spot = Self.point(on: string, at: lantern.share)
            look.poses[lantern.bone] = Pose(
                across: (spot.x - lantern.across) / Self.lanternSize,
                down: (spot.y + 3 - lantern.down) / Self.lanternSize,
                turn: wave(1.9, place * 0.9, 4.5) + 13 * mood.gust
            )
            let glowing = isStill ? 1 : Motion.clamp((time - 0.12 - abs(place - 4) * 0.1) / 0.16)
            let spark = glowing > 0 && glowing < 1 ? Motion.hash(Int(time * 24), index) : 1
            let breath = wave(2.7, place * 1.7)
            look.glows["lantern:\(lantern.bone)"] = GlowLevel(
                level: glowing * (0.55 + 0.45 * spark) + 0.05 * breath + 0.25 * light.strength
            )
            look.glows["halo:\(lantern.bone)"] = GlowLevel(level: glowing * (1 + 0.22 * breath + 0.8 * light.strength))
        }
    }

    private static func point(on curve: [CGPoint], at share: Double) -> CGPoint {
        Motion.lerp(Motion.lerp(curve[0], curve[1], share), Motion.lerp(curve[1], curve[2], share), share)
    }
}

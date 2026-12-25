import CoreGraphics
import Foundation

struct Pose {
    var across = 0.0
    var down = 0.0
    var turn = 0.0
    var wide = 1.0
    var tall = 1.0
    var lean = 0.0
    var alpha = 1.0

    func transform(around pivot: CGPoint) -> CGAffineTransform {
        let angle = turn * .pi / 180
        let slope = tan(lean * .pi / 180)
        let (cosine, sine) = (cos(angle), sin(angle))
        var result = CGAffineTransform(
            a: cosine * wide, b: sine * wide,
            c: (cosine * slope - sine) * tall, d: (sine * slope + cosine) * tall,
            tx: 0, ty: 0
        )
        let moved = pivot.applying(result)
        result.tx = pivot.x + across - moved.x
        result.ty = pivot.y + down - moved.y
        return result
    }
}

typealias Poses = [String: Pose]

struct GlowLevel {
    var level: Double
    var ink = Ink.warm
}

struct SceneLook {
    var poses: Poses = [:]
    var light = SkyLight.none
    var glows: [String: GlowLevel] = [:]
    var rims: [String: Double] = [:]
}

extension CGAffineTransform {
    init(_ values: [Double]) {
        guard values.count == 6 else {
            self = .identity
            return
        }
        self.init(a: values[0], b: values[1], c: values[2], d: values[3], tx: values[4], ty: values[5])
    }
}

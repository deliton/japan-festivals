import CoreGraphics
import Foundation

struct Pose {
    var x = 0.0
    var y = 0.0
    var turn = 0.0
    var sx = 1.0
    var sy = 1.0
    var lean = 0.0
    var alpha = 1.0

    func transform(around pivot: CGPoint) -> CGAffineTransform {
        let angle = turn * .pi / 180
        let slope = tan(lean * .pi / 180)
        let (cosine, sine) = (cos(angle), sin(angle))
        let a = cosine * sx
        let b = sine * sx
        let c = (cosine * slope - sine) * sy
        let d = (sine * slope + cosine) * sy
        return CGAffineTransform(
            a: a, b: b, c: c, d: d,
            tx: pivot.x + x - a * pivot.x - c * pivot.y,
            ty: pivot.y + y - b * pivot.x - d * pivot.y
        )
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

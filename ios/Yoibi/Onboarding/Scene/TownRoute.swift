import SwiftUI

struct TownRoute {
    struct Dot {
        let point: CGPoint
        let distance: Double
    }

    private static let spacing = 10.0
    private static let branch = 134.0

    let dots: [Dot]

    init(paths: [Path]) {
        dots = paths.enumerated().flatMap { index, path in
            Self.trace(path, from: index == 0 ? 0 : Self.branch)
        }
    }

    func draw(in context: GraphicsContext, drawn: Double, pulse: Double?, arrivals: [(distance: Double, age: Double)]) {
        for dot in dots {
            let size = Motion.clamp((drawn - dot.distance) / 26)
            guard size > 0 else { continue }
            var energy = pulse.map { 0.7 * exp(-pow((dot.distance - $0) / 24, 2)) } ?? 0
            for arrival in arrivals where arrival.age > 0.36 && arrival.age < 1.8 {
                let ring = abs(dot.distance - arrival.distance) - (arrival.age - 0.36) * 190
                energy = max(energy, exp(-pow(ring / 22, 2)))
            }
            let radius = 1.5 * size * (1 + 0.65 * energy)
            let box = CGRect(x: dot.point.x - radius, y: dot.point.y - radius, width: radius * 2, height: radius * 2)
            context.fill(Path(ellipseIn: box), with: .color(Ink.gold.mixed(with: .cream, energy).color()))
        }
    }

    private static func trace(_ path: Path, from start: Double) -> [Dot] {
        var dots: [Dot] = []
        var travelled = 0.0
        var last: CGPoint?
        for step in 0...400 {
            let part = path.trimmedPath(from: 0, to: max(0.0001, Double(step) / 400))
            guard let point = part.currentPoint else { continue }
            travelled += last.map { hypot(point.x - $0.x, point.y - $0.y) } ?? 0
            last = point
            if travelled >= Double(dots.count) * spacing {
                dots.append(Dot(point: point, distance: start + Double(dots.count) * spacing))
            }
        }
        return dots
    }
}

import SwiftUI

struct Strokes {
    private struct Batch {
        let ink: Ink
        let alpha: Double
        var path = Path()
    }

    private var batches: [Batch] = []
    private var places: [Int: Int] = [:]

    mutating func dot(_ centre: CGPoint, radius: Double, ink: Ink, alpha: Double) {
        guard radius > 0.05 else { return }
        add(ink, alpha) { path in
            path.addEllipse(in: Self.circle(centre, radius))
        }
    }

    mutating func streak(_ points: [CGPoint], width: Double, ink: Ink, alpha: Double) {
        guard points.count > 1 else { return }
        let outline = Self.taper(points, width: width)
        add(ink, alpha) { path in
            path.addLines(outline)
            path.closeSubpath()
            path.addEllipse(in: Self.circle(points[0], width / 2))
        }
    }

    mutating func ripple(_ centre: CGPoint, half: Double, thick: Double, ink: Ink, alpha: Double) {
        guard half > 0.05 else { return }
        let ends = [CGPoint(x: centre.x - half, y: centre.y), CGPoint(x: centre.x + half, y: centre.y)]
        add(ink, alpha) { path in
            path.move(to: ends[0])
            path.addQuadCurve(to: ends[1], control: CGPoint(x: centre.x, y: centre.y - thick))
            path.addQuadCurve(to: ends[0], control: CGPoint(x: centre.x, y: centre.y + thick))
        }
    }

    func draw(in context: GraphicsContext) {
        for batch in batches {
            context.fill(batch.path, with: .color(batch.ink.color(batch.alpha)))
        }
    }

    private mutating func add(_ ink: Ink, _ alpha: Double, _ draw: (inout Path) -> Void) {
        let level = Int((Motion.clamp(alpha) * 10).rounded())
        guard level > 0 else { return }
        let key = ink.key << 4 | level
        if let place = places[key] {
            draw(&batches[place].path)
        } else {
            places[key] = batches.count
            batches.append(Batch(ink: ink, alpha: Double(level) / 10))
            draw(&batches[batches.count - 1].path)
        }
    }

    private static func circle(_ centre: CGPoint, _ radius: Double) -> CGRect {
        CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2)
    }

    private static func taper(_ points: [CGPoint], width: Double) -> [CGPoint] {
        let last = points.count - 1
        var left: [CGPoint] = []
        var right: [CGPoint] = []
        for index in 0...last {
            let ahead = points[max(0, index - 1)]
            let behind = points[min(last, index + 1)]
            let length = max(0.0001, hypot(behind.x - ahead.x, behind.y - ahead.y))
            let half = width / 2 * pow(1 - Double(index) / Double(last), 0.75)
            let across = CGVector(dx: -(behind.y - ahead.y) / length * half, dy: (behind.x - ahead.x) / length * half)
            left.append(CGPoint(x: points[index].x - across.dx, y: points[index].y - across.dy))
            right.append(CGPoint(x: points[index].x + across.dx, y: points[index].y + across.dy))
        }
        return left + right.reversed()
    }
}

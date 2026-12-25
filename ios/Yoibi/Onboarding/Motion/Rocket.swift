import CoreGraphics
import Foundation

struct Rocket {
    let launch: Launch

    private var seed: Int { launch.seed }

    func draw(into strokes: inout Strokes, at age: Double) {
        guard age >= 0, age <= launch.rise + 0.7 else { return }
        drawHead(into: &strokes, progress: age / launch.rise)
        for index in 0..<26 {
            drawCinder(index, into: &strokes, at: age)
        }
        if launch.hasCompanions {
            drawCompanions(into: &strokes, at: age)
        }
    }

    private func point(_ progress: Double) -> CGPoint {
        let climb = Motion.easeOut(progress, power: 2.3)
        let phase = Double(seed)
        let left = 1 - progress
        let sway = sin(progress * 13 + phase) * 1.6 * left + sin(progress * 3.1 + phase) * 3 * left * progress
        var point = Motion.lerp(launch.origin, launch.centre, climb)
        point.x += sway
        return point
    }

    private func drawHead(into strokes: inout Strokes, progress: Double) {
        guard progress < 1 else { return }
        let points = (0...8).map { point(max(0, progress - Double($0) * 0.026)) }
        let fade = 1 - Motion.smooth(0.86, 1, progress) * 0.75
        strokes.streak(points, width: 2.6 * Motion.lerp(1, 0.6, progress), ink: .gold, alpha: 0.9 * fade)
        strokes.dot(points[0], radius: 1.5, ink: .cream, alpha: fade)
    }

    private func drawCinder(_ index: Int, into strokes: inout Strokes, at age: Double) {
        let born = ((Double(index) + Motion.hash(seed, index + 500)) / 26) * 0.92
        let own = age - born * launch.rise
        let life = 0.32 + 0.36 * Motion.hash(seed, index + 540)
        guard own >= 0, own <= life else { return }
        var spot = point(born)
        spot.x += (Motion.hash(seed, index + 580) - 0.5) * 13 * (1 - exp(-4 * own))
        spot.y += 24 * own * own + 5 * own
        let spent = own / life
        let ink = index.isMultiple(of: 3) ? launch.colours.outer : Ink.gold
        strokes.dot(spot, radius: 1.05 * (1 - spent * 0.7), ink: ink, alpha: (1 - spent) * 0.85)
    }

    private func drawCompanions(into strokes: inout Strokes, at age: Double) {
        for index in 0..<3 {
            let born = 0.42 + Double(index) * 0.17
            let own = age - born * launch.rise
            guard own >= 0, own <= 0.6 else { continue }
            var spot = point(born)
            spot.x += index.isMultiple(of: 2) ? -7 : 7
            Miniature(centre: spot, radius: 7, seed: seed + index * 31, ink: .cream)
                .draw(into: &strokes, progress: own / 0.6)
        }
    }
}

struct Miniature {
    let centre: CGPoint
    let radius: Double
    let seed: Int
    let ink: Ink

    func draw(into strokes: inout Strokes, progress: Double) {
        let spread = Motion.easeOut(progress)
        let drop = progress * progress * radius * 0.35
        let alpha = 1 - Motion.smooth(0.55, 1, progress)
        for index in 0..<9 {
            let angle = (Double(index) + Motion.hash(seed, index) * 0.8) * (Motion.turn / 9)
            let reach = radius * (0.55 + 0.45 * Motion.hash(seed, index + 20)) * spread
            let head = CGPoint(x: centre.x + cos(angle) * reach, y: centre.y + sin(angle) * reach + drop)
            let tail = CGPoint(
                x: centre.x + cos(angle) * reach * 0.72, y: centre.y + sin(angle) * reach * 0.72 + drop * 0.6
            )
            strokes.streak([head, tail], width: 1.9 * (1 - progress * 0.55), ink: ink, alpha: alpha)
        }
    }
}

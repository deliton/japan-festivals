import SwiftUI

struct RiverPainter {
    private struct Column {
        let across: Double
        let width: Double
        let ink: Ink
        let strength: Double
        let rows: Int
        let seed: Int
    }

    private struct Lamp {
        let across: Double
        let width: Double
        let strength: Double

        init(_ across: Double, _ width: Double, _ strength: Double) {
            self.across = across
            self.width = width
            self.strength = strength
        }
    }

    private static let swell = Ink(0x35457F)
    private static let lamps = [
        Lamp(159.5, 9, 0.62), Lamp(189.5, 9, 0.62), Lamp(219.5, 9, 0.62), Lamp(249.5, 9, 0.62),
        Lamp(56, 5, 0.3), Lamp(87, 4, 0.3), Lamp(133, 5, 0.3), Lamp(318, 5, 0.4),
    ]

    let time: Double
    let isStill: Bool
    let lit: Double
    let launches: [Launch]

    func draw(in context: GraphicsContext) {
        var strokes = Strokes()
        drawSwell(into: &strokes)
        for column in columns {
            draw(column, into: &strokes)
        }
        strokes.draw(in: context)
    }

    private var calm: Double { isStill ? 0 : 1 }

    private var columns: [Column] {
        let shore = Self.lamps.enumerated().map { index, lamp in
            Column(
                across: lamp.across, width: lamp.width, ink: .gold, strength: lamp.strength * lit, rows: 9, seed: index)
        }
        let sky = launches.compactMap { launch -> Column? in
            let light = launch.light(at: time)
            guard light.strength > 0.02 else { return nil }
            return Column(
                across: light.centre.x, width: 1.15 * launch.radius, ink: light.colour,
                strength: Motion.clamp(0.8 * light.strength), rows: 13, seed: launch.seed
            )
        }
        return shore + sky
    }

    private func drawSwell(into strokes: inout Strokes) {
        for index in 0..<26 {
            let phase = Double(index)
            let depth = Motion.hash(index, 71)
            let across = 390 * Motion.hash(index, 72) + sin(time * 0.5 + phase) * 5 * calm
            strokes.ripple(
                CGPoint(x: across, y: 319 + 54 * depth), half: (7 + 20 * Motion.hash(index, 73)) * (0.5 + depth),
                thick: 0.7 + 0.7 * depth, ink: Self.swell, alpha: 0.55 + 0.3 * sin(time * 1.1 + phase * 2) * calm
            )
        }
    }

    private func draw(_ column: Column, into strokes: inout Strokes) {
        let seed = Double(column.seed)
        for row in 0..<column.rows {
            let place = Double(row)
            let depth = place / Double(column.rows)
            let sway = sin(time * 1.7 + place * 1.3 + seed) * (1 + 3 * depth) * calm
            let spread = (Motion.hash(column.seed, row) - 0.5) * column.width * 0.5 * depth
            let shimmer = 0.62 + 0.38 * sin(time * 2.3 + place * 2.1 + seed * 3) * (isStill ? 0.4 : 1)
            strokes.ripple(
                CGPoint(x: column.across + sway + spread, y: 317 + 56 * pow(depth, 1.25)),
                half: column.width * (0.45 + 0.75 * depth) * shimmer, thick: 1.1 + 1.5 * depth, ink: column.ink,
                alpha: column.strength * (1 - 0.72 * depth)
            )
        }
    }
}

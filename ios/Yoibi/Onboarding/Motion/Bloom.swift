import CoreGraphics
import Foundation

struct Bloom {
    static let wind = 3.2

    let launch: Launch
    let age: Double

    private var shell: Shell { launch.shell }
    private var seed: Int { launch.seed }
    private var scale: Double { Motion.clamp(launch.radius / 56, 0.5, 1.15) }

    func draw(into strokes: inout Strokes) {
        guard age >= 0, age <= shell.life + 0.4 else { return }
        let palette = shell.palette(at: age)
        for (index, spark) in shell.sparks.enumerated() {
            switch launch.kind {
            case .senrin: drawFlower(spark, index, palette[spark.group], into: &strokes)
            case .yashi: drawArm(spark, index, palette, into: &strokes)
            default: drawSpark(spark, index, palette[spark.group], into: &strokes)
            }
        }
        if launch.kind == .yanagi {
            drawEmbers(into: &strokes)
        }
    }

    private func position(_ spark: Spark, _ age: Double) -> CGPoint {
        let reach = launch.radius * shell.reach(age)
        return CGPoint(
            x: launch.centre.x + spark.heading.x * reach + Self.wind * age * age * 0.5,
            y: launch.centre.y + spark.heading.y * reach + shell.fall(age, scale: scale)
        )
    }

    private func tail(_ index: Int, _ progress: Double) -> Double {
        let longest = shell.trail * (0.7 + 0.45 * Motion.hash(seed, index + 60))
        let early = age * (launch.kind == .yashi ? 0.66 : 0.5)
        let shrink = launch.kind == .yanagi ? 1 : Motion.lerp(1, 0.55, Motion.smooth(0.3, 0.9, progress))
        return min(longest, early) * shrink * youth(launch.kind)
    }

    private func youth(_ kind: ShellKind) -> Double {
        switch kind {
        case .yashi, .yanagi: 1
        case .botan, .kitsune: Motion.smooth(0.3, 0.6, age)
        case .kiku, .senrin: Motion.smooth(0.1, 0.9, age)
        }
    }

    private func drawSpark(_ spark: Spark, _ index: Int, _ ink: Ink, into strokes: inout Strokes) {
        let progress = age / (spark.life * shell.life)
        guard progress <= 1 else { return }
        let isFlickering = progress > 0.55 && Motion.hash(seed + index, Int(age * 11)) < 0.36
        let depth = 0.74 + 0.26 * (spark.depth * 0.5 + 0.5)
        let alpha = (1 - Motion.smooth(0.52, 1, progress)) * (isFlickering ? 0.35 : 1) * depth
        let length = tail(index, progress)
        let steps = shell.steps
        let points = (0...steps).map { position(spark, max(0, age - length * Double($0) / Double(steps))) }
        let width = 2.4 * scale * spark.width * Motion.lerp(1, 0.45, Motion.smooth(0.35, 1, progress))
        strokes.streak(points, width: width, ink: ink, alpha: alpha)
    }

    private func drawArm(_ spark: Spark, _ index: Int, _ palette: [Ink], into strokes: inout Strokes) {
        drawSpark(spark, index, palette[0], into: &strokes)
        let life = spark.life * shell.life
        for crackle in 0..<4 {
            let born = 0.45 + Double(crackle) * 0.09
            let spent = (age / life - born) / 0.3
            guard spent > 0, spent < 1 else { continue }
            var spot = position(spark, born * life)
            spot.x += (Motion.hash(seed + index, crackle) - 0.5) * 16 * Motion.easeOut(spent)
            spot.y += (Motion.hash(seed + index, crackle + 9) - 0.5) * 12 * Motion.easeOut(spent) + 9 * spent * spent
            strokes.dot(spot, radius: 1.3 * (1 - spent), ink: palette[1], alpha: 1 - spent)
        }
    }

    private func drawFlower(_ spark: Spark, _ index: Int, _ ink: Ink, into strokes: inout Strokes) {
        let open = age - spark.delay
        if open < 0 {
            let points = [position(spark, age), position(spark, max(0, age - min(0.09, age * 0.4) * youth(.senrin)))]
            let alpha = 0.5 * (1 - Motion.smooth(spark.delay * 0.4, spark.delay, age) * 0.6)
            strokes.streak(points, width: 1.1, ink: .gold, alpha: alpha)
        } else if open < 0.95 {
            var centre = position(spark, spark.delay)
            centre.y += open * 5
            let radius = launch.radius * (0.2 + 0.1 * Motion.hash(seed, index))
            Miniature(centre: centre, radius: radius, seed: seed + index * 17, ink: ink)
                .draw(into: &strokes, progress: open / 0.95)
        }
    }

    private func drawEmbers(into strokes: inout Strokes) {
        guard age > 0.7 else { return }
        for index in 0..<44 {
            let born = 0.6 + 2 * Motion.hash(seed, index + 700)
            let spent = (age - born) / 0.9
            guard spent >= 0, spent <= 1 else { continue }
            let pick = Int(Motion.hash(seed, index + 750) * Double(shell.sparks.count))
            var spot = position(shell.sparks[pick], born - 0.25)
            spot.x += 5 * (Motion.hash(seed, index + 800) - 0.5) * spent
            spot.y += 12 * spent * spent
            strokes.dot(spot, radius: 0.95 * (1 - spent * 0.6), ink: .gold, alpha: (1 - spent) * 0.8)
        }
    }
}

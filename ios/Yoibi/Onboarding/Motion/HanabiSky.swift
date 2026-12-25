import SwiftUI

struct HanabiSky {
    let launches: [Launch]
    let time: Double

    private var live: [Launch] {
        launches.filter { time >= $0.start && time < $0.ends }
    }

    func draw(in context: GraphicsContext) {
        let live = live
        let light = SkyLight.combined(live.map { $0.light(at: time) })
        for launch in live {
            drawSmoke(launch, light, in: context)
        }
        for launch in live {
            drawFlash(launch, in: context)
        }
        var strokes = Strokes()
        for launch in live {
            if !launch.isHanded {
                Rocket(launch: launch).draw(into: &strokes, at: time - launch.start)
            }
            Bloom(launch: launch, age: time - launch.opens).draw(into: &strokes)
        }
        strokes.draw(in: context)
    }

    static func drawRise(of launch: Launch, at time: Double, in context: GraphicsContext) {
        var strokes = Strokes()
        Rocket(launch: launch).draw(into: &strokes, at: time - launch.start)
        strokes.draw(in: context)
    }

    private func drawSmoke(_ launch: Launch, _ light: SkyLight, in context: GraphicsContext) {
        let age = time - launch.opens
        guard age >= 0.25 else { return }
        let progress = (age - 0.25) / (launch.ends - launch.opens - 0.25)
        let size = Motion.clamp(launch.radius / 60, 0.3, 1)
        let alpha = Motion.smooth(0, 0.18, progress) * (1 - progress) * (0.045 + 0.09 * light.strength) * size
        let ink = Ink.dusk.mixed(with: light.colour, 0.5 * light.strength)
        for index in 0..<3 {
            let centre = CGPoint(
                x: launch.centre.x + (Motion.hash(launch.seed, index + 30) - 0.5) * launch.radius + 10.2 * age,
                y: launch.centre.y + (Motion.hash(launch.seed, index + 33) - 0.5) * launch.radius * 0.7 + 2.5 * age
            )
            let radius = launch.radius * (0.5 + 0.4 * Motion.easeOut(progress))
            Glow(centre: centre, radius: radius, ink: ink, alpha: alpha * 1.6).draw(in: context)
        }
    }

    private func drawFlash(_ launch: Launch, in context: GraphicsContext) {
        let strength = launch.light(at: time).strength
        Glow(centre: launch.centre, radius: launch.radius * 2.3, ink: launch.colours.outer, alpha: 0.3 * strength)
            .draw(in: context)
        let age = time - launch.opens
        guard age >= 0, age < 0.3 else { return }
        let alpha = 0.75 * (1 - age / 0.3) * Motion.smooth(0, 0.05, age + 0.02)
        Glow(centre: launch.centre, radius: launch.radius * (0.25 + age), ink: .cream, alpha: alpha).draw(in: context)
    }
}

struct Glow {
    let centre: CGPoint
    let radius: Double
    let ink: Ink
    let alpha: Double

    func draw(in context: GraphicsContext) {
        guard alpha >= 0.004 else { return }
        let gradient = Gradient(stops: [
            .init(color: ink.color(alpha), location: 0),
            .init(color: ink.color(alpha * 0.55), location: 0.35),
            .init(color: ink.color(alpha * 0.14), location: 0.7),
            .init(color: ink.color(0), location: 1),
        ])
        let box = CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2)
        context.fill(
            Path(ellipseIn: box),
            with: .radialGradient(gradient, center: centre, startRadius: 0, endRadius: radius)
        )
    }
}

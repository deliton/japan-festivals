import Foundation

struct Spark: Sendable {
    var heading: CGPoint
    var depth: Double
    var life: Double
    var delay = 0.0
    var width = 1.0
    var group = 0
}

struct Shell: Sendable {
    struct Fade: Sendable {
        let start: Ink
        let end: Ink
    }

    var sparks: [Spark]
    let drag: Double
    let gravity: Double
    let trail: Double
    let life: Double
    let fades: [Fade]

    var steps: Int { trail > 0.5 ? 9 : trail > 0.2 ? 5 : 2 }

    func reach(_ age: Double) -> Double {
        1 - exp(-drag * age)
    }

    func fall(_ age: Double, scale: Double) -> Double {
        (gravity * scale / drag) * (age - reach(age) / drag)
    }

    func palette(at age: Double) -> [Ink] {
        let progress = age / life
        return fades.map { fade in
            progress < 0.09
                ? Ink.cream.mixed(with: fade.start, Motion.smooth(0.02, 0.09, progress))
                : fade.start.mixed(with: fade.end, Motion.smooth(0.42, 0.95, progress))
        }
    }
}

struct ShellFactory {
    let radius: Double
    let seed: Int
    let colours: ShellColours

    func make(_ kind: ShellKind) -> Shell {
        switch kind {
        case .kiku: kiku
        case .botan: botan
        case .yanagi: yanagi
        case .yashi: yashi
        case .senrin: senrin
        case .kitsune: kitsune
        }
    }

    private func count(_ full: Int) -> Int {
        max(12, Int((Double(full) * Motion.clamp(radius / 60, 0.3, 1)).rounded()))
    }

    private func sphere(_ count: Int, seed: Int, jitter: Double) -> [Spark] {
        let golden = Double.pi * (3 - sqrt(5))
        let spin = Motion.hash(seed, 1) * Motion.turn
        let tilt = (Motion.hash(seed, 2) - 0.5) * 1.4
        return (0..<count).map { index in
            let height = 1 - (2 * (Double(index) + 0.5)) / Double(count)
            let ring = sqrt(1 - height * height)
            let angle = golden * Double(index) + spin + (Motion.hash(seed, index * 7 + 11) - 0.5) * 0.34
            let speed = 1 - jitter * Motion.hash(seed, index * 7 + 12)
            let depth = sin(angle) * ring
            return Spark(
                heading: CGPoint(
                    x: (cos(angle) * ring * cos(tilt) - height * sin(tilt)) * speed,
                    y: (cos(angle) * ring * sin(tilt) + height * cos(tilt)) * speed
                ),
                depth: depth,
                life: 1 - 0.34 * Motion.hash(seed, index * 7 + 13),
                width: 1 + 0.22 * depth
            )
        }
    }

    private func heart(_ count: Int, jitter: Double, size: Double, life: Double) -> [Spark] {
        sphere(count, seed: seed + 5, jitter: jitter).map { spark in
            var spark = spark
            spark.heading.x *= size
            spark.heading.y *= size
            spark.width *= 0.8
            spark.life *= life
            spark.group = 1
            return spark
        }
    }

    private var kiku: Shell {
        Shell(
            sparks: sphere(count(96), seed: seed, jitter: 0.36) + heart(count(26), jitter: 0.3, size: 0.44, life: 0.82),
            drag: 3.1, gravity: 26, trail: 0.42, life: 2.1,
            fades: [
                .init(start: colours.outer, end: colours.outer.mixed(with: .ember, 0.55)),
                .init(start: colours.core, end: colours.core),
            ]
        )
    }

    private var botan: Shell {
        Shell(
            sparks: sphere(count(76), seed: seed, jitter: 0.3) + heart(count(22), jitter: 0.24, size: 0.42, life: 0.86),
            drag: 3.6, gravity: 20, trail: 0.11, life: 1.8,
            fades: [
                .init(start: colours.outer, end: colours.outer.mixed(with: .cream, 0.35)),
                .init(start: colours.core, end: colours.core),
            ]
        )
    }

    private var yanagi: Shell {
        let sparks = sphere(count(58), seed: seed, jitter: 0.34).enumerated().map { index, spark in
            var spark = spark
            spark.heading.y = spark.heading.y * 0.82 - 0.16
            spark.life = 1 - 0.28 * Motion.hash(seed, index + 900)
            spark.width *= 0.82
            return spark
        }
        return Shell(
            sparks: sparks, drag: 1.75, gravity: 50, trail: 0.95, life: 3.5,
            fades: [.init(start: colours.outer, end: colours.outer.mixed(with: .ember, 0.62))]
        )
    }

    private var yashi: Shell {
        let sparks = (0..<19).map { index in
            let spread = 1.9 * (Motion.hash(seed, index + 40) - 0.5)
            let angle = (Double(index) + spread) * (Motion.turn / 19) + Motion.hash(seed, 3) * Motion.turn
            let speed = 0.4 + 0.66 * Motion.hash(seed, index + 60)
            return Spark(
                heading: CGPoint(x: cos(angle) * speed, y: sin(angle) * speed * 0.86 - 0.3),
                depth: Motion.hash(seed, index + 80) - 0.3,
                life: 1 - 0.25 * Motion.hash(seed, index + 90), width: 0.62 + 0.5 * Motion.hash(seed, index + 95)
            )
        }
        return Shell(
            sparks: sparks, drag: 1.9, gravity: 74, trail: 1.25, life: 2.6,
            fades: [
                .init(start: colours.outer, end: colours.outer.mixed(with: .ember, 0.4)),
                .init(start: colours.core, end: colours.core),
            ]
        )
    }

    private var senrin: Shell {
        let sparks = sphere(count(24), seed: seed, jitter: 0.5).enumerated().map { index, spark in
            var spark = spark
            spark.delay = 0.5 + 0.62 * Motion.hash(seed, index + 300)
            spark.width = 0.7
            spark.group = index % 3
            return spark
        }
        return Shell(
            sparks: sparks, drag: 2.9, gravity: 16, trail: 0.2, life: 2.2,
            fades: [
                .init(start: colours.outer, end: colours.outer),
                .init(start: colours.core, end: colours.core),
                .init(start: .cream, end: .sky),
            ]
        )
    }

    private var kitsune: Shell {
        let sparks = FoxShell.points.enumerated().map { index, point in
            Spark(
                heading: CGPoint(
                    x: point.place.x * (0.985 + 0.03 * Motion.hash(seed, index)),
                    y: point.place.y * (0.985 + 0.03 * Motion.hash(seed, index + 200))
                ),
                depth: 0.1,
                life: 1 - 0.24 * Motion.hash(seed, index + 400),
                width: point.group == 3 ? 1.15 : 1,
                group: point.group
            )
        }
        return Shell(
            sparks: sparks, drag: 3.4, gravity: 8, trail: 0.12, life: 3.5,
            fades: [
                .init(start: .cream, end: .sky),
                .init(start: colours.outer, end: colours.outer.mixed(with: .ember, 0.4)),
                .init(start: colours.core, end: colours.core),
                .init(start: .cream, end: .cream),
            ]
        )
    }
}

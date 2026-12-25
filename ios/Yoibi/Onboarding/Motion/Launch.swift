import CoreGraphics
import Foundation

enum ShellKind: Sendable {
    case kiku, botan, yanagi, yashi, senrin, kitsune
}

struct ShellColours: Sendable {
    let outer: Ink
    let core: Ink

    static let coral = Self(outer: .coral, core: .gold)
    static let sky = Self(outer: .sky, core: .cream)
    static let gold = Self(outer: .gold, core: .coral)
    static let pink = Self(outer: .pink, core: .cream)
    static let willow = Self(outer: .gold, core: .gold)
}

struct Recipe: Sendable {
    let kind: ShellKind
    let colours: ShellColours
    let seed: Int

    init(_ kind: ShellKind, _ colours: ShellColours, seed: Int) {
        self.kind = kind
        self.colours = colours
        self.seed = seed
    }
}

struct Launch: Sendable {
    static let pause = 0.08

    var start: Double
    let kind: ShellKind
    let centre: CGPoint
    let radius: Double
    var origin: CGPoint
    var rise: Double
    let seed: Int
    let colours: ShellColours
    var hasCompanions = false
    var isHanded = false
    let shell: Shell

    init(_ recipe: Recipe, opens: Double, at spot: Spot, floor: Double) {
        kind = recipe.kind
        seed = recipe.seed
        colours = recipe.colours
        centre = spot.centre
        radius = spot.radius
        rise = 0.75 + 0.5 * min(1, (floor - spot.centre.y) / 170)
        start = opens - rise - Self.pause
        origin = CGPoint(x: spot.centre.x + (Motion.hash(seed, 4) - 0.5) * 14, y: floor)
        hasCompanions = kind == .yanagi
        shell = ShellFactory(radius: spot.radius, seed: seed, colours: colours).make(kind)
    }

    var opens: Double { start + rise + Self.pause }
    var ends: Double { opens + shell.life + 2.6 }

    func light(at time: Double) -> SkyLight {
        let age = time - opens
        var strength = 0.0
        if age >= 0, age < shell.life {
            let flash = Motion.smooth(0, 0.1, age) * exp(-age * 2.6)
            let fade = 1 - Motion.smooth(shell.life * 0.45, shell.life, age)
            let linger = 0.34 * Motion.smooth(0.05, 0.4, age) * fade
            strength = (flash * 0.8 + linger) * Motion.clamp(radius / 60, 0.2, 1.1)
        }
        return SkyLight(centre: centre, colour: colours.outer, strength: strength)
    }
}

struct Spot: Sendable {
    let centre: CGPoint
    let radius: Double

    init(_ across: Double, _ down: Double, _ radius: Double) {
        centre = CGPoint(x: across, y: down)
        self.radius = radius
    }
}

struct SkyLight: Sendable {
    static let none = Self(centre: .zero, colour: .cream, strength: 0)

    var centre: CGPoint
    var colour: Ink
    var strength: Double

    static func combined(_ lights: [Self]) -> Self {
        let total = lights.reduce(0) { $0 + $1.strength }
        guard total > 0.001 else { return .none }
        var result = Self(centre: .zero, colour: Ink(red: 0, green: 0, blue: 0), strength: min(1, total))
        for light in lights {
            let share = light.strength / total
            result.centre.x += light.centre.x * share
            result.centre.y += light.centre.y * share
            result.colour.red += light.colour.red * share
            result.colour.green += light.colour.green * share
            result.colour.blue += light.colour.blue * share
        }
        return result
    }
}

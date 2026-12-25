import SwiftUI

struct HeroPainter {
    static let leap = 1.02
    private static let lift = 0.13
    private static let horizon = 0.44

    let art: OnboardingArt
    let festival: Show
    let town: Show
    let state: TownState
    let crossed: Double
    let comets: [OnboardingModel.Comet]
    let time: Double

    private var age: Double { time - crossed }

    @MainActor
    init(_ model: OnboardingModel, time: Double) {
        art = .shared
        festival = model.festival
        town = model.town
        state = model.townState
        crossed = model.crossed
        comets = model.comets
        self.time = time
    }

    func drawHero(in context: GraphicsContext, crop: Double) {
        if age < Self.horizon {
            let camera = pow(Motion.clamp(age / Self.horizon), 2)
            let hasLeft = age >= Self.lift
            var layer = context
            layer.translateBy(x: 0, y: -crop)
            let launches = festival.launches(around: time).filter { $0.start < crossed - 0.2 }
            FestivalPainter(art: art).draw(
                FestivalFrame(time: time, launches: launches, camera: camera, hasFox: !hasLeft), in: layer
            )
        } else {
            let camera = pow(1 - Motion.clamp((age - Self.horizon) / 0.72), 3)
            let frame = TownFrame(
                state: state, time: time, launches: town.launches(around: time), camera: camera,
                hasFox: age >= Self.leap
            )
            TownPainter(art: art, frame: frame).draw(in: context)
        }
    }

    static func drawStill(hasCrossed: Bool, crop: Double, in context: GraphicsContext) {
        if hasCrossed {
            var state = TownState()
            state.arrival = 0
            let frame = TownFrame(state: state, time: TownState.stillTime, launches: TownState.still, isStill: true)
            TownPainter(art: .shared, frame: frame).draw(in: context)
        } else {
            var layer = context
            layer.translateBy(x: 0, y: -crop)
            FestivalPainter(art: .shared).draw(
                FestivalFrame(time: FestivalStage.stillTime, launches: FestivalStage.still, isStill: true), in: layer
            )
        }
    }

    var isOverlayBusy: Bool {
        (age >= 0 && age < 2.2) || comets.contains { time - $0.start < TownState.spark * 1.4 }
    }

    func drawOverlay(in context: GraphicsContext) {
        if age >= 0, age < 2.2, let rocket = town.opening.first {
            HanabiSky.drawRise(of: rocket, at: time, in: context)
        }
        if age >= Self.lift, age < Self.leap {
            let cue = FoxCue(jumps: [crossed - 0.02, crossed + 0.28], excitement: 1)
            var poses = FoxRig(time: time, cue: cue).poses
            poses["fox"] = Pose()
            poses["foxShadow"] = Pose(alpha: 0)
            poses["foxMarks"] = Pose(alpha: 0)
            let flight = (age - Self.lift) / (Self.leap - Self.lift)
            FoxPainter(art: art).draw(poses, light: .none, root: somersault(flight), in: context)
        }
        for comet in comets {
            draw(comet, in: context)
        }
    }

    private func somersault(_ progress: Double) -> CGAffineTransform {
        let scale = Motion.lerp(art.foxInFestival.a, art.foxInTown.a, Motion.smooth(0.1, 0.95, progress))
        let ground = Motion.lerp(418.7, 177.1, pow(progress, 0.62))
        let down = ground - 104 * sin(.pi * pow(progress, 0.8)) - 260 * scale
        return CGAffineTransform(translationX: Motion.lerp(69.6, 112.9, progress), y: down)
            .rotated(by: Motion.turn * Motion.smooth(0.12, 0.86, progress))
            .scaledBy(x: scale, y: scale)
            .translatedBy(x: -512, y: -700)
    }

    private func draw(_ comet: OnboardingModel.Comet, in context: GraphicsContext) {
        let progress = (time - comet.start) / TownState.spark
        guard progress >= 0, progress < 1.4 else { return }
        let pin = TownState.pins[comet.place]
        let points = (0...14).compactMap { step -> CGPoint? in
            let part = progress - Double(step) * 0.032
            guard part >= 0, part <= 1 else { return nil }
            var point = Motion.lerp(comet.origin, CGPoint(x: pin.x, y: pin.y + 4), Motion.easeOut(part, power: 1.8))
            point.x += 26 * sin(.pi * part) * (comet.place == 0 ? 1 : -1)
            return point
        }
        guard let head = points.first else { return }
        var strokes = Strokes()
        strokes.streak(points, width: 5.2, ink: .gold, alpha: 1)
        strokes.dot(head, radius: 2.6, ink: .cream, alpha: progress <= 1 ? 1 : 0)
        strokes.draw(in: context)
    }
}

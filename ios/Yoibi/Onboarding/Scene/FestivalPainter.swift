import SwiftUI

struct FestivalFrame {
    var time: Double
    var launches: [Launch]
    var isStill = false
    var camera = 0.0
    var hasFox = true
}

struct FestivalPainter {
    let art: OnboardingArt

    func draw(_ frame: FestivalFrame, in context: GraphicsContext) {
        let time = frame.time
        let live = frame.launches.filter { time - $0.opens > -0.01 && time - $0.opens < 4 }
        let mood = SkyMood(launches: live, time: time, isStill: frame.isStill)
        let rig = FestivalRig(
            time: time, isStill: frame.isStill, camera: frame.camera, garland: art.garland, eaves: art.eaves,
            light: SkyLight.combined(live.map { $0.light(at: time) }), mood: mood
        )
        let look = rig.look
        StarField(stars: art.festivalStars, seed: 1).draw(
            in: context, size: FestivalStage.size, time: frame.isStill ? nil : time,
            alpha: (1 - frame.camera) * (1 - 0.35 * look.light.strength), drop: 120 * frame.camera + 4 * rig.intro
        )
        var sky = context
        sky.translateBy(x: 0, y: 300 * frame.camera)
        HanabiSky(launches: frame.launches, time: time).draw(in: sky)
        let river = RiverPainter(time: time, isStill: frame.isStill, lit: rig.lit, launches: live)
        drawScene(look, rig, river, in: context)
        guard frame.hasFox else { return }
        let cue = FoxCue(
            jumps: SkyMood.jumps(for: frame.launches, over: 44), excitement: mood.wonder, look: mood.look
        )
        let poses = frame.isStill ? ["foxMarks": Pose(alpha: 0)] : FoxRig(time: time, cue: cue).poses
        FoxPainter(art: art).draw(poses, light: look.light, root: art.foxInFestival, in: context)
    }

    private func drawScene(
        _ look: SceneLook, _ rig: FestivalRig, _ river: RiverPainter, in context: GraphicsContext
    ) {
        let painter = ScenePainter(scene: art.festival, look: look)
        painter.draw(0..<art.marks.water, in: context)
        var surface = context
        surface.translateBy(x: 0, y: rig.waterShift)
        river.draw(in: surface)
        painter.draw(art.marks.water..<art.marks.string, in: context)
        let curve = rig.string
        var string = Path()
        string.move(to: curve[0])
        string.addQuadCurve(to: curve[2], control: curve[1])
        context.stroke(string, with: .color(Ink.cream.color(0.75)), lineWidth: 1.3)
        painter.draw(art.marks.string..<art.firstFox, in: context)
    }
}

struct FoxPainter {
    let art: OnboardingArt

    func draw(_ poses: Poses, light: SkyLight, root: CGAffineTransform, in context: GraphicsContext) {
        ScenePainter(scene: art.festival, look: SceneLook(poses: poses, light: light), root: root)
            .draw(art.firstFox..<art.festival.shapes.count, in: context)
    }
}

struct StarField {
    let stars: [[Double]]
    let seed: Int

    func draw(in context: GraphicsContext, size: CGSize, time: Double?, alpha: Double, drop: Double) {
        context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Ink.night.color()))
        for (index, star) in stars.enumerated() {
            let pace = 1.1 + Motion.hash(index, seed) * 1.6
            let twinkle = 0.7 + (time.map { sin($0 * pace + Double(index) * 2.4) * 0.28 } ?? 0)
            let box = CGRect(x: star[0] - star[2], y: star[1] - star[2] + drop, width: star[2] * 2, height: star[2] * 2)
            context.fill(Path(ellipseIn: box), with: .color(Ink.cream.color(twinkle * alpha)))
        }
    }
}

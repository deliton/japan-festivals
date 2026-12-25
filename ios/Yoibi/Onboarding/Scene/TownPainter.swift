import SwiftUI

struct TownFrame {
    var state: TownState
    var time: Double
    var launches: [Launch]
    var isStill = false
    var camera = 0.0
    var hasFox = true
}

struct TownPainter {
    let art: OnboardingArt
    let frame: TownFrame

    private var time: Double { frame.time }

    func draw(in context: GraphicsContext) {
        let live = frame.launches.filter { time - $0.opens > -0.01 && time - $0.opens < 4 }
        var light = SkyLight.combined(live.map { $0.light(at: time) })
        light.strength = min(1, light.strength * 1.5)
        let rig = TownRig(
            state: frame.state, time: time, isStill: frame.isStill, camera: frame.camera, light: light
        )
        StarField(stars: art.townStars, seed: 4).draw(
            in: context, size: TownState.size, time: frame.isStill ? nil : time, alpha: 1 - frame.camera,
            drop: 40 * frame.camera
        )
        HanabiSky(launches: frame.launches, time: time).draw(in: context)
        if let locating = frame.state.locating, !frame.isStill {
            drawRings(time - locating, in: context)
        }
        ScenePainter(scene: art.town, look: rig.look).draw(0..<art.town.shapes.count, in: context) { layer in
            drawRoute(rig, in: layer)
        }
        if !frame.isStill {
            drawArrivals(rig, in: context)
            FallingSparks(age: time - frame.state.arrival).draw(in: context)
        }
        if frame.hasFox {
            drawFox(rig, in: context)
        }
    }

    private func drawFox(_ rig: TownRig, in context: GraphicsContext) {
        let walk = FoxWalk(frame.isStill ? [] : frame.state.walks, at: time)
        let joy = (0..<3).map { rig.age($0) }.reduce(walk.lift) { best, age in
            age < 0 ? best : max(best, 1 - Motion.smooth(1, 2, age))
        }
        let search = frame.state.locating.map { start in
            sin((time - start) * 1.9) * 11 * Motion.smooth(0, 0.5, time - start)
        }
        let cue = FoxCue(
            jumps: walk.jumps, excitement: joy, look: search ?? 0, tilt: 13 * rig.gloom, droop: rig.gloom, height: 106
        )
        var poses = frame.isStill ? ["foxMarks": Pose(alpha: 0)] : FoxRig(time: time, cue: cue).poses
        poses["foxShadow"] = Pose(alpha: 0)
        let root = art.foxInTown.concatenating(CGAffineTransform(translationX: walk.place, y: rig.drop(1)))
        FoxPainter(art: art).draw(poses, light: rig.light, root: root, in: context)
    }

    private func drawRoute(_ rig: TownRig, in context: GraphicsContext) {
        var layer = context
        layer.translateBy(x: 0, y: rig.drop(0.7))
        let distances = [0.0, 126, 260]
        art.route.draw(
            in: layer,
            drawn: frame.isStill ? .infinity : (time - frame.state.arrival - 0.45) * 520,
            pulse: frame.isStill ? nil : (time * 62).truncatingRemainder(dividingBy: 520) - 60,
            arrivals: distances.indices.map { (distances[$0], rig.age($0)) }
        )
    }

    private func drawRings(_ age: Double, in context: GraphicsContext) {
        for index in 0..<3 {
            let progress = (age / 2.1 + Double(index) / 3).truncatingRemainder(dividingBy: 1)
            let radius = 12 + 52 * Motion.easeOut(progress, power: 1.6)
            let alpha = 0.5 * pow(1 - progress, 1.6) * Motion.smooth(0, 0.12, progress) * Motion.smooth(0, 0.4, age)
            let box = CGRect(x: 62 - radius, y: 82 - radius * 0.42, width: radius * 2, height: radius * 0.84)
            context.stroke(Path(ellipseIn: box), with: .color(Ink.cream.color(alpha)), lineWidth: 1.4)
        }
    }

    private func drawArrivals(_ rig: TownRig, in context: GraphicsContext) {
        let centres = [CGPoint(x: 62, y: 130), CGPoint(x: 185, y: 108), CGPoint(x: 277, y: 146)]
        for (index, centre) in centres.enumerated() {
            let age = rig.age(index)
            guard age > 0, age < 2.4 else { continue }
            let alpha = 0.4 * Motion.smooth(0, 0.2, age) * (1 - Motion.smooth(0.7, 2.4, age))
            Glow(centre: centre, radius: 58, ink: .gold, alpha: alpha).draw(in: context)
        }
    }
}

struct FallingSparks {
    let age: Double

    func draw(in context: GraphicsContext) {
        for (index, pin) in TownState.pins.enumerated() {
            let progress = (age - 0.06 - Double(index) * 0.13) / 0.56
            guard progress > 0, progress < 1.25 else { continue }
            drawTrail(to: pin, index, progress, in: context)
            if progress > 1 {
                drawRipple(at: pin, (progress - 1) / 0.25, in: context)
            }
        }
    }

    private func drawTrail(to pin: CGPoint, _ index: Int, _ progress: Double, in context: GraphicsContext) {
        for step in stride(from: 26, through: 0, by: -1) {
            let part = progress - Double(step) * 0.012
            guard part >= 0, part <= 1 else { continue }
            let fall = part * part * (2.2 - 1.2 * part)
            let arch = 16 * sin(.pi * part) * (1 - 0.35 * Double(index))
            let across = Motion.lerp(TownState.sky.x, pin.x, 1 - pow(1 - part, 1.35))
            let down = Motion.lerp(TownState.sky.y, pin.y + 14, fall) - arch
            let radius = 2.4 * (1 - Double(step) / 30)
            let ink = step < 5 ? Ink.cream : index == 1 ? .sky : .gold
            let box = CGRect(x: across - radius, y: down - radius, width: radius * 2, height: radius * 2)
            context.fill(
                Path(ellipseIn: box),
                with: .color(ink.color(pow(1 - Double(step) / 27, 1.4)))
            )
        }
    }

    private func drawRipple(at pin: CGPoint, _ progress: Double, in context: GraphicsContext) {
        let spread = Motion.easeOut(progress)
        let (width, height) = (4 + 14 * spread, 2 + 5 * spread)
        let box = CGRect(x: pin.x - width, y: pin.y + 16 - height, width: width * 2, height: height * 2)
        context.stroke(Path(ellipseIn: box), with: .color(Ink.cream.color(0.7 * (1 - progress))), lineWidth: 1.5)
    }
}

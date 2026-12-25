import Foundation

struct FoxCue {
    var jumps: [Double] = []
    var excitement = 0.0
    var look = 0.0
    var tilt = 0.0
    var droop = 0.0
    var height = 118.0
}

struct Hop {
    static let length = 1.05

    var lift = 0.0
    var squash = 0.0
    var air = 0.0

    init(age: Double) {
        guard age >= 0, age <= Self.length else { return }
        if age < 0.15 {
            squash = Motion.smooth(0, 0.15, age)
        } else if age < 0.55 {
            let flight = (age - 0.15) / 0.4
            lift = 4 * flight * (1 - flight)
            squash = age < 0.2 ? 1 - (age - 0.15) / 0.05 * 1.7 : -0.7 * (1 - flight)
            air = sin(flight * .pi)
        } else {
            let landed = age - 0.55
            squash = 0.95 * exp(-7 * landed) * cos(landed * 17)
        }
    }
}

struct FoxRig {
    private let time: Double
    private let cue: FoxCue
    private var hop = Hop(age: -1)
    private var echo = 0.0

    init(time: Double, cue: FoxCue) {
        self.time = time
        self.cue = cue
        for jump in cue.jumps {
            let one = Hop(age: time - jump)
            hop.lift += one.lift
            hop.squash += one.squash
            hop.air += one.air
            let late = time - jump - 0.18
            if late > 0, late < 2.4 {
                echo += sin(late * 13) * exp(-2.6 * late)
            }
        }
    }

    var poses: Poses {
        body.merging(limbs) { $1 }.merging(head) { $1 }
    }

    private var mood: Double { Motion.clamp(cue.excitement) }
    private var breath: Double { sin(time * 2.3) }

    private func swing(_ speed: Double, _ phase: Double = 0) -> Double {
        sin(time * speed + phase)
    }

    private var body: Poses {
        let lift = Motion.clamp(hop.lift)
        let flash = 0.86 + 0.16 * hop.air
        return [
            "foxShadow": Pose(wide: 1 - 0.34 * lift, alpha: 1 - 0.5 * lift),
            "fox": Pose(down: -cue.height * hop.lift, wide: 1 + 0.11 * hop.squash, tall: 1 - 0.15 * hop.squash),
            "foxBody": Pose(turn: -1.6 * mood + 1.2 * swing(1.15), tall: 1 + 0.008 * breath),
            "foxTail": Pose(
                turn: 5.5 * swing(2.1) * (0.6 + mood) + 15 * echo - 10 * hop.air, lean: 3 * swing(2.1, -0.9)
            ),
            "foxSash": Pose(turn: 4 * swing(2.6, 0.7) - 20 * echo, lean: 3 * swing(3.1)),
            "foxMarks": Pose(wide: flash, tall: flash, alpha: Motion.clamp(hop.air * 1.6)),
        ]
    }

    private var limbs: Poses {
        let bout = 0.35 + 0.65 * Motion.smooth(-0.1, 0.6, swing(0.74, 0.6))
        let wave = Motion.smooth(0.1, 0.75, swing(0.53, -0.8))
        return [
            "foxLegL": Pose(turn: 24 * hop.air - 2 * breath),
            "foxLegR": Pose(turn: -17 * hop.air),
            "foxArmL": Pose(turn: -9 * mood - 7 * hop.air + 2.5 * swing(1.3)),
            "foxArmR": Pose(turn: -15 * hop.air - 8 * wave + 2.2 * swing(1.6, 1)),
            "foxFan": Pose(turn: (8 * bout + 7 * mood) * swing(7.4) + 4),
            "foxHandR": Pose(turn: 17 * wave * swing(9.2) + 12 * echo),
        ]
    }

    private var head: Poses {
        let droop = cue.droop
        let turn = cue.look + cue.tilt + 1.8 * swing(1.15, -0.6) + 4.5 * echo
        return [
            "foxHead": Pose(down: 5 * breath + 12 * hop.squash, turn: turn),
            "foxEarL": Pose(turn: -droop * 26 + 8 * echo + twitch - 6 * hop.air),
            "foxEarR": Pose(turn: droop * 26 - 8 * echo + 6 * hop.air),
            "foxKnot": Pose(turn: 7 * swing(4.1) - 24 * echo, wide: 1 + 0.07 * swing(5.3)),
            "foxEye": Pose(tall: 0.08 + 0.92 * blink),
            "foxMouth": Pose(wide: 1 - 0.2 * droop, tall: 1 + 0.16 * mood + 0.12 * hop.air - 0.3 * droop),
        ]
    }

    private var blink: Double {
        let beat = (time / 2.7).rounded(.down)
        let moment = beat * 2.7 + 0.4 + 1.9 * Motion.hash(Int(beat), 91)
        return 1 - max(0, 1 - abs(time - moment) / 0.085)
    }

    private var twitch: Double {
        let beat = (time / 3.9).rounded(.down)
        let age = time - (beat * 3.9 + 2.4 * Motion.hash(Int(beat), 57))
        return age > 0 && age < 0.5 ? sin(age * 30) * exp(-8 * age) * 11 : 0
    }
}

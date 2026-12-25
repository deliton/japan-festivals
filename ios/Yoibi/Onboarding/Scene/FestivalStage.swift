import CoreGraphics

enum FestivalStage {
    static let size = CGSize(width: 390, height: 424)
    static let stage = Stage(
        spots: [
            Spot(104, 166, 60), Spot(288, 156, 52), Spot(208, 196, 34),
            Spot(66, 118, 40), Spot(330, 112, 40), Spot(196, 140, 56),
        ],
        floor: 292
    )

    static var show: Show {
        Show(
            stage: stage,
            opening: [
                Launch(Recipe(.kiku, .coral, seed: 7), opens: 1.75, at: Spot(104, 166, 70), floor: 292),
                Launch(Recipe(.botan, .sky, seed: 19), opens: 2.7, at: Spot(288, 156, 58), floor: 280),
                Launch(Recipe(.senrin, .gold, seed: 23), opens: 3.35, at: Spot(208, 196, 34), floor: 262),
                Launch(Recipe(.yanagi, .willow, seed: 31), opens: 6.1, at: Spot(296, 138, 68), floor: 280),
                Launch(Recipe(.kiku, .pink, seed: 37), opens: 7.3, at: Spot(76, 150, 46), floor: 292),
                Launch(Recipe(.kitsune, .coral, seed: 43), opens: 10.4, at: Spot(200, 166, 56), floor: 262),
            ],
            loopStart: 13
        )
    }

    static let stillTime = 20.0
    static let still = [
        Launch(Recipe(.kiku, .coral, seed: 7), opens: stillTime - 0.72, at: Spot(104, 166, 64), floor: 292),
        Launch(Recipe(.botan, .sky, seed: 19), opens: stillTime - 0.42, at: Spot(288, 156, 54), floor: 280),
        Launch(Recipe(.kiku, .gold, seed: 23), opens: stillTime - 0.6, at: Spot(208, 204, 30), floor: 262),
    ]
}

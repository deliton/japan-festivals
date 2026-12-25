import CoreGraphics

enum FestivalStage {
    static let size = CGSize(width: 390, height: 424)
    static let stage = Stage(
        spots: [
            Spot(104, 156, 60), Spot(288, 148, 52), Spot(208, 172, 36),
            Spot(66, 118, 40), Spot(330, 112, 40), Spot(196, 140, 56),
        ],
        floor: 300
    )

    static var show: Show {
        Show(
            stage: stage,
            opening: [
                launch(Recipe(.kiku, .coral, seed: 7), 1.75, Spot(112, 156, 68)),
                launch(Recipe(.botan, .sky, seed: 19), 2.7, Spot(288, 148, 56)),
                launch(Recipe(.senrin, .gold, seed: 23), 3.35, Spot(206, 178, 34)),
                launch(Recipe(.yanagi, .willow, seed: 31), 6.1, Spot(290, 130, 66)),
                launch(Recipe(.kiku, .pink, seed: 37), 7.3, Spot(86, 146, 46)),
                launch(Recipe(.kitsune, .coral, seed: 43), 10.4, Spot(334, 152, 44)),
            ],
            loopStart: 13
        )
    }

    static let stillTime = 20.0
    static let still = [
        launch(Recipe(.kiku, .coral, seed: 7), stillTime - 0.72, Spot(112, 146, 62)),
        launch(Recipe(.botan, .sky, seed: 19), stillTime - 0.42, Spot(288, 140, 52)),
        launch(Recipe(.kiku, .gold, seed: 23), stillTime - 0.6, Spot(206, 182, 28)),
    ]

    private static func launch(_ recipe: Recipe, _ opens: Double, _ spot: Spot) -> Launch {
        Launch(recipe, opens: opens, at: spot, floor: stage.floor)
    }
}

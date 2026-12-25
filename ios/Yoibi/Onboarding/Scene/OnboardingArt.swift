import Foundation
import SwiftUI

struct OnboardingArt {
    static let shared = OnboardingArt(bundle: .main)

    let festival: VectorScene
    let town: VectorScene
    let garland: SceneSpec.Garland
    let marks: SceneSpec.Marks
    let eaves: Int
    let festivalStars: [[Double]]
    let townStars: [[Double]]
    let foxInFestival: CGAffineTransform
    let foxInTown: CGAffineTransform
    let firstFox: Int
    let route: TownRoute
    let symbol: [VectorScene.Shape]
    let wordmark: [Path]
    let icons: [String: [Path]]

    init(bundle: Bundle) {
        guard
            let url = bundle.url(forResource: "onboarding-scenes", withExtension: "json"),
            let data = try? Data(contentsOf: url),
            let library = try? JSONDecoder().decode(SceneLibrary.self, from: data)
        else {
            preconditionFailure("onboarding-scenes.json is missing or unreadable")
        }
        self.init(library)
    }

    init(_ library: SceneLibrary) {
        festival = VectorScene(library.festival)
        town = VectorScene(library.town)
        garland = library.festival.garland ?? SceneSpec.Garland(curve: [], lanterns: [])
        marks = library.festival.marks ?? SceneSpec.Marks(water: 0, string: 0)
        eaves = library.festival.eaves ?? 0
        festivalStars = library.festival.stars
        townStars = library.town.stars
        foxInFestival = CGAffineTransform(library.festival.foxBase)
        foxInTown = CGAffineTransform(library.town.foxBase)
        firstFox = library.festival.foxStart ?? festival.shapes.count
        route = TownRoute(paths: (library.town.paths ?? []).map(SVGPath.parse))
        symbol = library.symbol.map { VectorScene.compile($0, [:]) }
        wordmark = library.wordmark.map(SVGPath.parse)
        icons = library.icons.mapValues { $0.map(SVGPath.parse) }
    }
}

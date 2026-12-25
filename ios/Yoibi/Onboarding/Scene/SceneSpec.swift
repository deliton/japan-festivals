import Foundation

struct SceneLibrary: Decodable {
    let festival: SceneSpec
    let town: SceneSpec
    let symbol: [SceneSpec.Shape]
    let wordmark: [String]
    let icons: [String: [String]]
}

struct SceneSpec: Decodable {
    struct Bone: Decodable {
        let id: String
        let parent: String?
        let pivot: [Double]
        let base: [Double]?
    }

    struct Shape: Decodable {
        let outline: String?
        let bone: String?
        let fill: String?
        let stroke: String?
        let width: Double?
        let alpha: Double?
        let glow: String?
        let figure: String?
        let marker: String?
    }

    struct Lantern: Decodable {
        let bone: String
        let share: Double
        let across: Double
        let down: Double
    }

    struct Garland: Decodable {
        let curve: [[Double]]
        let lanterns: [Lantern]
    }

    struct Marks: Decodable {
        let water: Int
        let string: Int
    }

    let size: [Double]
    let stars: [[Double]]
    let foxBase: [Double]
    let bones: [Bone]
    let shapes: [Shape]
    let garland: Garland?
    let marks: Marks?
    let eaves: Int?
    let foxStart: Int?
    let paths: [String]?
}

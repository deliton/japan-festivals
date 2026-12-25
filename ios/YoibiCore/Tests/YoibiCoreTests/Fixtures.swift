import Foundation

@testable import YoibiCore

enum Fixture {
    static let today = Day(year: 2027, month: 10, day: 5)
    static let home = SavedPlace(slot: .home, name: "明石", latitude: 34.649, longitude: 134.993)
    static let second = SavedPlace(slot: .second, name: "三宮", latitude: 34.695, longitude: 135.195)
    static let third = SavedPlace(slot: .third, name: "京都", latitude: 34.985, longitude: 135.758)
    static let places = [home, second, third]

    static let repository: URL = {
        var folder = URL(fileURLWithPath: #filePath).resolvingSymlinksInPath()
        let schema = "scripts/data/schema.sql"
        while folder.path != "/", !FileManager.default.fileExists(atPath: folder.appendingPathComponent(schema).path) {
            folder.deleteLastPathComponent()
        }
        return folder
    }()

    static func coordinate(_ kilometres: Double, southOf place: SavedPlace) -> Coordinate {
        Coordinate(latitude: place.latitude - kilometres / 111.195, longitude: place.longitude)
    }

    static func event(
        _ id: Int, start: String? = "2027-10-09", end: String?, state: DateState = .expected,
        at coordinate: Coordinate? = nil
    ) -> EventSummary {
        event(id, start: start, state: state, at: coordinate) { $0.end = end }
    }

    static func event(
        _ id: Int, start: String? = "2027-10-09", state: DateState = .expected, at coordinate: Coordinate? = nil,
        _ edit: (inout Draft) -> Void = { _ in }
    ) -> EventSummary {
        var draft = Draft()
        edit(&draft)
        let first = start.flatMap { Day($0) }
        return EventSummary(
            id: id, eventID: draft.event ?? id, nameJa: draft.nameJa, reading: draft.reading, nameEn: draft.nameEn,
            titleJa: "秋祭り",
            titleEn: "Autumn Festival", type: draft.type, hasFireworks: draft.type == .fireworks,
            scale: draft.scale, motif: draft.motif, isPlatinum: draft.isPlatinum,
            place: place(coordinate), year: first?.year ?? draft.year, start: first,
            end: draft.end.flatMap { Day($0) } ?? first, month: first?.month ?? draft.month, state: state, photo: nil,
            officialURL: nil
        )
    }

    struct Draft {
        var event: Int?
        var end: String?
        var nameJa = "見本神社 秋祭り"
        var reading: String?
        var nameEn: String?
        var type = EventType.matsuri
        var scale = EventScale.neighbourhood
        var motif = Motif.general
        var isPlatinum = false
        var year = 2027
        var month: Int?
    }

    private static func place(_ coordinate: Coordinate?) -> EventPlace {
        EventPlace(
            nameJa: "見本神社", nameEn: "Mihon Shrine", reading: nil, kind: .shrine, addressJa: "見本町1丁目2-3",
            townJa: "見本町一丁目", townEn: "Mihoncho 1", cityJa: "明石市", cityEn: "Akashi", prefectureJa: "兵庫県",
            prefectureEn: "Hyogo",
            coordinate: coordinate, precision: coordinate == nil ? .unknown : .point
        )
    }
}

struct TemporaryFolder {
    let url: URL

    init() throws {
        url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    }

    func file(_ name: String) -> URL { url.appendingPathComponent(name) }
}

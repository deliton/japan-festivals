import Foundation

struct SearchIndex {
    private let name: String
    private let place: String
    private let coordinate: Coordinate?

    static func remove(_ id: Int, _ connection: SQLiteDatabase) throws {
        guard let row = try SearchIndex(id, connection) else { return }
        try connection.run(
            "INSERT INTO event_search (event_search, rowid, name, place, body) VALUES ('delete', ?, ?, ?, '')",
            [.init(id), .text(row.name), .text(row.place)]
        )
        try connection.run("DELETE FROM event_position WHERE id = ?", [.init(id)])
    }

    static func add(_ id: Int, _ connection: SQLiteDatabase) throws {
        guard let row = try SearchIndex(id, connection) else { return }
        try connection.run(
            "INSERT INTO event_search (rowid, name, place, body) VALUES (?, ?, ?, '')",
            [.init(id), .text(row.name), .text(row.place)]
        )
        guard let coordinate = row.coordinate else { return }
        let latitude = SQLiteValue.real(coordinate.latitude)
        let longitude = SQLiteValue.real(coordinate.longitude)
        try connection.run(
            "INSERT INTO event_position VALUES (?, ?, ?, ?, ?)", [.init(id), latitude, latitude, longitude, longitude]
        )
    }

    private init?(_ id: Int, _ connection: SQLiteDatabase) throws {
        let found = try connection.first(Self.source, [.init(id)]) { row in
            let latitude = row.optionalReal(13)
            return (
                name: SearchText.indexed((0..<6).map { row.optionalText($0) }),
                place: SearchText.indexed((6..<13).map { row.optionalText($0) }),
                coordinate: latitude.map { Coordinate(latitude: $0, longitude: row.real(14)) }
            )
        }
        guard let found else { return nil }
        name = found.name
        place = found.place
        coordinate = found.coordinate
    }

    private static let source = """
        SELECT event.name_ja, event.name_reading, event.name_en, title_ja, title_en, highlight_ja, place.name_ja,
          place.name_reading, place.name_en, town_ja, town_en, municipality.name_ja, municipality.name_en, lat, lon
        FROM event JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code
        WHERE event.id = ?
        """
}

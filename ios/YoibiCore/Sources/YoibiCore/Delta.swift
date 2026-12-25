import Foundation

public enum DeltaError: Error, Equatable {
    case damaged
    case otherSchema
    case otherVersion
    case unknownTable(String)
    case otherColumns(String)
    case mismatch
}

private enum BlobKey: String, CodingKey {
    case base64
}

public struct Delta: Decodable, Sendable {
    struct Change: Decodable, Sendable {
        let columns: [String]
        let upsert: [[Cell]]
        let delete: [Cell]
    }

    enum Cell: Decodable, Sendable {
        case value(SQLiteValue)

        var sqlite: SQLiteValue {
            switch self {
            case .value(let value): value
            }
        }

        init(from decoder: any Decoder) throws {
            if let container = try? decoder.container(keyedBy: BlobKey.self) {
                guard let data = Data(base64Encoded: try container.decode(String.self, forKey: .base64)) else {
                    throw DeltaError.damaged
                }
                self = .value(.blob(data))
                return
            }
            let single = try decoder.singleValueContainer()
            if single.decodeNil() {
                self = .value(.null)
            } else if let number = try? single.decode(Int64.self) {
                self = .value(.integer(number))
            } else if let number = try? single.decode(Double.self) {
                self = .value(.real(number))
            } else {
                self = .value(.text(try single.decode(String.self)))
            }
        }
    }

    private enum CodingKeys: String, CodingKey {
        case format
        case schema = "schema_version"
        case fromHash = "from_content_sha256"
        case toHash = "to_content_sha256"
        case updatedOn = "updated_on"
        case tables
    }

    let format: Int
    let schema: Int
    let fromHash: String
    let toHash: String
    let updatedOn: String?
    let tables: [String: Change]

    public init(packed data: Data, sha256: String) throws {
        guard Digest.hex(of: data) == sha256 else { throw DeltaError.damaged }
        self = try JSONDecoder().decode(Delta.self, from: Inflate.gzip(data))
    }
}

public enum ContentHash {
    static let tables = [
        "municipality", "source", "place", "event", "event_text", "rule", "occurrence", "past_date", "event_source",
        "image", "event_image", "platinum_criterion",
    ]

    public static func of(_ url: URL) throws -> String {
        try of(SQLiteDatabase(url: url))
    }

    static func of(_ connection: SQLiteDatabase) throws -> String {
        var digest = Digest()
        for table in tables {
            let columns = try columns(of: table, in: connection)
            digest.update("\(table)\n")
            let fields =
                columns
                .map { "CASE typeof(\($0)) WHEN 'real' THEN printf('%.6f', \($0)) ELSE quote(\($0)) END" }
                .joined(separator: " || char(31) || ")
            try connection.forEach("SELECT \(fields) FROM \(table) ORDER BY \(columns[0])") { row in
                row.withTextBytes(0) { digest.update($0) }
                digest.update("\n")
            }
        }
        return digest.hex()
    }

    static func columns(of table: String, in connection: SQLiteDatabase) throws -> [String] {
        try connection.rows("PRAGMA table_info(\(table))") { $0.text(1) }
    }
}

public enum DeltaApplier {
    public static func apply(_ delta: Delta, to url: URL) throws {
        let connection = try SQLiteDatabase(url: url, writable: true)
        try check(delta, connection)
        try connection.execute("BEGIN IMMEDIATE; PRAGMA defer_foreign_keys = ON;")
        do {
            let old = try touched(by: delta, connection)
            for id in old { try index(id, connection, adding: false) }
            for table in ContentHash.tables {
                if let change = delta.tables[table] { try write(change, to: table, connection) }
            }
            for id in old.union(try touched(by: delta, connection)) { try index(id, connection, adding: true) }
            guard try ContentHash.of(connection) == delta.toHash else { throw DeltaError.mismatch }
            let save = "UPDATE meta SET value = ? WHERE key = ?"
            if let updatedOn = delta.updatedOn { try connection.run(save, [.text(updatedOn), .text("updated_on")]) }
            try connection.run(save, [.text(delta.toHash), .text("content_sha256")])
            try connection.execute("COMMIT")
        } catch {
            try? connection.execute("ROLLBACK")
            throw error
        }
    }

    private static func check(_ delta: Delta, _ connection: SQLiteDatabase) throws {
        let meta = try DatabaseMeta.read(connection)
        guard (1...2).contains(delta.format), meta["schema_version"] == String(delta.schema) else {
            throw DeltaError.otherSchema
        }
        guard meta["content_sha256"] == delta.fromHash else { throw DeltaError.otherVersion }
        if let unknown = delta.tables.keys.sorted().first(where: { !ContentHash.tables.contains($0) }) {
            throw DeltaError.unknownTable(unknown)
        }
    }

    private static func touched(by delta: Delta, _ connection: SQLiteDatabase) throws -> Set<Int> {
        func keys(_ table: String) -> [SQLiteValue] {
            guard let change = delta.tables[table] else { return [] }
            return change.upsert.compactMap { $0.first?.sqlite } + change.delete.map(\.sqlite)
        }
        var found: Set<Int> = []
        for case .integer(let id) in keys("event") { found.insert(Int(id)) }
        for key in keys("place") {
            found.formUnion(try connection.rows("SELECT id FROM event WHERE place_id = ?", [key]) { $0.integer(0) })
        }
        for key in keys("municipality") {
            let sql = "SELECT event.id FROM event JOIN place ON place.id = place_id WHERE municipality_code = ?"
            found.formUnion(try connection.rows(sql, [key]) { $0.integer(0) })
        }
        return found
    }

    private struct IndexRow {
        let name: String
        let place: String
        let coordinate: Coordinate?
    }

    private static func indexRow(_ id: Int, _ connection: SQLiteDatabase) throws -> IndexRow? {
        try connection.first(
            """
            SELECT event.name_ja, event.name_en, title_ja, title_en, highlight_ja, place.name_ja, name_reading,
              place.name_en, town_ja, town_en, municipality.name_ja, municipality.name_en, lat, lon
            FROM event JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code
            WHERE event.id = ?
            """,
            [.init(id)]
        ) { row in
            var coordinate: Coordinate?
            if let latitude = row.optionalReal(12), let longitude = row.optionalReal(13) {
                coordinate = Coordinate(latitude: latitude, longitude: longitude)
            }
            return IndexRow(
                name: SearchText.indexed((0..<5).map { row.optionalText($0) }),
                place: SearchText.indexed((5..<12).map { row.optionalText($0) }),
                coordinate: coordinate
            )
        }
    }

    private static func index(_ id: Int, _ connection: SQLiteDatabase, adding: Bool) throws {
        guard let row = try indexRow(id, connection) else { return }
        guard adding else {
            try connection.run(
                "INSERT INTO event_search (event_search, rowid, name, place, body) VALUES ('delete', ?, ?, ?, '')",
                [.init(id), .text(row.name), .text(row.place)]
            )
            try connection.run("DELETE FROM event_position WHERE id = ?", [.init(id)])
            return
        }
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

    private static func write(_ change: Delta.Change, to table: String, _ connection: SQLiteDatabase) throws {
        let columns = try ContentHash.columns(of: table, in: connection)
        guard columns == change.columns else { throw DeltaError.otherColumns(table) }
        try connection.runMany(
            "DELETE FROM \(table) WHERE \(columns[0]) = ?", change.delete.map { [$0.sqlite] }
        )
        let marks = columns.map { _ in "?" }.joined(separator: ", ")
        try connection.runMany(
            "REPLACE INTO \(table) (\(columns.joined(separator: ", "))) VALUES (\(marks))",
            change.upsert.map { $0.map(\.sqlite) }
        )
    }
}

import Foundation
import Testing

@testable import YoibiCore

#if canImport(SQLite3)
    import SQLite3
#else
    import CSQLite
#endif

#if canImport(zlib)
    import zlib
#else
    import CZlib
#endif

enum SampleDatabase {
    static func write(to url: URL) throws {
        FileManager.default.createFile(atPath: url.path, contents: nil)
        let connection = try connection(url)
        let schema = Fixture.repository.appendingPathComponent("scripts/data/schema.sql")
        try connection.execute(String(contentsOf: schema, encoding: .utf8))
        try connection.execute(rows)
        try connection.run(
            "INSERT INTO event_text VALUES (100, 1, 'ja', 'festival', ?, 'test')",
            [.blob(try deflate(story, bits: -15))]
        )
        for id in [1, 2] { try index(id, connection) }
        try connection.run(
            "INSERT INTO meta VALUES ('schema_version', '1'), ('updated_on', '2026-12-25'), ('content_sha256', ?)",
            [.text(try ContentHash.of(connection))]
        )
    }

    static func connection(_ url: URL) throws -> SQLiteDatabase {
        try SQLiteDatabase(url: url, writable: true)
    }

    static func delta(from start: String, to end: String) throws -> Data {
        let columns = [
            "id", "place_id", "name_ja", "name_en", "title_ja", "title_en", "highlight_ja", "type", "has_fireworks",
            "category", "scale", "motif", "is_platinum",
        ]
        let row: [Any] = [
            1, 1, "新しい名前 花火", NSNull(), "秋祭り", "Autumn Festival", NSNull(), "matsuri", 0, "shrine", "neighbourhood",
            "general", 0,
        ]
        let content: [String: Any] = [
            "format": 2, "schema_version": 1, "from_content_sha256": start, "to_content_sha256": end,
            "tables": [
                "event": ["columns": columns, "upsert": [row], "delete": []],
                "occurrence": ["columns": occurrenceColumns, "upsert": [], "delete": [21]],
            ],
        ]
        return try deflate(JSONSerialization.data(withJSONObject: content), bits: 31)
    }

    private static let occurrenceColumns = [
        "id", "event_id", "year", "start_date", "end_date", "month", "state", "alternative_start", "alternative_end",
        "checked_on",
    ]

    private static let story = Data(#"{"about": "見本の文章です。", "history": null}"#.utf8)

    private static let rows = """
        INSERT INTO municipality (code, prefecture_ja, prefecture_en, name_ja, name_en)
          VALUES ('28203', '兵庫県', 'Hyogo', '明石市', 'Akashi');
        INSERT INTO source (id, name_ja, name_en, terms) VALUES ('sample', '見本市', 'Sample City', 'CC0');
        INSERT INTO place (id, name_ja, kind, municipality_code, lat, lon, position_precision)
          VALUES (1, '見本神社', 'shrine', '28203', 34.65, 135.0, 'point'),
            (2, '見本公園', 'venue', '28203', NULL, NULL, 'unknown');
        INSERT INTO event (id, place_id, name_ja, title_ja, title_en, type, has_fireworks, category, scale, motif)
          VALUES (1, 1, '見本神社 秋祭り', '秋祭り', 'Autumn Festival', 'matsuri', 0, 'shrine', 'neighbourhood', 'general'),
            (2, 2, '見本花火大会', '花火大会', 'Fireworks', 'fireworks', 1, 'city', 'regional', 'fireworks');
        INSERT INTO rule (event_id, kind, month, nth, length, basis, stability)
          VALUES (1, 'weekend_of_nth_sunday', 10, 2, 2, 'past_dates', 'matched_recent_year'),
            (2, 'none', NULL, NULL, 1, 'none', 'unstable');
        INSERT INTO occurrence (id, event_id, year, start_date, end_date, month, state, checked_on)
          VALUES (11, 1, 2027, '2027-10-09', '2027-10-10', 10, 'expected', '2026-12-25'),
            (21, 2, 2027, NULL, NULL, 11, 'month_only', '2026-12-25');
        INSERT INTO past_date (id, event_id, year, main_day, state)
          VALUES (1, 1, 2025, '2025-10-12', 'held'), (2, 1, 2026, '2026-10-11', 'held');
        INSERT INTO event_source (id, event_id, source_id, url, checked_on)
          VALUES (1, 1, 'sample', 'https://example.invalid/a', '2026-12-25');
        INSERT INTO image (id, kind, url, width, height, author, source_name, licence, clearance, cleared_on)
          VALUES (1, 'place', 'https://example.invalid/a.jpg', 4, 3, '見本', '見本', 'CC0', 'permission', '2026-12-25');
        INSERT INTO event_image (id, event_id, image_id) VALUES (1, 1, 1);
        """

    private static func index(_ id: Int, _ connection: SQLiteDatabase) throws {
        let names = try connection.first(
            """
            SELECT event.name_ja, event.name_en, title_ja, title_en, highlight_ja, place.name_ja, name_reading,
              place.name_en, town_ja, town_en, municipality.name_ja, municipality.name_en
            FROM event JOIN place ON place.id = place_id JOIN municipality ON code = municipality_code
            WHERE event.id = ?
            """,
            [.init(id)]
        ) { row in (0..<12).map { row.optionalText($0) } }
        let texts = try #require(names)
        try connection.run(
            "INSERT INTO event_search (rowid, name, place, body) VALUES (?, ?, ?, '')",
            [.init(id), .text(SearchText.indexed(Array(texts[..<5]))), .text(SearchText.indexed(Array(texts[5...])))]
        )
    }

    private static func deflate(_ data: Data, bits: Int32) throws -> Data {
        var stream = z_stream()
        let size = Int32(MemoryLayout<z_stream>.size)
        try #require(deflateInit2_(&stream, 9, Z_DEFLATED, bits, 8, Z_DEFAULT_STRATEGY, ZLIB_VERSION, size) == Z_OK)
        defer { deflateEnd(&stream) }
        var input = [UInt8](data)
        var output = [UInt8](repeating: 0, count: data.count * 2 + 100)
        let written = input.withUnsafeMutableBufferPointer { source in
            output.withUnsafeMutableBufferPointer { target in
                stream.next_in = source.baseAddress
                stream.avail_in = UInt32(source.count)
                stream.next_out = target.baseAddress
                stream.avail_out = UInt32(target.count)
                _ = finish(&stream)
                return target.count - Int(stream.avail_out)
            }
        }
        return Data(output[..<written])
    }

    private static func finish(_ stream: inout z_stream) -> Int32 {
        #if canImport(zlib)
            zlib.deflate(&stream, Z_FINISH)
        #else
            CZlib.deflate(&stream, Z_FINISH)
        #endif
    }
}

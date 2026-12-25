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
        _ = FileManager.default.createFile(atPath: url.path, contents: nil)
        let connection = try connection(url)
        let schema = Fixture.repository.appendingPathComponent("scripts/data/schema.sql")
        try connection.execute(String(contentsOf: schema, encoding: .utf8))
        try connection.execute(rows)
        try connection.run(
            """
            INSERT INTO event_text (id, event_id, lang, history_subject, content, content_sha256, origin, source_name,
              source_url, licence, licence_url)
            VALUES (100, 1, 'ja', 'festival', ?, 'x', 'adapted', '見本百科', 'https://example.invalid/w', 'CC BY-SA 4.0',
              'https://example.invalid/l')
            """,
            [.blob(try deflate(story))]
        )
        try connection.run(
            """
            INSERT INTO place_text (place_id, lang, content, content_sha256, origin, source_name, source_url, licence)
            VALUES (1, 'ja', ?, 'x', 'own', '見本百科', 'https://example.invalid/p', 'own')
            """,
            [.blob(try deflate(general))]
        )
        try connection.run(
            """
            INSERT INTO kind_text (kind, name, lang, content, content_sha256, origin, source_name, source_url, licence)
            VALUES ('shrine_autumn', '見本の秋祭り', 'ja', ?, 'x', 'own', '見本百科', 'https://example.invalid/k', 'own')
            """,
            [.blob(try deflate(general))]
        )
        for id in [1, 2] { try SearchIndex.add(id, connection) }
        try connection.run(
            "INSERT INTO meta VALUES ('schema_version', '3'), ('updated_on', '2026-12-25'), ('content_sha256', ?)",
            [.text(try ContentHash.of(connection))]
        )
    }

    static func connection(_ url: URL) throws -> SQLiteDatabase {
        try SQLiteDatabase(url: url, writable: true)
    }

    private static let story = Data(#"{"about": "見本の文章です。", "history": null}"#.utf8)

    private static let general = Data(
        """
        {"about": "見本の説明です。", "history": "見本の由来です。", "sources": [
        {"name": "見本百科", "title": "秋祭り", "url": "https://example.invalid/1"},
        {"name": "見本百科", "title": "秋祭り", "url": "https://example.invalid/2"}, {"name": "見本市", "url": "x"}]}
        """.utf8
    )

    private static let rows = """
        INSERT INTO municipality (code, prefecture_ja, prefecture_en, name_ja, name_en)
          VALUES ('28203', '兵庫県', 'Hyogo', '明石市', 'Akashi');
        INSERT INTO source (id, name_ja, name_en, terms) VALUES ('sample', '見本市', 'Sample City', 'CC0');
        INSERT INTO place (id, name_ja, kind, municipality_code, town_ja, lat, lon, position_precision)
          VALUES (1, '見本神社', 'shrine', '28203', '見本町一丁目', 34.65, 135.0, 'point'),
            (2, '見本公園', 'venue', '28203', NULL, NULL, NULL, 'unknown');
        INSERT INTO event (id, place_id, name_ja, name_reading, title_ja, type, has_fireworks, category, scale, motif,
            official_url, slug_ja, slug_en, festival_kind)
          VALUES (1, 1, '見本神社 秋祭り', 'みほんじんじゃあきまつり', '秋祭り', 'matsuri', 0, 'shrine', 'neighbourhood', 'general',
              'https://example.invalid/festival', '見本神社-秋祭り', 'mihon', 'shrine_autumn'),
            (2, 2, '見本花火大会', NULL, '花火大会', 'fireworks', 1, 'city', 'regional', 'fireworks', NULL, '見本花火大会', 'mihon-2',
              'fireworks');
        INSERT INTO old_address (id, event_id, slug) VALUES (1, 1, '見本の祭り');
        INSERT INTO event_fact (event_id, key, value_ja, value_en, source_id)
          VALUES (1, 'stalls', '屋台あり', 'Food stalls', 'sample');
        INSERT INTO rule (event_id, kind, month, nth, length, basis, stability)
          VALUES (1, 'weekend_of_nth_sunday', 10, 2, 2, 'past_dates', 'matched_recent_year'),
            (2, 'none', NULL, NULL, 1, 'none', 'unstable');
        INSERT INTO occurrence (id, event_id, year, start_date, end_date, month, state, alternative_start,
            alternative_end, checked_on)
          VALUES (11, 1, 2027, '2027-10-09', '2027-10-10', 10, 'expected', '2027-10-16', '2027-10-17', '2026-12-25'),
            (21, 2, 2027, NULL, NULL, 11, 'month_only', NULL, NULL, '2026-12-25');
        INSERT INTO past_date (id, event_id, year, main_day, state)
          VALUES (1, 1, 2025, '2025-10-12', 'held'), (2, 1, 2026, '2026-10-11', 'held');
        INSERT INTO event_source (id, event_id, source_id, url, checked_on)
          VALUES (1, 1, 'sample', 'https://example.invalid/a', '2026-12-25');
        INSERT INTO image (id, kind, url, width, height, taken_on, changes, focus_x, focus_y, author, source_name,
            licence, clearance, cleared_on, looked_on, credit_line)
          VALUES (1, 'place', 'https://example.invalid/a.jpg', 4, 3, '2024-10-13', '切り抜き', 0.5, 0.25, '見本', '見本',
            'CC0', 'permission', '2026-12-25', '2026-12-25', '写真提供：見本');
        INSERT INTO event_image (id, event_id, image_id) VALUES (1, 1, 1);
        """

    private static func deflate(_ data: Data) throws -> Data {
        var stream = z_stream()
        let size = Int32(MemoryLayout<z_stream>.size)
        try #require(deflateInit2_(&stream, 9, Z_DEFLATED, -15, 8, Z_DEFAULT_STRATEGY, ZLIB_VERSION, size) == Z_OK)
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

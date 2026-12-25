import Foundation

extension EventDatabase {
    static let summary = """
        SELECT occurrence.id, event.id, event.name_ja, event.name_en, title_ja, title_en, highlight_ja, type,
          has_fireworks, category, scale, motif, is_platinum, year, start_date, end_date, occurrence.month, state,
          place.id, place.name_ja, place.name_en, place.name_reading, place.kind, address_ja, town_en,
          municipality.name_ja, municipality.name_en, prefecture_ja, prefecture_en, lat, lon,
          position_precision, town_ja, official_url
        FROM occurrence
        JOIN event ON event.id = occurrence.event_id
        JOIN place ON place.id = place_id
        JOIN municipality ON code = municipality_code
        """

    static let photoColumns = """
        image.id, image.kind, image.url, width, height, taken_year, is_cropped, caption_ja, caption_en, author,
        source_name, page_url, licence, licence_url, credit_line, changes, focus_x, focus_y, taken_on
        """

    static let creditColumns = "licence, origin, source_name, source_url, licence_url"

    static func credit(from row: SQLiteRow, at column: Int32) -> StoryCredit {
        StoryCredit(
            origin: StoryCredit.Origin(rawValue: row.text(column + 1)) ?? .copied,
            sourceName: row.optionalText(column + 2),
            sourceURL: row.optionalText(column + 3).flatMap { URL(string: $0) }, licence: row.text(column),
            licenceURL: row.optionalText(column + 4).flatMap { URL(string: $0) }
        )
    }

    static func summary(from row: SQLiteRow, photos: [Int: CardPhoto]) -> EventSummary {
        EventSummary(
            id: row.integer(0), eventID: row.integer(1), nameJa: row.text(2), nameEn: row.optionalText(3),
            titleJa: row.optionalText(4), titleEn: row.optionalText(5), highlightJa: row.optionalText(6),
            type: EventType(rawValue: row.text(7)) ?? .matsuri, hasFireworks: row.integer(8) == 1,
            category: row.text(9), scale: EventScale(rawValue: row.text(10)) ?? .neighbourhood,
            motif: Motif(rawValue: row.text(11)) ?? .general, isPlatinum: row.integer(12) == 1,
            place: place(from: row), year: row.integer(13), start: row.optionalText(14).flatMap { Day($0) },
            end: row.optionalText(15).flatMap { Day($0) }, month: row.optionalInteger(16),
            state: DateState(rawValue: row.text(17)) ?? .uncertain, photo: photos[row.integer(1)],
            officialURL: row.optionalText(33).flatMap { URL(string: $0) }
        )
    }

    static func place(from row: SQLiteRow) -> EventPlace {
        var coordinate: Coordinate?
        if let latitude = row.optionalReal(29), let longitude = row.optionalReal(30) {
            coordinate = Coordinate(latitude: latitude, longitude: longitude)
        }
        return EventPlace(
            id: row.integer(18), nameJa: row.text(19), nameEn: row.optionalText(20), reading: row.optionalText(21),
            kind: PlaceKind(rawValue: row.text(22)) ?? .venue, addressJa: row.optionalText(23),
            townJa: row.optionalText(32), townEn: row.optionalText(24), cityJa: row.text(25), cityEn: row.text(26),
            prefectureJa: row.text(27),
            prefectureEn: row.text(28), coordinate: coordinate,
            precision: PositionPrecision(rawValue: row.text(31)) ?? .unknown
        )
    }

    static func photo(from row: SQLiteRow) -> EventPhoto? {
        guard let url = URL(string: row.text(2)) else { return nil }
        return EventPhoto(
            id: row.integer(0), kind: PhotoKind(rawValue: row.text(1)) ?? .place, url: url, width: row.integer(3),
            height: row.integer(4), takenYear: row.optionalInteger(5), isCropped: row.integer(6) == 1,
            captionJa: row.optionalText(7), captionEn: row.optionalText(8), author: row.text(9),
            sourceName: row.text(10), pageURL: row.optionalText(11).flatMap { URL(string: $0) },
            licence: row.text(12), licenceURL: row.optionalText(13).flatMap { URL(string: $0) },
            creditLine: row.optionalText(14), changes: row.optionalText(15), focus: focus(from: row, at: 16),
            takenOn: row.optionalText(18).flatMap { Day($0) }
        )
    }

    static func focus(from row: SQLiteRow, at column: Int32) -> FocusPoint? {
        guard let horizontal = row.optionalReal(column), let vertical = row.optionalReal(column + 1) else { return nil }
        return FocusPoint(horizontal: horizontal, vertical: vertical)
    }

    static func source(from row: SQLiteRow) -> EventSource {
        EventSource(
            url: row.optionalText(0).flatMap { URL(string: $0) }, nameJa: row.text(1), nameEn: row.text(2),
            attribution: row.optionalText(3), checkedOn: row.optionalText(4).flatMap { Day($0) }
        )
    }
}

enum DatabaseMeta {
    static func read(_ connection: SQLiteDatabase) throws -> [String: String] {
        let pairs = try connection.rows("SELECT key, value FROM meta") { ($0.text(0), $0.text(1)) }
        return Dictionary(pairs, uniquingKeysWith: { $1 })
    }
}

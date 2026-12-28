import Foundation

public final class EventDatabase {
    public static let schema = 4
    let connection: SQLiteDatabase

    public init(url: URL) throws {
        connection = try SQLiteDatabase(url: url)
    }

    public func version() throws -> DataVersion {
        let values = try DatabaseMeta.read(connection)
        return DataVersion(
            schema: Int(values["schema_version"] ?? "") ?? 0,
            contentHash: values["content_sha256"] ?? "",
            updatedOn: values["updated_on"].flatMap { Day($0) }
        )
    }

    public func summaries() throws -> [EventSummary] {
        let photos = try cardPhotos()
        return try connection.rows("\(Self.summary) ORDER BY occurrence.id") { Self.summary(from: $0, photos: photos) }
    }

    public func detail(of occurrence: Int) throws -> EventDetail? {
        let event = try connection.first(
            "SELECT event_id FROM occurrence WHERE id = ?", [.init(occurrence)]
        ) { $0.integer(0) }
        guard let event else { return nil }
        let photos = try cardPhotos(event: event)
        let current = try connection.first("\(Self.summary) WHERE occurrence.id = ?", [.init(occurrence)]) {
            Self.summary(from: $0, photos: photos)
        }
        guard let current else { return nil }
        let dates = try dates(of: occurrence)
        return EventDetail(
            summary: current,
            edition: Edition(of: current.year, among: try days(of: event)),
            rule: try rule(of: event),
            past: try past(of: event),
            sources: try sources(of: event),
            stories: try stories(of: event),
            placeTexts: try placeTexts(of: event),
            kind: try kind(of: event),
            photos: try photosOf(event: event),
            rankReasons: try rankReasons(of: event),
            facts: try facts(of: event),
            alternative: dates.alternative,
            checkedOn: dates.checkedOn
        )
    }

    public func photoCredits() throws -> [PhotoCredit] {
        try connection.rows(
            """
            SELECT \(Self.photoColumns), event.name_ja, event.name_en FROM image
            JOIN event_image ON image_id = image.id JOIN event ON event.id = event_id
            GROUP BY image.id ORDER BY image.id
            """
        ) { row in
            Self.photo(from: row).map {
                PhotoCredit(photo: $0, eventNameJa: row.text(19), eventNameEn: row.optionalText(20))
            }
        }.compactMap { $0 }
    }

    public func textCredits() throws -> [TextCredit] {
        try connection.rows(
            """
            SELECT event_text.id, event.name_ja, event.name_en, lang, \(Self.creditColumns) FROM event_text
            JOIN event ON event.id = event_id WHERE origin <> 'own' ORDER BY event_text.id
            """
        ) { row in
            Language(rawValue: row.text(3)).map {
                TextCredit(
                    id: row.integer(0), eventNameJa: row.text(1), eventNameEn: row.optionalText(2), language: $0,
                    credit: Self.credit(from: row, at: 4)
                )
            }
        }.compactMap { $0 }
    }

    public func allSources() throws -> [EventSource] {
        try connection.rows(
            """
            SELECT max(url), name_ja, name_en, attribution, max(checked_on) FROM event_source
            JOIN source ON source.id = source_id GROUP BY source_id ORDER BY count(*) DESC
            """
        ) { Self.source(from: $0) }
    }

    private func cardPhotos(event: Int? = nil) throws -> [Int: CardPhoto] {
        var found: [Int: CardPhoto] = [:]
        try connection.forEach(
            """
            SELECT event_id, url, kind, focus_x, focus_y, credit_line FROM event_image JOIN image ON image.id = image_id
            WHERE kind <> 'illustration' \(event == nil ? "" : "AND event_id = ?")
            ORDER BY instr('event organiser visitor place', kind), image.id
            """,
            event.map { [.init($0)] } ?? []
        ) { row in
            let id = row.integer(0)
            guard found[id] == nil, let url = URL(string: row.text(1)), let kind = PhotoKind(rawValue: row.text(2))
            else { return }
            found[id] = CardPhoto(
                url: url, kind: kind, focus: Self.focus(from: row, at: 3), creditLine: row.optionalText(5)
            )
        }
        return found
    }

    private func rule(of event: Int) throws -> DateRule? {
        try connection.first(
            """
            SELECT kind, month, day, nth, weekday, first_offset, length, every_years, basis, stability
            FROM rule WHERE event_id = ?
            """,
            [.init(event)]
        ) { row in
            DateRule(
                kind: row.text(0), month: row.optionalInteger(1), day: row.optionalInteger(2),
                nth: row.optionalInteger(3), weekday: row.optionalInteger(4), firstOffset: row.optionalInteger(5),
                length: row.integer(6), everyYears: row.integer(7), basis: row.text(8), stability: row.text(9)
            )
        }
    }

    private func past(of event: Int) throws -> [PastDate] {
        try connection.rows(
            "SELECT year, main_day, state FROM past_date WHERE event_id = ? ORDER BY year DESC, main_day DESC",
            [.init(event)]
        ) { row in
            PastDate(
                year: row.integer(0), day: row.optionalText(1).flatMap { Day($0) },
                outcome: PastDate.Outcome(rawValue: row.text(2)) ?? .held
            )
        }
    }

    private func sources(of event: Int) throws -> [EventSource] {
        try connection.rows(
            """
            SELECT url, name_ja, name_en, attribution, checked_on FROM event_source
            JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_source.id
            """,
            [.init(event)]
        ) { Self.source(from: $0) }
    }

    private func photosOf(event: Int) throws -> [EventPhoto] {
        try connection.rows(
            """
            SELECT \(Self.photoColumns) FROM image JOIN event_image ON image_id = image.id
            WHERE event_id = ? AND kind <> 'illustration'
            ORDER BY instr('event organiser visitor place', kind), image.id
            """,
            [.init(event)]
        ) { Self.photo(from: $0) }.compactMap { $0 }
    }
}

extension EventDatabase {
    private func rankReasons(of event: Int) throws -> [RankReason] {
        try connection.rows(
            """
            SELECT criterion, counts, statement_ja, statement_en, source_ja, source_en, source_url FROM tier_reason
            WHERE event_id = ? ORDER BY id
            """,
            [.init(event)]
        ) { row in
            RankReason.Kind(rawValue: row.text(0)).map {
                RankReason(
                    kind: $0, counts: row.integer(1) == 1, statement: row.text(2), statementEn: row.text(3),
                    source: row.text(4), sourceEn: row.text(5), url: URL(string: row.text(6))
                )
            }
        }.compactMap { $0 }
    }

    private func facts(of event: Int) throws -> [EventFact] {
        try connection.rows(
            """
            SELECT key, value_ja, value_en, name_ja, name_en FROM event_fact
            JOIN source ON source.id = source_id WHERE event_id = ? ORDER BY event_fact.id
            """,
            [.init(event)]
        ) { row in
            EventFact.Key(rawValue: row.text(0)).map {
                EventFact(
                    key: $0, valueJa: row.text(1), valueEn: row.optionalText(2), sourceJa: row.text(3),
                    sourceEn: row.text(4)
                )
            }
        }.compactMap { $0 }
    }

    private func days(of event: Int) throws -> [FestivalDay] {
        try connection.rows(
            "SELECT id, year, start_date, end_date, month, state FROM occurrence WHERE event_id = ?", [.init(event)]
        ) { row in
            FestivalDay(
                id: row.integer(0), year: row.integer(1), start: row.optionalText(2).flatMap { Day($0) },
                end: row.optionalText(3).flatMap { Day($0) }, month: row.optionalInteger(4),
                state: DateState(rawValue: row.text(5)) ?? .uncertain
            )
        }
    }

    private func dates(of occurrence: Int) throws -> (alternative: ClosedRange<Day>?, checkedOn: Day?) {
        try connection.first(
            "SELECT alternative_start, alternative_end, checked_on FROM occurrence WHERE id = ?", [.init(occurrence)]
        ) { row in
            let start = row.optionalText(0).flatMap { Day($0) }
            let end = row.optionalText(1).flatMap { Day($0) } ?? start
            let range = start.flatMap { first in end.map { min(first, $0)...max(first, $0) } }
            return (range, Day(row.text(2)))
        } ?? (nil, nil)
    }
}

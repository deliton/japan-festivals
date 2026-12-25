import Foundation

extension EventDatabase {
    func stories(of event: Int) throws -> [Language: EventStory] {
        var stories: [Language: EventStory] = [:]
        try connection.forEach(
            "SELECT lang, content, history_subject, \(Self.creditColumns) FROM event_text WHERE event_id = ?",
            [.init(event)]
        ) { row in
            guard let (language, text) = try Self.text(from: row) else { return }
            stories[language] = EventStory(
                text: text, isAboutPlace: row.optionalText(2) == "place", credit: Self.credit(from: row, at: 3)
            )
        }
        return stories
    }

    func placeTexts(of event: Int) throws -> [Language: SourcedText] {
        var texts: [Language: SourcedText] = [:]
        try connection.forEach(
            """
            SELECT lang, content FROM place_text
            JOIN event ON event.place_id = place_text.place_id WHERE event.id = ?
            """,
            [.init(event)]
        ) { row in
            if let (language, text) = try Self.text(from: row) { texts[language] = text }
        }
        return texts
    }

    func kind(of event: Int) throws -> FestivalKind? {
        var names: [Language: String] = [:]
        var texts: [Language: SourcedText] = [:]
        try connection.forEach(
            "SELECT lang, content, name FROM kind_text JOIN event ON festival_kind = kind WHERE event.id = ?",
            [.init(event)]
        ) { row in
            guard let (language, text) = try Self.text(from: row) else { return }
            names[language] = row.text(2)
            texts[language] = text
        }
        return texts.isEmpty ? nil : FestivalKind(names: names, texts: texts)
    }

    private static func text(from row: SQLiteRow) throws -> (Language, SourcedText)? {
        guard let language = Language(rawValue: row.text(0)) else { return nil }
        return (language, try JSONDecoder().decode(SourcedText.self, from: Inflate.raw(row.blob(1))))
    }
}

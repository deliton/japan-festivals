import Foundation

public struct TextSource: Decodable, Hashable, Sendable {
    public let name: String
    public let title: String?
    public let url: String

    public func label(_ language: Language) -> String {
        title.map { language("\(name)「\($0)」", "\(name), “\($0)”") } ?? name
    }

    public static func labels(_ sources: [TextSource], _ language: Language) -> [String] {
        var seen: [String: Int] = [:]
        return sources.map { source in
            let label = source.label(language)
            seen[label, default: 0] += 1
            let count = seen[label] ?? 1
            return count == 1 ? label : "\(label) (\(count))"
        }
    }
}

public struct SourcedText: Hashable, Sendable {
    public let about: String?
    public let history: String?
    public let sources: [TextSource]
}

extension SourcedText: Decodable {
    private enum Key: String, CodingKey {
        case about, history, sources
    }

    public init(from decoder: any Decoder) throws {
        let values = try decoder.container(keyedBy: Key.self)
        about = try values.decodeIfPresent(String.self, forKey: .about)
        history = try values.decodeIfPresent(String.self, forKey: .history)
        sources = try values.decodeIfPresent([TextSource].self, forKey: .sources) ?? []
    }
}

public struct EventStory: Hashable, Sendable {
    public let text: SourcedText
    public let isAboutPlace: Bool
    public let credit: StoryCredit
}

public struct FestivalKind: Hashable, Sendable {
    public let names: [Language: String]
    public let texts: [Language: SourcedText]
}

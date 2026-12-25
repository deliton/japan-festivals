import Foundation

public enum Language: String, Codable, Sendable, CaseIterable {
    case japanese = "ja"
    case english = "en"

    public func callAsFunction(_ japanese: String, _ english: String) -> String {
        self == .japanese ? japanese : english
    }

    public static func preferred(from identifiers: [String]) -> Language {
        guard let first = identifiers.first else { return .english }
        return first.lowercased().hasPrefix("ja") ? .japanese : .english
    }
}

public enum LanguageChoice: String, Codable, Sendable, CaseIterable, Identifiable {
    case system
    case japanese = "ja"
    case english = "en"

    public var id: String { rawValue }

    public func resolved(preferred identifiers: [String]) -> Language {
        switch self {
        case .system: Language.preferred(from: identifiers)
        case .japanese: .japanese
        case .english: .english
        }
    }
}

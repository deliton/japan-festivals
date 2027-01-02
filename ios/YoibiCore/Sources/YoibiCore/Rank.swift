import Foundation

public enum Rank: Int, Codable, Sendable, CaseIterable, Comparable {
    case bronze = 1
    case silver
    case gold

    public static func < (left: Rank, right: Rank) -> Bool { left.rawValue < right.rawValue }

    public func title(_ language: Language) -> String {
        switch self {
        case .bronze: language("ブロンズ", "Bronze")
        case .silver: language("シルバー", "Silver")
        case .gold: language("ゴールド", "Gold")
        }
    }

    public func filterTitle(_ language: Language) -> String {
        switch self {
        case .bronze: language("ブロンズ以上", "Bronze & up")
        case .silver: language("シルバー以上", "Silver & up")
        case .gold: language("ゴールドのみ", "Gold only")
        }
    }

    var size: FestivalSize {
        switch self {
        case .bronze: FestivalSize(days: 22, reach: 20)
        case .silver: FestivalSize(days: 10, reach: 40)
        case .gold: FestivalSize(days: 0, reach: 60)
        }
    }
}

extension Collection where Element == EventSummary {
    public var sharedRank: Rank? { contains { $0.rank == nil } ? nil : compactMap(\.rank).max() }
}

public struct RankReason: Hashable, Sendable {
    public enum Kind: String, Sendable, CaseIterable {
        case heritage
        case list
        case article
        case television
        case visitors
    }

    public let kind: Kind
    public let counts: Bool
    public let statement: String
    public let statementEn: String
    public let source: String
    public let sourceEn: String
    public let url: URL?
}

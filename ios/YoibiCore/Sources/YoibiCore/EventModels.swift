import Foundation

public enum DateState: String, Codable, Sendable, CaseIterable {
    case confirmed
    case expected
    case uncertain
    case monthOnly = "month_only"
    case cancelled
}

public enum EventType: String, Codable, Sendable, CaseIterable {
    case matsuri
    case fireworks
}

public enum EventScale: String, Codable, Sendable, CaseIterable {
    case neighbourhood
    case regional
    case national
}

public enum PlaceKind: String, Codable, Sendable {
    case shrine
    case temple
    case venue
}

public enum Motif: String, Codable, Sendable, CaseIterable {
    case mikoshi
    case danjiri
    case futonDaiko = "futon_daiko"
    case lionDance = "lion_dance"
    case bonDance = "bon_dance"
    case seaProcession = "sea_procession"
    case fire
    case lantern
    case tanabata
    case summerNight = "summer_night"
    case kagura
    case ebisu
    case setsubun
    case fireworks
    case general
}

public enum PositionPrecision: String, Codable, Sendable {
    case point
    case venue
    case nearby
    case town
    case townGroup = "town_group"
    case unknown

    public var isApproximate: Bool {
        self != .point && self != .venue
    }
}

public struct Coordinate: Hashable, Sendable, Codable {
    public let latitude: Double
    public let longitude: Double

    public init(latitude: Double, longitude: Double) {
        self.latitude = latitude
        self.longitude = longitude
    }

    public func kilometres(to other: Coordinate) -> Double {
        let radian = Double.pi / 180
        let latitudeHalf = sin((other.latitude - latitude) * radian / 2)
        let longitudeHalf = sin((other.longitude - longitude) * radian / 2)
        let chord =
            latitudeHalf * latitudeHalf
            + cos(latitude * radian) * cos(other.latitude * radian) * longitudeHalf * longitudeHalf
        return 12_742 * asin(min(1, chord.squareRoot()))
    }
}

public struct EventPlace: Hashable, Sendable {
    public let nameJa: String
    public let nameEn: String?
    public let reading: String?
    public let kind: PlaceKind
    public let addressJa: String?
    public let townJa: String?
    public let townEn: String?
    public let cityJa: String
    public let cityEn: String
    public let prefectureJa: String
    public let prefectureEn: String
    public let coordinate: Coordinate?
    public let precision: PositionPrecision
}

public struct FocusPoint: Hashable, Sendable {
    public let horizontal: Double
    public let vertical: Double

    public init(horizontal: Double, vertical: Double) {
        self.horizontal = horizontal
        self.vertical = vertical
    }
}

public struct CardPhoto: Hashable, Sendable {
    public let url: URL
    public let kind: PhotoKind
    public let focus: FocusPoint?
    public let creditLine: String?
}

public struct EventSummary: Identifiable, Hashable, Sendable {
    private static let longestDecorated = 14

    public let id: Int
    public let eventID: Int
    public let nameJa: String
    public let reading: String?
    public let nameEn: String?
    public let titleJa: String?
    public let titleEn: String?
    public let type: EventType
    public let hasFireworks: Bool
    public let scale: EventScale
    public let motif: Motif
    public let rank: Rank?
    public let place: EventPlace
    public let year: Int
    public let start: Day?
    public let end: Day?
    public let month: Int?
    public let state: DateState
    public let photo: CardPhoto?
    public let officialURL: URL?

    public static func == (left: EventSummary, right: EventSummary) -> Bool {
        left.id == right.id && left.state == right.state && left.start == right.start && left.end == right.end
            && left.nameJa == right.nameJa && left.photo == right.photo
    }

    public func hash(into hasher: inout Hasher) {
        hasher.combine(id)
    }

    public var yearMonth: YearMonth? {
        if let start { return start.yearMonth }
        return month.map { YearMonth(year: year, month: $0) }
    }

    public func covers(_ day: Day) -> Bool {
        guard let start, let end else { return false }
        return start <= day && day <= end
    }

    public func isOver(on today: Day) -> Bool {
        if let end { return end < today }
        guard let yearMonth else { return year < today.year }
        return yearMonth < today.yearMonth
    }

    public var rankOfItsDays: Rank? {
        guard let start, let end, end - start < Self.longestDecorated else { return nil }
        return rank
    }

    public func overlaps(_ range: ClosedRange<Day>) -> Bool {
        if let start, let end { return start <= range.upperBound && end >= range.lowerBound }
        guard let yearMonth else { return false }
        return yearMonth.first <= range.upperBound && yearMonth.last >= range.lowerBound
    }
}

extension EventSummary {
    public var isUnread: Bool {
        guard reading == nil, place.reading == nil, place.kind != .venue else { return false }
        return nameJa.unicodeScalars.contains(where: \.properties.isIdeographic)
    }
}

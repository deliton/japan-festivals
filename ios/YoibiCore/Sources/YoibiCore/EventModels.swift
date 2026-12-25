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
    public let id: Int
    public let nameJa: String
    public let nameEn: String?
    public let reading: String?
    public let kind: PlaceKind
    public let addressJa: String?
    public let townEn: String?
    public let cityJa: String
    public let cityEn: String
    public let prefectureJa: String
    public let prefectureEn: String
    public let coordinate: Coordinate?
    public let precision: PositionPrecision
}

public struct CardPhoto: Hashable, Sendable {
    public let url: URL
    public let kind: PhotoKind
}

public struct EventSummary: Identifiable, Hashable, Sendable {
    public let id: Int
    public let eventID: Int
    public let nameJa: String
    public let nameEn: String?
    public let titleJa: String?
    public let titleEn: String?
    public let highlightJa: String?
    public let type: EventType
    public let hasFireworks: Bool
    public let category: String
    public let scale: EventScale
    public let motif: Motif
    public let isPlatinum: Bool
    public let place: EventPlace
    public let year: Int
    public let start: Day?
    public let end: Day?
    public let month: Int?
    public let state: DateState
    public let photo: CardPhoto?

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

    public func overlaps(_ range: ClosedRange<Day>) -> Bool {
        if let start, let end { return start <= range.upperBound && end >= range.lowerBound }
        guard let yearMonth else { return false }
        return yearMonth.first <= range.upperBound && yearMonth.last >= range.lowerBound
    }
}

public struct DateRule: Hashable, Sendable {
    public let kind: String
    public var month: Int?
    public var day: Int?
    public var nth: Int?
    public var weekday: Int?
    public var firstOffset: Int?
    public var length = 1
    public var everyYears = 1
    public var basis = "none"
    public var stability = "unchecked"
}

public struct PastDate: Hashable, Sendable {
    public enum Outcome: String, Sendable {
        case held
        case cancelled
        case notHeld = "not_held"
    }

    public let year: Int
    public let day: Day?
    public let outcome: Outcome
}

public struct EventSource: Hashable, Sendable {
    public let url: URL?
    public let nameJa: String
    public let nameEn: String
    public let attribution: String?
    public let checkedOn: Day?
}

public struct EventStory: Hashable, Sendable {
    public let about: String?
    public let history: String?
    public let isAboutPlace: Bool
    public let licence: String
}

public enum PhotoKind: String, Codable, Sendable {
    case event
    case organiser
    case visitor
    case place
    case illustration
}

public struct EventPhoto: Identifiable, Hashable, Sendable {
    public let id: Int
    public let kind: PhotoKind
    public let url: URL
    public let width: Int
    public let height: Int
    public let takenYear: Int?
    public let isCropped: Bool
    public let captionJa: String?
    public let captionEn: String?
    public let author: String
    public let sourceName: String
    public let pageURL: URL?
    public let licence: String
    public let licenceURL: URL?
    public let creditLine: String?
}

public struct PlatinumCriterion: Hashable, Sendable {
    public enum Kind: String, Sendable, CaseIterable {
        case heritage
        case nationalList = "national_list"
        case attendance
        case broadcast
    }

    public let kind: Kind
    public let statementJa: String
    public let statementEn: String
    public let sourceURL: URL?
}

public struct EventDetail: Sendable {
    public let summary: EventSummary
    public let rule: DateRule?
    public let past: [PastDate]
    public let sources: [EventSource]
    public let stories: [Language: EventStory]
    public let photos: [EventPhoto]
    public let platinum: [PlatinumCriterion]
    public let checkedOn: Day?
}

public struct PhotoCredit: Identifiable, Hashable, Sendable {
    public let photo: EventPhoto
    public let eventNameJa: String
    public let eventNameEn: String?

    public var id: Int { photo.id }
}

public struct DataVersion: Hashable, Sendable {
    public let schema: Int
    public let contentHash: String
    public let updatedOn: Day?
}

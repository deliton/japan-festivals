import Foundation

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
    public let credit: StoryCredit
}

public struct StoryCredit: Hashable, Sendable {
    public enum Origin: String, Sendable {
        case own
        case adapted
        case copied
    }

    public let origin: Origin
    public let sourceName: String?
    public let sourceURL: URL?
    public let licence: String
    public let licenceURL: URL?
}

public struct EventFact: Hashable, Sendable {
    public enum Key: String, Sendable, CaseIterable {
        case hours
        case mainMoments = "main_moments"
        case stalls
        case access
        case launchTime = "launch_time"
        case launchLength = "launch_length"
        case shells
        case launchSite = "launch_site"
        case viewingAreas = "viewing_areas"
        case paidSeats = "paid_seats"
        case rainPolicy = "rain_policy"
        case attendance
        case organiser
    }

    public let key: Key
    public let valueJa: String
    public let valueEn: String?
    public let sourceJa: String
    public let sourceEn: String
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
    public let changes: String?
    public let focus: FocusPoint?
    public let takenOn: Day?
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
    public let facts: [EventFact]
    public let alternative: ClosedRange<Day>?
    public let checkedOn: Day?
}

public struct TextCredit: Identifiable, Hashable, Sendable {
    public let id: Int
    public let eventNameJa: String
    public let eventNameEn: String?
    public let language: Language
    public let credit: StoryCredit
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

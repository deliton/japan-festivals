import Foundation

public struct Nearest: Hashable, Sendable {
    public let place: SavedPlace
    public let kilometres: Double
}

public struct RankedEvent: Identifiable, Hashable, Sendable {
    public let event: EventSummary
    public let score: Double
    public let nearest: Nearest?

    public var id: Int { event.id }
}

public struct Ranking: Sendable {
    private static let doubling = 14.0
    private static let otherPlace = 4.0
    private static let unknownKilometres = 500.0
    private static let mostLeft = 14.0
    private static let noDay = 365.0
    private static let last = -1000.0

    public let today: Day
    public let places: [SavedPlace]

    public init(today: Day, places: [SavedPlace]) {
        self.today = today
        self.places = places
    }

    public func rank(_ event: EventSummary) -> RankedEvent {
        RankedEvent(event: event, score: score(event), nearest: nearest(to: event))
    }

    public func nearest(to event: EventSummary) -> Nearest? {
        guard let coordinate = event.place.coordinate else { return nil }
        return places.map { Nearest(place: $0, kilometres: $0.coordinate.kilometres(to: coordinate)) }
            .min { $0.kilometres < $1.kilometres }
    }

    public func score(_ event: EventSummary) -> Double {
        guard event.state != .cancelled else { return Self.last }
        let size = event.rank?.size ?? event.scale.size
        return -(wait(event) + size.days + distance(to: event, size) + doubt(event))
    }

    private func wait(_ event: EventSummary) -> Double {
        if event.isOver(on: today) { return Self.noDay }
        if let start = event.start, let end = event.end {
            return start >= today ? Double(start - today) : min(Self.mostLeft, Double(end - today) / 2)
        }
        return event.yearMonth.map { Double(max(0, $0.last - today)) } ?? Self.noDay
    }

    private func distance(to event: EventSummary, _ size: FestivalSize) -> Double {
        places.map { place in
            let kilometres = event.place.coordinate.map { place.coordinate.kilometres(to: $0) } ?? Self.unknownKilometres
            return Self.doubling * log2(1 + kilometres / size.reach) + (place.slot == .home ? 0 : Self.otherPlace)
        }.min() ?? 0
    }

    private func doubt(_ event: EventSummary) -> Double {
        switch event.state {
        case .confirmed, .cancelled: 0
        case .expected: 3
        case .uncertain: 10
        case .monthOnly: 14
        }
    }
}

struct FestivalSize {
    let days: Double
    let reach: Double
}

extension EventScale {
    fileprivate var size: FestivalSize {
        switch self {
        case .national: FestivalSize(days: 28, reach: 30)
        case .regional: FestivalSize(days: 34, reach: 12)
        case .neighbourhood: FestivalSize(days: 45, reach: 5)
        }
    }
}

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
        guard event.state != .cancelled else { return 0 }
        return 35 * soon(event) + 35 * near(event) + 20 * fame(event) + 10 * certainty(event)
    }

    private func soon(_ event: EventSummary) -> Double {
        let day = event.start ?? event.yearMonth.map { Day(year: $0.year, month: $0.month, day: 15) }
        guard let day, !event.isOver(on: today) else { return 0 }
        return pow(0.5, Double(max(0, day - today)) / 14)
    }

    private func near(_ event: EventSummary) -> Double {
        guard let coordinate = event.place.coordinate else { return 0 }
        let reach: Double =
            switch (event.isPlatinum, event.scale) {
            case (true, _), (_, .national): 200
            case (_, .regional): 25
            case (_, .neighbourhood): 8
            }
        return places.map { place in
            pow(0.5, place.coordinate.kilometres(to: coordinate) / reach) * (place.slot == .home ? 1 : 0.8)
        }.max() ?? 0
    }

    private func fame(_ event: EventSummary) -> Double {
        switch (event.isPlatinum, event.scale) {
        case (true, _), (_, .national): 1
        case (_, .regional): 0.6
        case (_, .neighbourhood): 0.3
        }
    }

    private func certainty(_ event: EventSummary) -> Double {
        switch event.state {
        case .confirmed: 1
        case .expected: 0.75
        case .uncertain: 0.4
        case .monthOnly: 0.15
        case .cancelled: 0
        }
    }
}

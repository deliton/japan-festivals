import Foundation

public enum EventOrder: String, Codable, Sendable, CaseIterable, Identifiable {
    case best
    case date
    case distance

    public var id: String { rawValue }
}

public enum FeedItem: Identifiable, Hashable, Sendable {
    case event(RankedEvent)
    case folded(Day, count: Int)
    case advert(Int)

    public var id: String {
        switch self {
        case .event(let ranked): "event-\(ranked.id)"
        case .folded(let day, _): "folded-\(day.text)"
        case .advert(let index): "advert-\(index)"
        }
    }
}

public struct EventFeed: Sendable {
    public let items: [FeedItem]
    public let isQuietWeek: Bool

    public static let empty = EventFeed(items: [], isQuietWeek: false)
    static let shownPerDay = 3
    static let firstAdvert = 6
    static let advertGap = 12

    public static func make(
        events: [EventSummary], filter: EventFilter, places: [SavedPlace], today: Day, sort: EventOrder
    ) -> EventFeed {
        let period = filter.period.days(from: today)
        let first = max(today, period?.lowerBound ?? today)
        let ranking = Ranking(today: first, places: places)
        let ranked = upcoming(events, filter: filter, places: places, today: today).map { ranking.rank($0) }
        let sorted = ranked.sorted { precedes($0, $1, by: sort, from: first) }
        let isSingleDay = period.map { $0.lowerBound == $0.upperBound } ?? false
        let folded = sort == .distance || isSingleDay ? sorted.map(FeedItem.event) : fold(sorted, from: first)
        return EventFeed(
            items: withAdverts(folded),
            isQuietWeek: filter.isDefault && !places.isEmpty && isQuiet(ranked, today: today)
        )
    }

    public static func count(
        events: [EventSummary], filter: EventFilter, places: [SavedPlace], today: Day
    ) -> Int {
        upcoming(events, filter: filter, places: places, today: today).count
    }

    public static func upcoming(
        _ events: [EventSummary], filter: EventFilter, places: [SavedPlace], today: Day
    ) -> [EventSummary] {
        upcoming(events.filter { filter.accepts($0, places: places, today: today) }, on: today)
    }

    static func upcoming(_ events: [EventSummary], on today: Day) -> [EventSummary] {
        var next: [Int: EventSummary] = [:]
        for event in events where !event.isOver(on: today) && event.state != .cancelled {
            if let known = next[event.eventID], known.sortDay <= event.sortDay { continue }
            next[event.eventID] = event
        }
        return next.values.sorted { $0.id < $1.id }
    }

    private static func precedes(_ left: RankedEvent, _ right: RankedEvent, by sort: EventOrder, from day: Day) -> Bool {
        switch sort {
        case .best: break
        case .date:
            let first = left.event.listPlace(from: day)
            let second = right.event.listPlace(from: day)
            if first != second { return first < second }
        case .distance:
            let near = left.nearest?.kilometres ?? .infinity
            let far = right.nearest?.kilometres ?? .infinity
            if near != far { return near < far }
        }
        return left.score != right.score ? left.score > right.score : left.id < right.id
    }

    private static func fold(_ events: [RankedEvent], from first: Day) -> [FeedItem] {
        func foldDay(_ ranked: RankedEvent) -> Day? {
            guard ranked.event.rank == nil, ranked.event.scale == .neighbourhood else { return nil }
            return ranked.event.listDay(from: first)
        }
        var totals: [Day: Int] = [:]
        for day in events.compactMap(foldDay) { totals[day, default: 0] += 1 }
        var shown: [Day: Int] = [:]
        var items: [FeedItem] = []
        for ranked in events {
            guard let day = foldDay(ranked), let total = totals[day], total > shownPerDay + 1 else {
                items.append(.event(ranked))
                continue
            }
            shown[day, default: 0] += 1
            if shown[day, default: 0] <= shownPerDay {
                items.append(.event(ranked))
            } else if shown[day] == shownPerDay + 1 {
                items.append(.folded(day, count: total - shownPerDay))
            }
        }
        return items
    }

    private static func withAdverts(_ items: [FeedItem]) -> [FeedItem] {
        var result: [FeedItem] = []
        var events = 0
        var next = firstAdvert
        var adverts = 0
        for (index, item) in items.enumerated() {
            result.append(item)
            if case .event = item { events += 1 }
            var isFollowedByFold = false
            if index + 1 < items.count, case .folded = items[index + 1] { isFollowedByFold = true }
            if events >= next, !isFollowedByFold {
                result.append(.advert(adverts))
                adverts += 1
                next = events + advertGap
            }
        }
        return result
    }

    private static func isQuiet(_ events: [RankedEvent], today: Day) -> Bool {
        let week = today...(today + 6)
        return !events.contains { ranked in
            ranked.event.start != nil && ranked.event.overlaps(week)
                && (ranked.nearest?.kilometres ?? .infinity) <= Double(EventFilter.defaultRadius)
        }
    }

    public static func nextNearby(_ events: [EventSummary], places: [SavedPlace], today: Day) -> RankedEvent? {
        let ranking = Ranking(today: today, places: places)
        let dated = upcoming(events, on: today).filter { $0.start != nil }.map { ranking.rank($0) }
        let near = dated.filter { ($0.nearest?.kilometres ?? .infinity) <= Double(EventFilter.defaultRadius) }
        return near.min { precedes($0, $1, by: .date, from: today) }
    }
}

extension EventSummary {
    var sortDay: Day {
        if let start { return start }
        if let yearMonth { return yearMonth.last + 1 }
        return Day(year: year, month: 12, day: 31) + 1
    }

    func listDay(from today: Day) -> Day? {
        guard let start, let end else { return nil }
        return start >= today ? start : end
    }

    fileprivate func listPlace(from today: Day) -> Int {
        listDay(from: today).map { 2 * $0.number } ?? 2 * sortDay.number - 1
    }
}

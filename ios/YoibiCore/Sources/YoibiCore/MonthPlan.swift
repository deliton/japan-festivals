import Foundation

public enum CalendarScope: String, Codable, Sendable, CaseIterable, Identifiable {
    case near
    case all

    public var id: String { rawValue }
}

public struct DayCell: Hashable, Sendable, Identifiable {
    public let day: Day
    public let count: Int
    public let isAllUncertain: Bool
    public let hasConfirmed: Bool
    public let hasFireworks: Bool
    public let platinum: Int
    public let isHoliday: Bool

    public var id: Day { day }
    public var hasEvents: Bool { count >= 1 }

    public static func empty(_ day: Day) -> DayCell {
        DayCell(
            day: day, count: 0, isAllUncertain: false, hasConfirmed: false, hasFireworks: false, platinum: 0,
            isHoliday: false
        )
    }

    public var level: Int {
        switch count {
        case ..<1: 0
        case 1...2: 1
        case 3...9: 2
        case 10...29: 3
        default: 4
        }
    }
}

public struct MonthPlan: Sendable {
    public let month: YearMonth
    public let cells: [DayCell]
    public let undated: [RankedEvent]
    public let yearCounts: [Int]
    public let motif: Motif?
    public let hasAnyKnownEvent: Bool
    public let onlyEvent: EventSummary?

    public var leadingBlanks: Int { month.first.weekday }
    public var total: Int { yearCounts[month.month - 1] }
}

public struct CalendarPlanner: Sendable {
    public let events: [EventSummary]
    public let places: [SavedPlace]
    public let today: Day
    private let scoped: [EventSummary]
    private let national: [EventSummary]

    public init(
        events: [EventSummary], filter: EventFilter, scope: CalendarScope, places: [SavedPlace], today: Day
    ) {
        self.places = places
        self.today = today
        var near = filter
        if scope == .near, filter.places == nil, !places.isEmpty { near.places = Set(PlaceSlot.allCases) }
        if scope == .all { near.places = nil }
        var everywhere = filter
        everywhere.places = nil
        self.events = events
        scoped = events.filter { near.accepts($0, places: places, today: today) }
        national = events.filter { $0.isPlatinum && everywhere.accepts($0, places: places, today: today) }
    }

    public var years: ClosedRange<Int> {
        let years = events.compactMap { $0.start?.year ?? $0.year }
        return min(today.year, years.min() ?? today.year)...max(today.year, years.max() ?? today.year)
    }

    public func plan(for month: YearMonth) -> MonthPlan {
        let range = month.first...month.last
        let inMonth = scoped.filter { $0.start != nil && $0.overlaps(range) }
        let platinum = national.filter { $0.start != nil && $0.overlaps(range) }
        let holidays = Holidays.days(in: month.year)
        let ranking = Ranking(today: today, places: places)
        let known = scoped.filter { $0.state != .cancelled && $0.overlaps(range) }
        return MonthPlan(
            month: month,
            cells: month.days.map { cell($0, inMonth, platinum, holidays) },
            undated: scoped.filter { $0.start == nil && $0.yearMonth == month && $0.state != .cancelled }
                .map { ranking.rank($0) }.sorted { ($1.score, $0.id) < ($0.score, $1.id) },
            yearCounts: (1...12).map { count(in: YearMonth(year: month.year, month: $0)) },
            motif: motif(inMonth + platinum),
            hasAnyKnownEvent: events.contains { $0.state != .cancelled && $0.overlaps(range) },
            onlyEvent: known.count == 1 ? known.first : nil
        )
    }

    public func events(on day: Day) -> [RankedEvent] {
        let ranking = Ranking(today: min(day, max(today, day)), places: places)
        let found = scoped.filter { $0.covers(day) }
        let extra = national.filter { $0.covers(day) && !found.contains($0) }
        return (found + extra).map { ranking.rank($0) }.sorted { ($1.score, $0.id) < ($0.score, $1.id) }
    }

    public func count(on day: Day) -> Int {
        events(on: day).reduce(0) { $0 + ($1.event.state == .cancelled ? 0 : 1) }
    }

    public func nextDay(after day: Day, step: Int) -> Day? {
        let known = scoped + national
        guard let first = known.compactMap(\.start).min(), let last = known.compactMap(\.end).max() else { return nil }
        var candidate = step > 0 ? max(day + step, first) : min(day + step, last)
        while candidate >= first, candidate <= last {
            if known.contains(where: { $0.covers(candidate) && $0.state != .cancelled }) { return candidate }
            candidate += step
        }
        return nil
    }

    private func count(in month: YearMonth) -> Int {
        let range = month.first...month.last
        return scoped.reduce(0) { $0 + ($1.state != .cancelled && $1.overlaps(range) ? 1 : 0) }
    }

    private func cell(
        _ day: Day, _ events: [EventSummary], _ platinum: [EventSummary], _ holidays: Set<Day>
    ) -> DayCell {
        let found = events.filter { $0.covers(day) && $0.state != .cancelled }
        return DayCell(
            day: day, count: found.count,
            isAllUncertain: !found.isEmpty && found.allSatisfy { $0.state == .uncertain },
            hasConfirmed: found.contains { $0.state == .confirmed },
            hasFireworks: found.contains { $0.hasFireworks || $0.type == .fireworks },
            platinum: platinum.filter { $0.covers(day) && $0.state != .cancelled }.count,
            isHoliday: holidays.contains(day)
        )
    }

    private func motif(_ events: [EventSummary]) -> Motif? {
        var counts: [Motif: Int] = [:]
        for event in events where event.motif != .general {
            counts[event.motif, default: 0] += event.isPlatinum ? 10 : 1
        }
        return counts.max { ($0.value, $1.key.rawValue) < ($1.value, $0.key.rawValue) }?.key
    }
}

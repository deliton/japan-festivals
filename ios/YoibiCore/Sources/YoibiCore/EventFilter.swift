import Foundation

public enum Period: Codable, Hashable, Sendable {
    case any
    case today
    case weekend
    case month
    case range(Day, Day)

    public func days(from today: Day) -> ClosedRange<Day>? {
        switch self {
        case .any: return nil
        case .today: return today...today
        case .weekend:
            let saturday = today.weekday == 0 ? today - 1 : today + (6 - today.weekday)
            return max(today, saturday)...(saturday + 1)
        case .month: return today...today.yearMonth.last
        case .range(let start, let end): return min(start, end)...max(start, end)
        }
    }

    func isTooShort(for event: EventSummary) -> Bool {
        guard event.start == nil else { return false }
        switch self {
        case .any, .month: return false
        case .today, .weekend: return true
        case .range(let start, let end): return abs(end - start) < 13
        }
    }
}

public struct EventFilter: Codable, Hashable, Sendable {
    public static let plain = EventFilter()
    public static let radii = [5, 10, 20, 30, 50, 100]
    public static let defaultRadius = 30

    public var types = Set(EventType.allCases)
    public var period = Period.any
    public var places: Set<PlaceSlot>?
    public var radius = EventFilter.defaultRadius
    public var rank: Rank?
    public var includesUncertain = true

    public var isDefault: Bool {
        var plain = self
        plain.radius = Self.defaultRadius
        return plain == EventFilter() || (places == nil && plain == EventFilter())
    }

    public func resolved(for saved: [SavedPlace]) -> EventFilter {
        var result = self
        let known = places?.intersection(saved.map(\.slot)) ?? []
        result.places = known.isEmpty ? nil : known
        return result
    }

    public func merged(with other: EventFilter) -> EventFilter {
        var result = self
        result.types.formIntersection(other.types)
        result.rank = [rank, other.rank].compactMap { $0 }.max()
        result.includesUncertain = includesUncertain && other.includesUncertain
        if other.period != .any { result.period = other.period }
        if let chosen = other.places {
            result.radius = places == nil ? other.radius : min(radius, other.radius)
            result.places = places.map { $0.union(chosen) } ?? chosen
        }
        return result
    }

    public func accepts(_ event: EventSummary, places saved: [SavedPlace], today: Day) -> Bool {
        guard acceptsType(event), acceptsRank(event) else { return false }
        if !includesUncertain, event.state == .uncertain || event.state == .monthOnly { return false }
        if period.isTooShort(for: event) { return false }
        if let days = period.days(from: today), !event.overlaps(days) { return false }
        return acceptsDistance(event, saved)
    }

    private func acceptsType(_ event: EventSummary) -> Bool {
        types.contains(event.type) || (types.contains(.fireworks) && event.hasFireworks)
    }

    private func acceptsRank(_ event: EventSummary) -> Bool {
        guard let rank else { return true }
        return event.rank.map { $0 >= rank } ?? false
    }

    private func acceptsDistance(_ event: EventSummary, _ saved: [SavedPlace]) -> Bool {
        guard let places else { return true }
        let chosen = saved.filter { places.contains($0.slot) }
        guard !chosen.isEmpty else { return true }
        guard let coordinate = event.place.coordinate else { return false }
        return chosen.contains { $0.coordinate.kilometres(to: coordinate) <= Double(radius) }
    }
}

extension EventFilter {
    private enum SavedKeys: String, CodingKey {
        case types, period, places, radius, rank, scales, includesUncertain
    }

    public init(from decoder: Decoder) throws {
        let saved = try decoder.container(keyedBy: SavedKeys.self)
        types = try saved.decode(Set<EventType>.self, forKey: .types)
        period = try saved.decode(Period.self, forKey: .period)
        places = try saved.decodeIfPresent(Set<PlaceSlot>.self, forKey: .places)
        radius = try saved.decode(Int.self, forKey: .radius)
        includesUncertain = try saved.decode(Bool.self, forKey: .includesUncertain)
        let onlyPlatinum = try saved.decodeIfPresent([String].self, forKey: .scales) == ["platinum"]
        rank = try saved.decodeIfPresent(Rank.self, forKey: .rank) ?? (onlyPlatinum ? .gold : nil)
    }
}

public struct FilterChip: Codable, Identifiable, Hashable, Sendable {
    public static let limit = 8

    public enum Preset: String, Codable, Sendable, CaseIterable {
        case weekend
        case nearby
        case fireworks
        case gold = "platinum"
    }

    public let id: UUID
    public var preset: Preset?
    public var name: String?
    public var filter: EventFilter

    public init(id: UUID = UUID(), preset: Preset? = nil, name: String? = nil, filter: EventFilter) {
        self.id = id
        self.preset = preset
        self.name = name
        self.filter = filter
    }

    public static func defaults() -> [FilterChip] {
        [
            FilterChip(preset: .weekend, filter: EventFilter(period: .weekend)),
            FilterChip(preset: .nearby, filter: EventFilter(places: Set(PlaceSlot.allCases))),
            FilterChip(preset: .fireworks, filter: EventFilter(types: [.fireworks])),
        ]
    }

    public func title(_ language: Language) -> String {
        if let name, !name.isEmpty { return name }
        switch preset {
        case .weekend: return language("今週末", "This weekend")
        case .nearby: return language("近く", "Nearby")
        case .fireworks: return language("花火", "Fireworks")
        case .gold: return Rank.gold.title(language)
        case nil: return language("保存した条件", "Saved filter")
        }
    }
}

public struct FilterState: Codable, Hashable, Sendable {
    public private(set) var active: Set<UUID>
    public private(set) var manual: EventFilter?
    private var rank: Rank?

    public init(active: Set<UUID> = [], manual: EventFilter? = nil) {
        self.active = active
        self.manual = manual
    }

    public func effective(_ chips: [FilterChip]) -> EventFilter {
        var result = chips.filter { active.contains($0.id) }
            .reduce(manual ?? EventFilter()) { $0.merged(with: $1.filter) }
        result.rank = rank ?? result.rank
        return result
    }

    public mutating func toggle(_ chip: FilterChip) {
        if active.contains(chip.id) {
            active.remove(chip.id)
        } else {
            active.insert(chip.id)
            if chip.filter.rank != nil { rank = nil }
        }
    }

    public mutating func choose(_ rank: Rank?, chips: [FilterChip]) {
        self.rank = rank
        var edited = effective(chips)
        guard edited.rank != rank else { return }
        edited.rank = rank
        set(edited, chips: chips)
    }

    public mutating func set(_ filter: EventFilter, chips: [FilterChip]) {
        if filter == effective(chips) { return }
        active = []
        rank = nil
        manual = filter.isDefault ? nil : filter
    }

    public mutating func clear() {
        active = []
        rank = nil
        manual = nil
    }
}

public struct Widening: Hashable, Sendable {
    public enum Change: Hashable, Sendable {
        case month
        case anyDate
        case distance(Int)
        case everywhere
        case rank
        case uncertain
        case everything
    }

    public let change: Change
    public let filter: EventFilter

    public static func first(
        for filter: EventFilter, events: [EventSummary], places: [SavedPlace], today: Day
    ) -> Widening? {
        options(for: filter).first {
            EventFeed.count(events: events, filter: $0.filter, places: places, today: today) > 0
        }
    }

    private static func options(for filter: EventFilter) -> [Widening] {
        var options: [Widening] = []
        func add(_ change: Change, _ edit: (inout EventFilter) -> Void) {
            var wider = filter
            edit(&wider)
            if wider != filter { options.append(Widening(change: change, filter: wider)) }
        }
        if filter.period == .today || filter.period == .weekend { add(.month) { $0.period = .month } }
        if filter.period != .any { add(.anyDate) { $0.period = .any } }
        if filter.places != nil {
            if filter.radius < 100 { add(.distance(100)) { $0.radius = 100 } }
            add(.everywhere) { $0.places = nil }
        }
        if filter.rank != nil { add(.rank) { $0.rank = nil } }
        if !filter.includesUncertain { add(.uncertain) { $0.includesUncertain = true } }
        add(.everything) { $0 = EventFilter() }
        return options
    }
}

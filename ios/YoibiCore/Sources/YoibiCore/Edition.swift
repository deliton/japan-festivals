import Foundation

public protocol Dated {
    var year: Int { get }
    var start: Day? { get }
    var end: Day? { get }
    var month: Int? { get }
    var state: DateState { get }
}

extension Dated {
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
}

public struct FestivalDay: Dated, Identifiable, Hashable, Sendable {
    public let id: Int
    public let year: Int
    public let start: Day?
    public let end: Day?
    public let month: Int?
    public let state: DateState
}

public struct Edition: Hashable, Sendable {
    private static let sameSeason = 31

    public let days: [FestivalDay]

    public init(of year: Int, among known: [FestivalDay]) {
        let sorted = known.sorted { Self.place($0) < Self.place($1) }
        guard var from = sorted.firstIndex(where: { $0.year == year }),
            var upTo = sorted.lastIndex(where: { $0.year == year })
        else {
            days = []
            return
        }
        while from > 0, Self.follows(sorted[from], after: sorted[from - 1]) { from -= 1 }
        while upTo + 1 < sorted.count, Self.follows(sorted[upTo + 1], after: sorted[upTo]) { upTo += 1 }
        days = Array(sorted[from...upTo])
    }

    public var isSeveral: Bool { days.count > 1 }

    public func next(on today: Day) -> FestivalDay? {
        days.first { $0.state != .cancelled && !$0.isOver(on: today) }
    }

    private static func place(_ day: FestivalDay) -> (Int, Int) {
        ((day.end ?? day.yearMonth?.last)?.number ?? .max, day.id)
    }

    private static func follows(_ day: FestivalDay, after before: FestivalDay) -> Bool {
        guard let end = before.end, let start = day.start else { return false }
        return start - end <= sameSeason
    }
}

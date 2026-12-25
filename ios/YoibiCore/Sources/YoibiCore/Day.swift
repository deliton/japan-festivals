import Foundation

public struct Day: Hashable, Comparable, Sendable, Codable {
    public let number: Int

    public init(number: Int) {
        self.number = number
    }

    public init(year: Int, month: Int, day: Int) {
        let shifted = month <= 2 ? year - 1 : year
        let era = (shifted >= 0 ? shifted : shifted - 399) / 400
        let yearOfEra = shifted - era * 400
        let dayOfYear = (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5 + day - 1
        let dayOfEra = yearOfEra * 365 + yearOfEra / 4 - yearOfEra / 100 + dayOfYear
        number = era * 146_097 + dayOfEra - 719_468
    }

    public init?(_ text: String) {
        let parts = text.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 3, parts[0].count == 4, parts[1].count == 2, parts[2].count == 2,
            let year = Int(parts[0]), let month = Int(parts[1]), let day = Int(parts[2]),
            (1...12).contains(month), (1...Day.length(ofMonth: month, year: year)).contains(day)
        else { return nil }
        self.init(year: year, month: month, day: day)
    }

    public init(_ date: Date) {
        number = Int(((date.timeIntervalSince1970 + 9 * 3600) / 86_400).rounded(.down))
    }

    public var noonInJapan: Date {
        Date(timeIntervalSince1970: Double(number) * 86_400 + 3 * 3600)
    }

    public var parts: DayParts {
        let shifted = number + 719_468
        let era = (shifted >= 0 ? shifted : shifted - 146_096) / 146_097
        let dayOfEra = shifted - era * 146_097
        let yearOfEra = (dayOfEra - dayOfEra / 1460 + dayOfEra / 36_524 - dayOfEra / 146_096) / 365
        let dayOfYear = dayOfEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
        let shiftedMonth = (5 * dayOfYear + 2) / 153
        let day = dayOfYear - (153 * shiftedMonth + 2) / 5 + 1
        let month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9
        return DayParts(year: yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month: month, day: day)
    }

    public var year: Int { parts.year }
    public var month: Int { parts.month }
    public var day: Int { parts.day }

    public var weekday: Int {
        let value = (number + 4) % 7
        return value < 0 ? value + 7 : value
    }

    public var text: String {
        let parts = parts
        return "\(parts.year)-\(Day.padded(parts.month))-\(Day.padded(parts.day))"
    }

    public var yearMonth: YearMonth {
        YearMonth(year: year, month: month)
    }

    public static func padded(_ value: Int) -> String {
        value < 10 ? "0\(value)" : "\(value)"
    }

    public static func length(ofMonth month: Int, year: Int) -> Int {
        switch month {
        case 2: (year % 4 == 0 && year % 100 != 0) || year % 400 == 0 ? 29 : 28
        case 4, 6, 9, 11: 30
        default: 31
        }
    }

    public static func += (day: inout Day, count: Int) { day = day + count }
    public static func < (left: Day, right: Day) -> Bool { left.number < right.number }
    public static func + (day: Day, count: Int) -> Day { Day(number: day.number + count) }
    public static func - (day: Day, count: Int) -> Day { Day(number: day.number - count) }
    public static func - (left: Day, right: Day) -> Int { left.number - right.number }
}

public struct DayParts: Hashable, Sendable {
    public let year: Int
    public let month: Int
    public let day: Int
}

public struct YearMonth: Hashable, Comparable, Sendable, Codable {
    public let year: Int
    public let month: Int

    public init(year: Int, month: Int) {
        self.year = year
        self.month = month
    }

    public var index: Int { year * 12 + month - 1 }
    public var first: Day { Day(year: year, month: month, day: 1) }
    public var length: Int { Day.length(ofMonth: month, year: year) }
    public var last: Day { first + (length - 1) }
    public var days: [Day] { (0..<length).map { first + $0 } }

    public func adding(_ count: Int) -> YearMonth {
        let value = index + count
        return YearMonth(year: Int((Double(value) / 12).rounded(.down)), month: ((value % 12) + 12) % 12 + 1)
    }

    public static func < (left: YearMonth, right: YearMonth) -> Bool { left.index < right.index }
}

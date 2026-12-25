import Foundation

public enum Holidays {
    public static func days(in year: Int) -> Set<Day> {
        var days = Set(fixed.map { Day(year: year, month: $0.month, day: $0.day) })
        days.formUnion(mondays.map { nthMonday($0.nth, month: $0.month, year: year) })
        days.insert(Day(year: year, month: 3, day: equinox(year, base: 20.8431)))
        days.insert(Day(year: year, month: 9, day: equinox(year, base: 23.2488)))
        let named = days
        for day in named.sorted() where day.weekday == 0 {
            var substitute = day + 1
            while days.contains(substitute) { substitute += 1 }
            days.insert(substitute)
        }
        for day in named where named.contains(day + 2) && !days.contains(day + 1) && (day + 1).weekday != 0 {
            days.insert(day + 1)
        }
        return days
    }

    private static let fixed: [(month: Int, day: Int)] = [
        (1, 1), (2, 11), (2, 23), (4, 29), (5, 3), (5, 4), (5, 5), (8, 11), (11, 3), (11, 23),
    ]
    private static let mondays: [(nth: Int, month: Int)] = [(2, 1), (3, 7), (3, 9), (2, 10)]

    private static func nthMonday(_ nth: Int, month: Int, year: Int) -> Day {
        let first = Day(year: year, month: month, day: 1)
        return first + ((8 - first.weekday) % 7 + (nth - 1) * 7)
    }

    private static func equinox(_ year: Int, base: Double) -> Int {
        let passed = Double(year - 1980)
        return Int(base + 0.242194 * passed) - (year - 1980) / 4
    }
}

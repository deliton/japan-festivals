import Foundation
import Testing

@testable import YoibiCore

struct DayTests {
    @Test func readsAndWritesDates() throws {
        let day = try #require(Day("2027-10-09"))
        #expect(day.text == "2027-10-09")
        #expect(day.weekday == 6)
        #expect((day + 23).text == "2027-11-01")
        #expect(Day("2028-02-29") != nil)
        for wrong in ["2027-02-29", "2027-13-01", "2027-1-1", "", "abcd-ef-gh"] { #expect(Day(wrong) == nil) }
    }

    @Test func everyDayOfFourYearsRoundTrips() {
        var day = Day(year: 2026, month: 1, day: 1)
        for _ in 0..<1461 {
            #expect(Day(day.text) == day)
            day += 1
        }
        #expect(day.text == "2030-01-01")
    }

    @Test func usesTheClockOfJapan() throws {
        let evening = try #require(ISO8601DateFormatter().date(from: "2027-10-08T15:30:00Z"))
        #expect(Day(evening).text == "2027-10-09")
        #expect(Day(Day(year: 2027, month: 10, day: 9).noonInJapan).text == "2027-10-09")
    }

    @Test func movesBetweenMonths() {
        let december = YearMonth(year: 2027, month: 12)
        #expect(december.adding(1) == YearMonth(year: 2028, month: 1))
        #expect(december.adding(-12) == YearMonth(year: 2026, month: 12))
        #expect(YearMonth(year: 2028, month: 2).length == 29)
        #expect(december.days.count == 31)
    }

    @Test func knowsTheHolidaysOf2026And2027() {
        #expect(
            Holidays.days(in: 2027).sorted().map(\.text) == [
                "2027-01-01", "2027-01-11", "2027-02-11", "2027-02-23", "2027-03-21", "2027-03-22", "2027-04-29",
                "2027-05-03", "2027-05-04", "2027-05-05", "2027-07-19", "2027-08-11", "2027-09-20", "2027-09-23",
                "2027-10-11", "2027-11-03", "2027-11-23",
            ]
        )
        #expect(
            Holidays.days(in: 2026).filter { $0.month == 5 || $0.month == 9 }.sorted().map(\.text) == [
                "2026-05-03", "2026-05-04", "2026-05-05", "2026-05-06", "2026-09-21", "2026-09-22", "2026-09-23",
            ]
        )
    }
}

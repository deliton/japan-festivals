import Testing

@testable import YoibiCore

struct EditionTests {
    private static func day(
        _ id: Int, _ start: String, _ end: String? = nil, _ state: DateState = .confirmed
    ) throws -> FestivalDay {
        let first = try #require(Day(start))
        let last = try #require(Day(end ?? start))
        return FestivalDay(id: id, year: first.year, start: first, end: last, month: first.month, state: state)
    }

    private static func month(_ id: Int, _ month: Int?, of year: Int) -> FestivalDay {
        FestivalDay(id: id, year: year, start: nil, end: nil, month: month, state: .monthOnly)
    }

    private static func september() throws -> Edition {
        try Edition(
            of: 2027,
            among: [
                day(3, "2027-09-25", "2027-09-26", .expected), day(1, "2027-09-15"), day(9, "2026-09-25"),
                day(2, "2027-09-23", nil, .uncertain),
            ]
        )
    }

    @Test func everyDayOfTheYearComesInOrder() throws {
        let edition = try Self.september()
        #expect(edition.days.map(\.id) == [1, 2, 3])
        #expect(edition.isSeveral)
        #expect(!Edition(of: 2026, among: try [Self.day(9, "2026-09-25"), Self.day(1, "2027-09-15")]).isSeveral)
        #expect(Edition(of: 2030, among: edition.days).days.isEmpty)
    }

    @Test func aSeasonAcrossTheNewYearStaysTogether() throws {
        let days = try [
            Self.day(1, "2026-11-01"), Self.day(2, "2026-12-13"), Self.day(3, "2026-12-30"), Self.day(4, "2027-01-03"),
            Self.day(5, "2027-02-07"), Self.day(6, "2028-02-06"),
        ]
        #expect(Edition(of: 2027, among: days).days.map(\.id) == [2, 3, 4, 5])
        #expect(Edition(of: 2026, among: days).days.map(\.id) == [1, 2, 3, 4])
    }

    @Test func aMonthWithoutADayComesAfterTheDaysOfThatMonth() throws {
        let days = try [
            Self.month(1, nil, of: 2027), Self.month(2, 7, of: 2027), Self.day(3, "2027-07-18"),
            Self.day(4, "2026-12-30"),
        ]
        #expect(Edition(of: 2027, among: days).days.map(\.id) == [3, 2, 1])
    }

    @Test func theNextDayIsNeverOverNorCancelled() throws {
        let days = try [
            Self.day(1, "2027-10-04"), Self.day(2, "2027-10-05", nil, .cancelled), Self.day(3, "2027-10-09"),
        ]
        let edition = Edition(of: 2027, among: days)
        #expect(edition.next(on: Fixture.today)?.id == 3)
        #expect(edition.next(on: Day(year: 2027, month: 10, day: 10)) == nil)
    }

    @Test func eachDaySaysWhereItStands() throws {
        let edition = try Self.september()
        func marks(_ day: Int, _ language: Language) -> [String?] {
            let text = EventText(language: language, today: Day(year: 2027, month: 9, day: day))
            return edition.days.map { text.mark($0, in: edition) }
        }
        #expect(marks(1, .japanese) == ["次回", nil, nil])
        #expect(marks(15, .japanese) == ["開催中", nil, nil])
        #expect(marks(23, .japanese) == ["終了", "次回", nil])
        #expect(marks(26, .japanese) == ["終了", "終了", "例年なら今日"])
        #expect(marks(27, .english) == ["Over", "Over", "Over"])
        #expect(marks(15, .english) == ["On now", nil, nil])
        #expect(marks(25, .english) == ["Over", "Over", "Usually today"])
        #expect(marks(16, .english) == ["Over", "Next", nil])
    }

    @Test func theYearIsWrittenOnlyWhenTheDaysCrossIt() throws {
        let japanese = EventText(language: .japanese, today: Day(year: 2026, month: 12, day: 28))
        let english = EventText(language: .english, today: Day(year: 2026, month: 12, day: 28))
        let edition = try Self.september()
        #expect(japanese.list(edition) == "9月15日(水)、9月23日(木)ごろ、9月25日(土)〜26日(日)")
        #expect(english.list(edition) == "Wed, Sep 15; Around Thu, Sep 23; Sat, Sep 25 – Sun, Sep 26")
        let winter = try Edition(of: 2027, among: [Self.day(1, "2026-12-30"), Self.day(2, "2027-01-03")])
        #expect(japanese.list(winter) == "12月30日(水)、2027年1月3日(日)")
        #expect(english.list(winter) == "Wed, Dec 30; Sun, Jan 3, 2027")
    }
}

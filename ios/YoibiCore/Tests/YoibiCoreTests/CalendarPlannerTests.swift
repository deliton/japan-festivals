import Testing

@testable import YoibiCore

struct CalendarPlannerTests {
    private let october = YearMonth(year: 2027, month: 10)

    private func near(_ id: Int, _ start: String, end: String? = nil, state: DateState = .expected) -> EventSummary {
        Fixture.event(id, start: start, end: end, state: state, at: Fixture.coordinate(3, southOf: Fixture.home))
    }

    private func planner(_ events: [EventSummary], _ scope: CalendarScope = .near) -> CalendarPlanner {
        CalendarPlanner(
            events: events, filter: EventFilter(), scope: scope, places: Fixture.places, today: Fixture.today
        )
    }

    @Test func countsEveryDayOfAnEvent() {
        let plan = planner([near(1, "2027-10-09", end: "2027-10-11"), near(2, "2027-10-10", state: .confirmed)])
            .plan(for: october)
        #expect(plan.cells.count == 31)
        #expect(plan.leadingBlanks == 5)
        #expect(plan.cells[8].count == 1)
        #expect(plan.cells[9].count == 2)
        #expect(plan.cells[9].hasConfirmed)
        #expect(plan.cells[10].isHoliday)
        #expect(plan.total == 2)
    }

    @Test func outlinesDaysThatAreAllUncertain() {
        let plan = planner([near(1, "2027-10-05", state: .uncertain), near(2, "2027-10-06", state: .cancelled)])
            .plan(for: october)
        #expect(plan.cells[4].isAllUncertain)
        #expect(!plan.cells[5].hasEvents)
        #expect(!plan.cells[5].isAllUncertain)
    }

    @Test func platinumCountsFromAllOfJapan() {
        let far = Fixture.event(1, at: Coordinate(latitude: 43, longitude: 141)) { $0.isPlatinum = true }
        let cell = planner([far]).plan(for: october).cells[8]
        #expect(!cell.hasEvents)
        #expect(cell.platinum == 1)
        #expect(planner([far]).events(on: Day(year: 2027, month: 10, day: 9)).count == 1)
        #expect(planner([far], .all).plan(for: october).cells[8].count == 1)
    }

    @Test func undatedEventsWaitUnderTheMonth() {
        let undated = Fixture.event(1, start: nil, state: .monthOnly, at: Fixture.home.coordinate) { $0.month = 10 }
        let plan = planner([undated]).plan(for: october)
        #expect(plan.undated.map(\.id) == [1])
        #expect(plan.cells.allSatisfy { !$0.hasEvents })
        #expect(plan.total == 1)
    }

    @Test func findsTheNextDayWithEvents() {
        let planner = planner([near(1, "2027-10-05"), near(2, "2027-10-14")])
        let day = Day(year: 2027, month: 10, day: 13)
        #expect(planner.nextDay(after: day, step: 1)?.day == 14)
        #expect(planner.nextDay(after: day, step: -1)?.day == 5)
        #expect(planner.nextDay(after: Day(year: 2027, month: 10, day: 14), step: 1) == nil)
    }

    @Test func lanternsFillInFiveSteps() {
        func level(_ count: Int) -> Int {
            DayCell(
                day: Fixture.today, count: count, isAllUncertain: false, hasConfirmed: false, hasFireworks: false,
                platinum: 0, isHoliday: false
            ).level
        }
        #expect([0, 1, 2, 3, 9, 10, 29, 30, 300].map(level) == [0, 1, 1, 2, 2, 3, 3, 4, 4])
    }
}

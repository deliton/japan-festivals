import Testing

@testable import YoibiCore

struct EventFeedTests {
    private func feed(
        _ events: [EventSummary], _ filter: EventFilter = EventFilter(), sort: EventOrder = .best,
        places: [SavedPlace] = Fixture.places
    ) -> EventFeed {
        EventFeed.make(events: events, filter: filter, places: places, today: Fixture.today, sort: sort)
    }

    private func near(_ id: Int, _ start: String = "2027-10-09", kilometres: Double = 1) -> EventSummary {
        Fixture.event(id, start: start, at: Fixture.coordinate(kilometres, southOf: Fixture.home))
    }

    @Test func foldsACrowdedDayAfterThree() {
        let events = (1...40).map { near($0, kilometres: Double($0) / 10) }
        let result = feed(events)
        #expect(result.items.count == 4)
        #expect(result.items.last == .folded(Day(year: 2027, month: 10, day: 9), count: 37))
    }

    @Test func aSingleDayIsNeverFolded() {
        let day = Day(year: 2027, month: 10, day: 9)
        let result = feed((1...10).map { near($0) }, EventFilter(period: .range(day, day)))
        #expect(!result.items.contains { if case .folded = $0 { true } else { false } })
    }

    @Test func putsTheAdvertAfterTheSixthEventAndEveryTwelve() {
        let events = (1...40).map { near($0, (Fixture.today + $0).text) }
        let adverts = feed(events).items.enumerated().compactMap { index, item in
            if case .advert = item { index } else { nil }
        }
        #expect(adverts == [6, 19, 32])
    }

    @Test func theAdvertWaitsForTheFoldedRow() {
        let single = [near(1, "2027-10-06"), near(2, "2027-10-06"), near(3, "2027-10-07")]
        let result = feed(single + (10...20).map { near($0) } + [near(30, "2027-12-20")])
        let kinds = result.items.map { String($0.id.prefix(6)) }
        #expect(kinds == Array(repeating: "event-", count: 6) + ["folded", "advert", "event-"])
    }

    @Test func leavesOutWhatIsOverOrCancelledAndRepeatsNoEvent() {
        let next = Fixture.event(5, start: "2028-10-09") { $0.event = 1 }
        let events = [near(1), next, near(2, "2027-10-04"), Fixture.event(3, state: .cancelled)]
        #expect(feed(events).items.map(\.id) == ["event-1"])
    }

    @Test func sortsByDateAndDistance() {
        let events = [
            near(1, "2027-10-20", kilometres: 1), near(2, "2027-10-07", kilometres: 9), near(3, kilometres: 4),
        ]
        #expect(feed(events, sort: .date).items.map(\.id) == ["event-2", "event-3", "event-1"])
        #expect(feed(events, sort: .distance).items.map(\.id) == ["event-1", "event-3", "event-2"])
    }

    @Test func monthOnlyComesAfterTheDatesOfItsMonth() {
        let undated = Fixture.event(1, start: nil, state: .monthOnly) { $0.month = 10 }
        let events = [undated, near(2, "2027-10-31"), near(3, "2027-11-02")]
        #expect(feed(events, sort: .date).items.map(\.id) == ["event-2", "event-1", "event-3"])
    }

    @Test func whatHasBegunStandsAtItsLastDay() {
        let running = Fixture.event(1, start: "2027-08-20", end: "2027-10-20")
        let events = [running, near(2, "2027-10-07"), near(3, "2027-10-31")]
        #expect(feed(events, sort: .date).items.map(\.id) == ["event-2", "event-1", "event-3"])
    }

    @Test func aChosenPeriodIsRankedFromItsFirstDay() {
        let days = Day(year: 2028, month: 7, day: 1)...Day(year: 2028, month: 7, day: 31)
        let period = EventFilter(period: .range(days.lowerBound, days.upperBound))
        let soon = Fixture.event(1, start: "2028-07-02", state: .confirmed)
        let later = Fixture.event(2, start: "2028-07-20", state: .confirmed)
        let running = Fixture.event(3, start: "2028-06-10", end: "2028-07-10", state: .confirmed)
        #expect(feed([later, running, soon], period).items.map(\.id) == ["event-1", "event-3", "event-2"])
        #expect(feed([later, running, soon], period, sort: .date).items.map(\.id) == ["event-1", "event-3", "event-2"])
    }

    @Test func aQuietWeekNamesTheNextEvent() {
        let events = [near(1, "2027-11-09"), near(2, "2027-11-20"), near(3, "2027-10-06", kilometres: 90)]
        #expect(feed(events).isQuietWeek)
        #expect(!feed(events, places: []).isQuietWeek)
        #expect(!feed(events + [near(4, "2027-10-11")]).isQuietWeek)
        let next = EventFeed.nextNearby(events, places: Fixture.places, today: Fixture.today)
        #expect(next?.id == 1)
    }
}

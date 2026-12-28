import Foundation
import Testing

@testable import YoibiCore

struct EventFilterTests {
    private func accepts(_ filter: EventFilter, _ event: EventSummary) -> Bool {
        filter.accepts(event, places: Fixture.places, today: Fixture.today)
    }

    @Test func periodsFollowTheDay() {
        #expect(
            Period.weekend.days(from: Fixture.today) == Day(
                year: 2027, month: 10, day: 9)...Day(year: 2027, month: 10, day: 10))
        let sunday = Day(year: 2027, month: 10, day: 10)
        #expect(Period.weekend.days(from: sunday) == sunday...sunday)
        #expect(Period.month.days(from: Fixture.today)?.upperBound.text == "2027-10-31")
        #expect(Period.any.days(from: Fixture.today) == nil)
    }

    @Test func filtersByTypeRankAndState() {
        let festival = Fixture.event(1)
        let fireworks = Fixture.event(2, state: .uncertain) {
            $0.type = .fireworks
            $0.rank = .silver
        }
        #expect(accepts(EventFilter(types: [.fireworks]), fireworks))
        #expect(!accepts(EventFilter(types: [.fireworks]), festival))
        #expect(!accepts(EventFilter(rank: .bronze), festival))
        #expect(accepts(EventFilter(rank: .bronze), fireworks))
        #expect(accepts(EventFilter(rank: .silver), fireworks))
        #expect(!accepts(EventFilter(rank: .gold), fireworks))
        #expect(EventFilter(rank: .bronze).merged(with: EventFilter(rank: .gold)).rank == .gold)
        #expect(EventFilter(rank: .bronze).merged(with: EventFilter()).rank == .bronze)
        #expect(!accepts(EventFilter(includesUncertain: false), fireworks))
    }

    @Test func aShortPeriodLeavesOutEventsWithoutADay() {
        let undated = Fixture.event(1, start: nil, state: .monthOnly) { $0.month = 10 }
        let (first, last) = (Day(year: 2027, month: 10, day: 1), Day(year: 2027, month: 10, day: 31))
        #expect(!accepts(EventFilter(period: .today), undated))
        #expect(!accepts(EventFilter(period: .weekend), undated))
        #expect(!accepts(EventFilter(period: .range(first, first + 3)), undated))
        #expect(accepts(EventFilter(period: .month), undated))
        #expect(accepts(EventFilter(period: .range(first, last)), undated))
    }

    @Test func distanceNeedsAPositionOnlyWhenAsked() {
        let far = Fixture.event(1, at: Fixture.coordinate(40, southOf: Fixture.home))
        let nearby = EventFilter(places: [.home])
        #expect(!accepts(nearby, far))
        #expect(!accepts(nearby, Fixture.event(2)))
        #expect(accepts(EventFilter(), Fixture.event(2)))
        #expect(accepts(EventFilter(places: [.home], radius: 50), far))
    }

    @Test func chipsAddUpAndTheSheetReplacesThem() throws {
        let chips = FilterChip.defaults()
        var state = FilterState()
        state.toggle(try #require(chips.first { $0.preset == .weekend }))
        state.toggle(try #require(chips.first { $0.preset == .fireworks }))
        let both = state.effective(chips)
        #expect(both.period == .weekend)
        #expect(both.types == [.fireworks])
        state.set(both, chips: chips)
        #expect(state.active.count == 2)
        state.set(EventFilter(period: .month), chips: chips)
        #expect(state.active.isEmpty)
        #expect(state.effective(chips) == EventFilter(period: .month))
        state.clear()
        #expect(state.effective(chips).isDefault)
    }

    @Test func aRankKeepsTheChipsAndAllTakesItAway() throws {
        let chips = FilterChip.defaults() + [FilterChip(name: "Gold", filter: EventFilter(rank: .gold))]
        var state = FilterState()
        state.toggle(try #require(chips.first { $0.preset == .fireworks }))
        state.choose(.silver, chips: chips)
        #expect(state.active.count == 1)
        #expect(state.effective(chips) == EventFilter(types: [.fireworks], rank: .silver))
        state.choose(nil, chips: chips)
        #expect(state.effective(chips) == EventFilter(types: [.fireworks]))
        state.choose(.silver, chips: chips)
        state.toggle(try #require(chips.last))
        #expect(state.effective(chips) == EventFilter(types: [.fireworks], rank: .gold))
        state.toggle(try #require(chips.last))
        #expect(state.effective(chips) == EventFilter(types: [.fireworks]))
        state.toggle(try #require(chips.last))
        state.choose(nil, chips: chips)
        #expect(state.effective(chips) == EventFilter(types: [.fireworks]))
    }

    @Test func savesAndReadsChips() throws {
        let chips =
            FilterChip.defaults() + [
                FilterChip(
                    name: "週末の祭り",
                    filter: EventFilter(types: [.matsuri], period: .range(Fixture.today, Fixture.today + 3)))
            ]
        let copy = try JSONDecoder().decode([FilterChip].self, from: JSONEncoder().encode(chips))
        #expect(copy == chips)
        #expect(copy.last?.title(.english) == "週末の祭り")
        #expect(copy.first?.title(.english) == "This weekend")
    }

    @Test func offersTheSmallestWideningThatHelps() {
        let later = Fixture.event(1, start: "2027-10-25", at: Fixture.coordinate(1, southOf: Fixture.home)) {
            $0.type = .fireworks
        }
        let filter = EventFilter(types: [.fireworks], period: .weekend, places: [.home])
        func first(_ events: [EventSummary]) -> Widening? {
            Widening.first(for: filter, events: events, places: Fixture.places, today: Fixture.today)
        }
        #expect(first([later])?.change == .month)
        #expect(first([Fixture.event(2, at: Fixture.coordinate(1, southOf: Fixture.home))])?.change == .everything)
        #expect(first([]) == nil)
    }
}

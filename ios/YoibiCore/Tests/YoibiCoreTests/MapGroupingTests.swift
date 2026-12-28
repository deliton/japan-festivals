import Testing

@testable import YoibiCore

struct MapGroupingTests {
    private func grid(_ side: Int, step: Double) -> [EventSummary] {
        (0..<side * side).map { index in
            Fixture.event(
                index + 1,
                at: Coordinate(
                    latitude: 34.6 + Double(index / side) * step, longitude: 135 + Double(index % side) * step
                )
            )
        }
    }

    @Test func keepsEveryEventAtEveryZoom() {
        let events = grid(20, step: 0.01)
        let grouping = MapGrouping(events: events)
        for zoom in stride(from: 3.0, through: 16, by: 1) {
            #expect(grouping.groups(zoom: zoom).reduce(0) { $0 + $1.events.count } == events.count)
        }
        #expect(grouping.groups(zoom: 4).count == 1)
        #expect(grouping.groups(zoom: 15).count == events.count)
    }

    @Test func goldStaysOutOfOrdinaryGroups() {
        let famous = Fixture.event(900, at: Coordinate(latitude: 34.61, longitude: 135.01)) { $0.rank = .gold }
        let groups = MapGrouping(events: grid(5, step: 0.01) + [famous]).groups(zoom: 5)
        #expect(groups.count == 2)
        #expect(groups.contains { $0.rank == .gold && $0.events.count == 1 })
    }

    @Test func aGroupHasARankOnlyWhenAllItsEventsHaveOne() {
        func groups(_ ranks: [Rank?]) -> [MapGroup] {
            let events = ranks.enumerated().map { index, rank in
                Fixture.event(index + 1, at: Coordinate(latitude: 34.6, longitude: 135 + Double(index) * 0.01)) {
                    $0.rank = rank
                }
            }
            return MapGrouping(events: events).groups(zoom: 5)
        }
        #expect(groups([.bronze, .silver]).map(\.rank) == [.silver])
        #expect(groups([.silver, nil]).map(\.rank) == [nil])
    }

    @Test func eventsAtOneSpotShareAPin() {
        let spot = Coordinate(latitude: 34.6, longitude: 135)
        let groups = MapGrouping(events: [Fixture.event(1, at: spot), Fixture.event(2, at: spot)]).groups(zoom: 16)
        #expect(groups.count == 1)
        #expect(groups.first?.isSameSpot == true)
    }

    @Test func leavesOutCancelledAndUnplaced() {
        let cancelled = Fixture.event(1, state: .cancelled, at: Coordinate(latitude: 34.6, longitude: 135))
        #expect(MapGrouping(events: [cancelled, Fixture.event(2)]).isEmpty)
    }
}

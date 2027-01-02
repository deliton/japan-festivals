import Foundation
import Testing

@testable import YoibiCore

struct RankingTests {
    private let ranking = Ranking(today: Fixture.today, places: Fixture.places)

    @Test func agreesWithTheSharedCases() throws {
        let shared = try SharedOrder.read()
        #expect(!shared.cases.isEmpty)
        for item in shared.cases {
            let today = try #require(Day(item.today))
            let places = try shared.saved(item.places)
            let events = shared.events.map(\.summary)
            let feed = { (sort: EventOrder) -> [RankedEvent] in
                EventFeed.make(
                    events: events, filter: EventFilter(), places: places, today: today, sort: sort
                ).items.compactMap { if case .event(let ranked) = $0 { ranked } else { nil } }
            }
            let best = feed(.best)
            #expect(best.map(\.id) == item.best, "\(item.today) \(item.places)")
            #expect(feed(.date).map(\.id) == item.date, "\(item.today) \(item.places)")
            #expect(zip(best, item.days).allSatisfy { abs($0.score + $1) < 0.5 })
        }
    }

    @Test func goldOfTenMonthsFromNowWaitsForItsTime() {
        let nearHome = Fixture.coordinate(1, southOf: Fixture.home)
        let gold = Fixture.event(1, start: "2028-08-05", state: .confirmed, at: nearHome) { $0.rank = .gold }
        let small = Fixture.event(
            2, start: "2028-02-05", state: .uncertain, at: Coordinate(latitude: 43.06, longitude: 141.35)
        )
        #expect(ranking.score(small) > ranking.score(gold))
    }

    @Test func aRankCountsAsNearFromFarther() {
        let coordinate = Coordinate(latitude: 36.14, longitude: 137.26)
        let scores = [nil, .bronze, .silver, .gold].map { rank in
            ranking.score(Fixture.event(1, at: coordinate) { $0.rank = rank })
        }
        #expect(scores == scores.sorted())
        #expect(Set(scores).count == scores.count)
    }

    @Test func cancelledIsNeverRanked() {
        let farAway = Fixture.event(2, start: "2029-10-09", state: .uncertain)
        #expect(ranking.score(Fixture.event(1, state: .cancelled)) < ranking.score(farAway))
    }

    @Test func findsTheNearestPlace() throws {
        let event = Fixture.event(1, at: Fixture.coordinate(2, southOf: Fixture.second))
        let nearest = try #require(ranking.rank(event).nearest)
        #expect(nearest.place == Fixture.second)
        #expect(abs(nearest.kilometres - 2) < 0.05)
        #expect(ranking.rank(Fixture.event(2)).nearest == nil)
    }
}

private struct SharedOrder: Decodable {
    struct Place: Decodable {
        let name: String
        let lat: Double
        let lon: Double
    }

    struct Festival: Decodable {
        let id: Int
        let scale: EventScale
        let rank: Int
        let state: DateState
        let start: String?
        let end: String?
        let year: Int
        let month: Int
        let lat: Double?
        let lon: Double?

        var summary: EventSummary {
            let coordinate = lat.flatMap { lat in lon.map { Coordinate(latitude: lat, longitude: $0) } }
            return Fixture.event(id, start: start, state: state, at: coordinate) {
                $0.end = end
                $0.scale = scale
                $0.rank = Rank(rawValue: rank)
                $0.year = year
                $0.month = month
            }
        }
    }

    struct Case: Decodable {
        let today: String
        let places: [String]
        let best: [Int]
        let date: [Int]
        let days: [Double]
    }

    let places: [Place]
    let events: [Festival]
    let cases: [Case]

    static func read() throws -> SharedOrder {
        let file = Fixture.repository.appendingPathComponent("data/ranking-cases.json")
        return try JSONDecoder().decode(SharedOrder.self, from: Data(contentsOf: file))
    }

    func saved(_ names: [String]) throws -> [SavedPlace] {
        try zip(PlaceSlot.allCases, names).map { slot, name in
            let place = try #require(places.first { $0.name == name })
            return SavedPlace(slot: slot, name: name, latitude: place.lat, longitude: place.lon)
        }
    }
}

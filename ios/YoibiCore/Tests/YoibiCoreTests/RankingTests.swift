import Testing

@testable import YoibiCore

struct RankingTests {
    private let ranking = Ranking(today: Fixture.today, places: Fixture.places)

    @Test func matchesTheWorkedExampleOfTheBrief() {
        let regional = Fixture.event(1, start: "2027-10-10", at: Fixture.coordinate(6, southOf: Fixture.home)) {
            $0.scale = .regional
        }
        let near = Fixture.event(2, start: "2027-10-08", at: Fixture.coordinate(1, southOf: Fixture.home))
        let uncertain = Fixture.event(3, state: .uncertain, at: Fixture.coordinate(1.7, southOf: Fixture.home))
        let monthOnly = Fixture.event(
            4, start: nil, state: .monthOnly, at: Fixture.coordinate(2, southOf: Fixture.second)
        ) {
            $0.scale = .regional
            $0.month = 10
        }
        #expect(abs(ranking.score(regional) - 76.5) < 0.3)
        #expect(abs(ranking.score(near) - 75.8) < 0.3)
        #expect(abs(ranking.score(uncertain) - 68.9) < 0.3)
        #expect(abs(ranking.score(monthOnly) - 61.3) < 0.3)
    }

    @Test func aRankCountsAsNearFromFarther() {
        let coordinate = Coordinate(latitude: 36.14, longitude: 137.26)
        let scores = [nil, .bronze, .silver, .gold].map { rank in
            ranking.score(Fixture.event(1, at: coordinate) { $0.rank = rank })
        }
        #expect(scores == scores.sorted())
        #expect(scores[1] > scores[0] + 13)
        #expect(scores[3] > scores[0] + 34)
    }

    @Test func cancelledIsNeverRanked() {
        #expect(ranking.score(Fixture.event(1, state: .cancelled)) == 0)
    }

    @Test func findsTheNearestPlace() throws {
        let event = Fixture.event(1, at: Fixture.coordinate(2, southOf: Fixture.second))
        let nearest = try #require(ranking.rank(event).nearest)
        #expect(nearest.place == Fixture.second)
        #expect(abs(nearest.kilometres - 2) < 0.05)
        #expect(ranking.rank(Fixture.event(2)).nearest == nil)
    }
}

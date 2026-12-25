import Foundation
import Testing

@testable import YoibiCore

struct ModelTests {
    @Test func picksTheLanguage() {
        #expect(Language.preferred(from: ["ja-JP", "en"]) == .japanese)
        #expect(Language.preferred(from: ["pt-BR", "ja"]) == .english)
        #expect(Language.preferred(from: []) == .english)
        #expect(LanguageChoice.system.resolved(preferred: ["ja"]) == .japanese)
        #expect(LanguageChoice.japanese.resolved(preferred: ["en"]) == .japanese)
        #expect(LanguageChoice.english.resolved(preferred: ["ja"]) == .english)
        #expect(LanguageChoice.allCases.map(\.id) == ["system", "ja", "en"])
        #expect(Language.english("祭り", "Festival") == "Festival")
    }

    @Test func namesSavedPlaces() {
        let result = PlaceResult(name: "三宮", area: "神戸市", latitude: 34.69, longitude: 135.19)
        let work = result.saved(in: .second, label: "会社")
        #expect(work.title(.english) == "会社")
        #expect(result.saved(in: .third).title(.english) == "三宮")
        #expect(result.saved(in: .home, label: "").title(.japanese) == "自宅")
        #expect(work.id == 2)
        #expect(PlaceSlot.allCases.map(\.id) == [1, 2, 3])
        #expect(work.coordinate == Coordinate(latitude: 34.69, longitude: 135.19))
        #expect(result.id == "三宮|神戸市|34.69|135.19")
    }

    @Test func knowsWhenAnEditionIsOver() {
        let today = Fixture.today
        #expect(Fixture.event(1, start: "2027-10-04").isOver(on: today))
        #expect(!Fixture.event(2, start: "2027-10-04", end: "2027-10-05").isOver(on: today))
        let september = Fixture.event(3, start: nil, state: .monthOnly) { $0.month = 9 }
        let october = Fixture.event(4, start: nil, state: .monthOnly) { $0.month = 10 }
        let unknown = Fixture.event(5, start: nil, state: .cancelled)
        #expect(september.isOver(on: today))
        #expect(!october.isOver(on: today))
        #expect(!unknown.isOver(on: today))
        #expect(unknown.yearMonth == nil)
        #expect(!unknown.overlaps(today...today))
        #expect(october.overlaps(today...today))
        #expect(!october.covers(today))
        #expect(Set([october, october]).count == 1)
        #expect(PositionPrecision.town.isApproximate)
        #expect(!PositionPrecision.venue.isApproximate)
    }

    @Test func saysWhichAreasAreKnown() {
        let events = [Fixture.event(1), Fixture.event(2)]
        #expect(EventText(language: .japanese, today: Fixture.today).coverage(events) == "兵庫県2件")
        #expect(EventText(language: .english, today: Fixture.today).coverage(events) == "Hyogo (2)")
        #expect(EventText(language: .english, today: Fixture.today).coverage([]).isEmpty)
        let unsure = Fixture.event(3, start: "2027-10-06", state: .uncertain)
        #expect(EventText(language: .english, today: Fixture.today).soon(unsure) == nil)
    }

    @Test func dropsPlacesThatAreNoLongerSaved() {
        let filter = EventFilter(places: [.home, .third])
        #expect(filter.resolved(for: [Fixture.home]).places == [.home])
        #expect(filter.resolved(for: []).places == nil)
        #expect(EventFilter().resolved(for: [Fixture.home]).places == nil)
    }

    @Test func showsTheNextEditionThatFitsTheFilter() {
        let first = Fixture.event(1, start: "2027-10-09") { $0.event = 7 }
        let second = Fixture.event(2, start: "2027-11-09") { $0.event = 7 }
        let november = EventFilter(
            period: .range(Day(year: 2027, month: 11, day: 1), Day(year: 2027, month: 11, day: 30)))
        let found = EventFeed.upcoming([first, second], filter: november, places: [], today: Fixture.today)
        #expect(found.map(\.id) == [2])
        let all = EventFeed.upcoming([second, first], filter: EventFilter(), places: [], today: Fixture.today)
        #expect(all.map(\.id) == [1])
    }

    @Test func onlyANameInKanjiWithoutAReadingIsUnread() {
        #expect(Fixture.event(1).isUnread)
        #expect(!Fixture.event(1) { $0.reading = "みほんじんじゃあきまつり" }.isUnread)
        #expect(!Fixture.event(1) { $0.nameJa = "えべっさん" }.isUnread)
    }
}

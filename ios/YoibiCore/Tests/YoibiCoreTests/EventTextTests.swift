import Testing

@testable import YoibiCore

struct EventTextTests {
    private let japanese = EventText(language: .japanese, today: Fixture.today)
    private let english = EventText(language: .english, today: Fixture.today)

    @Test func writesDatesInBothLanguages() {
        let weekend = Fixture.event(1, end: "2027-10-10")
        #expect(japanese.when(weekend) == "10月9日(土)〜10日(日)")
        #expect(english.when(weekend) == "Sat, Oct 9 – Sun, Oct 10")
        let around = Fixture.event(2, end: "2027-10-10", state: .uncertain)
        #expect(japanese.when(around) == "10月9日(土)〜10日(日)ごろ")
        #expect(english.when(around) == "Around Sat, Oct 9 – Sun, Oct 10")
        #expect(japanese.when(Fixture.event(3, start: "2027-10-30", end: "2027-11-01")) == "10月30日(土)〜11月1日(月)")
        #expect(japanese.when(Fixture.event(4, start: "2028-01-09")) == "2028年1月9日(日)")
        let month = Fixture.event(5, start: nil, state: .monthOnly) { $0.month = 11 }
        #expect(japanese.when(month) == "11月")
        #expect(english.when(month) == "November")
    }

    @Test func saysUntilWhenOnceAFestivalHasBegun() {
        let running = Fixture.event(1, start: "2027-09-25", end: "2027-10-11")
        #expect(japanese.nextWhen(running) == "10月11日(月)まで")
        #expect(english.nextWhen(running) == "Until Mon, Oct 11")
        let around = Fixture.event(2, start: "2027-09-25", end: "2027-10-11", state: .uncertain)
        #expect(japanese.nextWhen(around) == "10月11日(月)ごろまで")
        #expect(english.nextWhen(around) == "Until around Mon, Oct 11")
        for start in ["2027-10-05", "2027-10-06"] {
            let ahead = Fixture.event(3, start: start, end: "2027-10-11")
            #expect(japanese.nextWhen(ahead) == japanese.when(ahead))
        }
        let over = Fixture.event(4, start: "2027-09-25", end: "2027-10-04")
        #expect(japanese.nextWhen(over) == japanese.when(over))
    }

    @Test func saysWhyAnEventIsThere() {
        let ranking = Ranking(today: Fixture.today, places: Fixture.places)
        func reasons(_ event: EventSummary) -> [String?] { [japanese, english].map { $0.reason(ranking.rank(event)) } }
        let near = Fixture.event(1, start: "2027-10-08", at: Fixture.coordinate(1.2, southOf: Fixture.home))
        #expect(reasons(near) == ["自宅から約1km・3日後", "About 1 km from home, in 3 days"])
        let weekend = Fixture.event(2, at: Fixture.coordinate(0.4, southOf: Fixture.home))
        #expect(reasons(weekend) == ["自宅から1km以内・今週末", "Under 1 km from home, this weekend"])
        let famous = Fixture.event(3, at: Coordinate(latitude: 36.14, longitude: 137.26)) { $0.rank = .gold }
        #expect(reasons(famous) == ["全国的に有名・京都から約190km", "Famous nationwide, about 190 km from 京都"])
        #expect(japanese.reason(RankedEvent(event: near, score: 0, nearest: nil)) == "3日後")
        #expect(english.reason(RankedEvent(event: near, score: 0, nearest: nil)) == "In 3 days")
    }

    @Test func namesAndPlaces() {
        let event = Fixture.event(1)
        #expect(japanese.name(event) == "見本神社 秋祭り")
        #expect(english.name(event) == "Mihon Shrine Autumn Festival")
        #expect(japanese.secondName(event) == "Mihon Shrine Autumn Festival")
        #expect(japanese.area(event.place) == "明石市見本町一丁目")
        #expect(english.area(event.place) == "Mihoncho 1, Akashi")
        #expect(japanese.folded(Day(year: 2027, month: 10, day: 9), count: 37) == "10月9日(土) ほか37件")
        #expect(english.folded(Day(year: 2027, month: 10, day: 9), count: 37) == "37 more on Sat, Oct 9")
    }

    @Test func explainsRulesInWords() {
        let sunday = DateRule(kind: "weekend_of_nth_sunday", month: 10, nth: 2)
        #expect(RuleText(language: .japanese).text(sunday) == "10月の第2日曜とその前日")
        #expect(RuleText(language: .english).text(sunday) == "the second Sunday of October and the day before")
        #expect(
            RuleText(language: .japanese).warning(Fixture.event(1), rule: sunday)
                == "主催者の発表は、まだ確認できていません。例年は10月の第2日曜とその前日です。出かける前に公式情報を確認してください。"
        )
        #expect(
            RuleText(language: .english).warning(Fixture.event(1), rule: nil)
                == "We have not found an announcement from the organiser yet. Check official information before you go."
        )
        #expect(RuleText(language: .japanese).warning(Fixture.event(1, state: .confirmed), rule: sunday) == nil)
        for kind in ["fixed_date", "nth_weekday", "nearest_sunday", "nearest_weekend", "first_horse_day", "setsubun"] {
            let rule = DateRule(kind: kind, month: 5, day: 5, nth: -1, weekday: 6, length: 2)
            #expect(RuleText(language: .english).text(rule) != nil, "\(kind)")
        }
        #expect(RuleText(language: .japanese).text(DateRule(kind: "none")) == nil)
    }

    @Test func neverCallsOneEditionUsual() {
        let text = RuleText(language: .english)
        var rule = DateRule(kind: "fixed_date", month: 10, day: 9, length: 3)
        #expect(text.habit(rule) == "Usually 3 days from October 9")
        #expect(text.warning(Fixture.event(1), rule: rule)?.contains("usually held for 3 days from October 9.") == true)
        rule.everyYears = 6
        #expect(text.habit(rule) == "3 days from October 9, every 6 years")
        #expect(text.warning(Fixture.event(1), rule: rule)?.contains("held every 6 years, for 3 days") == true)
        rule.stability = "single_year"
        #expect(text.habit(rule) == nil)
        #expect(text.warning(Fixture.event(1), rule: rule)?.contains("from the last known edition") == true)
        #expect(RuleText(language: .japanese).warning(Fixture.event(1), rule: rule)?.contains("例年") == false)
    }
}

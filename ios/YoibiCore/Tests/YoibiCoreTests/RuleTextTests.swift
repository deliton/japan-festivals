import Foundation
import Testing

@testable import YoibiCore

struct RuleTextTests {
    private let japanese = RuleText(language: .japanese)
    private let english = RuleText(language: .english)

    @Test func festivalsHeldEveryTwoYears() {
        var rule = DateRule(kind: "fixed_date", month: 10, day: 12)
        rule.everyYears = 2
        #expect(japanese.text(rule) == "2年に一度、10月12日")
        #expect(english.text(rule) == "October 12, every 2 years")
        #expect(japanese.warning(Fixture.event(1), rule: rule)?.contains("2年に一度、10月12日に開かれます。") == true)
        rule.length = 3
        #expect(japanese.warning(Fixture.event(1), rule: rule)?.contains("10月12日から3日間開かれます。") == true)
        rule = DateRule(kind: "month_only", month: 11)
        rule.everyYears = 2
        #expect(japanese.habit(rule) == "2年に一度、11月")
        #expect(english.habit(rule) == "November, every 2 years")
        #expect(english.warning(Fixture.event(1), rule: rule)?.contains("November") == false)
    }

    @Test func theSundayEightDaysBeforeSportsDay() {
        let rule = DateRule(kind: "sports_day", month: 10, firstOffset: -8)
        #expect(japanese.text(rule) == "スポーツの日の8日前の日曜")
        #expect(english.text(rule) == "the Sunday eight days before Sports Day")
    }

    @Test func everyRuleOfTheDataHasASentence() throws {
        let file = Fixture.repository.appendingPathComponent("db/yoibi.sqlite")
        let database = try EventDatabase(url: file)
        var kinds: Set<String> = []
        for event in Dictionary(grouping: try database.summaries(), by: \.eventID).values.compactMap(\.first) {
            guard let rule = try database.detail(of: event.id)?.rule else { continue }
            kinds.insert(rule.kind)
            #expect((japanese.text(rule) == nil) == (rule.kind == "none"), "\(event.eventID) \(rule.kind)")
            #expect((english.text(rule) == nil) == (rule.kind == "none"), "\(event.eventID) \(rule.kind)")
        }
        #expect(kinds.count > 5)
    }
}

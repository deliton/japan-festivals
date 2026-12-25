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
        rule = DateRule(kind: "nth_weekday", month: 8, nth: 4, weekday: 5, length: 3)
        rule.everyYears = 2
        #expect(japanese.warning(Fixture.event(1), rule: rule)?.contains("第4土曜から3日間開かれます。") == true)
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
        let rules = try rulesOfTheData()
        for rule in rules {
            #expect((japanese.text(rule) == nil) == (rule.kind == "none"), "\(rule)")
            #expect((english.text(rule) == nil) == (rule.kind == "none"), "\(rule)")
        }
        #expect(Set(rules.map(\.kind)).count > 5)
    }

    @Test func differentRulesOfTheDataReadDifferently() throws {
        for text in [japanese, english] {
            var known: [String: Set<String>] = [:]
            for rule in try rulesOfTheData() {
                guard let sentence = text.text(rule) else { continue }
                known["\(rule.kind) \(sentence)", default: []].insert(Self.shape(rule))
            }
            for (sentence, shapes) in known { #expect(shapes.count == 1, "\(sentence): \(shapes)") }
        }
    }

    @Test func daysAroundAWeekday() {
        let around: [Around] = [
            Around(first: nil, length: 1, japanese: "8月の第4土曜", english: "the fourth Saturday of August"),
            Around(
                first: nil, length: 3, japanese: "8月の第4土曜から3日間",
                english: "the 3 days from the fourth Saturday of August"),
            Around(
                first: -1, length: 2, japanese: "8月の第4土曜とその前日",
                english: "the fourth Saturday of August and the day before"),
            Around(
                first: -2, length: 3, japanese: "8月の第4土曜までの3日間",
                english: "the 3 days up to the fourth Saturday of August"),
            Around(
                first: -1, length: 1, japanese: "8月の第4土曜の1日前", english: "the day before the fourth Saturday of August"),
            Around(
                first: -2, length: 1, japanese: "8月の第4土曜の2日前", english: "2 days before the fourth Saturday of August"),
            Around(
                first: -1, length: 3, japanese: "8月の第4土曜の1日前から3日間",
                english: "the 3 days from the day before the fourth Saturday of August"),
            Around(
                first: 1, length: 1, japanese: "8月の第4土曜の1日後", english: "the day after the fourth Saturday of August"),
            Around(
                first: 2, length: 2, japanese: "8月の第4土曜の2日後から2日間",
                english: "the 2 days from 2 days after the fourth Saturday of August"),
        ]
        for days in around {
            let rule = DateRule(
                kind: "nth_weekday", month: 8, nth: 4, weekday: 5, firstOffset: days.first, length: days.length
            )
            #expect(japanese.text(rule) == days.japanese)
            #expect(english.text(rule) == days.english)
        }
        let saturday = DateRule(kind: "nearest_sunday", month: 8, day: 20, weekday: 5, firstOffset: -1, length: 2)
        #expect(japanese.text(saturday) == "8月20日に近い土曜とその前日")
        #expect(english.text(saturday) == "the Saturday nearest August 20 and the day before")
    }

    private static func shape(_ rule: DateRule) -> String {
        let numbers = [rule.month, rule.day, rule.nth, rule.weekday ?? 6, rule.firstOffset ?? 0, rule.length]
        return "\(numbers) \(rule.everyYears)"
    }

    private func rulesOfTheData() throws -> [DateRule] {
        let file = Fixture.repository.appendingPathComponent("db/yoibi.sqlite")
        let database = try EventDatabase(url: file)
        let events = Dictionary(grouping: try database.summaries(), by: \.eventID).values.compactMap(\.first)
        return try events.compactMap { try database.detail(of: $0.id)?.rule }
    }
}

private struct Around {
    let first: Int?
    let length: Int
    let japanese: String
    let english: String
}

import Foundation

public struct RuleText: Sendable {
    public let language: Language

    public init(language: Language) {
        self.language = language
    }

    public func text(_ rule: DateRule) -> String? {
        guard let base = base(rule) else { return nil }
        guard rule.everyYears > 1 else { return base }
        return language("\(rule.everyYears)年に一度、\(base)", "\(base), every \(rule.everyYears) years")
    }

    public func isAssumed(_ rule: DateRule) -> Bool {
        rule.stability == "single_year" || rule.stability == "unstable"
    }

    public func habit(_ rule: DateRule) -> String? {
        guard !isAssumed(rule), let base = base(rule) else { return nil }
        guard rule.everyYears > 1 else { return language("例年、\(base)", "Usually \(base)") }
        return text(rule)
    }

    private func habitSentence(_ rule: DateRule) -> String? {
        guard rule.kind != "month_only", habit(rule) != nil, let base = base(rule) else { return nil }
        let link = rule.kind == "fixed_date" && rule.length > 1 ? "for" : "on"
        guard rule.everyYears > 1 else {
            return language("例年は\(base)です。", "It is usually held \(link) \(base). ")
        }
        return language(
            "\(rule.everyYears)年に一度、\(base)\(base.hasSuffix("日間") ? "" : "に")開かれます。",
            "It is held every \(rule.everyYears) years, \(link) \(base). "
        )
    }

    private func expectation(_ rule: DateRule?) -> String {
        guard let rule else { return "" }
        if rule.stability == "single_year" {
            return language("前回の開催日から推定した日程です。", "This date is worked out from the last known edition. ")
        }
        return habitSentence(rule) ?? ""
    }

    public func basis(_ rule: DateRule) -> String {
        guard let pair = Self.bases[rule.basis] else { return language("根拠なし", "No basis found") }
        return language(pair.japanese, pair.english)
    }

    private func base(_ rule: DateRule) -> String? {
        switch rule.kind {
        case "fixed_date": fixed(rule)
        case "nth_weekday": weekday(rule)
        case "weekend_of_nth_sunday": weekend(rule)
        case "nearest_sunday": nearest(rule).map { span(rule, $0) }
        case "nearest_weekend":
            nearest(rule).map { language("\($0.japanese)とその前日", "\($0.english) and the day before") }
        case "sports_day": sportsDay(rule)
        case "first_horse_day":
            rule.month.map { language("\($0)月の初午の日", "the first Day of the Horse in \(month($0))") }
        case "month_only":
            rule.month.map { language("\($0)月", month($0)) }
        case "setsubun": language("節分の日", "Setsubun, the day before spring begins")
        default: nil
        }
    }

    private func fixed(_ rule: DateRule) -> String? {
        guard let month = rule.month, let day = rule.day else { return nil }
        if rule.length == 1 { return language("\(month)月\(day)日", "\(self.month(month)) \(day)") }
        return language(
            "\(month)月\(day)日から\(rule.length)日間", "\(rule.length) days from \(self.month(month)) \(day)"
        )
    }

    private func weekday(_ rule: DateRule) -> String? {
        guard let month = rule.month, let nth = rule.nth, let weekday = rule.weekday, (0...6).contains(weekday) else {
            return nil
        }
        return span(
            rule,
            (
                "\(month)月の\(nthJa(nth))\(Self.weekdaysJa[weekday])曜",
                "the \(nthEn(nth)) \(Self.weekdaysEn[weekday]) of \(self.month(month))"
            )
        )
    }

    private func span(_ rule: DateRule, _ day: Pair) -> String {
        let before = -(rule.firstOffset ?? 0)
        let isPair = rule.length == 2
        if rule.length == 1, before == 0 { return language(day.japanese, day.english) }
        if before == 0 {
            return isPair
                ? language("\(day.japanese)とその翌日", "\(day.english) and the day after")
                : language("\(day.japanese)から\(rule.length)日間", "the \(rule.length) days from \(day.english)")
        }
        if before == rule.length - 1 {
            return isPair
                ? language("\(day.japanese)とその前日", "\(day.english) and the day before")
                : language("\(day.japanese)までの\(rule.length)日間", "the \(rule.length) days up to \(day.english)")
        }
        let start = away(before, from: day)
        guard rule.length > 1 else { return start }
        return language("\(start)から\(rule.length)日間", "the \(rule.length) days from \(start)")
    }

    private func away(_ before: Int, from day: Pair) -> String {
        let count = abs(before)
        let side = before > 0 ? "before" : "after"
        return language(
            "\(day.japanese)の\(count)日\(before > 0 ? "前" : "後")",
            "\(count == 1 ? "the day" : "\(count) days") \(side) \(day.english)"
        )
    }

    private func weekend(_ rule: DateRule) -> String? {
        guard let month = rule.month, let nth = rule.nth else { return nil }
        return language(
            "\(month)月の\(nthJa(nth))日曜とその前日", "the \(nthEn(nth)) Sunday of \(self.month(month)) and the day before"
        )
    }

    private func nearest(_ rule: DateRule) -> Pair? {
        let weekday = rule.weekday ?? 6
        guard let month = rule.month, let day = rule.day, (0...6).contains(weekday) else { return nil }
        return (
            "\(month)月\(day)日に近い\(Self.weekdaysJa[weekday])曜",
            "the \(Self.weekdaysEn[weekday]) nearest \(self.month(month)) \(day)"
        )
    }

    private func sportsDay(_ rule: DateRule) -> String? {
        guard let pair = Self.sportsDays["\(rule.firstOffset ?? 0):\(rule.length)"] else { return nil }
        return language(pair.japanese, pair.english)
    }

    private func nthJa(_ nth: Int) -> String { nth == -1 ? "最終" : "第\(nth)" }

    private func nthEn(_ nth: Int) -> String {
        (1...5).contains(nth) ? ["first", "second", "third", "fourth", "fifth"][nth - 1] : "last"
    }

    private func month(_ month: Int) -> String {
        (1...12).contains(month) ? EventText.months[month - 1] : ""
    }

    private static let weekdaysJa = ["月", "火", "水", "木", "金", "土", "日"]
    private static let weekdaysEn = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    private typealias Pair = (japanese: String, english: String)

    private static let sportsDays: [String: Pair] = [
        "0:1": ("スポーツの日", "Sports Day (second Monday of October)"),
        "-1:1": ("スポーツの日の前日", "the day before Sports Day"),
        "-2:1": ("スポーツの日の前々日", "the Saturday before Sports Day"),
        "-8:1": ("スポーツの日の8日前の日曜", "the Sunday eight days before Sports Day"),
        "-1:2": ("スポーツの日とその前日", "Sports Day and the day before"),
        "-2:2": ("スポーツの日の直前の土曜と日曜", "the Saturday and Sunday before Sports Day"),
        "-2:3": ("スポーツの日までの3連休", "the three-day Sports Day weekend"),
    ]

    private static let bases: [String: Pair] = [
        "announcement": ("主催者の発表", "Announced by the organiser"),
        "shrine": ("神社の年間行事", "The shrine's own yearly calendar"),
        "ward_office": ("区役所の案内", "The ward office's page"),
        "two_sources": ("二つの情報源が一致", "Two sources agree"),
        "independent_list": ("個人がまとめた祭り一覧", "A festival list kept by an individual"),
        "past_dates": ("過去の開催日からの推定", "Worked out from past dates"),
        "registry": ("神社庁の登録情報のみ", "Only the shrine registry entry"),
        "last_known_date": ("直近の開催日のみ", "Only the last known date"),
    ]
}

extension RuleText {
    public func label(_ state: DateState) -> String {
        switch state {
        case .confirmed: language("日程確定", "Date confirmed")
        case .expected: language("日程見込み", "Expected date")
        case .uncertain: language("日程未確認", "Date not confirmed")
        case .monthOnly: language("日にち未定", "Day not set")
        case .cancelled: language("中止", "Cancelled")
        }
    }

    public func warning(_ event: EventSummary, rule: DateRule?) -> String? {
        switch event.state {
        case .confirmed: return nil
        case .expected:
            let usual = expectation(rule)
            return language(
                "主催者の発表は、まだ確認できていません。\(usual)出かける前に公式情報を確認してください。",
                "We have not found an announcement from the organiser yet. \(usual)"
                    + "Check official information before you go."
            )
        case .uncertain:
            return language(
                "この日程は確認できていません。変更や中止の可能性があります。", "We could not confirm this date. It may change or be cancelled."
            )
        case .monthOnly:
            guard let month = event.month else { return language("開催日はまだ分かりません。", "The date is not known yet.") }
            return language(
                "\(month)月に開かれる見込みですが、日にちはまだ分かりません。", "Expected in \(self.month(month)). The day is not known yet."
            )
        case .cancelled:
            guard let month = event.yearMonth else { return language("この回は中止になりました。", "This edition was cancelled.") }
            return language(
                "\(month.year)年\(month.month)月の開催は中止になりました。",
                "The \(self.month(month.month)) \(month.year) edition was cancelled."
            )
        }
    }
}

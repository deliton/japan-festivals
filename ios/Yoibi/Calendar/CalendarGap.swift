import SwiftUI
import YoibiCore

struct CalendarLimit: Hashable {
    let isNear: Bool
    let isFiltered: Bool

    init(filter: EventFilter, scope: CalendarScope, places: [SavedPlace]) {
        isNear = scope == .near && !places.isEmpty
        var others = filter
        others.places = nil
        isFiltered = !others.isDefault
    }

    @MainActor
    init(_ model: AppModel) {
        self.init(filter: model.shownFilter, scope: model.scope, places: model.places)
    }
}

struct CalendarSentence {
    let language: Language
    let limit: CalendarLimit

    func month(_ plan: MonthPlan) -> String? {
        let name = EventText(language: language, today: plan.month.first).month(plan.month)
        guard plan.hasAnyKnownEvent || plan.total > 0 else {
            return language(
                "\(name)の情報は、まだありません。予定がないとは限りません。",
                "There is no information for \(name) yet. There may still be events."
            )
        }
        return plan.total == 0 ? nothing(in: name) : single(plan, name)
    }

    func emptyDay() -> String {
        switch (limit.isFiltered, limit.isNear) {
        case (true, _): language("この日は、条件に合う予定がありません。", "Nothing on this day matches your filters.")
        case (false, true): language("この日は、近くに分かっている予定がありません。", "No known events near your places on this day.")
        case (false, false): language("この日に分かっている予定はありません。", "No known events on this day.")
        }
    }

    private func nothing(in name: String) -> String {
        switch (limit.isFiltered, limit.isNear) {
        case (true, true):
            language("\(name)は、近くに条件に合う予定がありません。", "Nothing near your places in \(name) matches your filters.")
        case (true, false): language("\(name)は、条件に合う予定がありません。", "Nothing in \(name) matches your filters.")
        case (false, true):
            language(
                "\(name)は、近くに分かっている予定がありません。ほかの地域にはあります。",
                "No known events near your places in \(name). There are some in other areas."
            )
        case (false, false): language("\(name)に分かっている予定はありません。", "No known events in \(name).")
        }
    }

    private func single(_ plan: MonthPlan, _ name: String) -> String? {
        guard plan.total == 1, plan.undated.isEmpty, let cell = plan.cells.first(where: \.hasEvents) else { return nil }
        let text = EventText(language: language, today: plan.month.first)
        let base = language(
            "\(scopeJa)\(name)の予定は、\(cell.day.day)日(\(text.weekday(cell.day)))の1件だけです。",
            "The only known event in \(name)\(scopeEn) is on \(text.day(cell.day))."
        )
        return base + certainty(cell)
    }

    private var scopeJa: String {
        limit.isFiltered ? "条件に合う" : limit.isNear ? "近くで分かっている" : "分かっている"
    }

    private var scopeEn: String {
        limit.isFiltered ? " that matches your filters" : limit.isNear ? " near your places" : ""
    }

    private func certainty(_ cell: DayCell) -> String {
        if cell.hasConfirmed { return "" }
        return cell.isAllUncertain
            ? language("日程は未確認です。", " Its date is not confirmed.")
            : language("日程は例年からの見込みです。", " Its date is expected, not confirmed.")
    }
}

struct EmptyMonthActions: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let limit: CalendarLimit

    var body: some View {
        if limit.isNear {
            Button(language("全国の予定を表示", "Show all Japan")) { model.scope = .all }
                .buttonStyle(SecondaryButtonStyle())
        }
        if limit.isFiltered {
            Button(language("条件をすべて外す", "Clear every filter")) { model.filter.clear() }
                .buttonStyle(SecondaryButtonStyle())
        }
    }
}

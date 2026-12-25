import SwiftUI
import YoibiCore

struct DateBasisSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let detail: EventDetail

    private var event: EventSummary { detail.summary }
    private var rules: RuleText { RuleText(language: language) }
    private var text: EventText { EventText(language: language, today: model.today) }

    var body: some View {
        SheetScaffold(title: language("この日付の根拠", "Where this date comes from")) {
            StatusPill(state: event.state)
            if let rule = detail.rule {
                if let usual = rules.text(rule) {
                    fact(
                        rules.isAssumed(rule)
                            ? language("仮のルール（前回の開催日から）", "Assumed from the last known date")
                            : language("ルール", "Rule"), usual)
                    if event.start != nil, event.state != .confirmed {
                        fact(language("\(event.year)年にあてはめると", "Applied to \(event.year)"), text.when(event))
                    }
                }
                fact(language("根拠", "Basis"), rules.basis(rule))
            }
            AlternativeRow(detail: detail, text: text)
            if !detail.past.isEmpty {
                PageSection(title: language("過去の開催日", "Past dates") + event.type.mainDayNote(language)) {
                    PastDateRows(past: detail.past, today: model.today)
                }
            }
            PageSection(title: language("出典", "Sources")) {
                ForEach(detail.sources, id: \.self) { SourceLine(source: $0, text: text) }
                if let checked = detail.checkedOn {
                    FactRow(title: language("最終確認", "Last checked"), value: text.plainDay(checked))
                }
            }
        }
    }

    private func fact(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.subheadline).foregroundStyle(Color.inkSecondary)
            Text(value).lineSpacing(5)
        }
        .accessibilityElement(children: .combine)
    }
}

struct PlatinumSheet: View {
    @Environment(\.language) private var language
    let criteria: [PlatinumCriterion]

    var body: some View {
        SheetScaffold(title: language("プラチナとは", "What Platinum means")) {
            HStack(spacing: 12) {
                PlatinumMark(size: 56)
                Text(introduction).font(.subheadline).lineSpacing(4)
            }
            ForEach(PlatinumCriterion.Kind.allCases, id: \.self) { kind in
                row(kind, criteria.filter { $0.kind == kind })
            }
        }
    }

    private var introduction: String {
        guard Set(criteria.map(\.kind)).count >= 2 else {
            return language(
                "全国で知られる行事です。プラチナの基準は次の4つです。この行事の出典は、まだそろっていません。",
                "An event known all over Japan. These are the four Platinum criteria. The sources for this event are "
                    + "not complete yet."
            )
        }
        return language(
            "全国で知られる行事です。次の4つのうち2つ以上に当てはまります。",
            "An event known all over Japan. It meets at least two of these four."
        )
    }

    private func row(_ kind: PlatinumCriterion.Kind, _ met: [PlatinumCriterion]) -> some View {
        HStack(alignment: .top, spacing: 10) {
            CheckMark(isOn: !met.isEmpty)
            VStack(alignment: .leading, spacing: 2) {
                Text(kind.title(language)).bold().accessibilityValue(answer(met))
                ForEach(met, id: \.self) { criterion in
                    Text(language(criterion.statementJa, criterion.statementEn))
                    if let url = criterion.sourceURL {
                        CreditLink(
                            title: language("出典：\(url.host() ?? "")", "Source: \(url.host() ?? "")"), url: url
                        )
                    }
                }
            }
            .font(.subheadline).lineSpacing(4)
        }
        .foregroundStyle(met.isEmpty ? Color.inkSecondary : Color.ink)
    }

    private func answer(_ met: [PlatinumCriterion]) -> String {
        guard met.isEmpty else { return language("当てはまります", "Met") }
        return criteria.isEmpty ? language("未確認", "Not checked") : language("当てはまりません", "Not met")
    }
}

extension PlatinumCriterion.Kind {
    func title(_ language: Language) -> String {
        switch self {
        case .heritage:
            language(
                "ユネスコ無形文化遺産、または国の重要無形民俗文化財",
                "UNESCO intangible heritage or an Important Intangible Folk Cultural Property")
        case .nationalList: language("定着した全国的な一覧に名前がある", "Named in an established national list")
        case .attendance: language("公式発表の人出が50万人以上", "Official attendance of 500,000 or more")
        case .broadcast: language("全国向けの生中継や特別番組", "Live national broadcast or special programme")
        }
    }
}

struct CheckMark: View {
    let isOn: Bool

    var body: some View {
        RoundedRectangle(cornerRadius: 6).strokeBorder(isOn ? Color.ink : Color.inkSecondary, lineWidth: 2)
            .background(isOn ? Color.ink : Color.clear, in: .rect(cornerRadius: 6))
            .overlay { if isOn { YoibiIcon(.check, size: 18).foregroundStyle(Color.onInk) } }
            .frame(width: 24, height: 24)
            .accessibilityHidden(true)
    }
}

struct PagePhotosSheet: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    @State private var reported: EventPhoto?

    var body: some View {
        SheetScaffold(title: language("このページの写真", "Photos on this page")) {
            ForEach(Array(detail.photos.enumerated()), id: \.element.id) { index, photo in
                PhotoCreditRow(
                    number: index + 1, photo: photo, place: detail.summary.place.kind, report: { reported = photo }
                )
            }
        }
        .sheet(item: $reported) { ReportPhotoSheet(photo: $0) }
    }
}

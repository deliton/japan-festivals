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
            if detail.edition.isSeveral {
                fact(language("すべての開催日", "All days"), text.list(detail.edition))
            }
            if let rule = detail.rule {
                if let usual = detail.usualRule.flatMap(rules.text) {
                    fact(
                        rules.isAssumed(rule)
                            ? language("仮のルール", "Assumed rule")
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
                    PastDateRows(past: detail.past)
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

import SwiftUI
import YoibiCore

struct FactRow: View {
    @Environment(\.isLargeText) private var isLargeText
    @ScaledMetric(relativeTo: .subheadline) private var titleWidth: CGFloat = 104
    let title: String
    let value: String
    var note: String?

    var body: some View {
        AdaptiveStack(spacing: isLargeText ? 2 : 12) {
            Text(title).font(.subheadline).foregroundStyle(Color.inkSecondary)
                .frame(width: isLargeText ? nil : titleWidth, alignment: .leading).padding(.top, 2)
            VStack(alignment: .leading, spacing: 2) {
                Text(value).lineSpacing(5).fixedSize(horizontal: false, vertical: true)
                if let note { Text(note).font(.footnote).foregroundStyle(Color.inkSecondary) }
            }
        }
        .accessibilityElement(children: .combine)
    }
}

struct EventFacts: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    let today: Day

    private var event: EventSummary { detail.summary }
    private var text: EventText { EventText(language: language, today: today) }
    private var facts: [EventFact] { event.state == .cancelled ? [] : detail.facts }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            FactRow(
                title: language("場所", "Place"), value: text.fullPlace(event.place),
                note: event.place.reading.map { language("読み方：\($0)", "Reading: \($0)") }
            )
            if let habit = detail.rule.flatMap(RuleText(language: language).habit) {
                FactRow(title: language("開催日", "Days"), value: habit)
            }
            AlternativeRow(detail: detail, text: text)
            FactRow(title: language("規模", "Scale"), value: scale)
            ForEach(facts, id: \.key) { fact in
                FactRow(title: fact.key.title(language), value: language(fact.valueJa, fact.valueEn ?? fact.valueJa))
            }
            if !facts.isEmpty {
                Text(language("この情報の出典：\(sources)", "Source of these details: \(sources)"))
                    .font(.footnote).foregroundStyle(Color.inkSecondary)
            }
        }
    }

    private var sources: String {
        var names: [String] = []
        for fact in facts {
            let name = language(fact.sourceJa, fact.sourceEn)
            if !names.contains(name) { names.append(name) }
        }
        return names.joined(separator: language("、", ", "))
    }

    private var scale: String {
        if event.isPlatinum { return language("全国で知られる行事", "Known all over Japan") }
        switch event.scale {
        case .national: return language("全国規模の行事", "National event")
        case .regional: return language("地域の行事", "Regional event")
        case .neighbourhood: return language("地域の小さな祭り", "Neighbourhood festival")
        }
    }
}

struct AlternativeRow: View {
    let detail: EventDetail
    let text: EventText

    var body: some View {
        if let days = detail.alternative, detail.summary.state != .confirmed, detail.summary.state != .cancelled {
            FactRow(
                title: text.language("別の可能性", "Could also be"), value: text.range(days.lowerBound, days.upperBound)
            )
        }
    }
}

extension EventFact.Key {
    func title(_ language: Language) -> String {
        switch self {
        case .hours: language("時間", "Hours")
        case .mainMoments: language("見どころ", "Main moments")
        case .stalls: language("屋台", "Food stalls")
        case .access: language("アクセス", "Access")
        case .rainPolicy: language("雨天時", "If it rains")
        case .attendance: language("人出", "Attendance")
        case .organiser: language("主催", "Organiser")
        case .launchTime, .launchLength, .shells, .launchSite, .viewingAreas, .paidSeats: launchTitle(language)
        }
    }

    private func launchTitle(_ language: Language) -> String {
        switch self {
        case .launchTime: language("打ち上げ時刻", "Launch time")
        case .launchLength: language("打ち上げ時間", "Launch length")
        case .shells: language("打ち上げ数", "Shells")
        case .launchSite: language("打ち上げ場所", "Launch site")
        case .viewingAreas: language("観覧場所", "Viewing areas")
        default: language("有料席", "Paid seats")
        }
    }
}

struct UnknownFacts: View {
    @Environment(\.language) private var language
    let detail: EventDetail

    private var event: EventSummary { detail.summary }

    var body: some View {
        let unknown = items
        if event.state != .cancelled, !unknown.isEmpty {
            PageSection(title: language("まだ分かっていないこと", "Not known yet")) { TextBlock(text: sentence(unknown)) }
        }
    }

    private var items: [String] {
        let site = event.officialURL == nil ? language("公式サイト", "official site") : nil
        return [date].compactMap { $0 } + (event.type == .fireworks ? fireworks : festival) + [site].compactMap { $0 }
    }

    private func sentence(_ items: [String]) -> String {
        let joined = items.joined(separator: language("、", ", "))
        return language == .english ? joined.prefix(1).uppercased() + joined.dropFirst() : joined
    }

    private var date: String? {
        switch event.state {
        case .uncertain: language("\(event.year)年の日にち", "the \(event.year) date")
        case .monthOnly: language("日にち", "the day")
        case .expected:
            language("\(event.year)年の主催者発表", "the organiser's announcement for \(event.year)")
        case .confirmed, .cancelled: nil
        }
    }

    private var festival: [String] {
        let isDescribed = detail.stories.values.contains { $0.text.about != nil }
        return [
            missing(.hours, language("開始時刻", "start time")),
            isDescribed ? nil : missing(.mainMoments, language("行事の内容", "what happens")),
            missing(.stalls, language("屋台の有無", "food stalls")),
            missing(.access, language("アクセス", "access")),
        ].compactMap { $0 }
    }

    private var fireworks: [String] {
        [
            missing(.launchTime, language("打ち上げ時刻", "launch time")),
            missing(.launchLength, language("打ち上げ時間", "launch length")),
            missing(.shells, language("打ち上げ数", "number of shells")),
            missing(.launchSite, language("打ち上げ場所", "launch site")),
            missing(.viewingAreas, language("観覧場所", "viewing areas")),
            missing(.paidSeats, language("有料席", "paid seats")),
            missing(.rainPolicy, language("雨天時の扱い", "rain plan")),
            missing(.access, language("アクセス", "access")),
        ].compactMap { $0 }
    }

    private func missing(_ key: EventFact.Key, _ name: String) -> String? {
        detail.facts.contains { $0.key == key } ? nil : name
    }
}

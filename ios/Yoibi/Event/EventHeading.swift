import SwiftUI
import YoibiCore

struct EventTitle: View {
    @Environment(\.language) private var language
    let event: EventSummary
    let today: Day
    let explainRank: () -> Void

    private var text: EventText { EventText(language: language, today: today) }

    var body: some View {
        FlowLayout(spacing: 8) {
            HStack(spacing: 6) {
                YoibiIcon(YoibiIcon.Name(event.type), size: 18)
                Text(event.type.name(language)).font(.subheadline.weight(.bold))
            }
            .foregroundStyle(event.type.color)
            .frame(minHeight: event.rank == nil ? 24 : 44)
            if let rank = event.rank {
                Button(action: explainRank) { RankPill(rank: rank).frame(minHeight: 44) }
                    .buttonStyle(PressableStyle())
                    .accessibilityHint(language("ランクとは", "What the ranks mean"))
            }
        }
        VStack(alignment: .leading, spacing: 2) {
            if language == .japanese { readingLine }
            Text(text.name(event)).font(.zenBlack(28)).fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
            if let second = text.secondName(event) {
                Text(second).font(.subheadline).foregroundStyle(Color.inkSecondary)
            }
            if language == .english { readingLine }
        }
    }

    @ViewBuilder private var readingLine: some View {
        if let reading {
            Text(reading).font(.caption).foregroundStyle(Color.inkSecondary)
        }
    }

    private var reading: String? {
        event.reading ?? (event.isUnread ? language("読み方は未確認", "Reading not verified") : nil)
    }
}

struct PosterDate: View {
    @Environment(\.language) private var language
    let event: EventSummary
    var size: CGFloat = 56
    var unitSize: CGFloat = 17

    private var text: EventText { EventText(language: language, today: Day(year: event.year, month: 1, day: 1)) }

    var body: some View {
        content
            .accessibilityElement()
            .accessibilityLabel(text.when(event))
    }

    @ViewBuilder private var content: some View {
        if event.state == .cancelled {
            Text(cancelled).font(.zenBlack(32)).strikethrough().foregroundStyle(Color.cancelled)
        } else if let start = event.start, let end = event.end {
            dates(start, end).fixedSize(horizontal: false, vertical: true)
        } else if let month = event.yearMonth {
            if language == .japanese {
                number("\(month.month)") + unit(" 月")
            } else {
                number(EventText.months[month.month - 1])
            }
        } else {
            Text(language("日程不明", "Date unknown")).font(.zenBlack(28))
        }
    }

    private var cancelled: String {
        guard let month = event.yearMonth else { return "\(event.year)" }
        return language("\(month.year)年\(month.month)月", "\(EventText.months[month.month - 1]) \(month.year)")
    }

    private func dates(_ start: Day, _ end: Day) -> Text {
        let isAround = event.state == .uncertain
        let before = isAround && language == .english ? unit("around ") : Text(verbatim: "")
        let after = isAround && language == .japanese ? "ごろ" : ""
        guard start != end else { return before + day(start, after) }
        return before + day(start, "") + number(" – ") + day(end, after)
    }

    private func day(_ day: Day, _ suffix: String) -> Text {
        let weekday = text.weekday(day)
        return number("\(day.month).\(day.day)") + unit(language(" (\(weekday))\(suffix)", " \(weekday)"))
    }

    private func number(_ value: String) -> Text { Text(verbatim: value).font(.poster(size)) }
    private func unit(_ value: String) -> Text {
        Text(verbatim: value).font(.system(size: unitSize, weight: .bold))
    }
}

struct EventDateBlock: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    let today: Day
    let explain: () -> Void

    private var event: EventSummary { detail.summary }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            PosterDate(event: event)
            if let start = event.start, start.year != today.year, event.state != .cancelled {
                Text(language("\(start.year)年", "\(String(start.year))")).font(.subheadline.weight(.bold))
            }
            if detail.edition.isSeveral { EventDays(edition: detail.edition, today: today).padding(.vertical, 8) }
            switch event.state {
            case .confirmed:
                Button(action: explain) {
                    StatusPill(state: .confirmed, size: .large).frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(PressableStyle())
            case .cancelled: box
            default: Button(action: explain) { box }.buttonStyle(PressableStyle())
            }
        }
    }

    private var surface: Color {
        switch event.state {
        case .cancelled: .sunk
        case .uncertain: .clear
        default: .surface
        }
    }

    private var box: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                YoibiIcon(YoibiIcon.Name(event.state), size: 20)
                Text(RuleText(language: language).label(event.state)).bold()
            }
            if let warning = RuleText(language: language).warning(event, rule: detail.usualRule) {
                Text(warning).lineSpacing(5).fixedSize(horizontal: false, vertical: true)
            }
            if event.state != .cancelled {
                HStack(spacing: 2) {
                    Text(language("この日付の根拠", "Where this date comes from")).bold().underline()
                    YoibiIcon(.chevronRight, size: 16)
                }
            }
        }
        .font(.subheadline)
        .multilineTextAlignment(.leading)
        .foregroundStyle(event.state.textColor)
        .padding(.horizontal, 14).padding(.vertical, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(surface, in: .rect(cornerRadius: 10))
        .background { StatusFrame(state: event.state, shape: RoundedRectangle(cornerRadius: 10)) }
        .overlay {
            if event.state != .uncertain {
                StatusFrame(state: event.state, shape: RoundedRectangle(cornerRadius: 10))
            }
        }
    }
}

struct EventActions: View {
    @Environment(\.language) private var language
    @Environment(\.openURL) private var openURL
    let event: EventSummary

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            AdaptiveStack(spacing: 8) {
                if event.state != .cancelled {
                    Button(action: showDirections) {
                        IconLabel(icon: .directions, text: language("経路", "Directions"))
                    }
                    .buttonStyle(PrimaryButtonStyle())
                }
                if let site = event.officialURL {
                    Button {
                        openURL(site)
                    } label: {
                        IconLabel(icon: .globe, text: language("公式サイト", "Official site"))
                    }
                    .buttonStyle(SecondaryButtonStyle())
                    .accessibilityAddTraits(.isLink)
                }
            }
            if event.state != .cancelled, event.place.coordinate != nil, event.place.precision.isApproximate {
                Text(language("地図の位置はおおよそです。", "The position on the map is approximate.")).font(.footnote)
                    .foregroundStyle(Color.inkSecondary)
            }
        }
    }

    private func showDirections() {
        var address = URLComponents(string: "https://maps.apple.com/")
        address?.queryItems = [URLQueryItem(name: "daddr", value: destination)]
        if let url = address?.url { openURL(url) }
    }

    private var destination: String {
        let place = event.place
        if let coordinate = place.coordinate, !place.precision.isApproximate {
            return "\(coordinate.latitude),\(coordinate.longitude)"
        }
        let address = place.addressJa.flatMap { $0 == place.nameJa ? nil : $0 } ?? place.townJa ?? ""
        return "\(place.nameJa) \(place.prefectureJa)\(place.cityJa)\(address)"
    }
}

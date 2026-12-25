import SwiftUI
import YoibiCore

struct PageSection<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Rectangle().fill(Color.hairline).frame(height: 1).padding(.bottom, 12)
            Text(title).font(.zenBlack(20)).accessibilityAddTraits(.isHeader)
            content
        }
    }
}

struct FactRow: View {
    let title: String
    let value: String

    var body: some View {
        AdaptiveStack(spacing: 12) {
            Text(title).font(.subheadline).foregroundStyle(Color.inkSecondary)
                .frame(width: 104, alignment: .leading).padding(.top, 2)
            Text(value).lineSpacing(5).fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }
}

struct EventFacts: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    let today: Day

    private var event: EventSummary { detail.summary }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            FactRow(
                title: language("場所", "Place"),
                value: EventText(language: language, today: today).fullPlace(event.place)
            )
            if let rule = detail.rule.flatMap(RuleText(language: language).text) {
                FactRow(title: language("開催日", "Days"), value: language("例年、\(rule)", "Usually \(rule)"))
            }
            FactRow(title: language("規模", "Scale"), value: scale)
        }
    }

    private var scale: String {
        if event.isPlatinum || event.scale == .national { return language("全国で知られる行事", "Known nationwide") }
        return event.scale == .neighbourhood
            ? language("地域の小さな祭り", "Neighbourhood festival") : language("地域の行事", "Regional event")
    }
}

struct EventStorySections: View {
    @Environment(\.language) private var language
    let detail: EventDetail

    var body: some View {
        if let story {
            if let about = story.about { PageSection(title: aboutTitle(story)) { text(about, story) } }
            if let history = story.history {
                PageSection(title: language("由来と歴史", "Origins and history")) { text(history, story) }
            }
        }
    }

    private var isForeign: Bool { detail.stories[language] == nil }
    private var story: EventStory? { detail.stories[language] ?? detail.stories.values.first }

    @ViewBuilder private func text(_ value: String, _ story: EventStory) -> some View {
        if isForeign {
            Text(language("英語の文章だけがあります。", "Only available in Japanese.")).font(.footnote)
                .foregroundStyle(Color.inkSecondary)
        }
        TextBlock(text: value)
        if !story.licence.isEmpty {
            Text(language("文章のライセンス：\(story.licence)", "Text licence: \(story.licence)")).font(.caption)
                .foregroundStyle(Color.inkSecondary)
        }
    }

    private func aboutTitle(_ story: EventStory) -> String {
        if story.isAboutPlace { return language("この場所について", "About the place") }
        return detail.summary.type == .fireworks
            ? language("どんな花火？", "What are the fireworks like?") : language("どんな祭り？", "What is it like?")
    }
}

struct SendPhotoCard: View {
    @Environment(\.language) private var language
    let type: EventType
    let send: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(question).font(.subheadline.weight(.bold))
            Button(language("写真を送る", "Send a photo"), action: send).buttonStyle(SecondaryButtonStyle())
        }
        .padding(16)
        .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(Color.hairline, lineWidth: 1.5) }
    }

    private var question: String {
        type == .fireworks
            ? language("この花火大会の写真をお持ちですか？", "Do you have a photo of these fireworks?")
            : language("このお祭りの写真をお持ちですか？", "Do you have a photo of this festival?")
    }
}

struct PastDates: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    let today: Day

    var body: some View {
        if !detail.past.isEmpty {
            PageSection(title: language("これまでの開催日", "Past dates")) { PastDateRows(past: detail.past, today: today) }
        }
    }
}

struct PastDateRows: View {
    @Environment(\.language) private var language
    let past: [PastDate]
    let today: Day

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(past, id: \.self) { date in
                FactRow(title: language("\(date.year)年", String(date.year)), value: value(date))
            }
        }
    }

    private func value(_ date: PastDate) -> String {
        let day = date.day.map { EventText(language: language, today: $0).day($0) }
        switch date.outcome {
        case .held: return day ?? language("開催", "Held")
        case .cancelled: return [day, language("中止", "Cancelled")].compactMap { $0 }.joined(separator: " ")
        case .notHeld: return language("開催なし", "Not held")
        }
    }
}

struct UnknownFacts: View {
    @Environment(\.language) private var language
    let detail: EventDetail

    var body: some View {
        if detail.summary.state != .cancelled {
            PageSection(title: language("まだ分かっていないこと", "Not known yet")) { TextBlock(text: text) }
        }
    }

    private var text: String {
        let event = detail.summary
        let year = event.year
        var items: [String] = []
        switch event.state {
        case .uncertain: items.append(language("\(year)年の日にち", "The \(year) date"))
        case .monthOnly: items.append(language("日にち", "The day"))
        case .expected: items.append(language("\(year)年の主催者発表", "The organiser's announcement for \(year)"))
        case .confirmed, .cancelled: break
        }
        items += event.type == .fireworks ? fireworks : festival
        let joined = items.joined(separator: language("、", ", "))
        return language == .english ? joined.prefix(1).uppercased() + joined.dropFirst() : joined
    }

    private var festival: [String] {
        let story = detail.stories[language]?.about
        return [language("開始時刻", "start time")]
            + (story == nil ? [language("行事の内容", "what happens")] : [])
            + [language("屋台の有無", "food stalls"), language("アクセス", "access")]
    }

    private var fireworks: [String] {
        [
            language("打ち上げ時刻と時間", "launch time and length"), language("打ち上げ数", "number of shells"),
            language("観覧場所", "viewing areas"), language("有料席", "paid seats"), language("雨天時の扱い", "rain plan"),
            language("アクセス", "access"),
        ]
    }
}

struct EventSources: View {
    @Environment(\.language) private var language
    let detail: EventDetail
    let today: Day

    var body: some View {
        if !detail.sources.isEmpty {
            PageSection(title: language("出典", "Sources")) {
                VStack(alignment: .leading, spacing: 12) {
                    ForEach(detail.sources, id: \.self) {
                        SourceLine(source: $0, text: EventText(language: language, today: today))
                    }
                }
            }
        }
    }
}

struct EventPhotoCredits: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let detail: EventDetail
    @Binding var picture: Int
    @Binding var sheet: EventSheet?
    private static let shown = 5

    var body: some View {
        PageSection(title: language("写真クレジット", "Photo credits")) {
            if detail.photos.isEmpty {
                Text(
                    language("このページに写真はありません。表紙の絵はイラストです。", "This page has no photos. The cover is an illustration.")
                )
                .font(.footnote).foregroundStyle(Color.inkSecondary)
            }
            ForEach(Array(detail.photos.prefix(Self.shown).enumerated()), id: \.element.id) { index, photo in
                PhotoCreditRow(number: index + 1, photo: photo, place: detail.summary.place.kind) {
                    picture = index
                } report: {
                    sheet = .report(photo)
                }
            }
            if detail.photos.count > Self.shown {
                Button(language("すべて表示（\(detail.photos.count)枚）", "Show all (\(detail.photos.count))")) {
                    sheet = .photos
                }
                .buttonStyle(SecondaryButtonStyle())
            }
        }
    }
}

struct PhotoCreditRow: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let number: Int
    let photo: EventPhoto
    let place: PlaceKind
    var show: (() -> Void)?
    let report: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Button {
                show?()
            } label: {
                RemotePhoto(url: photo.url) { Color.sunk }.frame(width: 64, height: 48).clipShape(
                    .rect(cornerRadius: 8))
            }
            .buttonStyle(PressableStyle()).disabled(show == nil)
            .accessibilityLabel(language("写真\(number)を表示", "Show photo \(number)"))
            VStack(alignment: .leading, spacing: 2) {
                Text("\(number). \(photo.title(language))").font(.footnote.weight(.bold))
                if let kind = photo.kindLabel(place, language) { Text(kind).font(.footnote) }
                CreditLines(photo: photo)
                if model.options.sharesPhotos {
                    LinkButton(
                        title: language("この写真を報告", "Report this photo"), color: .inkSecondary, action: report
                    )
                }
            }
        }
    }
}

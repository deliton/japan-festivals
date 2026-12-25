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
            PageSection(title: language("これまでの開催日", "Past dates") + detail.summary.type.mainDayNote(language)) {
                PastDateRows(past: detail.past, today: today)
            }
        }
    }
}

extension EventType {
    func mainDayNote(_ language: Language) -> String {
        self == .matsuri ? language("（本祭）", " (main day)") : language("（主な日）", " (main day)")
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
    @Environment(\.language) private var language
    let detail: EventDetail
    let show: (Int) -> Void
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
                    show(index)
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
                RemotePhoto(url: photo.url, size: .small, focus: photo.focus) { Color.sunk }
                    .frame(width: 64, height: 48)
                    .clipShape(.rect(cornerRadius: 8))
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

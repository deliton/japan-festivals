import SwiftUI
import YoibiCore

struct PhotoCreditsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var credits: [PhotoCredit]?

    var body: some View {
        PageScaffold(title: language("出典と写真", "Photos and sources")) {
            if let credits, !credits.isEmpty {
                RowGroup { ForEach(credits) { row($0) } }
            } else if credits != nil {
                Text(language("写真はまだありません。", "There are no photos yet."))
            }
            Text(note).font(.footnote).lineSpacing(3).foregroundStyle(Color.inkSecondary)
        }
        .task(id: model.snapshot) { credits = (try? await model.library.photoCredits()) ?? [] }
    }

    private func row(_ credit: PhotoCredit) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(language(credit.eventNameJa, credit.eventNameEn ?? credit.eventNameJa)).font(
                .subheadline.weight(.bold))
            CreditLines(photo: credit.photo)
        }
        .padding(.vertical, 10)
    }

    private var note: String {
        language(
            "「イラスト」と書かれた絵は、このアプリのために描いた図です。行事の写真ではありません。",
            "Pictures marked “Illustration” were drawn for this app. They are not photos of the event."
        )
    }
}

struct CreditLines: View {
    @Environment(\.language) private var language
    let photo: EventPhoto

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(
                language(
                    "作者: \(photo.author) · 出典: \(photo.sourceName)",
                    "Author: \(photo.author) · Source: \(photo.sourceName)"))
            FlowLayout(spacing: 12, lineSpacing: 0) {
                CreditLink(
                    title: language("ライセンス: \(photo.licence)", "Licence: \(photo.licence)"), url: photo.licenceURL
                )
                if let page = photo.pageURL { CreditLink(title: language("元のページ", "Original page"), url: page) }
            }
            if let taken { Text(language("撮影日: \(taken)", "Taken: \(taken)")) }
            if photo.isCropped { Text(language("トリミングあり", "Cropped")) }
            if let changes = photo.changes { Text(language("変更点: \(changes)", "Changes: \(changes)")) }
            if let line = photo.creditLine { Text(line) }
        }
        .font(.footnote)
        .foregroundStyle(Color.ink)
    }

    private var taken: String? {
        photo.takenOn.map { EventText(language: language, today: $0).plainDay($0) }
    }
}

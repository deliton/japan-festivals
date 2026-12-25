import SwiftUI
import YoibiCore

struct PhotoCreditsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var photos: [PhotoCredit]?
    @State private var texts: [TextCredit] = []

    var body: some View {
        PageScaffold(title: language("写真と文章の出典", "Photo and text credits")) {
            FilterSection(title: language("取り下げの依頼", "Ask for removal")) { RemovalNote() }
            FilterSection(title: language("写真", "Photos")) { photoRows }
            if !texts.isEmpty { FilterSection(title: language("文章", "Texts")) { textRows } }
            Text(note).font(.footnote).lineSpacing(3).foregroundStyle(Color.inkSecondary)
        }
        .task(id: model.snapshot, load)
    }

    @Sendable private func load() async {
        photos = (try? await model.library.photoCredits()) ?? []
        texts = (try? await model.library.textCredits()) ?? []
    }

    @ViewBuilder private var photoRows: some View {
        if let photos, !photos.isEmpty {
            CreditCard {
                ForEach(photos) { credit in
                    CreditRow(title: language(credit.eventNameJa, credit.eventNameEn ?? credit.eventNameJa)) {
                        CreditLines(photo: credit.photo)
                        Text(language("画像番号 \(String(credit.photo.id))", "Image \(String(credit.photo.id))"))
                            .font(.caption).foregroundStyle(Color.inkSecondary)
                        if let request = RemovalRequest(credit.photo, language).address {
                            CreditLink(title: language("取り下げを依頼", "Ask for removal"), url: request)
                                .font(.footnote)
                        }
                    }
                }
            }
        } else if photos != nil {
            Text(language("写真はまだありません。", "There are no photos yet.")).font(.subheadline)
        }
    }

    private var textRows: some View {
        CreditCard {
            ForEach(texts) { credit in
                CreditRow(title: language(credit.eventNameJa, credit.eventNameEn ?? credit.eventNameJa)) {
                    Text(
                        credit.language == .japanese
                            ? language("日本語の文章", "Japanese text") : language("英語の文章", "English text")
                    )
                    .font(.footnote)
                    StoryCreditLine(credit: credit.credit)
                }
            }
        }
    }

    private var note: String {
        language(
            "「イラスト」と書かれた絵は、このアプリのために描いた図です。行事の写真ではありません。",
            "Pictures marked “Illustration” were drawn for this app. They are not photos of the event."
        )
    }
}

struct RemovalRequest {
    let address: URL?

    init(_ photo: EventPhoto?, _ language: Language) {
        guard let contact = AppConfiguration.contact else {
            address = nil
            return
        }
        var parts = URLComponents()
        parts.scheme = "mailto"
        parts.path = contact
        let details = photo.map {
            let number = language("画像番号：\(String($0.id))", "Image: \(String($0.id))")
            return "\(number)\n\(($0.pageURL ?? $0.url).absoluteString)"
        }
        parts.queryItems = [
            URLQueryItem(name: "subject", value: language("よいび：掲載の取り下げ依頼", "Yoibi: removal request")),
            URLQueryItem(name: "body", value: details ?? ""),
        ]
        address = parts.url
    }
}

struct RemovalNote: View {
    @Environment(\.language) private var language

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(text).lineSpacing(4)
            if let address = RemovalRequest(nil, language).address {
                CreditLink(title: language("メールで依頼する", "Ask by email"), url: address)
            }
        }
        .font(.subheadline).foregroundStyle(Color.ink)
    }

    private var text: String {
        AppConfiguration.contact == nil
            ? language(
                "ご自分の写真や文章、ご自分が写っている写真は、取り下げを依頼できます。連絡先は準備中です。",
                "You can ask us to remove a photo or text of yours, or a photo you are in. "
                    + "The contact address is not ready yet."
            )
            : language(
                "ご自分の写真や文章、ご自分が写っている写真は、取り下げを依頼できます。",
                "You can ask us to remove a photo or text of yours, or a photo you are in."
            )
    }
}

struct CreditCard<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        LazyVStack(alignment: .leading, spacing: 0) { content }
            .padding(.horizontal, 14).padding(.bottom, 14)
            .background(Color.surface, in: .rect(cornerRadius: 16))
    }
}

struct CreditRow<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.subheadline.weight(.bold)).padding(.top, 14)
            content
        }
        .padding(.bottom, 12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .overlay(alignment: .bottom) { Rectangle().fill(Color.hairline).frame(height: 1) }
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

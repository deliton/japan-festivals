import SwiftUI
import YoibiCore

struct EventStorySections: View {
    @Environment(\.language) private var language
    let detail: EventDetail

    private var isFireworks: Bool { detail.summary.type == .fireworks }

    var body: some View {
        if let told, about(told.story) != nil || history(told.story) != nil {
            sections(told.story, notice: told.written == language ? nil : notice(told.written))
        } else {
            Text(missing).font(.subheadline).lineSpacing(4).foregroundStyle(Color.inkSecondary)
        }
        if let text = detail.placeTexts[language] {
            GeneralText(title: placeTitle, note: placeNote, text: text)
        }
        if let kind = detail.kind, let name = kind.names[language], let text = kind.texts[language] {
            GeneralText(
                title: language("この種の祭り：\(name)", "This kind of festival: \(name)"),
                note: language(
                    "この種の行事の一般的な説明です。ここでは違うところがあるかもしれません。",
                    "This describes such festivals in general. This one may differ."
                ),
                text: text
            )
        }
    }

    @ViewBuilder private func sections(_ story: EventStory, notice: String?) -> some View {
        let about = about(story)
        let history = history(story)
        if let about {
            PageSection(title: aboutTitle) {
                if let notice { NoteLine(text: notice) }
                TextBlock(text: about)
                if history == nil { origin(of: story) }
            }
        }
        if let history {
            PageSection(title: story.isAboutPlace ? placeTitle : language("由来と歴史", "Origins and history")) {
                if about == nil, let notice { NoteLine(text: notice) }
                if story.isAboutPlace { NoteLine(text: placeNote) }
                TextBlock(text: history)
                origin(of: story)
            }
        }
    }

    @ViewBuilder private func origin(of story: EventStory) -> some View {
        if story.credit.origin == .own, !story.text.sources.isEmpty {
            BasedOnLine(sources: story.text.sources)
        } else {
            StoryCreditLine(credit: story.credit)
        }
    }

    private var told: (written: Language, story: EventStory)? {
        if let story = detail.stories[language] { return (language, story) }
        return detail.stories.first.map { (written: $0.key, story: $0.value) }
    }

    private func about(_ story: EventStory) -> String? { story.text.about }

    private func history(_ story: EventStory) -> String? {
        story.isAboutPlace && detail.placeTexts[language] != nil ? nil : story.text.history
    }

    private func notice(_ written: Language) -> String {
        written == .english
            ? language("英語の文章だけがあります。", "Only available in English.")
            : language("日本語の文章だけがあります。", "Only available in Japanese.")
    }

    private var missing: String {
        isFireworks
            ? language(
                "この花火大会そのものの説明は、まだ見つかっていません。",
                "We have not found a description of this fireworks display itself yet.")
            : language(
                "この祭りそのものの説明は、まだ見つかっていません。", "We have not found a description of this festival itself yet.")
    }

    private var aboutTitle: String {
        isFireworks
            ? language("どんな花火？", "What are the fireworks like?") : language("どんな祭り？", "What is it like?")
    }

    private var placeNote: String {
        language("祭りではなく、会場についての文章です。", "This text is about the place, not the festival.")
    }

    private var placeTitle: String {
        let place = detail.summary.place
        if place.precision == .nearby { return language("この付近について", "About this area") }
        switch place.kind {
        case .shrine: return language("神社について", "About the shrine")
        case .temple: return language("お寺について", "About the temple")
        case .venue: return language("会場について", "About the place")
        }
    }
}

private struct GeneralText: View {
    let title: String
    let note: String
    let text: SourcedText

    var body: some View {
        PageSection(title: title) {
            NoteLine(text: note)
            if let about = text.about { TextBlock(text: about) }
            if let history = text.history { TextBlock(text: history) }
            if !text.sources.isEmpty { BasedOnLine(sources: text.sources) }
        }
    }
}

private struct NoteLine: View {
    let text: String

    var body: some View {
        Text(text).font(.footnote).foregroundStyle(Color.inkSecondary)
    }
}

private struct BasedOnLine: View {
    @Environment(\.language) private var language
    let sources: [TextSource]

    var body: some View {
        FlowLayout(spacing: 12, lineSpacing: 0) {
            Text(language("参考：", "Based on")).frame(minHeight: 44)
            ForEach(Array(zip(sources, TextSource.labels(sources, language))), id: \.1) { source, label in
                CreditLink(title: label, url: URL(string: source.url))
            }
        }
        .font(.footnote).foregroundStyle(Color.inkSecondary)
    }
}

struct StoryCreditLine: View {
    @Environment(\.language) private var language
    let credit: StoryCredit

    var body: some View {
        FlowLayout(spacing: 12, lineSpacing: 0) {
            CreditLink(title: origin, url: credit.sourceURL)
            if showsLicence {
                CreditLink(
                    title: language("ライセンス: \(credit.licence)", "Licence: \(credit.licence)"), url: credit.licenceURL
                )
            }
        }
        .font(.footnote).foregroundStyle(Color.inkSecondary)
    }

    private var showsLicence: Bool { !credit.licence.isEmpty && credit.licence != "own" }

    private var origin: String {
        let source = credit.sourceName ?? language("名前のない出典", "an unnamed source")
        switch credit.origin {
        case .own: return language("独自の文章", "Written for Yoibi")
        case .adapted: return language("\(source)をもとに作成", "Adapted from \(source)")
        case .copied: return language("\(source)から引用", "From \(source)")
        }
    }
}

struct CreditLink: View {
    let title: String
    let url: URL?

    var body: some View {
        if let url {
            Link(destination: url) {
                Text(title).underline().multilineTextAlignment(.leading).frame(minWidth: 44, minHeight: 44)
                    .contentShape(.rect)
            }
        } else {
            Text(title).frame(minHeight: 44)
        }
    }
}

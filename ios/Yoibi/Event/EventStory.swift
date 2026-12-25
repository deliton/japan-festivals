import SwiftUI
import YoibiCore

struct EventStorySections: View {
    @Environment(\.language) private var language
    let detail: EventDetail

    var body: some View {
        if let told {
            if let about = told.story.about {
                PageSection(title: aboutTitle) {
                    notice(told.written)
                    TextBlock(text: about)
                    if told.story.history == nil { StoryCreditLine(credit: told.story.credit) }
                }
            }
            if let history = told.story.history {
                PageSection(title: historyTitle(told.story)) {
                    if told.story.about == nil { notice(told.written) }
                    TextBlock(text: history)
                    StoryCreditLine(credit: told.story.credit)
                }
            }
        }
    }

    private var told: (written: Language, story: EventStory)? {
        if let story = detail.stories[language] { return (language, story) }
        return detail.stories.first.map { (written: $0.key, story: $0.value) }
    }

    @ViewBuilder private func notice(_ written: Language) -> some View {
        if written != language {
            Text(
                written == .english
                    ? language("英語の文章だけがあります。", "Only available in English.")
                    : language("日本語の文章だけがあります。", "Only available in Japanese.")
            )
            .font(.footnote).foregroundStyle(Color.inkSecondary)
        }
    }

    private var aboutTitle: String {
        detail.summary.type == .fireworks
            ? language("どんな花火？", "What are the fireworks like?") : language("どんな祭り？", "What is it like?")
    }

    private func historyTitle(_ story: EventStory) -> String {
        guard story.isAboutPlace else { return language("由来と歴史", "Origins and history") }
        let place = detail.summary.place
        if place.precision == .nearby { return language("この付近について", "About this area") }
        switch place.kind {
        case .shrine: return language("神社について", "About the shrine")
        case .temple: return language("お寺について", "About the temple")
        case .venue: return language("会場について", "About the venue")
        }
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

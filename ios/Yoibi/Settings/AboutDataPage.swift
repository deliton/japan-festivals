import SwiftUI
import YoibiCore

struct AboutDataPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var sources: [EventSource] = []

    private var text: EventText { EventText(language: language, today: model.today) }

    var body: some View {
        PageScaffold(title: language("データについて", "About the data")) {
            TextBlock(text: introduction)
            TextBlock(text: coverage)
            ForEach(DateState.allCases, id: \.self) { state in
                VStack(alignment: .leading, spacing: 6) {
                    StatusPill(state: state)
                    Text(meaning(state)).font(.subheadline).lineSpacing(4)
                }
            }
            RowGroup {
                HStack {
                    Text(language("最終更新", "Last update"))
                    Spacer()
                    Text(updated).foregroundStyle(Color.inkSecondary)
                }
                .accessibilityElement(children: .combine)
                if let server = AppConfiguration.server {
                    Link(destination: server) { LinkRow(title: language("ウェブサイト", "Website"), icon: .globe) }
                }
                if let code = AppConfiguration.website {
                    Link(destination: code) {
                        LinkRow(title: language("公開コード（PolyForm Strict 1.0.0）", "Public code (PolyForm Strict 1.0.0)"))
                    }
                }
            }
            FilterSection(title: language("出典", "Sources")) {
                ForEach(sources, id: \.self) { SourceLine(source: $0, text: text) }
            }
            FilterSection(title: language("位置と書体", "Positions and fonts")) {
                Text(credits).font(.subheadline).lineSpacing(4)
            }
        }
        .task(id: model.snapshot) { sources = (try? await model.library.sources()) ?? [] }
    }

    private var introduction: String {
        language(
            "多くの祭りは、日付がまだ発表されていません。よいびは、過去の開催日と例年の決まり（たとえば「10月の第2日曜」）から"
                + "見込みを出し、どのくらい確かかを一緒に表示します。",
            "Many festivals have not announced their dates yet. Yoibi works out an expected date from past dates and "
                + "the usual rule (such as “the second Sunday of October”), and shows how sure each date is."
        )
    }

    private var coverage: String {
        let areas = text.coverage(model.events)
        return language(
            "今ある情報は、\(areas)です。ほかの地域は、これから加えます。",
            "So far Yoibi knows festivals in \(areas). Other areas come later."
        )
    }

    private var credits: String {
        language(
            "位置情報：「位置参照情報」（国土交通省）をもとに Geolonia が作成した住所データ（CC BY 4.0）と "
                + "Wikidata（CC0）を加工して作成。書体：Zen Kaku Gothic New、Big Shoulders（SIL Open Font License 1.1）。",
            "Positions: made from Geolonia address data (CC BY 4.0), based on location reference data of the Ministry "
                + "of Land, Infrastructure, Transport and Tourism, and from Wikidata (CC0). "
                + "Fonts: Zen Kaku Gothic New and Big Shoulders (SIL Open Font License 1.1)."
        )
    }

    private var updated: String {
        model.snapshot?.version.updatedOn.map(text.plainDay) ?? language("不明", "Unknown")
    }

    private func meaning(_ state: DateState) -> String {
        switch state {
        case .confirmed:
            language("主催者などの発表で日付が分かっています。", "The date is known from the organiser or another announcement.")
        case .expected:
            language(
                "例年の決まりや過去の開催日から出した日付です。発表は、まだ確認できていません。",
                "Worked out from the usual rule or a past date. We have not found an announcement yet."
            )
        case .uncertain: language("日付を確認できていません。変わることがあります。", "We could not confirm the date. It may change.")
        case .monthOnly: language("開かれる月だけが分かっています。日は推測しません。", "Only the month is known. We do not guess the day.")
        case .cancelled: language("中止になった回です。", "This edition was cancelled.")
        }
    }
}

struct SourceLine: View {
    let source: EventSource
    let text: EventText

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let url = source.url {
                CreditLink(title: name, url: url)
            } else {
                Text(name)
            }
            if let attribution = source.attribution { Text(attribution).font(.footnote) }
            if let day = source.checkedOn {
                Text(text.language("確認日：\(text.plainDay(day))", "Checked: \(text.plainDay(day))"))
                    .font(.footnote).foregroundStyle(Color.inkSecondary)
            }
        }
        .font(.subheadline)
        .foregroundStyle(Color.ink)
    }

    private var name: String { text.language(source.nameJa, source.nameEn) }
}

struct PrivacyPage: View {
    @Environment(\.language) private var language

    var body: some View {
        PageScaffold(title: language("プライバシー", "Privacy")) {
            ForEach(paragraphs, id: \.self) { TextBlock(text: $0) }
        }
    }

    private var host: String { AppConfiguration.photoHost ?? language("よいびのサーバー", "Yoibi’s server") }

    private var paragraphs: [String] {
        [
            language(
                "よいびにアカウントはありません。名前もメールアドレスも集めません。",
                "Yoibi has no accounts. It does not collect your name or email address."),
            language(
                "登録した場所、絞り込みチップ、言語の設定は、このiPhoneの中だけに保存されます。",
                "Your places, filter chips and language are saved only on this iPhone."
            ),
            language(
                "現在地は、ボタンを押したときに確認し、近くの祭りを優先して表示するために使います。地図では、ボタンを押してから地図を閉じるまで現在地を表示します。"
                    + "場所の名前を調べるために、位置や検索した言葉がAppleのマップに送られます。よいびには何も送りません。",
                "Your location is read when you press the button, and is used to show festivals near you first. After "
                    + "you press it on the map, the map shows where you are until you leave the map. "
                    + "To look up place names, your position or the words you search for are sent to Apple Maps. "
                    + "Nothing is sent to Yoibi."
            ),
            language(
                "写真は、\(host)から読み込みます。一部の写真は、公開元のサイトから直接読み込みます。"
                    + "読み込むときに、読み込み先に通信の記録が残ることがあります。",
                "Photos load from \(host). Some load directly from the site that publishes them. "
                    + "Whoever runs the server or site may keep a record of the request."
            ),
            language(
                "写真を送る機能は、まだ始まっていません。よいびが読めるのは、iOSの選択画面であなたが選んだ写真だけです。"
                    + "今の版では、選んだ写真もこのiPhoneの外には送られません。",
                "Sending photos is not open yet. Yoibi can read only the photos you choose in the iOS picker. In this "
                    + "version, even those are not sent anywhere."
            ),
        ]
    }
}

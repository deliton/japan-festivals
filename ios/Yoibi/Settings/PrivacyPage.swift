import SwiftUI
import YoibiCore

struct PrivacyPage: View {
    @Environment(\.language) private var language

    var body: some View {
        PageScaffold(title: language("プライバシー", "Privacy")) {
            ForEach(paragraphs, id: \.self) { TextBlock(text: $0) }
            if let page = AppConfiguration.website(language, path: "/app/privacy") {
                RowGroup {
                    Link(destination: page) {
                        LinkRow(title: language("くわしい説明を読む", "Read the full text"), icon: .globe)
                    }
                }
            }
        }
    }

    private var paragraphs: [String] {
        [
            language(
                "アカウントはありません。名前もメールアドレスも聞きません。",
                "There are no accounts. We do not ask for your name or email address."
            ),
            language(
                "現在地も、選んだ場所も、探した言葉も、私たちには届きません。場所の名前を調べるときと地図を出すときは、Appleに届きます。",
                "Your location, the places you choose and the words you search for never reach us. "
                    + "Apple receives some of them, to look up place names and show the map."
            ),
            language(
                "広告も、アクセス解析も、行動の追跡も、アプリに入れていません。",
                "We have put no ads, no analytics and no tracking in the app."
            ),
        ]
    }
}

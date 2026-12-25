import SwiftUI
import YoibiCore

struct SettingsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var restored: String?

    var body: some View {
        @Bindable var model = model
        PageScaffold(title: language("設定", "Settings")) {
            FilterSection(title: language("言語", "Language")) {
                Segments(options: LanguageChoice.allCases, selection: $model.languageChoice) { $0.title(language) }
            }
            RowGroup {
                link(.places, language("場所", "Places"))
                link(.chips, language("絞り込みチップ", "Filter chips"))
            }
            RowGroup {
                link(.removeAds, language("広告を非表示にする", "Remove ads"), detail: adDetail)
                Button(action: restore) { LinkRow(title: language("購入を復元", "Restore purchase"), detail: restored) }
                    .buttonStyle(PressableStyle())
            }
            RowGroup {
                link(.about, language("データについて", "About the data"))
                link(.credits, language("写真の出典", "Photo credits"))
                link(.privacy, language("プライバシー", "Privacy"))
                HStack {
                    Text(language("バージョン", "Version"))
                    Spacer()
                    Text(AppConfiguration.version).foregroundStyle(Color.inkSecondary)
                }
                .accessibilityElement(children: .combine)
            }
            if model.needsNewerApp {
                Text(language("新しいデータには、アプリの更新が必要です。", "The latest data needs a newer version of the app."))
                    .font(.footnote).foregroundStyle(Color.inkSecondary)
            }
        }
    }

    private var adDetail: String? {
        model.store.isAdFree ? language("購入済み", "Bought") : model.store.price
    }

    private func link(_ route: Route, _ title: String, detail: String? = nil) -> some View {
        NavigationLink(value: route) { LinkRow(title: title, detail: detail) }.buttonStyle(PressableStyle())
    }

    private func restore() {
        Task {
            await model.store.restore()
            restored = model.store.isAdFree ? language("復元しました", "Restored") : language("購入なし", "Nothing to restore")
        }
    }
}

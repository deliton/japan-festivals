import SwiftUI
import YoibiCore

struct SettingsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @State private var restoration: AdFreeStore.Restoration?
    @State private var isRestoring = false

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
                if model.offersAdFree {
                    link(.removeAds, language("広告を非表示にする", "Remove ads"), detail: adDetail)
                }
                Button(action: restore) {
                    LinkRow(title: language("購入を復元", "Restore purchase"), detail: restoration?.title(language))
                }
                .buttonStyle(PressableStyle()).disabled(isRestoring)
            }
            RowGroup {
                link(.about, language("データについて", "About the data"))
                link(.credits, language("写真と文章の出典", "Photo and text credits"))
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
        isRestoring = true
        restoration = nil
        Task {
            restoration = await model.store.restore()
            isRestoring = false
        }
    }
}

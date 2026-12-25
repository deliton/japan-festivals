import SwiftUI
import YoibiCore

struct RemoveAdsPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss

    @State private var restoration: AdFreeStore.Restoration?
    @State private var isRestoring = false

    private var store: AdFreeStore { model.store }

    var body: some View {
        PageScaffold(title: language("広告を非表示にする", "Remove ads")) {
            if store.isAdFree {
                bought
            } else {
                if model.offersAdFree { offer } else { noAds }
                restoreButton
            }
        }
    }

    private var noAds: some View {
        TextBlock(text: language("この版のよいびに広告はありません。", "This version of Yoibi has no ads."))
    }

    @ViewBuilder private var restoreButton: some View {
        Button(language("購入を復元", "Restore purchase"), action: restore)
            .buttonStyle(SecondaryButtonStyle()).disabled(isRestoring)
        if let restoration {
            Text(restoration.title(language)).font(.subheadline).lineSpacing(4)
        }
    }

    private func restore() {
        isRestoring = true
        restoration = nil
        Task {
            restoration = await store.restore()
            isRestoring = false
        }
    }

    @ViewBuilder private var offer: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let price = store.price { Text(price).font(.poster(48)) }
            Text(language("1回の購入。定期購読ではありません。", "One purchase. Not a subscription.")).bold()
            TextBlock(
                text: language(
                    "変わるのは、広告がなくなることだけです。ほかの機能は、今もすべて無料で使えます。",
                    "The only thing that changes is that the ads go away. Everything else is already free."
                )
            )
        }
        .padding(20).frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.surface, in: .rect(cornerRadius: 16))
        if let message { Text(message).font(.subheadline).lineSpacing(4) }
        if let price = store.price {
            Button(language("広告を非表示にする（\(price)）", "Remove ads (\(price))")) { Task { await store.buy() } }
                .buttonStyle(PrimaryButtonStyle())
                .disabled(store.state == .buying)
        } else if store.state == .unavailable {
            Button(language("もう一度読み込む", "Try again")) { Task { await store.loadProduct() } }
                .buttonStyle(PrimaryButtonStyle())
        }
    }

    private var bought: some View {
        VStack(spacing: 24) {
            Image("festival-night").resizable().scaledToFit().clipShape(.rect(cornerRadius: 24))
                .accessibilityLabel(language("花火の夜の祭り屋台と提灯", "A festival float and lanterns on a fireworks night"))
            Text(language("広告は表示されません。\nありがとうございます。", "No more ads. Thank you.")).font(.zenBlack(20))
                .multilineTextAlignment(.center)
            Button(language("閉じる", "Close")) { dismiss() }.buttonStyle(PrimaryButtonStyle())
        }
    }

    private var message: String? {
        switch store.state {
        case .ready: nil
        case .loading: language("価格を確認しています", "Checking the price")
        case .unavailable: language("今は購入できません。", "This purchase is not available right now.")
        case .buying: language("購入を処理しています", "Processing the purchase")
        case .pending:
            language(
                "承認を待っています。承認されると、広告が消えます。", "Waiting for approval. The ads go away once it is approved."
            )
        case .failed: language("購入できませんでした。", "The purchase did not go through.")
        }
    }
}

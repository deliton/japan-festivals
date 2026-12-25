import SwiftUI
import UIKit
import YoibiCore

struct ScreenScroll<Content: View>: View {
    @Environment(AppModel.self) private var model
    @State private var position = ScrollPosition()
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView { content.frame(maxWidth: .infinity, alignment: .leading) }
            .scrollPosition($position)
            .background(Color.ground)
            .toolbar(.hidden, for: .navigationBar)
            .task {
                guard let offset = model.options.scroll else { return }
                try? await Task.sleep(for: .seconds(1))
                position.scrollTo(y: offset)
            }
    }
}

struct PageScaffold<Content: View>: View {
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        ScreenScroll {
            VStack(alignment: .leading, spacing: 0) {
                Button {
                    dismiss()
                } label: {
                    HStack(spacing: 2) {
                        YoibiIcon(.chevronLeft, size: 24)
                        Text(language("戻る", "Back"))
                    }
                    .foregroundStyle(Color.ink).frame(minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(PressableStyle())
                .padding(.leading, -6)
                Text(title).font(.zenBlack(28)).foregroundStyle(Color.ink).accessibilityAddTraits(.isHeader)
                VStack(alignment: .leading, spacing: 20) { content }
                    .padding(.top, 16).padding(.bottom, 40)
            }
            .padding(.horizontal, 16)
        }
        .foregroundStyle(Color.ink)
        .background(SwipeBack())
    }
}

struct SheetScaffold<Content: View>: View {
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: 12) {
                    Text(title).font(.zenBlack(20)).accessibilityAddTraits(.isHeader)
                    Spacer(minLength: 0)
                    RoundIconButton(icon: .close, title: language("閉じる", "Close"), fill: .sunk) { dismiss() }
                }
                content
            }
            .padding(.horizontal, 16).padding(.top, 24).padding(.bottom, 24)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .scrollBounceBehavior(.basedOnSize)
        .foregroundStyle(Color.ink)
        .background(Color.surface)
        .presentationDragIndicator(.visible)
        .presentationCornerRadius(16)
        .presentationBackground(Color.surface)
    }
}

struct SwipeBack: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> Controller { Controller() }

    func updateUIViewController(_ controller: Controller, context: Context) {}

    final class Controller: UIViewController, UIGestureRecognizerDelegate {
        override func viewWillAppear(_ animated: Bool) {
            super.viewWillAppear(animated)
            navigationController?.interactivePopGestureRecognizer?.delegate = self
            navigationController?.interactivePopGestureRecognizer?.isEnabled = true
        }

        func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
            (navigationController?.viewControllers.count ?? 0) > 1
        }
    }
}

struct RowGroup<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        VStack(spacing: 0) {
            Group(subviews: content) { rows in
                ForEach(rows) { row in
                    if row.id != rows.first?.id { Rectangle().fill(Color.hairline).frame(height: 1) }
                    row.frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
                }
            }
        }
        .padding(.horizontal, 14)
        .background(Color.surface, in: .rect(cornerRadius: 16))
    }
}

struct LinkRow: View {
    let title: String
    var detail: String?
    var icon = YoibiIcon.Name.chevronRight

    var body: some View {
        HStack(spacing: 8) {
            Text(title).multilineTextAlignment(.leading)
            Spacer(minLength: 8)
            if let detail { Text(detail).font(.subheadline).foregroundStyle(Color.inkSecondary) }
            YoibiIcon(icon, size: 18).foregroundStyle(Color.inkSecondary)
        }
        .foregroundStyle(Color.ink)
        .frame(maxWidth: .infinity, minHeight: 52)
        .contentShape(.rect)
    }
}

struct StatusLine: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        if let text { Text(text).font(.footnote).foregroundStyle(Color.inkSecondary) }
    }

    private var text: String? {
        if !model.isOnline {
            guard let day = model.snapshot?.version.updatedOn else {
                return language("オフラインです。", "You are offline.")
            }
            let shown = EventText(language: language, today: model.today).shortDay(day)
            return language(
                "オフラインです。\(shown)時点の情報を表示しています。", "You are offline. Showing information from \(shown)."
            )
        }
        return model.isChecking ? language("最新の情報を確認中", "Checking for updates") : nil
    }
}

struct TextBlock: View {
    let text: String

    var body: some View {
        Text(text).lineSpacing(6).fixedSize(horizontal: false, vertical: true)
    }
}

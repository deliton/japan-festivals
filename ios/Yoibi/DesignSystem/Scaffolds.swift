import SwiftUI
import UIKit
import YoibiCore

struct ScreenScroll<Content: View>: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    @State private var position = ScrollPosition()
    var jumps = 0
    var hidesUnderStatusBar = true
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView { content.frame(maxWidth: .infinity, alignment: .leading) }
            .scrollPosition($position)
            .background(Color.ground)
            .overlay(alignment: .top) {
                if hidesUnderStatusBar {
                    Color.clear.frame(height: 0).background(Color.ground, ignoresSafeAreaEdges: .top)
                        .allowsHitTesting(false).accessibilityHidden(true)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .onChange(of: jumps) {
                withAnimation(reducesMotion ? nil : .snappy) { position.scrollTo(edge: .top) }
            }
            .task {
                guard let offset = model.options.scroll else { return }
                for _ in 1...5 {
                    try? await Task.sleep(for: .seconds(1))
                    position.scrollTo(y: offset)
                }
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
    @State private var height: CGFloat?
    let title: String
    var fitsContent = true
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
            .onGeometryChange(for: CGFloat.self) {
                $0.size.height
            } action: {
                height = $0
            }
        }
        .scrollBounceBehavior(.basedOnSize)
        .foregroundStyle(Color.ink)
        .background(Color.surface)
        .presentationDetents(detents)
        .presentationDragIndicator(.visible)
        .presentationCornerRadius(16)
        .presentationBackground(Color.surface)
    }

    private var detents: Set<PresentationDetent> {
        guard fitsContent else { return [.large] }
        guard let height else { return [.medium] }
        return [.height(height)]
    }
}

struct SwipeBack: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> Controller { Controller() }

    func updateUIViewController(_ controller: Controller, context: Context) {}

    final class Controller: UIViewController, UIGestureRecognizerDelegate {
        private weak var usual: (any UIGestureRecognizerDelegate)?

        override func viewWillAppear(_ animated: Bool) {
            super.viewWillAppear(animated)
            guard let gesture = navigationController?.interactivePopGestureRecognizer, gesture.delegate !== self else {
                return
            }
            usual = gesture.delegate
            gesture.delegate = self
            gesture.isEnabled = true
        }

        override func viewWillDisappear(_ animated: Bool) {
            super.viewWillDisappear(animated)
            guard let gesture = navigationController?.interactivePopGestureRecognizer, gesture.delegate === self else {
                return
            }
            gesture.delegate = usual
        }

        func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
            guard let stack = navigationController else { return false }
            return stack.viewControllers.count > 1 && stack.transitionCoordinator == nil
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
        VStack(alignment: .leading, spacing: 10) {
            ForEach(text.split(separator: "\n"), id: \.self) { paragraph in
                Text(paragraph).lineSpacing(6).fixedSize(horizontal: false, vertical: true)
            }
        }
    }
}

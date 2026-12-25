import SwiftUI

struct EventTopBar: View {
    nonisolated static let height: CGFloat = 52
    nonisolated static let pictureLabel: CGFloat = 24
    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    let name: String
    let isSolid: Bool
    let goBack: () -> Void

    var body: some View {
        HStack(spacing: 12) {
            RoundIconButton(icon: .chevronLeft, title: language("戻る", "Back"), action: goBack)
            Text(name).font(.headline).foregroundStyle(Color.ink)
                .lineLimit(1)
                .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                .opacity(isSolid ? 1 : 0)
                .accessibilityHidden(true)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 16)
        .frame(height: Self.height)
        .background { strip }
        .background(alignment: .top) { StatusBarScrim() }
        .animation(reducesMotion ? nil : .easeOut(duration: 0.15), value: isSolid)
    }

    private var strip: some View {
        Color.ground
            .overlay(alignment: .bottom) { Rectangle().fill(Color.hairline).frame(height: 1) }
            .ignoresSafeArea(edges: .top)
            .opacity(isSolid ? 1 : 0)
            .allowsHitTesting(isSolid)
    }
}

struct StatusBarScrim: View {
    var body: some View {
        GeometryReader { area in
            LinearGradient(colors: [.ground.opacity(0.92), .ground.opacity(0)], startPoint: .top, endPoint: .bottom)
                .frame(height: area.safeAreaInsets.top + 8)
                .ignoresSafeArea(edges: .top)
        }
        .frame(height: 0)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

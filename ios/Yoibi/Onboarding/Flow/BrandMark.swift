import SwiftUI
import YoibiCore

struct BrandMark: View {
    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    private static let delays = [0.12, 0.2, 0.29, 0.38]

    var body: some View {
        HStack(spacing: 8) {
            symbol
                .frame(width: 40, height: 40)
                .rotationEffect(.degrees(isShown ? 0 : -14))
                .scaleEffect(isShown ? 1 : 0.6)
                .animation(.spring(duration: 0.55, bounce: 0.45), value: hasArrived)
            wordmark
                .frame(width: 72, height: 26)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(language("よいび", "Yoibi"))
        .onAppear { hasArrived = true }
    }

    private var isShown: Bool { isStill || hasArrived }

    private var symbol: some View {
        Canvas { context, size in
            var layer = context
            layer.scaleBy(x: size.width / 704, y: size.height / 704)
            layer.translateBy(x: -160, y: -160)
            for (index, shape) in OnboardingArt.shared.symbol.enumerated() {
                if index == 1 {
                    layer.translateBy(x: 512, y: 570)
                    layer.rotate(by: .degrees(-9))
                    layer.translateBy(x: -512, y: -570)
                }
                paint(shape, in: layer)
            }
        }
    }

    private var wordmark: some View {
        ZStack {
            ForEach(OnboardingArt.shared.wordmark.indices, id: \.self) { index in
                let isDot = index == 3
                ArtShape(
                    source: OnboardingArt.shared.wordmark[index], canvas: CGRect(x: -2, y: -2, width: 292, height: 104)
                )
                .fill(Color.ink)
                .offset(x: isShown || !isDot ? 0 : 7, y: isShown ? 0 : isDot ? -15 : 5)
                .opacity(isShown ? 1 : 0)
                .animation(
                    isStill ? nil : .spring(duration: 0.42, bounce: 0.5).delay(Self.delays[index]), value: hasArrived
                )
            }
        }
    }

    private func paint(_ shape: VectorScene.Shape, in layer: GraphicsContext) {
        guard let path = shape.path else { return }
        if let fill = shape.fill {
            layer.fill(path, with: .color(fill.color()))
        }
        if let stroke = shape.stroke {
            let style = StrokeStyle(lineWidth: shape.width, lineCap: .round, lineJoin: .round)
            layer.stroke(path, with: .color(stroke.color()), style: style)
        }
    }
}

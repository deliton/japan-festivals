import SwiftUI

struct ArtShape: Shape {
    let source: Path
    let canvas: CGRect

    func path(in rect: CGRect) -> Path {
        let scale = min(rect.width / canvas.width, rect.height / canvas.height)
        return source.applying(
            CGAffineTransform(translationX: -canvas.minX, y: -canvas.minY)
                .concatenating(CGAffineTransform(scaleX: scale, y: scale))
        )
    }
}

struct LineIcon: View {
    let name: String
    var size = 24.0
    var isDrawn = true
    var delay: Double?

    private var strokes: [Path] { OnboardingArt.shared.icons[name] ?? [] }

    var body: some View {
        ZStack {
            ForEach(strokes.indices, id: \.self) { index in
                ArtShape(source: strokes[index], canvas: CGRect(x: 0, y: 0, width: 24, height: 24))
                    .trim(from: 0, to: isDrawn ? 1 : 0)
                    .stroke(style: StrokeStyle(lineWidth: 1.75 * size / 24, lineCap: .round, lineJoin: .round))
                    .opacity(isDrawn ? 1 : 0)
                    .animation(drawing(index), value: isDrawn)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }

    private func drawing(_ index: Int) -> Animation? {
        delay.map { .timingCurve(0.5, 0, 0.2, 1, duration: 0.52).delay($0 + Double(index) * 0.1) }
    }
}

struct DrawnIcon: View {
    let name: String
    let size: Double
    let delay: Double

    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    var body: some View {
        LineIcon(name: name, size: size, isDrawn: isStill || hasArrived, delay: isStill ? nil : delay)
            .onAppear { hasArrived = true }
    }
}

struct TargetIcon: View {
    let isSeeking: Bool

    @Environment(\.accessibilityReduceMotion) private var isStill

    var body: some View {
        ZStack {
            LineIcon(name: "target", size: 20)
            if isSeeking, !isStill {
                PhaseAnimator([0.0, 90, 180]) { angle in
                    LineIcon(name: "needle", size: 20).rotationEffect(.degrees(angle))
                } animation: { angle in
                    angle == 0 ? nil : .timingCurve(0.5, 0, 0.3, 1, duration: 0.8).delay(0.25)
                }
                PhaseAnimator([1.0, 1.7]) { scale in
                    LineIcon(name: "heart", size: 20).scaleEffect(scale)
                } animation: { _ in
                    .easeInOut(duration: 0.52)
                }
            } else {
                LineIcon(name: "needle", size: 20)
                LineIcon(name: "heart", size: 20)
            }
        }
    }
}

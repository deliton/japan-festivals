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
    var progress = 1.0

    private var strokes: [Path] { OnboardingArt.shared.icons[name] ?? [] }

    var body: some View {
        ZStack {
            ForEach(strokes.indices, id: \.self) { index in
                let share = Motion.clamp(progress * Double(strokes.count) - Double(index))
                ArtShape(source: strokes[index], canvas: CGRect(x: 0, y: 0, width: 24, height: 24))
                    .trim(from: 0, to: share)
                    .stroke(style: StrokeStyle(lineWidth: 1.75 * size / 24, lineCap: .round, lineJoin: .round))
                    .opacity(share > 0.02 ? 1 : 0)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

struct DrawnIcon: View {
    let name: String
    let size: Double
    let delay: Double

    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var progress = 0.0

    var body: some View {
        Color.clear
            .frame(width: size, height: size)
            .modifier(DrawnStrokes(name: name, size: size, progress: isStill ? 1 : progress))
            .onAppear {
                withAnimation(.timingCurve(0.5, 0, 0.2, 1, duration: 0.8).delay(delay)) {
                    progress = 1
                }
            }
    }
}

private struct DrawnStrokes: ViewModifier, Animatable {
    let name: String
    let size: Double
    var progress: Double

    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func body(content: Content) -> some View {
        content.overlay(LineIcon(name: name, size: size, progress: progress))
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

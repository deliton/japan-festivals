import SwiftUI
import YoibiCore

struct HeroView: View {
    let model: OnboardingModel
    let scale: Double
    let height: Double
    let isRunning: Bool

    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var isStill

    var body: some View {
        Group {
            if isStill {
                still
            } else {
                TimelineView(.animation(minimumInterval: Self.interval, paused: !isRunning)) { timeline in
                    let painter = HeroPainter(model, time: model.clock.time(at: timeline.date))
                    Canvas(opaque: true) { context, size in
                        FrameMeter.time { painter.drawHero(in: stage(context, size)) }
                    }
                }
            }
        }
        .frame(height: height)
        .clipShape(.rect(bottomLeadingRadius: 28, bottomTrailingRadius: 28))
        .contentShape(.rect)
        .gesture(SpatialTapGesture().onEnded { ignite(at: $0.location) })
        .overlay(alignment: .bottomTrailing) { label }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(caption)
    }

    private func ignite(at location: CGPoint) {
        guard !isStill else { return }
        let hidden = model.hasCrossed ? -model.townDrop : model.festivalCrop
        model.ignite(at: CGPoint(x: location.x / scale, y: location.y / scale + hidden))
    }

    static var interval: Double? {
        ProcessInfo.processInfo.isLowPowerModeEnabled ? 1.0 / 30 : nil
    }

    private var still: some View {
        ZStack {
            if model.hasCrossed {
                stillScene(hasCrossed: true).transition(.opacity)
            } else {
                stillScene(hasCrossed: false).transition(.opacity)
            }
        }
    }

    private func stillScene(hasCrossed: Bool) -> some View {
        let drop = hasCrossed ? model.townDrop : -model.festivalCrop
        return Canvas(opaque: true) { context, size in
            HeroPainter.drawStill(hasCrossed: hasCrossed, lowered: drop, in: stage(context, size))
        }
    }

    private var caption: String { language("イラスト", "Illustration") }

    private func stage(_ context: GraphicsContext, _ size: CGSize) -> GraphicsContext {
        context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(.night))
        var layer = context
        layer.scaleBy(x: scale, y: scale)
        return layer
    }

    private var label: some View {
        Text(caption)
            .font(.caption.weight(.bold))
            .foregroundStyle(Color.night)
            .padding(.horizontal, 6)
            .frame(minHeight: 18)
            .background(.white, in: .rect(cornerRadius: 5))
            .padding(10)
    }
}

struct FlightOverlay: View {
    private struct Watch: Hashable {
        let isRunning: Bool
        let end: Double
    }

    let model: OnboardingModel
    let scale: Double
    let isRunning: Bool

    var body: some View {
        TimelineView(.animation(minimumInterval: HeroView.interval, paused: !isRunning)) { timeline in
            let painter = HeroPainter(model, time: model.clock.time(at: timeline.date))
            Canvas { context, _ in
                var layer = context
                layer.scaleBy(x: scale, y: scale)
                painter.drawOverlay(in: layer)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .task(id: Watch(isRunning: isRunning, end: model.flightEnd)) {
            guard isRunning else { return }
            try? await Task.sleep(for: .seconds(max(0, model.flightEnd - model.clock.now)))
            guard !Task.isCancelled else { return }
            model.land()
        }
    }
}

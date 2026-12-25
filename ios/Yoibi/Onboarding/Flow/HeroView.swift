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
                        var layer = context
                        layer.scaleBy(x: scale, y: scale)
                        FrameMeter.time { painter.drawHero(in: layer, crop: crop(size)) }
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
        let hidden = crop(CGSize(width: 0, height: height))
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
        Canvas(opaque: true) { context, size in
            var layer = context
            layer.scaleBy(x: scale, y: scale)
            HeroPainter.drawStill(hasCrossed: hasCrossed, crop: crop(size), in: layer)
        }
    }

    private var caption: String { language("イラスト", "Illustration") }

    private func crop(_ size: CGSize) -> Double {
        model.hasCrossed ? 0 : max(0, FestivalStage.size.height - size.height / scale)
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
    let model: OnboardingModel
    let scale: Double
    let isRunning: Bool

    var body: some View {
        TimelineView(.animation(minimumInterval: HeroView.interval, paused: !isRunning)) { timeline in
            let painter = HeroPainter(model, time: model.clock.time(at: timeline.date))
            Canvas { context, _ in
                guard painter.isOverlayBusy else { return }
                var layer = context
                layer.scaleBy(x: scale, y: scale)
                painter.drawOverlay(in: layer)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

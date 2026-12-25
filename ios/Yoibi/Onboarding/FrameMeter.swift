import QuartzCore
import SwiftUI

final class FrameMeter: NSObject {
    nonisolated(unsafe) static let shared = FrameMeter()
    nonisolated(unsafe) private static var costs: [Double] = []
    nonisolated(unsafe) private var stamps: [Double] = []
    nonisolated(unsafe) private var link: CADisplayLink?

    @MainActor func start() {
        guard link == nil else { return }
        let begin = CACurrentMediaTime()
        _ = OnboardingArt.shared
        NSLog("METER art %.1f ms", (CACurrentMediaTime() - begin) * 1000)
        let link = CADisplayLink(target: self, selector: #selector(tick))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    nonisolated static func time(_ body: () -> Void) {
        let begin = CACurrentMediaTime()
        body()
        costs.append((CACurrentMediaTime() - begin) * 1000)
        guard costs.count == 240 else { return }
        let sorted = costs.sorted()
        NSLog("METER drawing median %.2f ms p95 %.2f ms worst %.2f ms", sorted[120], sorted[228], sorted[239])
        costs = []
    }

    @objc nonisolated private func tick(_ link: CADisplayLink) {
        stamps.append(link.timestamp)
        guard stamps.count == 240 else { return }
        let gaps = zip(stamps.dropFirst(), stamps).map { ($0 - $1) * 1000 }.sorted()
        NSLog("METER frames median %.1f ms p95 %.1f ms worst %.1f ms", gaps[120], gaps[227], gaps[238])
        stamps = []
    }
}

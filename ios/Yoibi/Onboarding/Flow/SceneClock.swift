import Foundation

struct SceneClock {
    private var start: Date
    private var stopped: Date?

    init(start: Date = .now) {
        self.start = start
    }

    var now: Double { time(at: .now) }

    func time(at date: Date) -> Double {
        (stopped ?? date).timeIntervalSince(start)
    }

    mutating func stop() {
        stopped = stopped ?? .now
    }

    mutating func resume() {
        guard let stopped else { return }
        start += Date.now.timeIntervalSince(stopped)
        self.stopped = nil
    }
}

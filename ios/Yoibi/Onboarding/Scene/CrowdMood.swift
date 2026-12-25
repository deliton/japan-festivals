import Foundation

struct CrowdMood {
    private(set) var wonder = 0.0
    private(set) var look = 0.0
    private(set) var gust = 0.0

    init(launches: [Launch], time: Double, isStill: Bool) {
        for launch in launches {
            let age = time - launch.opens - 0.14
            guard age >= 0 else { continue }
            let size = Motion.clamp(launch.radius / 55, 0.3, 1)
            let awe = Motion.smooth(0, 0.3, age) * (1 - Motion.smooth(1.4, 2.8, age)) * size
            wonder = max(wonder, awe)
            look += awe * (launch.centre.x > 180 ? 5 : -8)
            if age > 0.22 {
                gust += sin((age - 0.22) * 7) * exp(-1.9 * (age - 0.22)) * size
            }
        }
        look = Motion.clamp(look, -10, 9)
        if isStill {
            wonder *= 0.6
            gust = 0
            look = 0
        }
    }

    static func jumps(for launches: [Launch], over minimum: Double) -> [Double] {
        var jumps: [Double] = []
        for launch in launches.sorted(by: { $0.opens < $1.opens }) where launch.radius >= minimum {
            let start = launch.opens + 0.2
            if start - (jumps.last ?? -9) > Hop.length + 0.5 {
                jumps.append(start)
            }
        }
        return jumps
    }
}

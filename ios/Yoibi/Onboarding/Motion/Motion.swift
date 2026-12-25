import CoreGraphics
import Foundation

enum Motion {
    static let turn = Double.pi * 2

    static func clamp(_ value: Double, _ low: Double = 0, _ high: Double = 1) -> Double {
        min(max(value, low), high)
    }

    static func lerp(_ start: Double, _ end: Double, _ amount: Double) -> Double {
        start + (end - start) * amount
    }

    static func smooth(_ start: Double, _ end: Double, _ value: Double) -> Double {
        let amount = clamp((value - start) / (end - start))
        return amount * amount * (3 - 2 * amount)
    }

    static func easeOut(_ amount: Double, power: Double = 3) -> Double {
        1 - pow(1 - clamp(amount), power)
    }

    static func spring(_ time: Double, frequency: Double, damping: Double) -> Double {
        time <= 0 ? 0 : 1 - exp(-damping * time) * cos(turn * frequency * time)
    }

    static func hash(_ first: Int, _ second: Int = 0) -> Double {
        let left = (UInt32(truncatingIfNeeded: first) ^ 0x9e37_79b9) &* 0x85eb_ca6b
        let right = (UInt32(truncatingIfNeeded: second) &+ 0x7f4a_7c15) &* 0xc2b2_ae35
        var mixed = left ^ right
        mixed = (mixed ^ (mixed >> 15)) &* 0x2c1b_3c6d
        mixed = (mixed ^ (mixed >> 12)) &* 0x297a_2d39
        return Double(mixed ^ (mixed >> 15)) / 4_294_967_296
    }

    static func lerp(_ start: CGPoint, _ end: CGPoint, _ amount: Double) -> CGPoint {
        CGPoint(x: lerp(start.x, end.x, amount), y: lerp(start.y, end.y, amount))
    }
}

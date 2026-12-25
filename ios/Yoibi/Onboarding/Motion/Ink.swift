import SwiftUI

struct Ink: Equatable, Sendable {
    var red: Double
    var green: Double
    var blue: Double

    init(red: Double, green: Double, blue: Double) {
        self.red = red
        self.green = green
        self.blue = blue
    }

    init(_ hex: UInt32) {
        red = Double((hex >> 16) & 255)
        green = Double((hex >> 8) & 255)
        blue = Double(hex & 255)
    }

    init?(text: String) {
        guard text.hasPrefix("#"), let hex = UInt32(text.dropFirst(), radix: 16) else { return nil }
        self.init(hex)
    }

    static let coral = Self(0xFF8A63)
    static let gold = Self(0xFFC857)
    static let sky = Self(0x9DB0FF)
    static let cream = Self(0xFFF6EC)
    static let pink = Self(0xF59A86)
    static let ember = Self(0xB4320F)
    static let night = Self(0x141B2E)
    static let dusk = Self(0x7C8AA8)
    static let unlit = Self(0x39415C)
    static let warm = Self(0xFFE3A3)

    var lightness: Double { (red + green + blue) / 765 }

    var key: Int { (Int(red) >> 2) << 12 | (Int(green) >> 2) << 6 | Int(blue) >> 2 }

    func mixed(with other: Self, _ amount: Double) -> Self {
        Self(
            red: Motion.lerp(red, other.red, amount),
            green: Motion.lerp(green, other.green, amount),
            blue: Motion.lerp(blue, other.blue, amount)
        )
    }

    func color(_ alpha: Double = 1) -> Color {
        Color(.sRGB, red: red / 255, green: green / 255, blue: blue / 255, opacity: Motion.clamp(alpha))
    }
}

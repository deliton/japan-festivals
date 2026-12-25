import SwiftUI
import UIKit

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(
            red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: 1
        )
    }

    static func pair(_ light: UInt32, _ dark: UInt32) -> UIColor {
        UIColor { $0.userInterfaceStyle == .dark ? UIColor(hex: dark) : UIColor(hex: light) }
    }
}

enum Palette {
    static let ground = UIColor.pair(0xF2F5F9, 0x0C1120)
    static let surface = UIColor.pair(0xFFFFFF, 0x161D30)
    static let sunk = UIColor.pair(0xE4E9F1, 0x222B44)
    static let ink = UIColor.pair(0x141B2E, 0xF2F5FA)
    static let onInk = UIColor.pair(0xF2F5F9, 0x141B2E)
    static let inkSecondary = UIColor.pair(0x4A5369, 0xAEB8CC)
    static let matsuri = UIColor.pair(0xB4320F, 0xFF8A63)
    static let matsuriTint = UIColor.pair(0xFBE5DD, 0x3D2018)
    static let fireworks = UIColor.pair(0x2746C7, 0x9DB1FF)
    static let fireworksTint = UIColor.pair(0xE2E8FD, 0x1C2750)
    static let confirmed = UIColor.pair(0x0B6654, 0x62D6B6)
    static let cancelled = UIColor.pair(0x5B6275, 0xA3ADC2)
    static let warningText = UIColor.pair(0x5A3A00, 0xFFD27A)
    static let warningLine = UIColor.pair(0x8A5A00, 0xFFD27A)
    static let warningFill = UIColor.pair(0xFFE8B3, 0x3B2C08)
    static let hairline = UIColor.pair(0xD3DAE6, 0x2B3552)
    static let platinum = UIColor(hex: 0xE6EBF1)
    static let platinumEdge = UIColor(hex: 0x7C8A9C)
    static let night = UIColor(hex: 0x141B2E)
    static let nightPanel = UIColor.pair(0x141B2E, 0x161D30)
    static let nightRaised = UIColor(hex: 0x232D47)
    static let nightCover = UIColor.pair(0x141B2E, 0x222B44)
    static let snow = UIColor(hex: 0xF2F5FA)
    static let nightSecondary = UIColor(hex: 0xAEB8CC)
    static let holiday = UIColor(hex: 0xFFA0A0)
    static let lanternCap = UIColor(hex: 0x7C8AA8)
    static let lanternUnlit = UIColor(hex: 0x2B3552)
    static let lanternLit = UIColor(hex: 0xFF8A63)
    static let nightConfirmed = UIColor(hex: 0x62D6B6)
    static let nightFireworks = UIColor(hex: 0x9DB1FF)
    static let badge = UIColor(hex: 0xB4320F)
}

extension Color {
    static let ground = Color(uiColor: Palette.ground)
    static let surface = Color(uiColor: Palette.surface)
    static let sunk = Color(uiColor: Palette.sunk)
    static let ink = Color(uiColor: Palette.ink)
    static let onInk = Color(uiColor: Palette.onInk)
    static let inkSecondary = Color(uiColor: Palette.inkSecondary)
    static let matsuri = Color(uiColor: Palette.matsuri)
    static let matsuriTint = Color(uiColor: Palette.matsuriTint)
    static let fireworks = Color(uiColor: Palette.fireworks)
    static let fireworksTint = Color(uiColor: Palette.fireworksTint)
    static let confirmed = Color(uiColor: Palette.confirmed)
    static let cancelled = Color(uiColor: Palette.cancelled)
    static let warningText = Color(uiColor: Palette.warningText)
    static let warningLine = Color(uiColor: Palette.warningLine)
    static let warningFill = Color(uiColor: Palette.warningFill)
    static let hairline = Color(uiColor: Palette.hairline)
    static let platinum = Color(uiColor: Palette.platinum)
    static let platinumEdge = Color(uiColor: Palette.platinumEdge)
    static let night = Color(uiColor: Palette.night)
    static let nightPanel = Color(uiColor: Palette.nightPanel)
    static let nightRaised = Color(uiColor: Palette.nightRaised)
    static let nightCover = Color(uiColor: Palette.nightCover)
    static let snow = Color(uiColor: Palette.snow)
    static let nightSecondary = Color(uiColor: Palette.nightSecondary)
    static let holiday = Color(uiColor: Palette.holiday)
    static let lanternCap = Color(uiColor: Palette.lanternCap)
    static let lanternUnlit = Color(uiColor: Palette.lanternUnlit)
    static let lanternLit = Color(uiColor: Palette.lanternLit)
    static let nightConfirmed = Color(uiColor: Palette.nightConfirmed)
    static let nightFireworks = Color(uiColor: Palette.nightFireworks)
}

import UIKit
import YoibiCore

struct PinStyle: Hashable {
    let type: EventType
    let isUnsure: Bool
    let rank: Rank?
    let isApproximate: Bool
    let count: Int
    var isSelected = false

    init(_ first: EventSummary, among events: [EventSummary]) {
        type = first.type
        isUnsure = events.contains { $0.state != .confirmed }
        rank = events.compactMap(\.rank).max()
        isApproximate = events.contains { $0.place.precision.isApproximate }
        count = events.count
    }
}

struct ClusterStyle: Hashable {
    let label: String
    let count: Int
    let share: Int
    let rank: Rank?

    init(matsuri: Int, fireworks: Int, rank: Rank?, language: Language) {
        count = matsuri + fireworks
        share = matsuri == 0 ? 0 : fireworks == 0 ? 24 : min(23, max(1, 24 * matsuri / (matsuri + fireworks)))
        self.rank = rank
        label = Self.label(count, language)
    }

    var diameter: CGFloat {
        switch count {
        case ..<10: 36
        case ..<100: 44
        default: 56
        }
    }

    private static func label(_ count: Int, _ language: Language) -> String {
        guard count >= 1000 else { return "\(count)" }
        if language == .japanese { return count.formatted(.number.locale(Locale(identifier: "ja_JP"))) }
        let tenths = count / 100
        return tenths % 10 == 0 || count >= 10_000 ? "\(count / 1000)k" : "\(tenths / 10).\(tenths % 10)k"
    }
}

@MainActor
final class PinImages {
    static let canvas = CGSize(width: 64, height: 68)
    private static let middle = CGPoint(x: 32, y: 36)
    private var pins: [PinStyle: UIImage] = [:]
    private var clusters: [ClusterStyle: UIImage] = [:]

    func pin(_ style: PinStyle) -> UIImage {
        if let known = pins[style] { return known }
        let image = UIGraphicsImageRenderer(size: Self.canvas).image { Self.draw(style, in: $0.cgContext) }
        pins[style] = image
        return image
    }

    func cluster(_ style: ClusterStyle) -> UIImage {
        if let known = clusters[style] { return known }
        let image = style.rank.map { Self.rankCluster(style, $0) } ?? Self.ring(style)
        clusters[style] = image
        return image
    }

    private static func color(_ type: EventType) -> UIColor {
        UIColor(hex: type == .matsuri ? 0xB4320F : 0x2746C7)
    }

    private static func draw(_ style: PinStyle, in context: CGContext) {
        if style.isApproximate {
            disc(context, radius: 28, fill: color(style.type).withAlphaComponent(0.18))
        }
        let scale: CGFloat = style.isSelected ? 1.2 : 1
        disc(context, radius: 20 * scale, fill: .white)
        disc(context, radius: 18.5 * scale, fill: style.isSelected ? Palette.night : color(style.type))
        if style.isSelected { disc(context, radius: 15.5 * scale, fill: color(style.type)) }
        let glyph = UIImage(named: style.type.rawValue)?.withTintColor(.white)
        let size = 25.2 * scale
        glyph?.draw(in: CGRect(x: middle.x - size / 2, y: middle.y - size / 2, width: size, height: size))
        if let rank = style.rank { rankRing(context, rank, scale: scale) }
        if style.isUnsure { questionBadge(context, scale: scale) }
        if style.count > 1 { countBadge(context, "\(style.count)", scale: scale) }
    }

    private static func disc(_ context: CGContext, radius: CGFloat, fill: UIColor) {
        context.setFillColor(fill.cgColor)
        context.fillEllipse(in: square(middle, radius))
    }

    private static func square(_ center: CGPoint, _ radius: CGFloat) -> CGRect {
        CGRect(x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius)
    }

    private static func rankRing(_ context: CGContext, _ rank: Rank, scale: CGFloat) {
        let metal: CGFloat = [Rank.bronze: 2.2, .silver: 2.6, .gold: 2.8][rank] ?? 2.8
        context.saveGState()
        context.setShadow(offset: .zero, blur: 5, color: rank.glow.cgColor)
        for (color, width) in [(rank.line, metal + 1.6), (rank.fill, metal)] {
            context.setStrokeColor(color.cgColor)
            context.setLineWidth(width * scale)
            context.strokeEllipse(in: square(middle, 20.5 * scale))
            context.setShadow(offset: .zero, blur: 0, color: nil)
        }
        context.translateBy(x: middle.x, y: middle.y)
        context.scaleBy(x: scale, y: scale)
        context.addPath(rank.crest)
        context.setFillColor(rank.fill.cgColor)
        context.setStrokeColor(rank.line.cgColor)
        context.setLineWidth(1.4)
        context.setLineJoin(.round)
        context.drawPath(using: .fillStroke)
        context.restoreGState()
    }

    private static func questionBadge(_ context: CGContext, scale: CGFloat) {
        let center = CGPoint(x: middle.x + 15 * scale, y: middle.y + 15 * scale)
        context.setFillColor(UIColor.white.cgColor)
        context.setStrokeColor(Palette.night.cgColor)
        context.setLineWidth(1.5)
        context.fillEllipse(in: square(center, 8))
        context.strokeEllipse(in: square(center, 8))
        text("?", size: 13, color: Palette.night, at: center)
    }

    private static func countBadge(_ context: CGContext, _ label: String, scale: CGFloat) {
        let center = CGPoint(x: middle.x + 16 * scale, y: middle.y - 16 * scale)
        context.setFillColor(Palette.night.cgColor)
        context.fillEllipse(in: square(center, 10))
        text(label, size: 12, color: .white, at: center)
    }

    private static func text(_ value: String, size: CGFloat, color: UIColor, at center: CGPoint) {
        let words = NSAttributedString(
            string: value,
            attributes: [.font: UIFont.systemFont(ofSize: size, weight: .bold), .foregroundColor: color]
        )
        let area = words.size()
        words.draw(at: CGPoint(x: center.x - area.width / 2, y: center.y - area.height / 2))
    }

    private static func rankCluster(_ style: ClusterStyle, _ rank: Rank) -> UIImage {
        UIGraphicsImageRenderer(size: canvas).image { drawing in
            disc(drawing.cgContext, radius: 19, fill: Palette.night)
            rankRing(drawing.cgContext, rank, scale: 1)
            text(style.label, size: 15, color: .white, at: middle)
        }
    }

    private static func ring(_ style: ClusterStyle) -> UIImage {
        let size = max(style.diameter, 44)
        return UIGraphicsImageRenderer(size: CGSize(width: size, height: size)).image { drawing in
            let context = drawing.cgContext
            let center = CGPoint(x: size / 2, y: size / 2)
            context.setFillColor(UIColor.white.cgColor)
            context.fillEllipse(in: square(center, style.diameter / 2))
            let matsuri = CGFloat(style.share) / 24
            let circle = square(center, style.diameter / 2 - 3)
            arc(context, circle, from: 0, to: matsuri, color(.matsuri))
            arc(context, circle, from: matsuri, to: 1, color(.fireworks))
            let fontSize: CGFloat = style.diameter < 40 ? 13 : style.label.count > 4 ? 14 : 15
            text(style.label, size: fontSize, color: Palette.night, at: center)
        }
    }

    private static func arc(
        _ context: CGContext, _ circle: CGRect, from start: CGFloat, to end: CGFloat, _ color: UIColor
    ) {
        guard end > start else { return }
        let radius = circle.width / 2
        let gap: CGFloat = end - start < 1 ? 1.5 / radius : 0
        context.setStrokeColor(color.cgColor)
        context.setLineWidth(5)
        context.addArc(
            center: CGPoint(x: circle.midX, y: circle.midY), radius: radius,
            startAngle: 2 * .pi * start - .pi / 2 + gap,
            endAngle: 2 * .pi * end - .pi / 2 - gap, clockwise: false
        )
        context.strokePath()
    }
}

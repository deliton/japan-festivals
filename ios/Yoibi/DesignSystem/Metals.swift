import SwiftUI
import YoibiCore

extension CGPath {
    static func shapes(_ shapes: [[CGPoint]]) -> CGPath {
        let path = CGMutablePath()
        for shape in shapes {
            path.addLines(between: shape)
            path.closeSubpath()
        }
        return path
    }

    static func diamonds(at centers: [CGPoint], _ half: CGSize) -> CGPath {
        shapes(
            centers.map { center in
                [
                    CGPoint(x: center.x, y: center.y - half.height), CGPoint(x: center.x + half.width, y: center.y),
                    CGPoint(x: center.x, y: center.y + half.height), CGPoint(x: center.x - half.width, y: center.y),
                ]
            }
        )
    }
}

extension Rank {
    var fill: UIColor {
        switch self {
        case .bronze: UIColor(hex: 0xEDB68C)
        case .silver: UIColor(hex: 0xE6EBF1)
        case .gold: UIColor(hex: 0xF6D36B)
        }
    }

    var line: UIColor {
        switch self {
        case .bronze: UIColor(hex: 0x8A4B22)
        case .silver: UIColor(hex: 0x5F6E82)
        case .gold: UIColor(hex: 0x8A6100)
        }
    }

    var glow: UIColor {
        switch self {
        case .bronze: .clear
        case .silver: UIColor(hex: 0x8FA6C4)
        case .gold: UIColor(hex: 0xE0A81E)
        }
    }

    var medal: CGPath {
        switch self {
        case .bronze: .diamonds(at: [CGPoint(x: 20, y: 20)], CGSize(width: 8, height: 10))
        case .silver:
            .diamonds(at: [CGPoint(x: 14, y: 20), CGPoint(x: 26, y: 20)], CGSize(width: 5.6, height: 7))
        case .gold:
            .shapes([
                [
                    CGPoint(x: 10, y: 26), CGPoint(x: 8.5, y: 13.5), CGPoint(x: 15, y: 18.5), CGPoint(x: 20, y: 10),
                    CGPoint(x: 25, y: 18.5), CGPoint(x: 31.5, y: 13.5), CGPoint(x: 30, y: 26),
                ],
                [
                    CGPoint(x: 10, y: 27.5), CGPoint(x: 30, y: 27.5), CGPoint(x: 30, y: 31), CGPoint(x: 10, y: 31),
                ],
            ])
        }
    }

    var crest: CGPath {
        switch self {
        case .bronze: return .diamonds(at: [CGPoint(x: 0, y: -22)], CGSize(width: 5.2, height: 6.5))
        case .silver:
            return .diamonds(at: [CGPoint(x: -5, y: -22), CGPoint(x: 5, y: -22)], CGSize(width: 4.8, height: 6))
        case .gold:
            let crown = CGMutablePath()
            crown.addLines(between: [
                CGPoint(x: -7, y: -18), CGPoint(x: -9, y: -29), CGPoint(x: -3.5, y: -24.5), CGPoint(x: 0, y: -31),
                CGPoint(x: 3.5, y: -24.5), CGPoint(x: 9, y: -29), CGPoint(x: 7, y: -18),
            ])
            crown.addQuadCurve(to: CGPoint(x: -7, y: -18), control: CGPoint(x: 0, y: -20.5))
            crown.closeSubpath()
            return crown
        }
    }
}

struct RankMedal: View {
    let rank: Rank
    @ScaledMetric private var size: CGFloat

    init(_ rank: Rank, size: CGFloat) {
        self.rank = rank
        _size = ScaledMetric(wrappedValue: size, relativeTo: .footnote)
    }

    var body: some View {
        Canvas { context, area in
            context.scaleBy(x: area.width / 40, y: area.width / 40)
            let disc = Path(ellipseIn: CGRect(x: 1.5, y: 1.5, width: 37, height: 37))
            context.fill(disc, with: .color(.night))
            context.stroke(disc, with: .color(.white), lineWidth: 1.5)
            let metal = GraphicsContext.Shading.color(Color(uiColor: rank.fill))
            context.stroke(Path(ellipseIn: CGRect(x: 5, y: 5, width: 30, height: 30)), with: metal, lineWidth: 2)
            context.fill(Path(rank.medal), with: metal)
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

struct RankPill: View {
    @Environment(\.language) private var language
    let rank: Rank

    var body: some View {
        HStack(spacing: 6) {
            RankMedal(rank, size: 20)
            Text(rank.title(language)).font(.footnote.weight(.bold))
        }
        .foregroundStyle(Color.night)
        .padding(.leading, 4).padding(.trailing, 10).padding(.vertical, 3)
        .background(Color(uiColor: rank.fill), in: .capsule)
        .overlay { Capsule().strokeBorder(Color(uiColor: rank.line), lineWidth: 1) }
        .accessibilityElement(children: .combine)
    }
}

struct RankFrame: ViewModifier {
    static let width: CGFloat = 3

    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    let rank: Rank?
    @State private var isBright = false

    func body(content: Content) -> some View {
        if let rank {
            content
                .padding(Self.width)
                .background {
                    plate.fill(Color(uiColor: rank.fill)).shadow(color: Color(uiColor: rank.glow), radius: 3)
                }
                .background { if rank == .gold { halo(Color(uiColor: rank.glow)) } }
                .overlay { plate.strokeBorder(Color(uiColor: rank.line), lineWidth: 1) }
                .overlay(alignment: .top) { RankMedal(rank, size: 24).offset(y: -12) }
                .onAppear {
                    guard rank == .gold, !reducesMotion else { return }
                    withAnimation(.easeInOut(duration: 1.2).repeatCount(5, autoreverses: true)) { isBright = true }
                }
        } else {
            content
        }
    }

    private var plate: RoundedRectangle { RoundedRectangle(cornerRadius: 13) }

    private func halo(_ color: Color) -> some View {
        plate.fill(color).blur(radius: 5).padding(14).drawingGroup().padding(-14).opacity(isBright ? 0.9 : 0)
    }
}

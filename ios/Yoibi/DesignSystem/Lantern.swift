import SwiftUI
import YoibiCore

struct Lantern: View {
    enum Look {
        case night
        case paper
    }

    let level: Int
    var look = Look.night
    var isOutline = false
    var rank: Rank?
    var isTall = false

    var body: some View {
        Canvas { context, size in
            context.scaleBy(x: size.width / 36, y: size.width / 36)
            if isTall { context.translateBy(x: 0, y: 6) }
            if rank == .gold {
                context.fill(Self.round(CGRect(x: 0, y: 2, width: 36, height: 28), 13), with: .color(Self.halo))
            }
            if isOutline {
                let ring = Self.round(CGRect(x: 3, y: 5, width: 30, height: 22), 10)
                context.stroke(ring, with: .color(.lanternLit), lineWidth: 2)
            } else {
                drawPaper(context)
            }
            LanternOrnament(rank: rank).draw(context)
        }
        .aspectRatio(36 / (isTall ? 44 : 32), contentMode: .fit)
        .accessibilityHidden(true)
    }

    private static let halo = Color(uiColor: Rank.gold.fill).opacity(0.22)

    private static func round(_ area: CGRect, _ radius: CGFloat) -> Path {
        Path(roundedRect: area, cornerRadius: radius)
    }

    private func drawPaper(_ context: GraphicsContext) {
        let paper = Self.round(CGRect(x: 2, y: 4, width: 32, height: 24), 11)
        context.fill(paper, with: .color(look == .night ? .lanternUnlit : .sunk))
        guard look == .night else { return }
        var inside = context
        inside.clip(to: paper)
        let light = CGFloat(level) * 6
        inside.fill(Path(CGRect(x: 0, y: 28 - light, width: 36, height: light)), with: .color(.lanternLit))
        let ribs = Path { path in
            for height in rank == .gold ? [10.0, 22.0] : [12.0, 20.0] {
                path.move(to: CGPoint(x: 3, y: height))
                path.addLine(to: CGPoint(x: 33, y: height))
            }
        }
        let colour = rank == .gold ? Color(uiColor: Rank.gold.fill) : .night
        inside.stroke(ribs, with: .color(colour), lineWidth: rank == .gold ? 1.3 : 1)
    }
}

private struct LanternOrnament {
    let rank: Rank?

    func draw(_ context: GraphicsContext) {
        switch rank {
        case nil: context.fill(caps(from: 11, width: 14), with: .color(.lanternCap))
        case .bronze: drawBronze(context)
        case .silver: drawSilver(context)
        case .gold: drawGold(context)
        }
    }

    private func caps(from left: CGFloat, width: CGFloat) -> Path {
        Path { path in
            path.addRect(CGRect(x: left, y: 0, width: width, height: 4))
            path.addRect(CGRect(x: left, y: 28, width: width, height: 4))
        }
    }

    private func drawBronze(_ context: GraphicsContext) {
        let metal = GraphicsContext.Shading.color(Color(uiColor: Rank.bronze.fill))
        context.fill(caps(from: 10, width: 16), with: metal)
        plaque(context, Path(ellipseIn: CGRect(x: 12.5, y: 10.5, width: 11, height: 11)), metal)
        let diamond = CGPath.diamonds(at: [CGPoint(x: 18, y: 16)], CGSize(width: 2.7, height: 3.4))
        context.fill(Path(diamond), with: .color(.night))
    }

    private func drawSilver(_ context: GraphicsContext) {
        let metal = GraphicsContext.Shading.color(Color(uiColor: Rank.silver.fill))
        context.fill(caps(from: 10, width: 16), with: metal)
        let ring = Path(roundedRect: CGRect(x: 2.5, y: 4.5, width: 31, height: 23), cornerRadius: 10.5)
        context.stroke(ring, with: metal, lineWidth: 1.2)
        plaque(context, Path(roundedRect: CGRect(x: 8.5, y: 11, width: 19, height: 10), cornerRadius: 5), metal)
        let centers = [CGPoint(x: 14.5, y: 16), CGPoint(x: 21.5, y: 16)]
        context.fill(Path(CGPath.diamonds(at: centers, CGSize(width: 2.7, height: 3.4))), with: .color(.night))
    }

    private func drawGold(_ context: GraphicsContext) {
        let colours = [Color(uiColor: UIColor(hex: 0xFFF3C4)), Color(uiColor: Rank.gold.fill), .goldShade]
        func metal(_ top: CGFloat, _ bottom: CGFloat) -> GraphicsContext.Shading {
            .linearGradient(
                Gradient(colors: colours), startPoint: CGPoint(x: 0, y: top), endPoint: CGPoint(x: 0, y: bottom)
            )
        }
        let frame = Path(roundedRect: CGRect(x: 2, y: 4, width: 32, height: 24), cornerRadius: 11)
        context.stroke(frame, with: metal(4, 28), lineWidth: 1.8)
        let hook = Path(ellipseIn: CGRect(x: 15.7, y: -4.9, width: 4.6, height: 4.6))
        context.stroke(hook, with: metal(-5, 0), lineWidth: 1.5)
        context.fill(roof, with: metal(0, 5))
        context.fill(tassel, with: metal(28, 38))
        plaque(context, Path(ellipseIn: CGRect(x: 10.5, y: 8.5, width: 15, height: 15)), metal(8, 24))
        context.fill(crown, with: .color(.night))
    }

    private func plaque(_ context: GraphicsContext, _ shape: Path, _ metal: GraphicsContext.Shading) {
        context.fill(shape, with: metal)
        context.stroke(shape, with: .color(.night), lineWidth: 1)
    }

    private var roof: Path {
        Path { path in
            path.move(to: CGPoint(x: 7, y: 1.2))
            path.addQuadCurve(to: CGPoint(x: 12, y: 4.5), control: CGPoint(x: 8.5, y: 4.5))
            path.addLine(to: CGPoint(x: 24, y: 4.5))
            path.addQuadCurve(to: CGPoint(x: 29, y: 1.2), control: CGPoint(x: 27.5, y: 4.5))
            path.addQuadCurve(to: CGPoint(x: 24, y: 0.5), control: CGPoint(x: 26, y: 2))
            path.addLine(to: CGPoint(x: 12, y: 0.5))
            path.addQuadCurve(to: CGPoint(x: 7, y: 1.2), control: CGPoint(x: 10, y: 2))
        }
    }

    private var tassel: Path {
        var path = Path(
            CGPath.shapes([
                [
                    CGPoint(x: 10.5, y: 28), CGPoint(x: 25.5, y: 28), CGPoint(x: 24, y: 31.5), CGPoint(x: 12, y: 31.5),
                ],
                [
                    CGPoint(x: 16.3, y: 34), CGPoint(x: 15.3, y: 38), CGPoint(x: 20.7, y: 38), CGPoint(x: 19.7, y: 34),
                ],
            ])
        )
        path.addEllipse(in: CGRect(x: 16.3, y: 31, width: 3.4, height: 3.4))
        return path
    }

    private var crown: Path {
        Path(
            CGPath.shapes([
                [
                    CGPoint(x: 13.7, y: 19.2), CGPoint(x: 13, y: 13), CGPoint(x: 15.9, y: 15), CGPoint(x: 18, y: 11.2),
                    CGPoint(x: 20.1, y: 15), CGPoint(x: 23, y: 13), CGPoint(x: 22.3, y: 19.2),
                ]
            ])
        )
    }
}

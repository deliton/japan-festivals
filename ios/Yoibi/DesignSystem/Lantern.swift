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

    var body: some View {
        Canvas { context, size in
            let scale = size.width / 36
            context.scaleBy(x: scale, y: scale)
            let caps = Path { path in
                path.addRect(CGRect(x: 11, y: 0, width: 14, height: 4))
                path.addRect(CGRect(x: 11, y: 28, width: 14, height: 4))
            }
            context.fill(caps, with: .color(.lanternCap))
            if isOutline {
                let ring = Path(roundedRect: CGRect(x: 3, y: 5, width: 30, height: 22), cornerRadius: 10)
                context.stroke(ring, with: .color(.lanternLit), lineWidth: 2)
                return
            }
            let paper = Path(roundedRect: CGRect(x: 2, y: 4, width: 32, height: 24), cornerRadius: 11)
            context.fill(paper, with: .color(look == .night ? .lanternUnlit : .sunk))
            guard look == .night else { return }
            context.clip(to: paper)
            let light = CGFloat(level) * 6
            context.fill(Path(CGRect(x: 0, y: 28 - light, width: 36, height: light)), with: .color(.lanternLit))
            let ribs = Path { path in
                for height in [12.0, 20.0] {
                    path.move(to: CGPoint(x: 3, y: height))
                    path.addLine(to: CGPoint(x: 33, y: height))
                }
            }
            context.stroke(ribs, with: .color(.night), lineWidth: 1)
        }
        .aspectRatio(36 / 32, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

struct FireworkMark: View {
    var body: some View {
        YoibiIcon(.fireworks, size: 13).foregroundStyle(Color.nightFireworks)
    }
}

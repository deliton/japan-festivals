import SwiftUI
import YoibiCore

struct CoverArt: Hashable {
    let asset: String
    let isInk: Bool

    init(_ event: EventSummary) {
        self.init(
            motif: event.type == .fireworks ? .fireworks : event.motif, seed: event.eventID,
            isBuddhist: event.place.kind == .temple
        )
    }

    init(motif: Motif, seed: Int, isBuddhist: Bool = false) {
        let names = Self.names(motif, isBuddhist: isBuddhist)
        isInk = motif == .fireworks || seed.isMultiple(of: 2)
        asset = "\(names[abs(seed / 2) % names.count])-\(isInk ? "ink" : "tint")"
    }

    var fillsFrame: Bool { ["rope", "shide", "motif-lantern", "motif-sea"].contains { asset.hasPrefix($0) } }
    var background: Color { isInk ? .nightCover : Self.tints(asset) }

    private static func tints(_ asset: String) -> Color {
        fireworks.contains { asset.hasPrefix($0) } ? .fireworksTint : .matsuriTint
    }

    private static func names(_ motif: Motif, isBuddhist: Bool) -> [String] {
        switch motif {
        case .fireworks: fireworks
        case .general: isBuddhist ? secular : secular + shinto
        default: ["motif-\(motif.rawValue.replacingOccurrences(of: "_", with: "-"))"]
        }
    }

    private static let fireworks = ["yanagi", "kamuro", "botan", "starmine", "niagara", "yashi", "kyokudo", "hachi"]
    private static let secular = ["ribs", "nobori", "uchiwa", "furin", "kazaguruma", "yoyo", "motif-general"]
    private static let shinto = ["rope", "shide", "torii", "kitsune"]
}

struct CoverView: View {
    let art: CoverArt
    var mode = ContentMode.fill
    var clearance: CGFloat = 0

    var body: some View {
        art.background
            .overlay {
                Image(decorative: art.asset).resizable().aspectRatio(contentMode: isLowered ? .fit : mode)
                    .padding(.top, isLowered ? clearance : 0)
            }
            .clipped()
            .overlay(alignment: .bottomLeading) { IllustrationTag() }
    }

    private var isLowered: Bool { clearance > 0 && !art.fillsFrame }
}

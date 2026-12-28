import SwiftUI
import YoibiCore

struct StatusPill: View {
    @Environment(\.language) private var language
    let state: DateState
    var size = Size.usual

    enum Size {
        case small
        case usual
        case large

        var icon: CGFloat {
            switch self {
            case .small: 13
            case .usual: 14
            case .large: 20
            }
        }

        var font: Font {
            switch self {
            case .small: .caption
            case .usual: .footnote
            case .large: .body
            }
        }
    }

    var body: some View {
        HStack(spacing: size == .large ? 6 : 4) {
            YoibiIcon(YoibiIcon.Name(state), size: size.icon)
            Text(RuleText(language: language).label(state)).font(size.font.weight(.bold))
        }
        .foregroundStyle(state.textColor)
        .padding(.leading, state == .confirmed ? 0 : 6)
        .padding(.trailing, 8)
        .padding(.vertical, 2)
        .background { StatusFrame(state: state, shape: Capsule()) }
        .fixedSize(horizontal: false, vertical: true)
        .accessibilityElement(children: .combine)
    }
}

struct StatusFrame<Frame: InsettableShape>: View {
    let state: DateState
    let shape: Frame

    var body: some View {
        switch state {
        case .confirmed: Color.clear
        case .expected: shape.strokeBorder(Color.warningLine, lineWidth: 1.5)
        case .uncertain: shape.fill(Color.warningFill)
        case .monthOnly: shape.strokeBorder(Color.warningLine, style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
        case .cancelled: shape.strokeBorder(Color.cancelled, lineWidth: 1.5)
        }
    }
}

extension DateState {
    var textColor: Color {
        switch self {
        case .confirmed: .confirmed
        case .expected, .uncertain, .monthOnly: .warningText
        case .cancelled: .cancelled
        }
    }
}

struct IllustrationTag: View {
    @Environment(\.language) private var language

    var body: some View {
        Text(language("イラスト", "Illustration"))
            .font(.system(size: 12, weight: .bold)).foregroundStyle(Color.night)
            .padding(.horizontal, 5).padding(.vertical, 1)
            .background(.white, in: .rect(cornerRadius: 5))
            .padding(4)
    }
}

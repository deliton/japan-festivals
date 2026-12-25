import SwiftUI

extension Font {
    static func zenBlack(_ size: CGFloat) -> Font {
        .custom("ZenKakuGothicNew-Black", size: size, relativeTo: style(for: size))
    }

    static func poster(_ size: CGFloat) -> Font {
        .custom("BigShoulders-ExtraBold", size: size, relativeTo: style(for: size))
    }

    static func posterFixed(_ size: CGFloat) -> Font {
        .custom("BigShoulders-ExtraBold", fixedSize: size)
    }

    private static func style(for size: CGFloat) -> TextStyle {
        switch size {
        case 34...: .largeTitle
        case 28..<34: .title
        case 22..<28: .title2
        case 20..<22: .title3
        case 17..<20: .body
        case 15..<17: .subheadline
        case 13..<15: .footnote
        default: .caption
        }
    }
}

extension EnvironmentValues {
    var isLargeText: Bool { dynamicTypeSize >= .accessibility1 }
}

struct AdaptiveStack<Content: View>: View {
    @Environment(\.isLargeText) private var isLargeText
    let spacing: CGFloat
    var alignment = VerticalAlignment.top
    @ViewBuilder let content: Content

    var body: some View {
        let layout =
            isLargeText
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: spacing))
            : AnyLayout(HStackLayout(alignment: alignment, spacing: spacing))
        layout { content }
    }
}

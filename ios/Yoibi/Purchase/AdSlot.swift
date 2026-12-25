import SwiftUI
import YoibiCore

struct AdSlot: View {
    enum Size {
        case list
        case page
        case strip

        var frame: CGSize {
            switch self {
            case .list: CGSize(width: 358, height: 120)
            case .page: CGSize(width: 300, height: 250)
            case .strip: CGSize(width: 320, height: 50)
            }
        }
    }

    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let size: Size

    var body: some View {
        if model.showsAdverts {
            Text(language("[広告の内容]", "[Ad content]")).font(.caption).foregroundStyle(Color.inkSecondary)
                .frame(maxWidth: size == .list ? .infinity : size.frame.width)
                .frame(height: size.frame.height)
                .background(Color.sunk, in: .rect(cornerRadius: size == .list ? 16 : 0))
                .overlay(alignment: .topLeading) { tag }
                .frame(maxWidth: .infinity)
                .accessibilityElement(children: .combine)
        }
    }

    private var tag: some View {
        Text(language("広告", "Ad")).font(.caption.weight(.bold)).foregroundStyle(Color.inkSecondary)
            .padding(.horizontal, 6)
            .overlay { RoundedRectangle(cornerRadius: 5).strokeBorder(Color.inkSecondary, lineWidth: 1) }
            .padding(.leading, 8).padding(.top, 6)
    }
}

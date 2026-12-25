import SwiftUI
import YoibiCore

struct RemotePhoto<Placeholder: View>: View {
    let url: URL
    var size = PhotoSize.large
    var focus: FocusPoint?
    var fills = true
    @ViewBuilder let placeholder: Placeholder
    @State private var attempt = 0

    @ViewBuilder var body: some View {
        if let address = PhotoAddress.address(of: url, size: size, on: AppConfiguration.photos) {
            loaded(address)
        } else {
            PhotoUnavailable()
        }
    }

    private func loaded(_ address: URL) -> some View {
        AsyncImage(url: address) { phase in
            switch phase {
            case .success(let image):
                Color.sunk.overlay { framed(image.resizable()).allowsHitTesting(false) }.clipped()
            case .failure(let error) where canRetry(error):
                placeholder.onAppear { attempt += 1 }
            case .failure: PhotoUnavailable()
            default: placeholder
            }
        }
        .id(attempt)
    }

    @ViewBuilder private func framed(_ image: Image) -> some View {
        if fills {
            FocusCrop(focus: focus ?? FocusPoint(horizontal: 0.5, vertical: 0.5)) {
                image.aspectRatio(contentMode: .fill)
            }
        } else {
            image.aspectRatio(contentMode: .fit)
        }
    }

    private func canRetry(_ error: any Error) -> Bool {
        attempt < 3 && (error as? URLError)?.code == .cancelled
    }
}

struct FocusCrop: Layout {
    let focus: FocusPoint

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions()
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for subview in subviews {
            let size = subview.sizeThatFits(ProposedViewSize(bounds.size))
            let corner = CGPoint(
                x: bounds.minX - hidden(size.width, in: bounds.width, around: focus.horizontal),
                y: bounds.minY - hidden(size.height, in: bounds.height, around: focus.vertical)
            )
            subview.place(at: corner, proposal: ProposedViewSize(bounds.size))
        }
    }

    private func hidden(_ length: CGFloat, in room: CGFloat, around point: Double) -> CGFloat {
        min(max(length * CGFloat(point) - room / 2, 0), max(length - room, 0))
    }
}

struct PhotoUnavailable: View {
    @Environment(\.language) private var language

    var body: some View {
        Color.sunk
            .overlay {
                ViewThatFits {
                    VStack(spacing: 6) {
                        icon
                        Text(text).font(.footnote).multilineTextAlignment(.center)
                    }
                    .padding(12)
                    icon
                }
                .foregroundStyle(Color.inkSecondary)
            }
            .clipped()
            .accessibilityElement()
            .accessibilityLabel(text)
    }

    private var icon: some View { YoibiIcon(.offline, size: 24) }
    private var text: String { language("写真を読み込めません", "Photo unavailable") }
}

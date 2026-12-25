import SwiftUI
import YoibiCore

struct RemotePhoto<Placeholder: View>: View {
    private enum Phase {
        case loading, failed
        case shown(UIImage, URL)
    }

    let url: URL
    var size = PhotoSize.large
    var focus: FocusPoint?
    var fills = true
    @ViewBuilder let placeholder: Placeholder
    @State private var phase = Phase.loading

    private var address: URL? { PhotoAddress.address(of: url, size: size, on: AppConfiguration.photos) }

    var body: some View {
        ZStack { content }.task(id: address, load)
    }

    @ViewBuilder private var content: some View {
        switch phase {
        case .loading: placeholder
        case .failed: PhotoUnavailable()
        case .shown(let photo, _):
            Color.sunk
                .overlay {
                    framed(Image(uiImage: photo).resizable()).allowsHitTesting(false).accessibilityHidden(true)
                }
                .clipped()
        }
    }

    @Sendable private func load() async {
        if case .shown(_, let known) = phase, known == address { return }
        phase = .loading
        guard let address else {
            phase = .failed
            return
        }
        do {
            let photo = try await PhotoLoader.photo(at: address, isOurs: url.scheme == nil)
            guard !Task.isCancelled else { return }
            phase = .shown(photo, address)
        } catch {
            guard !Task.isCancelled else { return }
            phase = .failed
        }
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

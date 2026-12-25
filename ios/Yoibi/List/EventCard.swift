import SwiftUI
import YoibiCore

struct EventCard: View {
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    let ranked: RankedEvent
    let today: Day
    var showsReason = true

    private var event: EventSummary { ranked.event }
    private var text: EventText { EventText(language: language, today: today) }

    var body: some View {
        NavigationLink(value: Route.event(event.eventID)) {
            VStack(alignment: .leading, spacing: 10) {
                AdaptiveStack(spacing: 12) {
                    EventThumb(event: event, size: event.isPlatinum ? 120 : 88, fillsWidth: isLargeText)
                    details
                }
                if showsReason, let reason = text.reason(ranked) {
                    Rectangle().fill(Color.hairline).frame(height: 1)
                    Text(reason).font(.footnote).foregroundStyle(Color.inkSecondary)
                }
            }
            .multilineTextAlignment(.leading)
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: .rect(cornerRadius: 16))
            .contentShape(.rect(cornerRadius: 16))
        }
        .buttonStyle(PressableStyle())
        .accessibilityElement(children: .combine)
    }

    private var details: some View {
        VStack(alignment: .leading, spacing: 5) {
            if event.isPlatinum { PlatinumPill() }
            HStack(alignment: .top, spacing: 6) {
                YoibiIcon(YoibiIcon.Name(event.type), size: 17).foregroundStyle(event.type.color).padding(.top, 3)
                VStack(alignment: .leading, spacing: 1) {
                    Text(text.name(event)).font(.zenBlack(17)).foregroundStyle(Color.ink)
                    if language == .english, let second = text.secondName(event) {
                        Text(second).font(.footnote).foregroundStyle(Color.inkSecondary)
                    }
                }
            }
            WhenText(event: event, today: today)
            StatusPill(state: event.state)
            FlowLayout(spacing: 10, lineSpacing: 2) {
                Text(text.area(event.place, withPrefecture: event.isPlatinum))
                if let nearest = ranked.nearest { DistanceLabel(nearest: nearest, today: today) }
            }
            .font(.footnote).foregroundStyle(Color.inkSecondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct WhenText: View {
    @Environment(\.language) private var language
    let event: EventSummary
    let today: Day

    var body: some View {
        Text(EventText(language: language, today: today).when(event))
            .font(.subheadline.weight(.bold))
            .strikethrough(event.state == .cancelled)
            .foregroundStyle(event.state == .cancelled ? Color.cancelled : Color.ink)
    }
}

struct DistanceLabel: View {
    @Environment(\.language) private var language
    let nearest: Nearest
    let today: Day

    var body: some View {
        HStack(spacing: 3) {
            YoibiIcon(YoibiIcon.Name(nearest.place.slot), size: 14)
            Text(EventText(language: language, today: today).distance(nearest.kilometres))
        }
        .accessibilityElement()
        .accessibilityLabel(
            EventText(language: language, today: today)
                .distance(nearest.kilometres, from: nearest.place.title(language))
        )
    }
}

struct EventThumb: View {
    @Environment(\.language) private var language
    let event: EventSummary
    let size: CGFloat
    var fillsWidth = false

    var body: some View {
        if let photo = event.photo, !fillsWidth {
            VStack(spacing: 3) {
                picture(photo.url)
                if photo.kind == .place {
                    Text(event.place.kind.photoLabel(language)).font(.caption.weight(.bold))
                        .foregroundStyle(Color.inkSecondary).multilineTextAlignment(.center)
                }
            }
            .frame(width: size)
        } else {
            cover
        }
    }

    private var cover: some View {
        CoverView(art: CoverArt(event))
            .frame(maxWidth: fillsWidth ? .infinity : size, minHeight: height, maxHeight: height)
            .clipShape(.rect(cornerRadius: 10))
            .accessibilityHidden(true)
    }

    private var height: CGFloat { fillsWidth ? 160 : size }

    private func picture(_ url: URL) -> some View {
        RemotePhoto(url: url) { CoverView(art: CoverArt(event)) }
            .frame(width: size, height: size)
            .clipShape(.rect(cornerRadius: 10))
            .accessibilityHidden(true)
    }
}

extension PlaceKind {
    func photoLabel(_ language: Language) -> String {
        switch self {
        case .shrine: language("神社の写真", "Photo of the shrine")
        case .temple: language("お寺の写真", "Photo of the temple")
        case .venue: language("会場の写真", "Photo of the venue")
        }
    }
}

struct RemotePhoto<Fallback: View>: View {
    let url: URL
    var fills = true
    @ViewBuilder let fallback: Fallback

    var body: some View {
        AsyncImage(url: url) { phase in
            switch phase {
            case .success(let image):
                Color.sunk.overlay { image.resizable().aspectRatio(contentMode: fills ? .fill : .fit) }.clipped()
            case .failure: fallback
            default: Color.sunk
            }
        }
    }
}

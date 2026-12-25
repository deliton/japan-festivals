import SwiftUI
import YoibiCore

struct EventCarousel: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.statusBarHeight) private var statusBarHeight
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    let detail: EventDetail
    @Binding var selection: Int
    @Binding var sheet: EventSheet?

    private var photos: [EventPhoto] { detail.photos }
    private var pages: Int { photos.count + (showsCover ? 1 : 0) }
    private var showsCover: Bool { !photos.contains { $0.kind != .place } }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            pager
            if pages > 1 { thumbs }
            if !photos.isEmpty { caption.padding(.horizontal, 16) }
            ForEach(credits, id: \.self) { Text($0).font(.footnote).foregroundStyle(Color.inkSecondary) }
                .padding(.horizontal, 16)
        }
    }

    private var pager: some View {
        TabView(selection: $selection) {
            ForEach(0..<pages, id: \.self) { index in
                page(index, .large).tag(index).accessibilityElement().accessibilityLabel(label(index))
                    .accessibilityAddTraits(.isImage)
            }
        }
        .tabViewStyle(.page(indexDisplayMode: .never))
        .aspectRatio(4 / 3, contentMode: .fit)
        .overlay(alignment: .bottom) { if pages > 1 { dots } }
    }

    @ViewBuilder private func page(_ index: Int, _ size: PhotoSize) -> some View {
        if index < photos.count {
            let photo = photos[index]
            RemotePhoto(
                url: photo.url, size: size, focus: photo.focus, fills: photo.width >= photo.height
            ) { Color.sunk }
        } else {
            CoverView(art: CoverArt(detail.summary), clearance: size == .large ? statusBarHeight : 0)
        }
    }

    private var dots: some View {
        HStack(spacing: 5) {
            ForEach(0..<pages, id: \.self) { index in
                Capsule().fill(.white.opacity(index == selection ? 1 : 0.55))
                    .frame(width: index == selection ? 14 : 6, height: 6)
            }
        }
        .padding(.horizontal, 8).padding(.vertical, 5)
        .background(Color.night, in: .capsule)
        .padding(.bottom, 14)
        .accessibilityHidden(true)
    }

    private var thumbs: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 8) {
                ForEach(0..<pages, id: \.self) { index in
                    Button {
                        withAnimation(reducesMotion ? nil : .snappy) { selection = index }
                    } label: {
                        page(index, .small).frame(width: 82, height: 61.5).clipShape(.rect(cornerRadius: 8))
                            .padding(3)
                            .overlay {
                                RoundedRectangle(cornerRadius: 11)
                                    .strokeBorder(index == selection ? Color.ink : Color.clear, lineWidth: 2)
                            }
                    }
                    .buttonStyle(PressableStyle())
                    .accessibilityLabel(label(index))
                    .accessibilityAddTraits(index == selection ? .isSelected : [])
                }
            }
            .padding(.horizontal, 13)
        }
        .scrollIndicators(.hidden)
        .defaultScrollAnchor(.center, for: .alignment)
    }

    private var caption: some View {
        HStack(spacing: 16) {
            Text(captionText).font(.footnote).foregroundStyle(Color.inkSecondary)
            if model.options.sharesPhotos {
                LinkButton(title: language("写真を送る", "Send a photo"), font: .footnote.weight(.bold)) { sheet = .send }
            }
        }
    }

    private var captionText: String {
        guard selection < photos.count else { return language("イラスト", "Illustration") }
        let photo = photos[selection]
        return photo.kindLabel(detail.summary.place.kind, language) ?? photo.title(language)
    }

    private var credits: [String] {
        let lines = photos.compactMap(\.creditLine)
        return Set(lines).sorted().map { line in
            guard photos.count > 1 else { return line }
            let numbers = photos.indices.filter { photos[$0].creditLine == line }.map { String($0 + 1) }
            let which = numbers.count == 1 ? "photo" : "photos"
            return language(
                "\(line)（\(numbers.joined(separator: "、"))枚目）", "\(line) (\(which) \(numbers.joined(separator: ", ")))"
            )
        }
    }

    private func label(_ index: Int) -> String {
        let name = index < photos.count ? photos[index].title(language) : language("イラスト", "Illustration")
        return language("写真\(index + 1)/\(pages)：\(name)", "Photo \(index + 1) of \(pages): \(name)")
    }
}

extension EventPhoto {
    func title(_ language: Language) -> String {
        let caption = language(captionJa ?? captionEn ?? "", captionEn ?? captionJa ?? "")
        return caption.isEmpty ? language("写真", "Photo") : language("写真：\(caption)", "Photo: \(caption)")
    }

    func kindLabel(_ place: PlaceKind, _ language: Language) -> String? {
        switch kind {
        case .place: return place.photoLabel(language)
        case .organiser: return language("主催者提供", "Provided by the organiser")
        case .visitor:
            let year = takenYear.map { language("・\($0)年", ", \($0)") } ?? ""
            return language("みんなの写真", "Visitor photo") + year
        case .illustration: return language("イラスト", "Illustration")
        case .event: return nil
        }
    }
}

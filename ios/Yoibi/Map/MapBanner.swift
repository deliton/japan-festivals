import SwiftUI
import YoibiCore

struct MapBanner: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let isLocationMissing: Bool

    var body: some View {
        VStack(spacing: 8) {
            location
            status
        }
    }

    @ViewBuilder private var location: some View {
        if model.isLocationDenied {
            HStack(alignment: .top, spacing: 10) {
                YoibiIcon(.locate, size: 20)
                LocationProblem(problem: .denied, searches: false)
            }
            .modifier(BannerFrame())
        } else if isLocationMissing {
            banner(
                .locate,
                language(
                    "現在地を確認できませんでした。少し待ってから、もう一度お試しください。",
                    "Your location could not be found. Wait a moment and try again."
                )
            )
        }
    }

    @ViewBuilder private var status: some View {
        if !model.isOnline {
            banner(
                .offline,
                language(
                    "オフラインです。地図の背景は表示できないことがありますが、予定は一覧で見られます。",
                    "You are offline. The map may be blank, but the list still works."
                )
            )
        } else if model.isChecking || model.phase == .loading {
            banner(.map, language("最新の情報を確認中", "Checking for updates"))
        } else if model.phase == .failed {
            banner(.map, language("予定を読み込めませんでした。", "The events could not be loaded."))
        }
    }

    private func banner(_ icon: YoibiIcon.Name, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            YoibiIcon(icon, size: 20)
            Text(text).font(.subheadline).lineSpacing(4)
        }
        .modifier(BannerFrame())
    }
}

struct MapShadow: ViewModifier {
    func body(content: Content) -> some View {
        content.shadow(color: Color.night.opacity(0.18), radius: 4, y: 1)
    }
}

struct BannerFrame: ViewModifier {
    func body(content: Content) -> some View {
        content.foregroundStyle(Color.ink)
            .padding(14).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: .rect(cornerRadius: 14))
    }
}

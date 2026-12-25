import SwiftUI

enum Route: Hashable {
    case event(Int)
    case settings
    case places
    case chips
    case removeAds
    case about
    case credits
    case privacy
}

struct RoutedStack<Content: View>: View {
    @Binding var path: [Route]
    @ViewBuilder let content: Content

    var body: some View {
        NavigationStack(path: $path) {
            content.navigationDestination(for: Route.self) { route in
                switch route {
                case .event(let id): EventPage(occurrence: id)
                case .settings: SettingsPage()
                case .places: PlacesPage()
                case .chips: ChipsPage()
                case .removeAds: RemoveAdsPage()
                case .about: AboutDataPage()
                case .credits: PhotoCreditsPage()
                case .privacy: PrivacyPage()
                }
            }
        }
    }
}

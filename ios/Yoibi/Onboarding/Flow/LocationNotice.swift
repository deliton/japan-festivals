import SwiftUI
import YoibiCore

struct LocationNotice: View {
    let problem: PlaceError

    @Environment(\.language) private var language
    @Environment(\.openURL) private var openURL

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(message).font(.subheadline).fixedSize(horizontal: false, vertical: true)
            if problem == .denied {
                Button(action: openSettings) {
                    Text(language("iOSの設定を開く", "Open iOS Settings"))
                        .font(.subheadline.bold()).underline().frame(minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(PressableStyle())
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 14))
        .background(Color.sunk, in: .rect(cornerRadius: 10))
    }

    private var message: String {
        switch problem {
        case .denied:
            language("位置情報がオフです。駅名や市区町村で探せます", "Location is off. You can search by station or city")
        case .unavailable:
            language("現在地が分かりませんでした。駅名や市区町村で探せます", "Your location was not found. You can search by station or city")
        }
    }

    private func openSettings() {
        guard let settings = URL(string: UIApplication.openSettingsURLString) else { return }
        openURL(settings)
    }
}

import SwiftUI
import YoibiCore

struct OnboardingView: View {
    let services: OnboardingServices
    @Binding var language: LanguageChoice
    let finish: @MainActor (OnboardingOutcome) -> Void
    @Environment(\.language) private var text

    init(
        services: OnboardingServices, language: Binding<LanguageChoice>,
        finish: @MainActor @escaping (OnboardingOutcome) -> Void
    ) {
        self.services = services
        _language = language
        self.finish = finish
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Segments(options: LanguageChoice.allCases, selection: $language) { $0.title(text) }
            Spacer()
            Text(text("よいび", "Yoibi")).font(.zenBlack(40)).foregroundStyle(Color.ink)
            Text(text("近くの祭りと花火を、日付の確かさと一緒に。", "Festivals and fireworks near you, with how sure each date is."))
                .foregroundStyle(Color.inkSecondary)
            Spacer()
            Button(text("一覧を見る", "See events")) { finish(OnboardingOutcome(places: [])) }
                .buttonStyle(PrimaryButtonStyle())
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(Color.ground)
    }
}

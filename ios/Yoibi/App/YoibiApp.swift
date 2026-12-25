import SwiftUI
import YoibiCore

@main
struct YoibiApp: App {
    @State private var model = AppModel()
    @Environment(\.scenePhase) private var scenePhase

    init() {
        TabBarLook.apply()
        URLCache.shared = URLCache(memoryCapacity: 32_000_000, diskCapacity: 300_000_000)
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .environment(\.language, model.language)
                .preferredColorScheme(model.isNight ? .dark : nil)
                .environment(\.locale, Locale(identifier: model.language == .japanese ? "ja_JP" : "en_US"))
                .task { await model.start() }
                .onChange(of: scenePhase) { _, phase in
                    guard phase == .active else { return }
                    Task { await model.becomeActive() }
                }
        }
    }
}

extension EnvironmentValues {
    @Entry var language = Language.japanese
}

struct RootView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        if model.needsOnboarding {
            OnboardingView(
                services: OnboardingServices(places: model.finder, locator: model.finder),
                language: $model.languageChoice, finish: { model.finishOnboarding($0) }
            )
        } else {
            MainTabs()
        }
    }
}

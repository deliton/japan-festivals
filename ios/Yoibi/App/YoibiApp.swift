import SwiftUI
import YoibiCore

@main
struct YoibiApp: App {
    @State private var model = AppModel()
    @Environment(\.scenePhase) private var scenePhase

    init() {
        TabBarLook.apply()
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model).onAppear { FrameMeter.shared.start() }
                .environment(\.language, model.language)
                .preferredColorScheme(model.isNight ? .dark : nil)
                .environment(\.locale, Locale(identifier: model.language == .japanese ? "ja_JP" : "en_US"))
                .task { await model.start() }
                .onChange(of: scenePhase) { _, phase in
                    guard phase == .active, model.phase == .ready else { return }
                    Task { await model.refresh() }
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

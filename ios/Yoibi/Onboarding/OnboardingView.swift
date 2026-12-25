import SwiftUI
import YoibiCore

struct OnboardingView: View {
    nonisolated static let space = "onboarding"

    @Binding private var language: LanguageChoice
    @State private var model: OnboardingModel
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityReduceMotion) private var isStill

    init(
        services: OnboardingServices, language: Binding<LanguageChoice>,
        finish: @MainActor @escaping (OnboardingOutcome) -> Void
    ) {
        _language = language
        _model = State(initialValue: OnboardingModel(services: services, onFinish: finish))
    }

    private static func scale(of width: Double) -> Double {
        max(0.5, width / FestivalStage.size.width)
    }

    var body: some View {
        GeometryReader { proxy in
            let scale = Self.scale(of: proxy.size.width)
            let tall = proxy.size.height + proxy.safeAreaInsets.top + proxy.safeAreaInsets.bottom
            ZStack(alignment: .top) {
                page(scale: scale, tall: tall)
                if !isStill {
                    FlightOverlay(model: model, scale: scale, isRunning: isRunning)
                }
                if let slot = model.searched {
                    SearchPanel(model: model, slot: slot)
                        .padding(.top, proxy.safeAreaInsets.top)
                        .background(Color.ground)
                        .transition(.offset(y: 28).combined(with: .opacity))
                }
            }
            .coordinateSpace(.named(Self.space))
            .ignoresSafeArea()
            .onChange(of: scale, initial: true) { _, scale in model.scale = scale }
        }
        .background(Color.ground.ignoresSafeArea())
        .foregroundStyle(Color.ink)
        .statusBarHidden()
        .sensoryFeedback(.impact(weight: .light), trigger: model.landings)
        .onChange(of: isRunning, initial: true) { _, isRunning in
            if isRunning {
                model.clock.resume()
            } else {
                model.clock.stop()
            }
        }
    }

    private var isRunning: Bool { scenePhase == .active && model.searched == nil }

    private func page(scale: Double, tall: Double) -> some View {
        let festival = min(FestivalStage.size.height * scale, tall * 0.52)
        let height = model.hasCrossed ? TownState.size.height * scale : festival
        return VStack(spacing: 0) {
            HeroView(model: model, scale: scale, height: height, isRunning: isRunning)
                .overlay(alignment: .top) { languageSwitch.padding(.top, tall > 700 ? 62 : 28) }
                .zIndex(1)
            ZStack(alignment: .top) {
                if model.hasCrossed {
                    scrolling(PlacesPanel(model: model), height: tall - height)
                        .transition(.identity)
                } else {
                    scrolling(WelcomePanel(model: model) { model.cross(isStill: isStill) }, height: tall - height)
                        .transition(.asymmetric(insertion: .identity, removal: leaving))
                }
            }
        }
    }

    private var leaving: AnyTransition {
        isStill ? .opacity : .offset(y: -70).combined(with: .opacity).animation(.easeIn(duration: 0.18))
    }

    @ViewBuilder private var languageSwitch: some View {
        if !model.hasCrossed {
            LanguageSwitch(choice: $language)
                .transition(.offset(y: 24).combined(with: .opacity).animation(.easeIn(duration: 0.16)))
        }
    }

    private func scrolling(_ panel: some View, height: Double) -> some View {
        ScrollView {
            panel.frame(minHeight: height)
        }
        .scrollBounceBehavior(.basedOnSize)
        .scrollIndicators(.hidden)
        .frame(height: max(0, height))
    }
}

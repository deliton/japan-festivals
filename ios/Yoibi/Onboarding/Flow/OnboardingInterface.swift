import Foundation

enum OnboardingLanguage: String, Sendable {
    case japanese = "ja"
    case english = "en"
}

struct OnboardingPlace: Identifiable, Hashable, Sendable {
    let id: String
    let name: String
    let area: String
    let latitude: Double
    let longitude: Double
}

struct OnboardingResult: Sendable {
    let language: OnboardingLanguage
    let places: [OnboardingPlace?]
}

protocol OnboardingPlaceFinding: Sendable {
    func places(matching text: String, in language: OnboardingLanguage) async -> [OnboardingPlace]
    func currentPlace(in language: OnboardingLanguage) async throws -> OnboardingPlace
}

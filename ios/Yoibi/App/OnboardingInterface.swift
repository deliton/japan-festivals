import YoibiCore

struct OnboardingServices {
    let places: any PlaceSearching
    let locator: any PlaceLocating
}

struct OnboardingOutcome {
    var places: [SavedPlace]
}

protocol PlaceSearching: Sendable {
    func places(matching query: String, language: Language) async throws -> [PlaceResult]
}

protocol PlaceLocating: Sendable {
    func currentPlace(language: Language) async throws -> PlaceResult
}

enum PlaceError: Error {
    case denied
    case unavailable
}

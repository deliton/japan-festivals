import Foundation
import YoibiCore

struct LaunchOptions {
    enum Screen: String {
        case list, map, calendar, event, basis, ranks, filter, save, settings, places, editPlace, chips
        case removeAds, about, credits, privacy, send, report, legend, pageCredits

        var showsEvent: Bool {
            [.event, .basis, .ranks, .send, .report, .pageCredits].contains(self)
        }

        var settingsPage: Route? {
            let pages: [Screen: Route] = [
                .settings: .settings, .places: .places, .editPlace: .places, .chips: .chips, .removeAds: .removeAds,
                .about: .about, .credits: .credits, .privacy: .privacy,
            ]
            return pages[self]
        }
    }

    var today: Day?
    var screen: Screen?
    var event: Int?
    var scroll: Double?
    var day: Day?
    var places: [SavedPlace]?
    var showsAdFrames = false
    var isOffline = false
    var isChecking = false
    var isLocationDenied = false
    var isAdFree = false
    var sharesPhotos = false
    var onboarding: String?
    var skipsOnboarding = false
    var mapPeriod: MapPeriod?
    var language: LanguageChoice?
    var chips: [FilterChip.Preset] = []
    var rank: Rank?
    var pick: Int?
    var showsJapan = false
    var search: String?

    static func current(_ defaults: UserDefaults = .standard) -> LaunchOptions {
        var options = LaunchOptions()
        options.sharesPhotos = AppConfiguration.sharesPhotos
        #if DEBUG
            options.today = defaults.string(forKey: "today").flatMap { Day($0) }
            options.screen = defaults.string(forKey: "screen").flatMap(Screen.init)
            options.event = defaults.string(forKey: "event").flatMap { Int($0) }
            options.scroll = defaults.string(forKey: "scroll").flatMap { Double($0) }
            options.day = defaults.string(forKey: "day").flatMap { Day($0) }
            options.places = defaults.string(forKey: "places").map(SavedPlace.list)
            options.showsAdFrames = defaults.object(forKey: "adFrames") == nil || defaults.bool(forKey: "adFrames")
            options.isOffline = defaults.bool(forKey: "offline")
            options.isChecking = defaults.bool(forKey: "checking")
            options.isLocationDenied = defaults.bool(forKey: "locationDenied")
            options.isAdFree = defaults.bool(forKey: "adFree")
            options.sharesPhotos = options.sharesPhotos || defaults.bool(forKey: "photoSharing")
            options.onboarding = defaults.string(forKey: "onboarding")
            options.mapPeriod = defaults.string(forKey: "mapPeriod").flatMap(MapPeriod.init)
            options.language = defaults.string(forKey: "yoibiLanguage").flatMap(LanguageChoice.init)
            options.chips = (defaults.string(forKey: "chips") ?? "").split(separator: ",")
                .compactMap { FilterChip.Preset(rawValue: String($0)) }
            options.rank = defaults.string(forKey: "rank").flatMap { Int($0) }.flatMap(Rank.init(rawValue:))
            options.pick = defaults.string(forKey: "pick").flatMap { Int($0) }
            options.showsJapan = defaults.bool(forKey: "japan")
            options.search = defaults.string(forKey: "search")
            options.skipsOnboarding = options.screen != nil || options.places != nil
        #endif
        return options
    }
}

enum AppConfiguration {
    static var otherDatabase: URL? {
        #if DEBUG
            UserDefaults.standard.string(forKey: "database").map { URL(fileURLWithPath: $0) }
        #else
            nil
        #endif
    }

    static var server: URL? {
        text("YoibiServerHost").flatMap { URL(string: "https://\($0)") }
    }

    static let photos: URL? = {
        #if DEBUG
            if let folder = UserDefaults.standard.string(forKey: "photos") { return URL(fileURLWithPath: folder) }
        #endif
        return text("YoibiPhotoHost").flatMap { URL(string: "https://\($0)") }
    }()

    static var contact: String? {
        #if DEBUG
            if UserDefaults.standard.string(forKey: "contact") == "none" { return nil }
        #endif
        return text("YoibiContactEmail")
    }

    static var sharesPhotos: Bool { text("YoibiPhotoSharing") == "YES" }

    static var adFreeProduct: String { text("YoibiAdFreeProduct") ?? "" }

    static var version: String {
        let number = text("CFBundleShortVersionString") ?? ""
        let build = text("CFBundleVersion") ?? ""
        return "\(number) (\(build))"
    }

    static let code = URL(string: "https://github.com/deliton/japan-festivals")

    static func website(_ language: Language, path: String = "") -> URL? {
        text("YoibiWebsiteHost").flatMap { URL(string: "https://\($0)/\(language.rawValue)\(path)") }
    }

    private static func text(_ key: String) -> String? {
        let value = Bundle.main.object(forInfoDictionaryKey: key) as? String
        return value?.isEmpty == false ? value : nil
    }
}

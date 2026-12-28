import Foundation
import Network
import Observation
import YoibiCore

@MainActor
@Observable
final class AppModel {
    enum Phase {
        case loading
        case ready
        case failed
    }

    enum Tab: Hashable {
        case list
        case map
        case calendar
    }

    let options: LaunchOptions
    let library = EventLibrary()
    let store: AdFreeStore
    let finder = PlaceFinder()
    let sharing: any PhotoSharing = DisconnectedPhotoSharing()

    private(set) var phase = Phase.loading
    private(set) var snapshot: EventSnapshot?
    private(set) var today: Day
    private(set) var isOnline = true
    private(set) var isChecking = false
    private(set) var needsNewerApp = false
    var isLocationDenied = false
    var needsOnboarding: Bool
    var tab = Tab.list
    var calendarDay: Day?
    private var nightPage: UUID?
    var filter = FilterState()
    var places: [SavedPlace] { didSet { preferences.places = places } }
    var chips: [FilterChip] { didSet { preferences.chips = chips } }
    var sort: EventOrder { didSet { preferences.sort = sort } }
    var scope: CalendarScope { didSet { preferences.scope = scope } }
    var languageChoice: LanguageChoice { didSet { preferences.language = languageChoice } }

    private let preferences: Preferences
    private let monitor = NWPathMonitor()

    init(options: LaunchOptions = .current(), preferences: Preferences = Preferences()) {
        self.options = options
        self.preferences = preferences
        store = AdFreeStore(product: AppConfiguration.adFreeProduct, isAlwaysOwned: options.isAdFree)
        today = options.today ?? Day(Date())
        places = options.places ?? (options.skipsOnboarding ? [] : preferences.places)
        chips = preferences.chips
        sort = preferences.sort
        scope = preferences.scope
        languageChoice = options.language ?? preferences.language
        needsOnboarding = options.onboarding != nil || !(options.skipsOnboarding || preferences.isOnboarded)
        isLocationDenied = options.isLocationDenied
        for chip in chips where chip.preset.map(options.chips.contains) ?? false { filter.toggle(chip) }
        if let rank = options.rank { filter.choose(rank, chips: chips) }
    }

    var language: Language { languageChoice.resolved(preferred: Locale.preferredLanguages) }
    var events: [EventSummary] { snapshot?.events ?? [] }
    var activeFilter: EventFilter { filter.effective(chips).resolved(for: places) }
    var rank: Rank? {
        get { activeFilter.rank }
        set { filter.choose(newValue, chips: chips) }
    }
    var isFiltering: Bool { activeFilter != .plain }
    var isNight: Bool { nightPage != nil }
    var showsAdverts: Bool { !store.isAdFree && options.showsAdFrames }
    var offersAdFree: Bool { store.isAdFree || options.showsAdFrames }

    func start() async {
        await load()
        async let watching: Void = watchNetwork()
        async let shopping: Void = store.start()
        await refresh()
        _ = await (watching, shopping)
    }

    func load() async {
        do {
            snapshot = try await library.load()
            phase = .ready
        } catch {
            phase = snapshot == nil ? .failed : .ready
        }
    }

    func becomeActive() async {
        if isLocationDenied, !options.isLocationDenied { isLocationDenied = finder.isDenied }
        guard phase == .ready else { return }
        await refresh()
    }

    func refresh() async {
        today = options.today ?? Day(Date())
        if options.isChecking { isChecking = true }
        guard let server = AppConfiguration.server, isOnline, !isChecking else { return }
        isChecking = true
        defer { isChecking = false }
        guard let result = try? await library.update(from: server) else { return }
        needsNewerApp = result == .needsNewerApp
        if result == .updated { await load() }
    }

    func setNight(_ isNight: Bool, page: UUID) {
        if isNight {
            nightPage = page
        } else if nightPage == page {
            nightPage = nil
        }
    }

    func finishOnboarding(_ outcome: OnboardingOutcome) {
        places = outcome.places.sorted { $0.slot.rawValue < $1.slot.rawValue }
        preferences.isOnboarded = true
        needsOnboarding = false
    }

    func apply(_ edited: EventFilter) {
        filter.set(edited, chips: chips)
    }

    func save(_ place: SavedPlace) {
        places = (places.filter { $0.slot != place.slot } + [place]).sorted { $0.slot.rawValue < $1.slot.rawValue }
    }

    private func watchNetwork() async {
        if options.isOffline {
            isOnline = false
            return
        }
        for await path in monitor {
            let wasOnline = isOnline
            isOnline = path.status == .satisfied
            if isOnline, !wasOnline { await refresh() }
        }
    }
}

extension SavedPlace {
    static func list(_ text: String) -> [SavedPlace] {
        zip(PlaceSlot.allCases, text.split(separator: ",")).compactMap { slot, entry in
            let parts = entry.split(separator: ":")
            guard parts.count == 3, let latitude = Double(parts[1]), let longitude = Double(parts[2]) else {
                return nil
            }
            return SavedPlace(slot: slot, name: String(parts[0]), latitude: latitude, longitude: longitude)
        }
    }
}

extension LanguageChoice {
    func title(_ language: Language) -> String {
        switch self {
        case .system: language("システム", "System")
        case .japanese: "日本語"
        case .english: "English"
        }
    }
}

import Foundation
import YoibiCore

struct Preferences {
    private enum Key: String {
        case places, chips, sort, language, scope, onboarded
    }

    private let defaults: UserDefaults

    init(defaults: UserDefaults = .standard) {
        self.defaults = defaults
    }

    var places: [SavedPlace] {
        get { read(.places) ?? [] }
        nonmutating set { write(newValue, .places) }
    }

    var chips: [FilterChip] {
        get { read(.chips) ?? FilterChip.defaults() }
        nonmutating set { write(newValue, .chips) }
    }

    var sort: EventOrder {
        get { read(.sort) ?? .best }
        nonmutating set { write(newValue, .sort) }
    }

    var language: LanguageChoice {
        get { read(.language) ?? .system }
        nonmutating set { write(newValue, .language) }
    }

    var scope: CalendarScope {
        get { read(.scope) ?? .near }
        nonmutating set { write(newValue, .scope) }
    }

    var isOnboarded: Bool {
        get { read(.onboarded) ?? false }
        nonmutating set { write(newValue, .onboarded) }
    }

    private func read<Value: Decodable>(_ key: Key) -> Value? {
        defaults.data(forKey: name(key)).flatMap { try? JSONDecoder().decode(Value.self, from: $0) }
    }

    private func write<Value: Encodable>(_ value: Value, _ key: Key) {
        defaults.set(try? JSONEncoder().encode(value), forKey: name(key))
    }

    private func name(_ key: Key) -> String { "yoibi.\(key.rawValue)" }
}

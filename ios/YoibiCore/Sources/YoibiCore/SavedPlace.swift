import Foundation

public enum PlaceSlot: Int, Codable, Sendable, CaseIterable, Identifiable {
    case home = 1
    case second
    case third

    public var id: Int { rawValue }
}

public struct SavedPlace: Codable, Identifiable, Hashable, Sendable {
    public var slot: PlaceSlot
    public var label: String?
    public var name: String
    public var latitude: Double
    public var longitude: Double

    public init(slot: PlaceSlot, label: String? = nil, name: String, latitude: Double, longitude: Double) {
        self.slot = slot
        self.label = label
        self.name = name
        self.latitude = latitude
        self.longitude = longitude
    }

    public var id: Int { slot.rawValue }
    public var coordinate: Coordinate { Coordinate(latitude: latitude, longitude: longitude) }

    public func title(_ language: Language) -> String {
        if let label, !label.isEmpty { return label }
        return slot == .home ? language("自宅", "Home") : name
    }
}

public struct PlaceResult: Identifiable, Hashable, Sendable {
    public let name: String
    public let area: String
    public let latitude: Double
    public let longitude: Double

    public init(name: String, area: String, latitude: Double, longitude: Double) {
        self.name = name
        self.area = area
        self.latitude = latitude
        self.longitude = longitude
    }

    public var id: String { "\(name)|\(area)|\(latitude)|\(longitude)" }

    public func saved(in slot: PlaceSlot, label: String? = nil) -> SavedPlace {
        SavedPlace(slot: slot, label: label, name: name, latitude: latitude, longitude: longitude)
    }
}

import YoibiCore

struct PlaceRow: Identifiable, Hashable {
    let id: String
    let slot: PlaceSlot
    let place: SavedPlace?

    static func all(_ places: [SavedPlace]) -> [PlaceRow] {
        var used: [String: Int] = [:]
        return PlaceSlot.allCases.map { slot in
            guard let place = places.first(where: { $0.slot == slot }) else {
                return PlaceRow(id: "empty-\(slot.rawValue)", slot: slot, place: nil)
            }
            let name = "\(place.name)|\(place.latitude)|\(place.longitude)|\(place.label ?? "")"
            used[name, default: 0] += 1
            return PlaceRow(id: "\(name)|\(used[name] ?? 1)", slot: slot, place: place)
        }
    }

    static func moving(_ row: String, by step: Int, in places: [SavedPlace]) -> [SavedPlace] {
        var rows = all(places)
        guard let start = rows.firstIndex(where: { $0.id == row }) else { return places }
        let target = min(max(start + step, 0), rows.count - 1)
        rows.insert(rows.remove(at: start), at: target)
        return zip(PlaceSlot.allCases, rows.compactMap(\.place)).map { slot, place in
            var moved = place
            moved.slot = slot
            return moved
        }
    }
}

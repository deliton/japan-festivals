import Foundation

public struct MapGroup: Identifiable, Hashable, Sendable {
    public let coordinate: Coordinate
    public let events: [EventSummary]
    public let id: String
    let order: Int

    init(coordinate: Coordinate, events: [EventSummary]) {
        self.coordinate = coordinate
        self.events = events
        let bounds = events.reduce((least: Int.max, most: 0)) { (min($0.least, $1.id), max($0.most, $1.id)) }
        order = bounds.least
        id = "\(events.count)-\(bounds.least)-\(bounds.most)"
    }

    public var isSameSpot: Bool {
        guard let first = events.first?.place.coordinate else { return true }
        return events.allSatisfy { $0.place.coordinate == first }
    }

    public var fireworks: Int { events.filter { $0.type == .fireworks }.count }
    public var matsuri: Int { events.count - fireworks }
    public var isPlatinum: Bool { events.first?.isPlatinum ?? false }
}

public struct MapGrouping: Sendable {
    public static let streetZoom = 14.0
    static let mergePoints = 58.0

    public let id: Int
    private let ordinary: [Point]
    private let platinum: [Point]

    public init(events: [EventSummary]) {
        var hasher = Hasher()
        for event in events {
            hasher.combine(event.id)
            hasher.combine(event.state)
            hasher.combine(event.place.coordinate)
        }
        id = hasher.finalize()
        let points = events.filter { $0.state != .cancelled }.compactMap(Point.init)
        ordinary = points.filter { !$0.event.isPlatinum }
        platinum = points.filter { $0.event.isPlatinum }
    }

    public var isEmpty: Bool { ordinary.isEmpty && platinum.isEmpty }

    public func groups(zoom: Double) -> [MapGroup] {
        let level = zoom.rounded(.down)
        guard level < Self.streetZoom else { return sameSpots(ordinary) + sameSpots(platinum) }
        return merged(ordinary, level: level) + merged(platinum, level: level)
    }

    private struct Point: Sendable {
        let event: EventSummary
        let coordinate: Coordinate
        let column: Double
        let row: Double

        init?(_ event: EventSummary) {
            guard let coordinate = event.place.coordinate else { return nil }
            self.event = event
            self.coordinate = coordinate
            let radians = coordinate.latitude * .pi / 180
            column = (coordinate.longitude + 180) / 360
            row = (1 - log(tan(radians) + 1 / cos(radians)) / .pi) / 2
        }
    }

    private struct Pile {
        var column: Double
        var row: Double
        var points: [Point]

        mutating func absorb(_ other: Pile) {
            let mine = Double(points.count)
            let theirs = Double(other.points.count)
            column = (column * mine + other.column * theirs) / (mine + theirs)
            row = (row * mine + other.row * theirs) / (mine + theirs)
            points += other.points
        }

        var group: MapGroup {
            let count = Double(points.count)
            return MapGroup(
                coordinate: Coordinate(
                    latitude: points.reduce(0) { $0 + $1.coordinate.latitude } / count,
                    longitude: points.reduce(0) { $0 + $1.coordinate.longitude } / count
                ),
                events: points.map(\.event)
            )
        }
    }

    private struct Cell: Hashable {
        let column: Int
        let row: Int
    }

    private func sameSpots(_ points: [Point]) -> [MapGroup] {
        Dictionary(grouping: points, by: \.coordinate)
            .map { MapGroup(coordinate: $0.key, events: $0.value.map(\.event)) }
            .sorted { $0.order < $1.order }
    }

    private func merged(_ points: [Point], level: Double) -> [MapGroup] {
        let world = 256 * pow(2, level)
        let size = Self.mergePoints / world
        var cells: [Cell: Pile] = [:]
        for point in points {
            let cell = Cell(column: Int(point.column / size), row: Int(point.row / size))
            let pile = Pile(column: point.column, row: point.row, points: [point])
            if cells[cell] == nil {
                cells[cell] = pile
            } else {
                cells[cell]?.absorb(pile)
            }
        }
        let order = cells.keys.sorted {
            let left = cells[$0]?.points.count ?? 0
            let right = cells[$1]?.points.count ?? 0
            return left != right ? left > right : ($0.row, $0.column) < ($1.row, $1.column)
        }
        for cell in order where cells[cell] != nil {
            mergeNeighbours(of: cell, size: size, in: &cells)
        }
        return cells.values.map(\.group).sorted { $0.order < $1.order }
    }

    private func mergeNeighbours(of cell: Cell, size: Double, in cells: inout [Cell: Pile]) {
        guard var pile = cells[cell] else { return }
        for column in (cell.column - 1)...(cell.column + 1) {
            for row in (cell.row - 1)...(cell.row + 1) {
                let near = Cell(column: column, row: row)
                guard near != cell, let other = cells[near] else { continue }
                let distance = hypot(other.column - pile.column, other.row - pile.row)
                guard distance < size else { continue }
                pile.absorb(other)
                cells[near] = nil
            }
        }
        cells[cell] = pile
    }
}

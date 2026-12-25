import MapKit
import SwiftUI
import YoibiCore

struct MapMove: Equatable {
    enum Target: Equatable {
        case places
        case user(Coordinate)
        case wider
        case japan
        case event(EventSummary)
    }

    let id = UUID()
    let target: Target
}

struct MapContent: Hashable {
    let revision: Int?
    let grouping: Int?
    let language: Language
}

struct EventMap: UIViewRepresentable {
    @Environment(\.language) private var language
    let grouping: MapGrouping?
    let revision: Int?
    let places: [SavedPlace]
    let today: Day
    let move: MapMove?
    let showsUser: Bool
    let edges: MapEdges
    @Binding var picked: [EventSummary]
    @Binding var isEmptyHere: Bool

    func makeCoordinator() -> MapCoordinator { MapCoordinator() }

    func makeUIView(context: Context) -> MKMapView {
        let map = MKMapView()
        let look = MKStandardMapConfiguration(emphasisStyle: .muted)
        look.pointOfInterestFilter = MKPointOfInterestFilter(including: [.publicTransport])
        map.preferredConfiguration = look
        map.showsCompass = false
        map.isPitchEnabled = false
        map.isRotateEnabled = false
        map.cameraBoundary = MKMapView.CameraBoundary(coordinateRegion: MapCoordinator.japan)
        for identifier in MapCoordinator.identifiers {
            map.register(MKAnnotationView.self, forAnnotationViewWithReuseIdentifier: identifier)
        }
        map.layoutMargins = edges.margins
        map.delegate = context.coordinator
        context.coordinator.start(map, places: places)
        return map
    }

    func updateUIView(_ map: MKMapView, context: Context) {
        let coordinator = context.coordinator
        coordinator.look = AnnotationLook(images: coordinator.images, language: language, today: today)
        coordinator.report.deliver = { events, isEmpty in
            if let events, events != picked { picked = events }
            if isEmpty != isEmptyHere { isEmptyHere = isEmpty }
        }
        coordinator.keep(edges, on: map)
        if map.showsUserLocation != showsUser { map.showsUserLocation = showsUser }
        coordinator.follow(picked, on: map)
        coordinator.show(
            grouping, as: MapContent(revision: revision, grouping: grouping?.id, language: language), on: map
        )
        coordinator.show(places, on: map)
        if let move, coordinator.lastMove != move.id {
            coordinator.lastMove = move.id
            coordinator.perform(move.target, on: map, places: places)
        }
    }
}

@MainActor
final class MapReport {
    var deliver: ([EventSummary]?, Bool) -> Void = { _, _ in }
    private(set) var told: [EventSummary] = []
    private var picked: [EventSummary]?
    private var isEmpty = false
    private var isWaiting = false

    func tell(picked events: [EventSummary]) {
        picked = events
        send()
    }

    func tell(isEmpty value: Bool) {
        isEmpty = value
        send()
    }

    func accept(_ events: [EventSummary]) -> Bool {
        guard events != told else { return false }
        told = events
        return true
    }

    private func send() {
        guard !isWaiting else { return }
        isWaiting = true
        Task {
            isWaiting = false
            if let picked { told = picked }
            deliver(picked, isEmpty)
            picked = nil
        }
    }
}

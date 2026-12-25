import MapKit
import SwiftUI
import YoibiCore

struct MapMove: Equatable {
    enum Target: Equatable {
        case places
        case user
        case wider
        case japan
        case event(EventSummary)
    }

    let id = UUID()
    let target: Target
}

struct EventMap: UIViewRepresentable {
    @Environment(\.language) private var language
    let grouping: MapGrouping?
    let places: [SavedPlace]
    let today: Day
    let move: MapMove?
    let isLocating: Bool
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
        map.register(MKAnnotationView.self, forAnnotationViewWithReuseIdentifier: MapCoordinator.identifier)
        map.register(
            MKAnnotationView.self,
            forAnnotationViewWithReuseIdentifier: MKMapViewDefaultClusterAnnotationViewReuseIdentifier
        )
        map.layoutMargins = UIEdgeInsets(top: 60, left: 8, bottom: 68, right: 8)
        map.delegate = context.coordinator
        context.coordinator.start(map, places: places)
        return map
    }

    func updateUIView(_ map: MKMapView, context: Context) {
        let coordinator = context.coordinator
        coordinator.look = AnnotationLook(images: coordinator.images, language: language, today: today)
        coordinator.report = { picked = $0 }
        coordinator.reportEmpty = { if isEmptyHere != $0 { isEmptyHere = $0 } }
        map.showsUserLocation = isLocating
        coordinator.show(places, on: map)
        coordinator.show(grouping, on: map)
        if let move, coordinator.lastMove != move.id {
            coordinator.lastMove = move.id
            coordinator.perform(move.target, on: map, places: places)
        }
        if picked.isEmpty, !map.selectedAnnotations.isEmpty {
            for annotation in map.selectedAnnotations { map.deselectAnnotation(annotation, animated: false) }
        }
    }
}

@MainActor
final class MapCoordinator: NSObject, MKMapViewDelegate {
    static let identifier = "event"
    static let limit = 60
    static let japan = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 36.2, longitude: 137.6),
        span: MKCoordinateSpan(latitudeDelta: 22, longitudeDelta: 24)
    )

    let images = PinImages()
    var look: AnnotationLook?
    var report: ([EventSummary]) -> Void = { _ in }
    var reportEmpty: (Bool) -> Void = { _ in }
    var lastMove: UUID?
    private var grouping: MapGrouping?
    private var groupingID = 0
    private var levels: [Int: [MapGroup]] = [:]
    private var shown: [String: EventAnnotation] = [:]
    private var placePins: [PlaceAnnotation] = []
    private var isWaitingForUser = false

    func start(_ map: MKMapView, places: [SavedPlace]) {
        map.setRegion(Self.region(around: places), animated: false)
    }

    func show(_ grouping: MapGrouping?, on map: MKMapView) {
        guard let grouping, grouping.id != groupingID else { return }
        self.grouping = grouping
        groupingID = grouping.id
        levels = [:]
        refresh(map)
    }

    func show(_ places: [SavedPlace], on map: MKMapView) {
        guard places != placePins.map(\.place) else { return }
        map.removeAnnotations(placePins)
        placePins = places.map(PlaceAnnotation.init)
        map.addAnnotations(placePins)
    }

    func perform(_ target: MapMove.Target, on map: MKMapView, places: [SavedPlace]) {
        switch target {
        case .places: map.setRegion(Self.region(around: places), animated: true)
        case .japan: map.setRegion(Self.japan, animated: true)
        case .event(let event): pick(event, on: map)
        case .user:
            isWaitingForUser = true
            centreOnUser(map)
        case .wider:
            var region = map.region
            region.span.latitudeDelta = min(region.span.latitudeDelta * 3, Self.japan.span.latitudeDelta)
            region.span.longitudeDelta = min(region.span.longitudeDelta * 3, Self.japan.span.longitudeDelta)
            map.setRegion(region, animated: true)
        }
    }

    private func pick(_ event: EventSummary, on map: MKMapView) {
        guard let coordinate = event.place.coordinate else { return }
        let center = CLLocationCoordinate2D(latitude: coordinate.latitude, longitude: coordinate.longitude)
        map.setRegion(
            MKCoordinateRegion(center: center, latitudinalMeters: 1500, longitudinalMeters: 1500), animated: false
        )
        refresh(map)
        let annotation = shown.values.first { $0.group.events.contains { $0.eventID == event.eventID } }
        if let annotation { map.selectAnnotation(annotation, animated: false) }
    }

    func mapView(_ map: MKMapView, regionDidChangeAnimated animated: Bool) {
        refresh(map)
    }

    func mapView(_ map: MKMapView, didUpdate userLocation: MKUserLocation) {
        if isWaitingForUser { centreOnUser(map) }
    }

    func mapView(_ map: MKMapView, viewFor annotation: any MKAnnotation) -> MKAnnotationView? {
        if annotation is MKUserLocation { return nil }
        let identifier =
            annotation is MKClusterAnnotation
            ? MKMapViewDefaultClusterAnnotationViewReuseIdentifier : Self.identifier
        let view = map.dequeueReusableAnnotationView(withIdentifier: identifier, for: annotation)
        look?.dress(view, isSelected: false)
        return view
    }

    func mapView(_ map: MKMapView, didSelect view: MKAnnotationView) {
        if let event = view.annotation as? EventAnnotation, event.isSpot {
            look?.dress(view, isSelected: true)
            report(event.group.events)
            return
        }
        let events = members(of: view.annotation)
        if let annotation = view.annotation { map.deselectAnnotation(annotation, animated: false) }
        guard !events.isEmpty else { return }
        if isDeepest(map) || Set(events.compactMap(\.place.coordinate)).count == 1 {
            report(events)
        } else {
            zoom(map, to: events)
        }
    }

    func mapView(_ map: MKMapView, didDeselect view: MKAnnotationView) {
        guard let event = view.annotation as? EventAnnotation, event.isSpot else { return }
        look?.dress(view, isSelected: false)
        report([])
    }

    private func refresh(_ map: MKMapView) {
        guard let grouping, map.bounds.width > 0 else { return }
        let zoom = log2(360 * map.bounds.width / 256 / max(map.region.span.longitudeDelta, 0.0001))
        let level = min(Int(zoom.rounded(.down)), Int(MapGrouping.streetZoom))
        let groups = levels[level] ?? grouping.groups(zoom: Double(level))
        levels[level] = groups
        let visible = map.visibleMapRect
        let wide = visible.insetBy(dx: -0.3 * visible.width, dy: -0.3 * visible.height)
        let near = groups.filter { wide.contains(MKMapPoint(EventAnnotation($0).coordinate)) }
        replace(Self.mostImportant(near), on: map)
        reportEmpty(!groups.contains { visible.contains(MKMapPoint(EventAnnotation($0).coordinate)) })
    }

    private func replace(_ groups: [MapGroup], on map: MKMapView) {
        let wanted = Set(groups.map(\.id))
        let gone = shown.filter { !wanted.contains($0.key) }
        map.removeAnnotations(Array(gone.values))
        for key in gone.keys { shown[key] = nil }
        let new = groups.filter { shown[$0.id] == nil }.map(EventAnnotation.init)
        for annotation in new { shown[annotation.group.id] = annotation }
        map.addAnnotations(new)
    }

    private func centreOnUser(_ map: MKMapView) {
        guard let location = map.userLocation.location else { return }
        isWaitingForUser = false
        map.setRegion(
            MKCoordinateRegion(center: location.coordinate, latitudinalMeters: 12_000, longitudinalMeters: 12_000),
            animated: true
        )
    }

    private func members(of annotation: (any MKAnnotation)?) -> [EventSummary] {
        if let event = annotation as? EventAnnotation { return event.group.events }
        guard let cluster = annotation as? MKClusterAnnotation else { return [] }
        return cluster.memberAnnotations.flatMap { ($0 as? EventAnnotation)?.group.events ?? [] }
    }

    private func isDeepest(_ map: MKMapView) -> Bool { map.region.span.longitudeDelta < 0.003 }

    private func zoom(_ map: MKMapView, to events: [EventSummary]) {
        let points = events.compactMap(\.place.coordinate).map {
            MKMapPoint(CLLocationCoordinate2D(latitude: $0.latitude, longitude: $0.longitude))
        }
        let area = points.reduce(MKMapRect.null) { $0.union(MKMapRect(origin: $1, size: MKMapSize())) }
        let inset = UIEdgeInsets(top: 110, left: 50, bottom: 130, right: 50)
        map.setVisibleMapRect(area, edgePadding: inset, animated: true)
    }

    private static func mostImportant(_ groups: [MapGroup]) -> [MapGroup] {
        guard groups.count > limit else { return groups }
        let ranked = groups.sorted {
            $0.isPlatinum != $1.isPlatinum ? $0.isPlatinum : $0.events.count > $1.events.count
        }
        return Array(ranked.prefix(limit))
    }

    static func region(around places: [SavedPlace]) -> MKCoordinateRegion {
        guard let home = places.first else { return japan }
        return MKCoordinateRegion(
            center: CLLocationCoordinate2D(latitude: home.latitude, longitude: home.longitude),
            latitudinalMeters: 16_000, longitudinalMeters: 16_000
        )
    }
}

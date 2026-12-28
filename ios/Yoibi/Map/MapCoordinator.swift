import MapKit
import UIKit
import YoibiCore

@MainActor
final class MapCoordinator: NSObject, MKMapViewDelegate {
    static let event = "event"
    static let place = "place"
    static let identifiers = [event, place, MKMapViewDefaultClusterAnnotationViewReuseIdentifier]
    static let limit = 60
    static let japan = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 34.7, longitude: 135.5),
        span: MKCoordinateSpan(latitudeDelta: 23.4, longitudeDelta: 27)
    )

    static let mainIslands = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 38, longitude: 137.6),
        span: MKCoordinateSpan(latitudeDelta: 15.5, longitudeDelta: 17.5)
    )

    let images = PinImages()
    var look: AnnotationLook?
    let report = MapReport()
    var lastMove: UUID?
    private var grouping: MapGrouping?
    private var content: [String?] = []
    private var levels: [Int: [MapGroup]] = [:]
    private var shown: [String: EventAnnotation] = [:]
    private var placePins: [PlaceAnnotation] = []
    private var edges = MapEdges()
    private var isAnimated: Bool { !UIAccessibility.isReduceMotionEnabled }

    func start(_ map: MKMapView, places: [SavedPlace]) {
        map.setRegion(Self.region(around: places), animated: false)
    }

    func follow(_ picked: [EventSummary], on map: MKMapView) {
        guard report.accept(picked), picked.isEmpty else { return }
        deselectAll(map)
    }

    func show(_ grouping: MapGrouping?, as content: [String?], on map: MKMapView) {
        guard content != self.content else { return }
        self.content = content
        self.grouping = grouping
        levels = [:]
        deselectAll(map)
        map.removeAnnotations(Array(shown.values))
        map.removeAnnotations(placePins)
        shown = [:]
        placePins = []
        refresh(map)
    }

    private func deselectAll(_ map: MKMapView) {
        for annotation in map.selectedAnnotations { map.deselectAnnotation(annotation, animated: false) }
    }

    func show(_ places: [SavedPlace], on map: MKMapView) {
        guard places != placePins.map(\.place) else { return }
        map.removeAnnotations(placePins)
        placePins = places.map(PlaceAnnotation.init)
        map.addAnnotations(placePins)
    }

    func perform(_ target: MapMove.Target, on map: MKMapView, places: [SavedPlace]) {
        switch target {
        case .places: map.setRegion(Self.region(around: places), animated: isAnimated)
        case .japan: map.setRegion(Self.mainIslands, animated: isAnimated)
        case .event(let event): pick(event, on: map)
        case .user(let place):
            let center = CLLocationCoordinate2D(latitude: place.latitude, longitude: place.longitude)
            map.setRegion(
                MKCoordinateRegion(center: center, latitudinalMeters: 12_000, longitudinalMeters: 12_000),
                animated: isAnimated
            )
        case .wider:
            var region = map.region
            region.span.latitudeDelta = min(region.span.latitudeDelta * 3, Self.japan.span.latitudeDelta)
            region.span.longitudeDelta = min(region.span.longitudeDelta * 3, Self.japan.span.longitudeDelta)
            map.setRegion(region, animated: isAnimated)
        }
    }

    private func pick(_ event: EventSummary, on map: MKMapView) {
        guard let coordinate = event.place.coordinate else { return }
        let center = CLLocationCoordinate2D(latitude: coordinate.latitude, longitude: coordinate.longitude)
        map.setRegion(
            MKCoordinateRegion(center: center, latitudinalMeters: 1500, longitudinalMeters: 1500), animated: false
        )
        refresh(map)
        let annotation = shown.values.first { $0.group.events.contains { $0.id == event.id } }
        if let annotation { map.selectAnnotation(annotation, animated: false) }
    }

    func keep(_ edges: MapEdges, on map: MKMapView) {
        guard edges != self.edges else { return }
        self.edges = edges
        map.layoutMargins = edges.margins
        refresh(map)
        clear(map)
    }

    func mapView(_ map: MKMapView, regionDidChangeAnimated animated: Bool) {
        refresh(map)
        clear(map)
    }

    func mapViewDidChangeVisibleRegion(_ map: MKMapView) { clear(map) }

    func mapView(_ map: MKMapView, didAdd views: [MKAnnotationView]) { clear(map) }

    private func clear(_ map: MKMapView) {
        let window = MapWindow(map, edges: edges)
        for annotation in map.annotations where !(annotation is MKUserLocation) {
            guard let view = map.view(for: annotation) else { continue }
            Self.show(view, view.isSelected || window.shows(MapWindow.mark(of: view)))
        }
    }

    private static func show(_ view: MKAnnotationView, _ isShown: Bool) {
        guard view.isEnabled != isShown else { return }
        view.isEnabled = isShown
        view.isAccessibilityElement = isShown
        view.layer.mask = isShown ? nil : CALayer()
    }

    func mapView(_ map: MKMapView, viewFor annotation: any MKAnnotation) -> MKAnnotationView? {
        if annotation is MKUserLocation { return nil }
        let view = map.dequeueReusableAnnotationView(withIdentifier: Self.identifier(for: annotation), for: annotation)
        look?.dress(view, isSelected: false)
        Self.show(view, true)
        return view
    }

    func mapView(_ map: MKMapView, didSelect view: MKAnnotationView) {
        if let event = view.annotation as? EventAnnotation, event.isSpot {
            look?.dress(view, isSelected: true)
            report.tell(picked: event.group.events)
            uncover(event, on: map)
            return
        }
        let events = members(of: view.annotation)
        if let annotation = view.annotation { map.deselectAnnotation(annotation, animated: false) }
        guard !events.isEmpty else { return }
        if isDeepest(map) || Set(events.compactMap(\.place.coordinate)).count == 1 {
            report.tell(picked: events)
        } else {
            zoom(map, to: events)
        }
    }

    private func uncover(_ annotation: EventAnnotation, on map: MKMapView) {
        let count = CGFloat(annotation.group.events.count)
        let covered = count == 1 ? 380 : min(142 + 106 * count, 0.75 * map.bounds.height)
        let place = map.convert(annotation.coordinate, toPointTo: map)
        let hidden = place.y - (map.bounds.height - covered)
        guard hidden > 0 else { return }
        let middle = CGPoint(x: map.bounds.midX, y: map.bounds.midY + hidden)
        map.setCenter(map.convert(middle, toCoordinateFrom: map), animated: isAnimated)
    }

    func mapView(_ map: MKMapView, didDeselect view: MKAnnotationView) {
        guard let event = view.annotation as? EventAnnotation, event.isSpot else { return }
        look?.dress(view, isSelected: false)
        report.tell(picked: [])
        clear(map)
    }

    private func refresh(_ map: MKMapView) {
        guard let grouping, map.bounds.width > 0 else { return }
        let zoom = log2(360 * map.bounds.width / 256 / max(map.region.span.longitudeDelta, 0.0001))
        let level = min(Int(zoom.rounded(.down)), Int(MapGrouping.streetZoom))
        let groups = levels[level] ?? grouping.groups(zoom: Double(level))
        levels[level] = groups
        let visible = map.visibleMapRect
        let wide = visible.insetBy(dx: -0.3 * visible.width, dy: -0.3 * visible.height)
        let near = groups.filter { wide.contains($0.mapPoint) }
        let selected = map.selectedAnnotations.compactMap { ($0 as? EventAnnotation)?.group.id }
        let important = Self.mostImportant(near)
        let missing = near.filter { selected.contains($0.id) && !important.contains($0) }
        replace(important + missing, on: map)
        let window = MapWindow(map, edges: edges)
        report.tell(isEmpty: !near.contains { window.shows(MapWindow.mark(of: $0, on: map)) })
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
        let inset = UIEdgeInsets(top: 110, left: 50, bottom: 130 + map.safeAreaInsets.bottom, right: 50)
        map.setVisibleMapRect(area, edgePadding: inset, animated: isAnimated)
    }

    private static func identifier(for annotation: any MKAnnotation) -> String {
        if annotation is MKClusterAnnotation { return MKMapViewDefaultClusterAnnotationViewReuseIdentifier }
        return annotation is PlaceAnnotation ? place : event
    }

    private static func mostImportant(_ groups: [MapGroup]) -> [MapGroup] {
        guard groups.count > limit else { return groups }
        let ranked = groups.sorted {
            $0.rank != $1.rank ? ($0.rank?.rawValue ?? 0) > ($1.rank?.rawValue ?? 0) : $0.events.count > $1.events.count
        }
        return Array(ranked.prefix(limit))
    }

    static func region(around places: [SavedPlace]) -> MKCoordinateRegion {
        guard let home = places.first else { return mainIslands }
        return MKCoordinateRegion(
            center: CLLocationCoordinate2D(latitude: home.latitude, longitude: home.longitude),
            latitudinalMeters: 16_000, longitudinalMeters: 16_000
        )
    }
}

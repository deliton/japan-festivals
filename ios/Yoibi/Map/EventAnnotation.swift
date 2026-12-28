import MapKit
import YoibiCore

extension MapGroup {
    var mapPoint: MKMapPoint {
        MKMapPoint(CLLocationCoordinate2D(latitude: coordinate.latitude, longitude: coordinate.longitude))
    }
}

final class EventAnnotation: NSObject, MKAnnotation {
    let group: MapGroup
    let coordinate: CLLocationCoordinate2D

    init(_ group: MapGroup) {
        self.group = group
        coordinate = CLLocationCoordinate2D(latitude: group.coordinate.latitude, longitude: group.coordinate.longitude)
    }

    var isSpot: Bool { group.events.count == 1 || group.isSameSpot }
}

final class PlaceAnnotation: NSObject, MKAnnotation {
    let place: SavedPlace
    let coordinate: CLLocationCoordinate2D

    init(_ place: SavedPlace) {
        self.place = place
        coordinate = CLLocationCoordinate2D(latitude: place.latitude, longitude: place.longitude)
    }
}

@MainActor
struct AnnotationLook {
    let images: PinImages
    let language: Language
    let today: Day

    func dress(_ view: MKAnnotationView, isSelected: Bool) {
        if let event = view.annotation as? EventAnnotation {
            dress(view, event, isSelected: isSelected)
        } else if let cluster = view.annotation as? MKClusterAnnotation {
            let events = cluster.memberAnnotations.compactMap { ($0 as? EventAnnotation)?.group.events }.flatMap { $0 }
            dressCluster(view, events)
        } else if let place = view.annotation as? PlaceAnnotation {
            dress(view, place)
        }
        view.collisionMode = .circle
    }

    private func dress(_ view: MKAnnotationView, _ annotation: EventAnnotation, isSelected: Bool) {
        let group = annotation.group
        view.clusteringIdentifier = group.rank == .gold ? "gold" : "event"
        view.displayPriority = .required
        guard annotation.isSpot, let first = group.events.first else { return dressCluster(view, group.events) }
        var style = PinStyle(first, among: group.events)
        style.isSelected = isSelected
        view.image = images.pin(style)
        view.centerOffset = CGPoint(x: 0, y: -2)
        view.zPriority = isSelected ? .max : group.rank == .gold ? .defaultSelected : .defaultUnselected
        view.accessibilityLabel = group.events.count == 1 ? label(first) : label(group.events)
    }

    private func dressCluster(_ view: MKAnnotationView, _ events: [EventSummary]) {
        let fireworks = events.filter { $0.type == .fireworks }.count
        let rank = events.sharedRank
        view.image = images.cluster(
            ClusterStyle(
                matsuri: events.count - fireworks, fireworks: fireworks, rank: rank, language: language
            )
        )
        view.centerOffset = rank == nil ? .zero : CGPoint(x: 0, y: -2)
        view.displayPriority = .required
        view.zPriority = rank == .gold ? .defaultSelected : .defaultUnselected
        view.accessibilityLabel = label(events)
    }

    private func dress(_ view: MKAnnotationView, _ annotation: PlaceAnnotation) {
        let name = YoibiIcon.Name(annotation.place.slot).rawValue
        view.image = UIGraphicsImageRenderer(size: CGSize(width: 30, height: 30)).image { drawing in
            Palette.night.setFill()
            drawing.cgContext.fillEllipse(in: CGRect(x: 0, y: 0, width: 30, height: 30))
            UIImage(named: name)?.withTintColor(.white).draw(in: CGRect(x: 6, y: 6, width: 18, height: 18))
        }
        view.clusteringIdentifier = nil
        view.centerOffset = .zero
        view.displayPriority = .required
        view.zPriority = .min
        view.accessibilityLabel = annotation.place.title(language)
    }

    private func label(_ event: EventSummary) -> String {
        let text = EventText(language: language, today: today)
        let state = RuleText(language: language).label(event.state)
        let rank = event.rank.map { $0.title(language) + language("、", ", ") } ?? ""
        return language("\(text.name(event))、\(rank)\(state)", "\(text.name(event)), \(rank)\(state)")
    }

    private func label(_ events: [EventSummary]) -> String {
        let fireworks = events.filter { $0.type == .fireworks }.count
        let matsuri = events.count - fireworks
        let rank = events.sharedRank.map { $0.title(language) + language("。", ". ") } ?? ""
        return language(
            "\(events.count)件のまとまり。祭り\(matsuri)件、花火\(fireworks)件。\(rank)\(certainty(events))",
            "Group of \(events.count). \(matsuri) matsuri, \(fireworks) fireworks. \(rank)\(certainty(events))"
        )
    }

    private func certainty(_ events: [EventSummary]) -> String {
        let confirmed = events.filter { $0.state == .confirmed }.count
        if confirmed == events.count { return language("すべて日程確定", "All dates confirmed") }
        if confirmed < 1 { return language("日程確定はなし", "No dates confirmed") }
        return language(
            "日程確定\(confirmed)件、未確定\(events.count - confirmed)件",
            "\(confirmed) confirmed, \(events.count - confirmed) not confirmed"
        )
    }
}

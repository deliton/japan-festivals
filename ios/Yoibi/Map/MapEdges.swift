import MapKit
import UIKit
import YoibiCore

struct MapEdges: Equatable {
    var top: CGFloat = 50
    var bottom: CGFloat = 52

    var margins: UIEdgeInsets { UIEdgeInsets(top: top + 10, left: 8, bottom: bottom + 16, right: 8) }
}

@MainActor
struct MapWindow {
    let open: CGRect
    private let taken: [CGRect]

    init(_ map: MKMapView, edges: MapEdges) {
        let safe = map.safeAreaInsets
        let covered = UIEdgeInsets(
            top: safe.top + edges.margins.top, left: 0, bottom: safe.bottom + edges.margins.bottom, right: 0
        )
        open = map.bounds.inset(by: covered)
        taken = [
            CGRect(x: 0, y: open.maxY - 26, width: 160, height: 26),
            CGRect(x: open.maxX - 64, y: open.maxY - 108, width: 64, height: 108),
        ]
    }

    func shows(_ mark: CGRect) -> Bool {
        mark.minY >= open.minY && mark.maxY <= open.maxY && !taken.contains { $0.intersects(mark) }
    }

    static func mark(of view: MKAnnotationView) -> CGRect {
        let edge: CGFloat = view.frame.width > 60 ? 12 : 2
        return view.frame.insetBy(dx: edge, dy: edge)
    }

    static func mark(of group: MapGroup, on map: MKMapView) -> CGRect {
        let visible = map.visibleMapRect
        let scale = Double(map.bounds.width) / max(visible.width, 1)
        let across = scale * (group.mapPoint.x - visible.minX)
        let down = scale * (group.mapPoint.y - visible.minY)
        return CGRect(x: across - 20, y: down - 20, width: 40, height: 40)
    }
}

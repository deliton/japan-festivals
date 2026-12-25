import MapKit
import UIKit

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

    func shows(_ view: MKAnnotationView) -> Bool {
        let edge: CGFloat = view.frame.width > 60 ? 12 : 2
        let mark = view.frame.insetBy(dx: edge, dy: edge)
        return mark.minY >= open.minY && mark.maxY <= open.maxY && !taken.contains { $0.intersects(mark) }
    }

    func area(of map: MKMapView) -> MKMapRect {
        let visible = map.visibleMapRect
        let scale = visible.width / Double(max(map.bounds.width, 1))
        return MKMapRect(
            x: visible.minX, y: visible.minY + scale * Double(open.minY), width: visible.width,
            height: scale * Double(max(open.height, 0))
        )
    }
}

import SwiftUI

struct VectorScene {
    struct Shape {
        let path: Path?
        let bone: Int
        let fill: Ink?
        let stroke: Ink?
        let width: Double
        let alpha: Double
        let glow: String?
        let glowOfBone: String
        let figure: String?
        let isMarker: Bool
    }

    struct Bone {
        let id: String
        let parent: Int?
        let pivot: CGPoint
        let base: CGAffineTransform
    }

    struct Placement {
        var transform: CGAffineTransform
        var alpha: Double
    }

    let shapes: [Shape]
    let bones: [Bone]

    init(_ spec: SceneSpec) {
        var order: [String: Int] = [:]
        for (index, bone) in spec.bones.enumerated() {
            order[bone.id] = index
        }
        bones = spec.bones.map { bone in
            Bone(
                id: bone.id,
                parent: bone.parent.flatMap { order[$0] },
                pivot: CGPoint(x: bone.pivot[0], y: bone.pivot[1]),
                base: bone.base.map(CGAffineTransform.init) ?? .identity
            )
        }
        shapes = spec.shapes.map { Self.compile($0, order) }
    }

    func firstShape(of bone: String) -> Int {
        shapes.firstIndex { bones[$0.bone].id == bone } ?? shapes.count
    }

    func place(_ look: SceneLook, root: CGAffineTransform = .identity) -> [Placement] {
        var placed: [Placement] = []
        placed.reserveCapacity(bones.count)
        for bone in bones {
            let pose = look.poses[bone.id]
            let own = (pose?.transform(around: bone.pivot) ?? .identity).concatenating(bone.base)
            let parent = bone.parent.map { placed[$0] } ?? Placement(transform: root, alpha: 1)
            placed.append(
                Placement(transform: own.concatenating(parent.transform), alpha: parent.alpha * (pose?.alpha ?? 1))
            )
        }
        return placed
    }

    static func compile(_ shape: SceneSpec.Shape, _ order: [String: Int]) -> Shape {
        let bone = shape.bone ?? ""
        return Shape(
            path: shape.outline.map(SVGPath.parse),
            bone: order[bone] ?? 0,
            fill: shape.fill.flatMap(Ink.init(text:)),
            stroke: shape.stroke.flatMap(Ink.init(text:)),
            width: shape.width ?? 0,
            alpha: shape.alpha ?? 1,
            glow: shape.glow,
            glowOfBone: "\(shape.glow ?? ""):\(bone)",
            figure: shape.figure,
            isMarker: shape.marker != nil
        )
    }
}

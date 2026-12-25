import SwiftUI

struct ScenePainter {
    let scene: VectorScene
    let look: SceneLook
    let placements: [VectorScene.Placement]

    init(scene: VectorScene, look: SceneLook, root: CGAffineTransform = .identity) {
        self.scene = scene
        self.look = look
        placements = scene.place(look, root: root)
    }

    func draw(_ range: Range<Int>, in context: GraphicsContext, marker: (GraphicsContext) -> Void = { _ in }) {
        for index in range {
            let shape = scene.shapes[index]
            let place = placements[shape.bone]
            guard place.alpha > 0.01 else { continue }
            if shape.isMarker {
                marker(context)
                continue
            }
            drawRim(at: index, place, in: context)
            var layer = context
            layer.concatenate(place.transform)
            paint(shape, place.alpha, in: layer)
        }
    }

    private func paint(_ shape: VectorScene.Shape, _ alpha: Double, in layer: GraphicsContext) {
        guard let path = shape.path else { return }
        let glow = shape.glow.flatMap { look.glows[shape.glowOfBone] ?? look.glows[$0] }
        let isHalo = shape.glow == "halo" || shape.glow == "floor"
        let opacity = shape.alpha * alpha * (isHalo ? glow?.level ?? 1 : 1)
        let level = isHalo ? nil : glow
        if let fill = shape.fill {
            layer.fill(path, with: .color(tint(fill, level, isPlain: shape.glow == nil).color(opacity)))
        }
        if let stroke = shape.stroke {
            layer.stroke(
                path,
                with: .color(tint(stroke, level, isPlain: shape.glow == nil).color(opacity)),
                style: StrokeStyle(lineWidth: shape.width, lineCap: .round, lineJoin: .round)
            )
        }
    }

    private func tint(_ ink: Ink, _ glow: GlowLevel?, isPlain: Bool) -> Ink {
        if let glow {
            return glow.level <= 1
                ? Ink.unlit.mixed(with: ink, glow.level)
                : ink.mixed(with: glow.ink, min(1, glow.level - 1))
        }
        guard isPlain, look.light.strength > 0.01 else { return ink }
        return ink.mixed(with: look.light.colour, look.light.strength * (0.05 + 0.15 * ink.lightness))
    }

    private func drawRim(at index: Int, _ place: VectorScene.Placement, in context: GraphicsContext) {
        let shape = scene.shapes[index]
        guard let figure = shape.figure else { return }
        let strength = (look.rims[figure] ?? 0) * look.light.strength
        guard strength > 0.02 else { return }
        let anchor = scene.bones[shape.bone].pivot.applying(place.transform)
        let away = CGVector(dx: look.light.centre.x - anchor.x, dy: look.light.centre.y - anchor.y)
        let length = max(1, hypot(away.dx, away.dy))
        var layer = context
        layer.translateBy(x: away.dx / length * 1.5, y: away.dy / length * 1.5)
        layer.concatenate(place.transform)
        let ink = look.light.colour.mixed(with: .cream, 0.25).color(min(0.9, strength) * place.alpha)
        for part in scene.shapes[index..<min(index + 2, scene.shapes.count)] where part.bone == shape.bone {
            if let path = part.path, part.fill != nil {
                layer.fill(path, with: .color(ink))
            }
        }
    }
}

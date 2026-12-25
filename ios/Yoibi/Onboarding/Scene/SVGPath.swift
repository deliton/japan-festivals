import SwiftUI

struct SVGPath {
    private let scanner: Scanner
    private var path = Path()
    private var current = CGPoint.zero
    private var control: CGPoint?

    private init(_ text: String) {
        scanner = Scanner(string: text)
        scanner.charactersToBeSkipped = CharacterSet(charactersIn: " ,\n")
    }

    static func parse(_ text: String) -> Path {
        var parser = Self(text)
        parser.run()
        return parser.path
    }

    private mutating func run() {
        var command: Character = "M"
        while !scanner.isAtEnd {
            command = nextCommand() ?? command
            guard apply(command) else { return }
            if command == "M" || command == "Z" {
                command = "L"
            }
        }
    }

    private func nextCommand() -> Character? {
        let start = scanner.currentIndex
        if let next = scanner.scanCharacter(), next.isLetter { return next }
        scanner.currentIndex = start
        return nil
    }

    private mutating func apply(_ command: Character) -> Bool {
        if command == "Z" {
            path.closeSubpath()
            return true
        }
        guard let points = points(for: command), let end = points.last else { return false }
        switch points.count {
        case 3: path.addCurve(to: end, control1: points[0], control2: points[1])
        case 2: path.addQuadCurve(to: end, control: points[0])
        case 1 where command == "M": path.move(to: end)
        default: path.addLine(to: end)
        }
        control = points.count == 3 ? points[1] : nil
        current = end
        return true
    }

    private mutating func points(for command: Character) -> [CGPoint]? {
        switch command {
        case "H": scanner.scanDouble().map { [CGPoint(x: $0, y: current.y)] }
        case "V": scanner.scanDouble().map { [CGPoint(x: current.x, y: $0)] }
        case "C": pairs(3)
        case "S": pairs(2).map { [mirrored] + $0 }
        case "Q": pairs(2)
        default: pairs(1)
        }
    }

    private var mirrored: CGPoint {
        let last = control ?? current
        return CGPoint(x: 2 * current.x - last.x, y: 2 * current.y - last.y)
    }

    private func pairs(_ count: Int) -> [CGPoint]? {
        var points: [CGPoint] = []
        for _ in 0..<count {
            guard let across = scanner.scanDouble(), let down = scanner.scanDouble() else { return nil }
            points.append(CGPoint(x: across, y: down))
        }
        return points
    }
}

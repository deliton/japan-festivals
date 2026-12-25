import SwiftUI
import YoibiCore

struct YoibiIcon: View {
    enum Name: String {
        case info
        case chevronLeft = "chevron-left"
        case chevronRight = "chevron-right"
        case home
        case close
        case closeBold = "close-bold"
        case directions
        case globe
        case filter
        case locate
        case search
        case minus
        case handle
        case document
        case settings
        case pin
        case secondPlace = "place-2"
        case thirdPlace = "place-3"
        case offline
        case check
        case map = "tab-map"
        case confirmed = "state-confirmed"
        case expected = "state-expected"
        case uncertain = "state-uncertain"
        case monthOnly = "state-month-only"
        case cancelled = "state-cancelled"
        case matsuri
        case fireworks
    }

    let name: Name
    @ScaledMetric private var size: CGFloat

    init(_ name: Name, size: CGFloat = 22) {
        self.name = name
        _size = ScaledMetric(wrappedValue: size, relativeTo: .body)
    }

    var body: some View {
        Image(decorative: name.rawValue).resizable().scaledToFit().frame(width: size, height: size)
    }
}

extension YoibiIcon.Name {
    init(_ state: DateState) {
        switch state {
        case .confirmed: self = .confirmed
        case .expected: self = .expected
        case .uncertain: self = .uncertain
        case .monthOnly: self = .monthOnly
        case .cancelled: self = .cancelled
        }
    }

    init(_ type: EventType) {
        self = type == .matsuri ? .matsuri : .fireworks
    }

    init(_ slot: PlaceSlot) {
        switch slot {
        case .home: self = .home
        case .second: self = .secondPlace
        case .third: self = .thirdPlace
        }
    }
}

extension EventType {
    var color: Color { self == .matsuri ? .matsuri : .fireworks }

    func name(_ language: Language) -> String {
        self == .matsuri ? language("祭り", "Matsuri") : language("花火", "Fireworks")
    }
}

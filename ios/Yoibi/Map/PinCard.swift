import SwiftUI
import YoibiCore

struct PinCard: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.isLargeText) private var isLargeText
    let event: EventSummary

    var body: some View {
        NavigationLink(value: Route.event(event.id)) {
            HStack(alignment: .top, spacing: 12) {
                if !isLargeText { EventThumb(event: event, size: 88) }
                VStack(alignment: .leading, spacing: 5) {
                    HStack(alignment: .top, spacing: 6) {
                        YoibiIcon(YoibiIcon.Name(event.type), size: 17).foregroundStyle(event.type.color).padding(
                            .top, 3)
                        Text(text.name(event)).font(.zenBlack(17))
                    }
                    WhenText(event: event, today: model.today)
                    StatusPill(state: event.state)
                    if event.place.precision.isApproximate {
                        Text(language("地図の位置はおおよそです。", "The position on the map is approximate."))
                            .font(.caption).foregroundStyle(Color.inkSecondary)
                    }
                    if let nearest {
                        HStack(spacing: 4) {
                            YoibiIcon(YoibiIcon.Name(nearest.place.slot), size: 15)
                            Text(text.distance(nearest.kilometres, from: text.placeTitle(nearest.place)))
                        }
                        .font(.footnote).foregroundStyle(Color.inkSecondary)
                    }
                }
                Spacer(minLength: 0)
            }
            .multilineTextAlignment(.leading).foregroundStyle(Color.ink)
            .padding(12)
            .background(Color.surface, in: .rect(cornerRadius: 16))
            .contentShape(.rect(cornerRadius: 16))
        }
        .buttonStyle(PressableStyle())
        .dynamicTypeSize(...DynamicTypeSize.accessibility2)
    }

    private var text: EventText { EventText(language: language, today: model.today) }
    private var nearest: Nearest? { Ranking(today: model.today, places: model.places).nearest(to: event) }
}

struct SameSpotSheet: View {
    @Environment(\.language) private var language
    @Environment(\.dismiss) private var dismiss
    let events: [EventSummary]
    let today: Day
    let open: (Int) -> Void

    var body: some View {
        SheetScaffold(title: language("同じ場所の予定 \(events.count)件", "\(events.count) events in one place")) {
            VStack(spacing: 10) { ForEach(events) { row($0) } }
        }
        .presentationDetents([.medium, .large])
    }

    private func row(_ event: EventSummary) -> some View {
        Button {
            dismiss()
            open(event.id)
        } label: {
            HStack(spacing: 10) {
                YoibiIcon(YoibiIcon.Name(event.type), size: 20).foregroundStyle(event.type.color)
                VStack(alignment: .leading, spacing: 4) {
                    Text(EventText(language: language, today: today).name(event)).font(.zenBlack(15))
                    WhenText(event: event, today: today)
                    StatusPill(state: event.state)
                }
                Spacer(minLength: 0)
                YoibiIcon(.chevronRight, size: 20)
            }
            .multilineTextAlignment(.leading).foregroundStyle(Color.ink)
            .padding(12)
            .background(Color.sunk, in: .rect(cornerRadius: 12))
            .contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
    }
}

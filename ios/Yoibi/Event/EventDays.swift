import SwiftUI
import YoibiCore

struct EventDays: View {
    @Environment(\.language) private var language
    let edition: Edition
    let today: Day

    private var text: EventText { EventText(language: language, today: today) }

    var body: some View {
        let next = edition.next(on: today)
        VStack(alignment: .leading, spacing: 0) {
            Text(language("すべての開催日", "All days")).font(.headline).padding(.bottom, 6)
                .accessibilityAddTraits(.isHeader)
            ForEach(edition.days) { day in
                Rectangle().fill(Color.hairline).frame(height: 1).accessibilityHidden(true)
                EventDayRow(
                    day: day, when: text.when(day, in: edition), mark: text.mark(day, in: edition),
                    isNext: day == next, isOver: day.isOver(on: today)
                )
            }
        }
    }
}

struct EventDayRow: View {
    let day: FestivalDay
    let when: String
    let mark: String?
    let isNext: Bool
    let isOver: Bool

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 10) {
                date
                Spacer(minLength: 0)
                marks
            }
            VStack(alignment: .leading, spacing: 4) {
                date.fixedSize(horizontal: false, vertical: true)
                FlowLayout(spacing: 10, lineSpacing: 4) { marks }
            }
        }
        .padding(.vertical, 6)
        .frame(maxWidth: .infinity, minHeight: 40, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    private var date: some View {
        Text(when).font(.body.weight(isOver ? .regular : .bold)).strikethrough(day.state == .cancelled)
            .foregroundStyle(isOver ? Color.inkSecondary : Color.ink)
    }

    @ViewBuilder private var marks: some View {
        if let mark {
            Text(mark).font(.footnote.weight(.bold))
                .foregroundStyle(isNext ? Color.onInk : Color.inkSecondary)
                .padding(.horizontal, isNext ? 8 : 0).padding(.vertical, 2)
                .background(isNext ? Color.ink : Color.clear, in: .capsule)
        }
        StatusPill(state: day.state)
    }
}

import SwiftUI
import YoibiCore

struct MonthPanel: View {
    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var reducesMotion
    let plan: MonthPlan?
    let month: YearMonth
    let selection: CalendarSelection?
    let choose: (Day) -> Void
    let show: (YearMonth) -> Void
    @State private var isLit = false

    private let columns = Array(repeating: GridItem(.flexible(minimum: 40), spacing: 0), count: 7)

    var body: some View {
        LazyVGrid(columns: columns, spacing: 2) {
            ForEach(0..<7, id: \.self) { weekday in
                Text(language(EventText.weekdaysJa[weekday], EventText.weekdaysEn[weekday]))
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(weekday == 0 ? Color.holiday : .nightSecondary)
                    .frame(height: 20).accessibilityHidden(true)
            }
            ForEach(0..<month.first.weekday, id: \.self) { blank in
                Color.clear.frame(height: 78).id("blank-\(blank)")
            }
            ForEach(cells) { cell in
                Button {
                    choose(cell.day)
                } label: {
                    DayCellView(cell: cell, isSelected: selection == .day(cell.day), isLit: isLit)
                        .animation(lighting(cell.day), value: isLit)
                }
                .buttonStyle(PressableStyle())
                .accessibilityLabel(DayCellText(language: language).label(cell))
                .accessibilityAddTraits(selection == .day(cell.day) ? .isSelected : [])
            }
        }
        .dynamicTypeSize(.large)
        .padding(8)
        .background(Color.nightPanel, in: .rect(cornerRadius: 16))
        .contentShape(.rect)
        .gesture(swipe)
        .task(id: plan?.month) {
            isLit = reducesMotion
            guard plan?.month == month, !reducesMotion else { return }
            try? await Task.sleep(for: .milliseconds(30))
            isLit = true
        }
    }

    private var cells: [DayCell] {
        if let plan, plan.month == month { return plan.cells }
        return month.days.map(DayCell.empty)
    }

    private var swipe: some Gesture {
        DragGesture(minimumDistance: 30).onEnded { drag in
            guard abs(drag.translation.width) > 50, abs(drag.translation.width) > 2 * abs(drag.translation.height)
            else { return }
            show(month.adding(drag.translation.width < 0 ? 1 : -1))
        }
    }

    private func lighting(_ day: Day) -> Animation? {
        reducesMotion ? nil : .easeOut(duration: 0.18).delay(Double(day.day) * 0.01)
    }
}

struct DayCellView: View {
    @Environment(\.language) private var language
    let cell: DayCell
    let isSelected: Bool
    let isLit: Bool

    var body: some View {
        VStack(spacing: 0) {
            ZStack {
                Color.clear
                if cell.hasFireworks { YoibiIcon(.fireworks, size: 13).foregroundStyle(Color.nightFireworks) }
            }
            .frame(height: 13)
            Text("\(cell.day.day)").font(.posterFixed(20)).frame(height: 22)
                .foregroundStyle(cell.isHoliday || cell.day.weekday == 0 ? Color.holiday : Color.snow)
            Circle().fill(cell.hasConfirmed ? Color.nightConfirmed : Color.clear).frame(width: 5, height: 5)
            Lantern(level: cell.level, isOutline: cell.isAllUncertain).frame(width: 36, height: 32).padding(.top, 2)
                .opacity(isLit ? 1 : 0.2)
        }
        .frame(maxWidth: 46, minHeight: 78, maxHeight: 78, alignment: .top)
        .background(isSelected ? Color.nightRaised : Color.clear, in: .rect(cornerRadius: 10))
        .overlay { if isSelected { RoundedRectangle(cornerRadius: 10).strokeBorder(Color.snow, lineWidth: 2) } }
        .overlay(alignment: .topLeading) {
            if cell.isHoliday {
                Text(language("祝", "H")).font(.system(size: 12, weight: .bold)).foregroundStyle(Color.holiday)
                    .offset(x: 1)
            }
        }
        .overlay(alignment: .topTrailing) {
            if cell.platinum > 0 {
                Image(decorative: "platinum").resizable().frame(width: 16, height: 16).offset(x: 1, y: -1)
            }
        }
        .frame(maxWidth: .infinity)
        .contentShape(.rect)
    }
}

struct DayCellText {
    let language: Language

    func label(_ cell: DayCell) -> String {
        var parts = [
            language("\(cell.day.month)月\(cell.day.day)日", "\(EventText.months[cell.day.month - 1]) \(cell.day.day)")
        ]
        parts.append(language("\(cell.count)件", cell.count == 1 ? "1 event" : "\(cell.count) events"))
        if cell.isAllUncertain { parts.append(language("すべて日程未確認", "all dates unconfirmed")) }
        if cell.hasConfirmed { parts.append(language("日程確定あり", "some dates confirmed")) }
        if cell.hasFireworks { parts.append(language("花火あり", "with fireworks")) }
        if cell.platinum > 0 { parts.append(language("プラチナ\(cell.platinum)件", "\(cell.platinum) Platinum")) }
        if cell.isHoliday { parts.append(language("祝日", "national holiday")) }
        return parts.joined(separator: language("、", ", "))
    }
}

struct YearBar: View {
    @Environment(\.language) private var language
    let month: YearMonth
    let counts: [Int]
    let show: (YearMonth) -> Void

    var body: some View {
        GeometryReader { area in
            HStack(spacing: 0) {
                ForEach(1...12, id: \.self) { number in
                    let isOn = number == month.month
                    VStack(spacing: 3) {
                        YearLantern(share: share(number)).frame(width: 20, height: 30)
                        Text("\(number)").font(.system(size: 12, weight: isOn ? .bold : .regular)).frame(height: 12)
                    }
                    .frame(maxWidth: .infinity, minHeight: 54)
                    .background(isOn ? Color.surface : Color.clear, in: .rect(cornerRadius: 8))
                    .overlay { if isOn { RoundedRectangle(cornerRadius: 8).strokeBorder(Color.ink, lineWidth: 1.5) } }
                }
            }
            .contentShape(.rect)
            .onTapGesture { choose(at: $0.x, of: area.size.width) }
            .gesture(
                DragGesture(minimumDistance: 12).onChanged { drag in
                    guard abs(drag.translation.width) > abs(drag.translation.height) else { return }
                    choose(at: drag.location.x, of: area.size.width)
                }
            )
        }
        .frame(height: 54)
        .padding(.horizontal, 16)
        .foregroundStyle(Color.ink)
        .accessibilityElement()
        .accessibilityLabel(language("月を選ぶ", "Choose a month"))
        .accessibilityValue(value)
        .accessibilityAdjustableAction { show(month.adding($0 == .increment ? 1 : -1)) }
    }

    private var value: String {
        let name = language("\(month.month)月", EventText.months[month.month - 1])
        guard counts.count == 12 else { return name }
        let count = counts[month.month - 1]
        return language("\(name)、\(count)件", "\(name), \(count) events")
    }

    private func share(_ number: Int) -> Double {
        guard counts.count == 12, let most = counts.max(), most > 0, counts[number - 1] > 0 else { return 0 }
        return max((Double(counts[number - 1]) / Double(most)).squareRoot(), 3 / 26)
    }

    private func choose(at position: CGFloat, of width: CGFloat) {
        let number = min(12, max(1, Int(position / max(width, 1) * 12) + 1))
        if number != month.month { show(YearMonth(year: month.year, month: number)) }
    }
}

struct YearLantern: View {
    let share: Double

    var body: some View {
        Canvas { context, _ in
            let caps = Path { path in
                path.addRect(CGRect(x: 6, y: 0, width: 8, height: 2))
                path.addRect(CGRect(x: 6, y: 28, width: 8, height: 2))
            }
            context.fill(caps, with: .color(.inkSecondary))
            let paper = Path(roundedRect: CGRect(x: 1, y: 2, width: 18, height: 26), cornerRadius: 8)
            context.fill(paper, with: .color(.sunk))
            context.clip(to: paper)
            context.fill(
                Path(CGRect(x: 0, y: 28 - 26 * share, width: 20, height: 26 * share)), with: .color(.matsuri)
            )
        }
        .accessibilityHidden(true)
    }
}

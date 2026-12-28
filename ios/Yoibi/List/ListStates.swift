import SwiftUI
import YoibiCore

struct SkeletonCards: View {
    @Environment(\.language) private var language

    var body: some View {
        VStack(spacing: 10) {
            ForEach(0..<5, id: \.self) { _ in
                HStack(alignment: .top, spacing: 12) {
                    RoundedRectangle(cornerRadius: 10).fill(Color.sunk).frame(width: 88, height: 88)
                    VStack(alignment: .leading, spacing: 10) {
                        ForEach([180, 130, 96, 150], id: \.self) { width in
                            Capsule().fill(Color.sunk).frame(maxWidth: width, minHeight: 13, maxHeight: 13)
                        }
                    }
                    Spacer(minLength: 0)
                }
                .padding(12)
                .background(Color.surface, in: .rect(cornerRadius: 16))
            }
        }
        .accessibilityElement()
        .accessibilityLabel(language("読み込み中", "Loading"))
    }
}

struct LoadFailure: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        VStack(spacing: 16) {
            Image(decorative: "tipped-float").resizable().scaledToFit().frame(maxWidth: 200)
            Text(language("予定を読み込めませんでした", "The events could not be loaded")).font(.zenBlack(20))
            Button(language("もう一度読み込む", "Try again")) { Task { await model.load() } }
                .buttonStyle(PrimaryButtonStyle())
        }
        .multilineTextAlignment(.center).foregroundStyle(Color.ink)
        .padding(.vertical, 40).padding(.horizontal, 8).frame(maxWidth: .infinity)
    }
}

struct SetPlacesCard: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(message).font(.subheadline).lineSpacing(4)
            NavigationLink(value: Route.places) {
                IconLabel(icon: .pin, text: language("場所を設定する", "Set your places"))
            }
            .buttonStyle(PrimaryButtonStyle())
        }
        .foregroundStyle(Color.ink)
        .padding(14)
        .background(Color.sunk, in: .rect(cornerRadius: 16))
    }

    private var message: String {
        let areas = EventText(language: language, today: model.today).coverage(model.events)
        return language(
            "場所が未設定なので、分かっている予定をすべて表示しています（\(areas)）。",
            "No places are set, so every known event is shown: \(areas)."
        )
    }
}

struct QuietWeek: View {
    @Environment(\.language) private var language
    let next: RankedEvent?
    let today: Day

    var body: some View {
        VStack(spacing: 16) {
            HStack(spacing: 6) {
                ForEach(0..<7, id: \.self) { _ in Lantern(level: 0, look: .paper).frame(width: 36, height: 32) }
            }
            .accessibilityHidden(true)
            Text(language("今週、近くに予定は見つかりません", "No known events near you this week")).font(.zenBlack(20))
            if let next {
                Text(language("次の予定はこちらです。", "This is the next one.")).font(.subheadline)
                    .foregroundStyle(Color.inkSecondary)
                NextEventCard(ranked: next, today: today)
            }
        }
        .foregroundStyle(Color.ink).multilineTextAlignment(.center)
        .padding(.top, 24).padding(.bottom, 14)
        .frame(maxWidth: .infinity)
    }
}

struct NextEventCard: View {
    @Environment(\.language) private var language
    let ranked: RankedEvent
    let today: Day

    private var text: EventText { EventText(language: language, today: today) }

    var body: some View {
        NavigationLink(value: Route.event(ranked.event.id)) {
            VStack(alignment: .leading, spacing: 8) {
                PosterDate(event: ranked.event, size: 40, unitSize: 15)
                Text(text.name(ranked.event)).font(.zenBlack(17))
                StatusPill(state: ranked.event.state)
                Text(place).font(.footnote).foregroundStyle(Color.inkSecondary)
            }
            .multilineTextAlignment(.leading).foregroundStyle(Color.ink)
            .padding(16).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: .rect(cornerRadius: 16))
        }
        .buttonStyle(PressableStyle())
    }

    private var place: String {
        let area = text.area(ranked.event.place)
        guard let nearest = ranked.nearest else { return area }
        return language("\(area)・\(text.distance(nearest.kilometres))", "\(area), \(text.distance(nearest.kilometres))")
    }
}

struct NoResults: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    let widening: Widening?

    var body: some View {
        VStack(spacing: 16) {
            YoibiIcon(.search, size: 40).foregroundStyle(Color.inkSecondary)
            Text(language("この条件で分かっている予定はありません", "No known events match these filters")).font(.zenBlack(20))
            if let widening {
                Text(widening.change.advice(language)).font(.subheadline).lineSpacing(5)
                    .foregroundStyle(Color.inkSecondary)
                Button(widening.change.action(language)) { model.apply(widening.filter) }
                    .buttonStyle(PrimaryButtonStyle())
            }
        }
        .multilineTextAlignment(.center).foregroundStyle(Color.ink)
        .padding(.vertical, 40).padding(.horizontal, 8).frame(maxWidth: .infinity)
    }
}

extension Widening.Change {
    func action(_ language: Language) -> String {
        switch self {
        case .month: language("期間を「今月」に広げる", "Look at the whole month")
        case .anyDate: language("期間の条件を外す", "Look at any date")
        case .distance(let radius): language("距離を\(radius)kmに広げる", "Look within \(radius) km")
        case .everywhere: language("全国に広げる", "Look in all Japan")
        case .rank: language("ランクの条件を外す", "Show every rank")
        case .uncertain: language("日程未確認も表示する", "Include unconfirmed dates")
        case .everything: language("条件をすべて外す", "Clear every filter")
        }
    }

    func advice(_ language: Language) -> String {
        switch self {
        case .month: language("今月に広げると見つかります。", "There are events later this month.")
        case .anyDate: language("別の日なら見つかります。", "There are events on other dates.")
        case .distance: language("もう少し遠くまで広げると見つかります。", "There are events a little further away.")
        case .everywhere: language("ほかの地域では見つかります。", "There are events in other areas.")
        case .rank: language("ほかのランクなら見つかります。", "There are events of other ranks.")
        case .uncertain: language("日程が未確認の予定があります。", "There are events with unconfirmed dates.")
        case .everything: language("条件を外すと見つかります。", "There are events without these filters.")
        }
    }
}

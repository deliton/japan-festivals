import SwiftUI
import YoibiCore

struct RankChoice: View {
    @Environment(\.language) private var language
    @Binding var rank: Rank?
    var fill = Color.sunk

    var body: some View {
        HStack(spacing: 2) {
            option(nil, language("すべて", "All"))
            ForEach(Rank.allCases, id: \.self) { option($0, $0.filterTitle(language)) }
        }
        .fixedSize(horizontal: false, vertical: true)
        .padding(2)
        .background(fill, in: .rect(cornerRadius: 12))
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(language("ランク", "Rank"))
    }

    private func option(_ choice: Rank?, _ title: String) -> some View {
        let isOn = choice == rank
        return Button {
            rank = choice
        } label: {
            VStack(spacing: 3) {
                if let choice { RankMedal(choice, size: 22) } else { AllRanks(size: 22) }
                Text(title).font(.caption.weight(.bold)).multilineTextAlignment(.center)
                    .lineLimit(2).minimumScaleFactor(0.7)
            }
            .foregroundStyle(isOn ? Color.onInk : Color.ink)
            .padding(.horizontal, 2).padding(.vertical, 5)
            .frame(maxWidth: .infinity, minHeight: 54, maxHeight: .infinity)
            .background(isOn ? Color.ink : Color.clear, in: .rect(cornerRadius: 10))
            .contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

private struct AllRanks: View {
    @ScaledMetric private var size: CGFloat

    init(size: CGFloat) {
        _size = ScaledMetric(wrappedValue: size, relativeTo: .footnote)
    }

    var body: some View {
        Circle().strokeBorder(lineWidth: size * 0.075)
            .overlay {
                HStack(spacing: size * 0.08) {
                    ForEach(0..<3, id: \.self) { _ in Circle().frame(width: size * 0.13, height: size * 0.13) }
                }
            }
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

struct RankNotice: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language

    var body: some View {
        if let rank = model.rank {
            HStack(spacing: 8) {
                RankMedal(rank, size: 20)
                Text(language("\(title(rank))を表示中", "Showing \(title(rank).lowercased())"))
                    .font(.footnote.weight(.bold)).foregroundStyle(Color.ink)
                Spacer(minLength: 0)
                LinkButton(title: language("すべて表示", "Show all"), font: .footnote.weight(.bold)) { model.rank = nil }
            }
            .padding(.horizontal, 14).frame(minHeight: 48)
            .background(Color.sunk, in: .rect(cornerRadius: 12))
        }
    }

    private func title(_ rank: Rank) -> String { rank.filterTitle(language) }
}

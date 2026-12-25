import SwiftUI
import YoibiCore

struct PlacesPanel: View {
    let model: OnboardingModel

    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var isStill
    @State private var hasArrived = false

    var body: some View {
        PanelScaffold(margins: EdgeInsets(top: 12, leading: 16, bottom: 28, trailing: 16)) {
            VStack(alignment: .leading, spacing: 10) {
                arriving(0, title)
                if let problem = model.locationProblem {
                    LocationProblem(problem: problem)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 14))
                        .background(Color.sunk, in: .rect(cornerRadius: 10))
                        .transition(.offset(y: -10).combined(with: .opacity))
                }
                ForEach(PlaceSlot.allCases) { slot in
                    arriving(slot.rawValue, PlaceCard(model: model, slot: slot))
                }
                arriving(4, note)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } actions: {
            arriving(5, actions)
        }
        .onAppear { hasArrived = true }
    }

    private var title: some View {
        Text(language("よく行く場所を\n教えてください", "Which places matter to you?"))
            .font(.zenBlack(28))
            .lineSpacing(4)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityAddTraits(.isHeader)
    }

    private var note: some View {
        Text(language("場所はこのiPhoneに保存されます", "Your places are saved on this iPhone"))
            .font(.footnote)
            .foregroundStyle(Color.inkSecondary)
    }

    private var actions: some View {
        VStack(spacing: 8) {
            Button(language("一覧を見る", "See events"), action: model.finish)
                .buttonStyle(PrimaryButtonStyle())
            Button(action: model.finish) {
                Text(language("あとで", "Later"))
                    .font(.headline).frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(PressableStyle())
        }
    }

    private var isShown: Bool { isStill || hasArrived }

    private func arriving(_ order: Int, _ content: some View) -> some View {
        content
            .offset(y: isShown ? 0 : 46 + Double(order) * 12)
            .opacity(isShown ? 1 : 0)
            .animation(
                isStill ? nil : .timingCurve(0.2, 0.9, 0.25, 1, duration: 0.62).delay(0.12 + Double(order) * 0.045),
                value: hasArrived
            )
    }
}

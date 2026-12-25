import SwiftUI
import YoibiCore

struct LanguageSwitch: View {
    @Binding var choice: LanguageChoice
    @Environment(\.language) private var language
    @Environment(\.accessibilityReduceMotion) private var isStill
    @Namespace private var thumb

    var body: some View {
        HStack(spacing: 0) {
            option(.japanese, means: .japanese)
            option(.english, means: .english)
        }
        .padding(2)
        .background(Color.sunk, in: .rect(cornerRadius: 12))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(language("言語", "Language"))
    }

    private func option(_ option: LanguageChoice, means shown: Language) -> some View {
        let isOn = language == shown
        return Button {
            withAnimation(isStill ? nil : .spring(duration: 0.34, bounce: 0.25)) {
                choice = option
            }
        } label: {
            Text(option.title(language))
                .font(.footnote.weight(.bold))
                .foregroundStyle(isOn ? Color.ink : Color.inkSecondary)
                .padding(.horizontal, 14)
                .frame(minWidth: 88, minHeight: 44)
                .background {
                    if isOn {
                        RoundedRectangle(cornerRadius: 10).fill(Color.surface)
                            .matchedGeometryEffect(id: "thumb", in: thumb)
                    }
                }
                .contentShape(.rect)
        }
        .buttonStyle(PressableStyle())
        .accessibilityAddTraits(isOn ? .isSelected : [])
    }
}

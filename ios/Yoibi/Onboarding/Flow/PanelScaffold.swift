import SwiftUI

struct PanelScaffold<Content: View, Actions: View>: View {
    let margins: EdgeInsets
    @ViewBuilder let content: Content
    @ViewBuilder let actions: Actions

    @Environment(\.isLargeText) private var isLargeText

    var body: some View {
        VStack(spacing: 0) {
            ScrollView {
                VStack(spacing: 16) {
                    content
                    if isLargeText {
                        actions
                    }
                }
                .padding(.top, margins.top)
                .padding(.bottom, isLargeText ? margins.bottom : 8)
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollIndicators(.hidden)
            if !isLargeText {
                actions.padding(.bottom, margins.bottom).padding(.top, 8)
            }
        }
        .padding(.leading, margins.leading)
        .padding(.trailing, margins.trailing)
    }
}

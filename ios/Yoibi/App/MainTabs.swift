import SwiftUI
import UIKit
import YoibiCore

struct MainTabs: View {
    @Environment(AppModel.self) private var model
    @Environment(\.language) private var language
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        @Bindable var model = model
        TabView(selection: $model.tab) {
            Tab(value: AppModel.Tab.list) {
                EventListScreen()
            } label: {
                label("tab-list", language("一覧", "List"), .list)
            }
            Tab(value: AppModel.Tab.map) {
                MapScreen()
            } label: {
                label("tab-map", language("地図", "Map"), .map)
            }
            Tab(value: AppModel.Tab.calendar) {
                CalendarScreen()
            } label: {
                label("tab-calendar", language("カレンダー", "Calendar"), .calendar)
            }
        }
        .tint(Color.ink)
        .onAppear(perform: openRequestedTab)
    }

    private func label(_ name: String, _ title: String, _ tab: AppModel.Tab) -> some View {
        Label {
            Text(title)
        } icon: {
            Image(uiImage: icon(name, tab)).accessibilityHidden(true)
        }
        .accessibilityValue(model.isFiltering ? language("絞り込み中", "Filtered") : "")
    }

    private func icon(_ name: String, _ tab: AppModel.Tab) -> UIImage {
        TabIcon.image(
            name, isSelected: model.tab == tab, hasDot: model.isFiltering, style: colorScheme == .dark ? .dark : .light
        )
    }

    private func openRequestedTab() {
        switch model.options.screen {
        case .map: model.tab = .map
        case .calendar, .legend: model.tab = .calendar
        default: break
        }
    }
}

enum TabIcon {
    static func image(_ name: String, isSelected: Bool, hasDot: Bool, style: UIUserInterfaceStyle) -> UIImage {
        let traits = UITraitCollection(userInterfaceStyle: style)
        let color = (isSelected ? Palette.ink : Palette.inkSecondary).resolvedColor(with: traits)
        let icon = UIImage(named: isSelected ? "\(name)-selected" : name)?.withTintColor(color)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 3
        let drawn = UIGraphicsImageRenderer(size: CGSize(width: 36, height: 24), format: format).image { context in
            icon?.draw(in: CGRect(x: 6, y: 0, width: 24, height: 24))
            guard hasDot else { return }
            Palette.badge.setFill()
            context.cgContext.fillEllipse(in: CGRect(x: 26, y: 0, width: 10, height: 10))
        }
        return drawn.withRenderingMode(.alwaysOriginal)
    }
}

enum TabBarLook {
    @MainActor
    static func apply() {
        let look = UITabBarAppearance()
        look.configureWithOpaqueBackground()
        look.backgroundColor = Palette.surface
        look.shadowColor = Palette.hairline
        let item = look.stackedLayoutAppearance
        item.normal.titleTextAttributes = text(.regular, Palette.inkSecondary)
        item.selected.titleTextAttributes = text(.bold, Palette.ink)
        UITabBar.appearance().standardAppearance = look
        UITabBar.appearance().scrollEdgeAppearance = look
    }

    private static func text(_ weight: UIFont.Weight, _ color: UIColor) -> [NSAttributedString.Key: Any] {
        [.font: UIFont.systemFont(ofSize: 12, weight: weight), .foregroundColor: color]
    }
}

import ObjectiveC
import XCTest

final class Tour: XCTestCase {
    private var app: XCUIApplication!

    override class func setUp() {
        super.setUp()
        guard let process = NSClassFromString("XCUIApplicationProcess") else { return }
        let two: @convention(block) (AnyObject, Bool, Bool) -> Void = { _, _, _ in }
        let one: @convention(block) (AnyObject, Bool) -> Void = { _, _ in }
        for (name, block) in [
            ("waitForQuiescenceIncludingAnimationsIdle:isPreEvent:", two as Any),
            ("waitForQuiescenceIncludingAnimationsIdle:", one as Any),
        ] {
            guard let method = class_getInstanceMethod(process, NSSelectorFromString(name)) else { continue }
            method_setImplementation(method, imp_implementationWithBlock(block))
            NSLog("METER quiet %@", name)
        }
    }

    private func open(_ language: String) {
        continueAfterFailure = true
        app = XCUIApplication(bundleIdentifier: "com.delitonjunior.Yoibi")
        app.launchArguments = ["-AppleLanguages", "(\(language))", "-AppleLocale", language == "ja" ? "ja_JP" : "en_US"]
        app.launch()
    }

    private func press(_ name: String, wait: Double = 12) {
        let button = app.buttons[name].firstMatch
        guard button.waitForExistence(timeout: wait) else {
            XCTFail("no button \(name)\n\(app.debugDescription)")
            return
        }
        button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
    }

    private func pressLow(_ name: String) {
        let button = app.buttons[name].firstMatch
        for _ in 0..<6 where !(button.exists && button.isHittable) {
            app.swipeUp()
            Thread.sleep(forTimeInterval: 0.8)
        }
        press(name)
    }

    private func rest(_ seconds: Double) {
        Thread.sleep(forTimeInterval: seconds)
    }

    private func find(_ slot: Int, _ text: String) {
        press("place-\(slot)")
        rest(1.2)
        app.typeText(text)
        rest(3.5)
        let hit = app.scrollViews.buttons.firstMatch
        guard hit.waitForExistence(timeout: 10) else {
            NSLog("METER search gave up %d", app.staticTexts["検索できませんでした。接続を確認してください。"].exists ? 1 : 0)
            XCTFail("no result for \(text)\n\(app.debugDescription)")
            press("キャンセル")
            return
        }
        hit.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)).tap()
        rest(3.6)
    }

    func testFull() {
        open("ja")
        rest(11)
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.2)).tap()
        rest(3)
        press("はじめる")
        rest(4)
        press("現在地を使う")
        rest(1)
        let asking = app.buttons["現在地を確認しています"].firstMatch
        let isAnswered = asking.waitForNonExistence(timeout: 16)
        NSLog("METER location %@", isAnswered ? "answered or gave up" : "silent")
        rest(4)
        find(2, "三ノ宮駅")
        press("場所2の名前を変更")
        rest(1.5)
        app.typeText("職場")
        rest(0.6)
        press("保存")
        rest(1.5)
        find(3, "京都駅")
        press("一覧を見る")
        rest(4)
    }

    func testDenied() {
        open("en")
        rest(4)
        press("Get started")
        rest(3.5)
        press("Use current location")
        rest(6)
        press("place-1")
        rest(1)
        app.typeText("zzzzqqqq")
        rest(4)
        press("Cancel")
        rest(2)
        press("Later")
        rest(3)
    }

    func testQuick() {
        open("ja")
        rest(5)
        pressLow("はじめる")
        rest(5)
        press("place-1")
        rest(2.5)
    }

    func testEnglish() {
        open("en")
        rest(5)
        press("Get started")
        rest(5)
    }
}

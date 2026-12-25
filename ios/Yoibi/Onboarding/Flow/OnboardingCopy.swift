struct OnboardingCopy {
    let title: String
    let points: [String]
    let start: String
    let question: String
    let names: [String]
    let hint: String
    let useLocation: String
    let locating: String
    let rename: String
    let saved: String
    let seeEvents: String
    let later: String
    let locationOff: String
    let openSettings: String
    let cancel: String
    let searches: [String]
    let illustration: String

    static func text(_ language: OnboardingLanguage) -> Self {
        language == .japanese ? japanese : english
    }

    private static let japanese = Self(
        title: "近くの祭りと花火が\n見つかる",
        points: [
            "近所の祭りから全国の行事まで",
            "日程が未確認のものは、はっきり分かります",
            "アカウントは要りません",
        ],
        start: "はじめる",
        question: "よく行く場所を\n教えてください",
        names: ["自宅", "場所2（任意）", "場所3（任意）"],
        hint: "駅・市区町村・郵便番号",
        useLocation: "現在地を使う",
        locating: "現在地を確認しています",
        rename: "名前を変更",
        saved: "場所はこのiPhoneに保存されます",
        seeEvents: "一覧を見る",
        later: "あとで",
        locationOff: "位置情報がオフです。駅名や市区町村で探せます",
        openSettings: "iOSの設定を開く",
        cancel: "キャンセル",
        searches: ["自宅を検索", "場所2を検索", "場所3を検索"],
        illustration: "イラスト"
    )

    private static let english = Self(
        title: "Find matsuri and fireworks near you",
        points: [
            "From neighbourhood festivals to national ones",
            "Unconfirmed dates are clearly marked",
            "No account needed",
        ],
        start: "Get started",
        question: "Which places matter to you?",
        names: ["Home", "Place 2 (optional)", "Place 3 (optional)"],
        hint: "Station, city or postcode",
        useLocation: "Use current location",
        locating: "Finding your location",
        rename: "Rename",
        saved: "Your places are saved on this iPhone",
        seeEvents: "See events",
        later: "Later",
        locationOff: "Location is off. You can search by station or city",
        openSettings: "Open iOS Settings",
        cancel: "Cancel",
        searches: ["Search for home", "Search for place 2", "Search for place 3"],
        illustration: "Illustration"
    )
}

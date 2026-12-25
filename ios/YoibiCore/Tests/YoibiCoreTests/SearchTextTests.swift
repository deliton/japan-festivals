import Foundation
import Testing

@testable import YoibiCore

struct SearchTextTests {
    struct Case: Decodable {
        let text: String
        let tokens: [String]
    }

    @Test func agreesWithTheSharedCases() throws {
        let file = Fixture.repository.appendingPathComponent("data/search-cases.json")
        let cases = try JSONDecoder().decode([Case].self, from: Data(contentsOf: file))
        #expect(!cases.isEmpty)
        for item in cases { #expect(SearchText.tokens(item.text) == item.tokens, "\(item.text)") }
    }
}

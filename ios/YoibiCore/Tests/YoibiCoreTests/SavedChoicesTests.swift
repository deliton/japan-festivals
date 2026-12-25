import Foundation
import Testing

@testable import YoibiCore

struct SavedChoicesTests {
    private func read<Value: Decodable>(_ saved: String) throws -> Value {
        try JSONDecoder().decode(Value.self, from: Data(saved.utf8))
    }

    @Test func placesSavedByTheFirstVersionOpen() throws {
        let places: [SavedPlace] = try read(
            """
            [{"slot":1,"name":"西明石駅","latitude":34.667,"longitude":134.961},
            {"slot":2,"label":"Work","name":"三ノ宮駅","latitude":34.695,"longitude":135.195}]
            """
        )
        #expect(
            places == [
                SavedPlace(slot: .home, name: "西明石駅", latitude: 34.667, longitude: 134.961),
                SavedPlace(slot: .second, label: "Work", name: "三ノ宮駅", latitude: 34.695, longitude: 135.195),
            ]
        )
    }

    @Test func chipsSavedByTheFirstVersionOpen() throws {
        let chips: [FilterChip] = try read(
            """
            [{"id":"639A3328-7728-4D18-B0B6-9018EAFAB449","preset":"weekend","filter":{"period":{"weekend":{}},
            "types":["fireworks","matsuri"],"radius":30,"scales":["platinum","neighbourhood","regional"],
            "includesUncertain":true}},
            {"id":"2474DCA0-4838-4261-BAD5-886A1A65DE17","name":"Osaka","filter":{"period":{"any":{}},
            "places":[2,3],"types":["fireworks"],"radius":10,"scales":["platinum"],"includesUncertain":false}}]
            """
        )
        #expect(chips.map(\.preset) == [.weekend, nil])
        #expect(chips.map(\.name) == [nil, "Osaka"])
        #expect(chips.first?.filter == EventFilter(period: .weekend))
        #expect(
            chips.last?.filter
                == EventFilter(
                    types: [.fireworks], places: [.second, .third], radius: 10, scales: [.platinum],
                    includesUncertain: false
                )
        )
    }
}

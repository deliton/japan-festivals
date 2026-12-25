import UIKit

enum PhotoLoader {
    private static let ours: URLSession = {
        let settings = URLSessionConfiguration.default
        settings.urlCache = URLCache(memoryCapacity: 32_000_000, diskCapacity: 300_000_000, directory: folder)
        return URLSession(configuration: settings)
    }()

    private static let owners: URLSession = {
        let settings = URLSessionConfiguration.ephemeral
        settings.urlCache = nil
        settings.requestCachePolicy = .reloadIgnoringLocalCacheData
        return URLSession(configuration: settings)
    }()

    private static let folder = URL.cachesDirectory.appending(path: "photos", directoryHint: .isDirectory)

    static func photo(at address: URL, isOurs: Bool) async throws -> UIImage {
        let (data, answer) = try await (isOurs ? copy(at: address) : owners.data(from: address))
        if let status = (answer as? HTTPURLResponse)?.statusCode, status != 200 {
            throw URLError(.badServerResponse)
        }
        guard let photo = await UIImage(data: data)?.byPreparingForDisplay() else {
            throw URLError(.cannotDecodeContentData)
        }
        return photo
    }

    private static func copy(at address: URL) async throws -> (Data, URLResponse) {
        do {
            return try await ours.data(from: address)
        } catch let problem as URLError where problem.code != .cancelled {
            return try await ours.data(for: URLRequest(url: address, cachePolicy: .returnCacheDataDontLoad))
        }
    }
}

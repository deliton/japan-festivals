import Foundation
import UIKit

struct PhotoDraft: Identifiable, Sendable {
    static let maximumBytes = 20_000_000
    static let limit = 5

    let id = UUID()
    let preview: UIImage
    let upload: Data
    let originalBytes: Int

    var isTooLarge: Bool { originalBytes > Self.maximumBytes }

    static func prepare(_ original: Data) async -> PhotoDraft? {
        guard let image = UIImage(data: original) else { return nil }
        let longest = max(image.size.width, image.size.height)
        let scale = min(1, 3000 / max(longest, 1))
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        guard let resized = await image.byPreparingThumbnail(ofSize: size),
            let clean = resized.jpegData(compressionQuality: 0.85),
            let preview = await resized.byPreparingThumbnail(ofSize: CGSize(width: 288, height: 288))
        else { return nil }
        return PhotoDraft(preview: preview, upload: clean, originalBytes: original.count)
    }
}

struct PhotoSubmission: Sendable {
    let event: Int
    let photos: [Data]
    let year: Int?
    let credit: String?
}

enum PhotoReport: String, CaseIterable, Identifiable, Sendable {
    case wrongEvent
    case showsMe
    case copyright

    var id: String { rawValue }
}

enum PhotoSharingError: Error {
    case notConnected
}

protocol PhotoSharing: Sendable {
    func send(_ submission: PhotoSubmission) async throws
    func report(_ photo: Int, reason: PhotoReport) async throws
}

struct DisconnectedPhotoSharing: PhotoSharing {
    func send(_ submission: PhotoSubmission) async throws {
        throw PhotoSharingError.notConnected
    }

    func report(_ photo: Int, reason: PhotoReport) async throws {
        throw PhotoSharingError.notConnected
    }
}

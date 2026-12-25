import Foundation

public enum PhotoSize: Sendable {
    case small, large
}

public enum PhotoAddress {
    private static let large = "-1280.webp"

    public static func address(of photo: URL, size: PhotoSize, on site: URL?) -> URL? {
        guard photo.scheme == nil else { return photo }
        guard let site else { return nil }
        var path = photo.path
        if size == .small, path.hasSuffix(large) { path = path.dropLast(large.count) + "-640.webp" }
        return site.appendingPathComponent(path)
    }
}

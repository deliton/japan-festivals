import Foundation
import Testing

@testable import YoibiCore

struct PhotoAddressTests {
    private let site = URL(string: "https://photos.example/main/public")

    @Test func copiesOfOursGetTheAddressOfTheSite() throws {
        let photo = try #require(URL(string: "/photos/27/272020001-1280.webp"))
        #expect(
            PhotoAddress.address(of: photo, size: .large, on: site)?.absoluteString
                == "https://photos.example/main/public/photos/27/272020001-1280.webp")
        #expect(
            PhotoAddress.address(of: photo, size: .small, on: site)?.absoluteString
                == "https://photos.example/main/public/photos/27/272020001-640.webp")
        #expect(PhotoAddress.address(of: photo, size: .small, on: nil) == nil)
    }

    @Test func photosOnTheSiteOfTheOwnerStayThere() throws {
        let photo = try #require(URL(string: "https://city.example/a-1280.webp"))
        #expect(PhotoAddress.address(of: photo, size: .small, on: site) == photo)
        #expect(PhotoAddress.address(of: photo, size: .large, on: nil) == photo)
    }

    @Test func aFolderOnTheDiskServesTheSameCopies() throws {
        let photo = try #require(URL(string: "/photos/28/1-1280.webp"))
        let found = PhotoAddress.address(of: photo, size: .small, on: URL(fileURLWithPath: "/copy/public"))
        #expect(found?.path == "/copy/public/photos/28/1-640.webp")
        #expect(found?.isFileURL == true)
    }
}

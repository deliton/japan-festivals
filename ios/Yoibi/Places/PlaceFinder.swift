import CoreLocation
import MapKit
import YoibiCore

@MainActor
final class PlaceFinder: PlaceSearching, PlaceLocating {
    private static let japan = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 34.7, longitude: 135.5),
        span: MKCoordinateSpan(latitudeDelta: 23.4, longitudeDelta: 27)
    )

    nonisolated init() {}

    var isDenied: Bool {
        let status = CLLocationManager().authorizationStatus
        return status == .denied || status == .restricted
    }

    func places(matching query: String, language: Language) async throws -> [PlaceResult] {
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        request.region = Self.japan
        request.regionPriority = .required
        request.resultTypes = [.address, .pointOfInterest]
        request.pointOfInterestFilter = MKPointOfInterestFilter(including: [.publicTransport])
        let search = MKLocalSearch(request: request)
        return try await withCheckedThrowingContinuation { waiting in
            search.start { answer, error in
                if let answer {
                    waiting.resume(returning: answer.mapItems.compactMap { Self.result($0, language) })
                } else if (error as? MKError)?.code == .placemarkNotFound {
                    waiting.resume(returning: [])
                } else {
                    waiting.resume(throwing: PlaceError.unavailable)
                }
            }
        }
    }

    func currentPlace(language: Language) async throws -> PlaceResult {
        let location = try await currentLocation()
        let locale = Locale(identifier: language == .japanese ? "ja_JP" : "en_US")
        let marks = try? await CLGeocoder().reverseGeocodeLocation(location, preferredLocale: locale)
        guard let mark = marks?.first, let name = mark.locality ?? mark.administrativeArea else {
            throw PlaceError.unavailable
        }
        return PlaceResult(
            name: name, area: mark.administrativeArea ?? "",
            latitude: Self.rounded(location.coordinate.latitude), longitude: Self.rounded(location.coordinate.longitude)
        )
    }

    func currentLocation() async throws -> CLLocation {
        let session = CLServiceSession(authorization: .whenInUse)
        defer { session.invalidate() }
        do {
            for try await update in CLLocationUpdate.liveUpdates() {
                if update.authorizationDenied || update.authorizationDeniedGlobally || update.authorizationRestricted {
                    throw PlaceError.denied
                }
                if let location = update.location { return location }
                if update.locationUnavailable { throw PlaceError.unavailable }
            }
        } catch let error as PlaceError {
            throw error
        } catch {
            throw PlaceError.unavailable
        }
        throw PlaceError.unavailable
    }

    private nonisolated static func result(_ item: MKMapItem, _ language: Language) -> PlaceResult? {
        let mark = item.placemark
        guard mark.isoCountryCode == nil || mark.isoCountryCode == "JP" else { return nil }
        guard let name = item.name ?? mark.locality else { return nil }
        let area = [mark.administrativeArea, mark.locality].compactMap { $0 }.joined(separator: language("", ", "))
        return PlaceResult(
            name: name, area: area, latitude: mark.coordinate.latitude, longitude: mark.coordinate.longitude)
    }

    private static func rounded(_ degrees: Double) -> Double {
        (degrees * 1000).rounded() / 1000
    }
}

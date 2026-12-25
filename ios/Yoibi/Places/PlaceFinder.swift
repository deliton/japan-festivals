import CoreLocation
import MapKit
import YoibiCore

@MainActor
final class PlaceFinder: PlaceSearching, PlaceLocating {
    private static let japan = MKCoordinateRegion(
        center: CLLocationCoordinate2D(latitude: 36.5, longitude: 137.5),
        span: MKCoordinateSpan(latitudeDelta: 24, longitudeDelta: 26)
    )

    nonisolated init() {}

    func places(matching query: String, language: Language) async throws -> [PlaceResult] {
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        request.region = Self.japan
        request.regionPriority = .required
        request.resultTypes = [.address, .pointOfInterest]
        request.pointOfInterestFilter = MKPointOfInterestFilter(including: [.publicTransport])
        do {
            let answer = try await MKLocalSearch(request: request).start()
            return answer.mapItems.compactMap { Self.result($0) }
        } catch let error as MKError where error.code == .placemarkNotFound {
            return []
        } catch {
            throw PlaceError.unavailable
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

    private func currentLocation() async throws -> CLLocation {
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

    private static func result(_ item: MKMapItem) -> PlaceResult? {
        let mark = item.placemark
        guard mark.isoCountryCode == nil || mark.isoCountryCode == "JP" else { return nil }
        guard let name = item.name ?? mark.locality else { return nil }
        let area = [mark.administrativeArea, mark.locality].compactMap { $0 }.joined()
        return PlaceResult(
            name: name, area: area, latitude: mark.coordinate.latitude, longitude: mark.coordinate.longitude)
    }

    private static func rounded(_ degrees: Double) -> Double {
        (degrees * 1000).rounded() / 1000
    }
}

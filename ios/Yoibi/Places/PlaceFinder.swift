import CoreLocation
import MapKit
import UIKit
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
        try await Self.search(query, language)
    }

    func currentPlace(language: Language) async throws -> PlaceResult {
        let found = try await currentLocation()
        return try await Self.answer(within: .seconds(12)) { try await Self.place(at: found, language) }
    }

    func currentLocation() async throws -> Coordinate {
        let session = CLServiceSession(authorization: .whenInUse)
        defer { session.invalidate() }
        return try await Self.answer(within: .seconds(20), after: Self.answerToThePrompt, Self.location)
    }

    private static func answer<Answer: Sendable>(
        within limit: Duration, after start: @escaping @Sendable () async throws -> Void = {},
        _ work: @escaping @Sendable () async throws -> Answer
    ) async throws -> Answer {
        do {
            return try await Deadline.within(limit, after: start, work)
        } catch is Deadline.Passed {
            throw PlaceError.unavailable
        }
    }

    private static func answerToThePrompt() async throws {
        var unasked = 0
        while CLLocationManager().authorizationStatus == .notDetermined, unasked < 25 {
            try await Task.sleep(for: .milliseconds(200))
            unasked = UIApplication.shared.applicationState == .active ? unasked + 1 : 0
        }
    }

    private static func search(_ query: String, _ language: Language) async throws -> [PlaceResult] {
        async let towns = answer(within: .seconds(10)) { try await found(query, .address, language) }
        async let stations = answer(within: .seconds(10)) { try await found(query, .pointOfInterest, language) }
        let answers = await [try? towns, try? stations]
        let wantsStation = query.hasSuffix("駅") || query.lowercased().hasSuffix("station")
        let ordered = (wantsStation ? answers.reversed() : answers).compactMap { $0 }.joined()
        guard !ordered.isEmpty || !answers.contains(nil) else { throw PlaceError.unavailable }
        var seen: Set<String> = []
        return ordered.filter { seen.insert("\($0.name) \($0.area)").inserted }
    }

    private static func found(
        _ query: String, _ kind: MKLocalSearch.ResultType, _ language: Language
    ) async throws -> [PlaceResult] {
        let request = MKLocalSearch.Request()
        request.naturalLanguageQuery = query
        request.region = japan
        request.regionPriority = .required
        request.resultTypes = kind
        if kind == .pointOfInterest {
            request.pointOfInterestFilter = MKPointOfInterestFilter(including: [.publicTransport])
        }
        let search = MKLocalSearch(request: request)
        return try await withCheckedThrowingContinuation { waiting in
            search.start { answer, error in
                if let answer {
                    waiting.resume(returning: answer.mapItems.compactMap { result($0, language) })
                } else if (error as? MKError)?.code == .placemarkNotFound {
                    waiting.resume(returning: [])
                } else {
                    waiting.resume(throwing: PlaceError.unavailable)
                }
            }
        }
    }

    private static func place(at found: Coordinate, _ language: Language) async throws -> PlaceResult {
        let location = CLLocation(latitude: found.latitude, longitude: found.longitude)
        let locale = Locale(identifier: language == .japanese ? "ja_JP" : "en_US")
        let marks = try? await CLGeocoder().reverseGeocodeLocation(location, preferredLocale: locale)
        guard let mark = marks?.first, let name = mark.locality ?? mark.administrativeArea else {
            throw PlaceError.unavailable
        }
        return PlaceResult(
            name: name, area: mark.administrativeArea ?? "",
            latitude: rounded(found.latitude), longitude: rounded(found.longitude)
        )
    }

    private nonisolated static func location() async throws -> Coordinate {
        do {
            for try await update in CLLocationUpdate.liveUpdates() {
                if update.authorizationDenied || update.authorizationDeniedGlobally || update.authorizationRestricted {
                    throw PlaceError.denied
                }
                if let found = update.location?.coordinate {
                    return Coordinate(latitude: found.latitude, longitude: found.longitude)
                }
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

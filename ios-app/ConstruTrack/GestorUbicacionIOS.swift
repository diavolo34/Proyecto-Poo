import Foundation
import CoreLocation

final class GestorUbicacionIOS: NSObject, CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private(set) var ultimaUbicacion: CLLocation?
    var alActualizarJson: ((String, Bool) -> Void)?

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = 5.0
    }

    func activarSiAutorizado() {
        let estado = manager.authorizationStatus
        if estado == .authorizedWhenInUse || estado == .authorizedAlways {
            manager.startUpdatingLocation()
        }
    }

    func solicitarPermisoSuave() {
        let estado = manager.authorizationStatus
        if estado == .notDetermined {
            manager.requestWhenInUseAuthorization()
        } else if estado == .authorizedWhenInUse || estado == .authorizedAlways {
            manager.startUpdatingLocation()
        }
    }

    func esSimuladaActual() -> Bool {
        guard let loc = ultimaUbicacion ?? manager.location else { return false }
        return Self.ubicacionSimulada(loc)
    }

    func jsonUbicacionActual() -> String {
        guard let loc = ultimaUbicacion ?? manager.location else { return "" }
        let sim = Self.ubicacionSimulada(loc)
        return String(
            format: "{\"latitud\":%.7f,\"longitud\":%.7f,\"precision\":%.1f,\"simulada\":%@}",
            locale: Locale(identifier: "en_US_POSIX"),
            loc.coordinate.latitude,
            loc.coordinate.longitude,
            max(1.0, loc.horizontalAccuracy),
            sim ? "true" : "false"
        )
    }

    static func ubicacionSimulada(_ loc: CLLocation) -> Bool {
        #if targetEnvironment(simulator)
        return false
        #else
        if let info = loc.sourceInformation {
            return info.isSimulatedBySoftware
        }
        return false
        #endif
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let estado = manager.authorizationStatus
        if estado == .authorizedWhenInUse || estado == .authorizedAlways {
            manager.startUpdatingLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let masReciente = locations.last, masReciente.horizontalAccuracy >= 0 else { return }
        ultimaUbicacion = masReciente
        alActualizarJson?(jsonUbicacionActual(), Self.ubicacionSimulada(masReciente))
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // Ignorado silenciosamente: WKWebView usara navigator.geolocation o el ultimo punto valido
    }
}

import Foundation
import Security
import CryptoKit
import LocalAuthentication

final class BovedaSeguraIOS {
    static let compartida = BovedaSeguraIOS()

    private let servicioKeychain = "com.atestackdev.construtrack.boveda"
    private let cuentaSesion = "sesion_token_v1"
    private let cuentaLlaveAes = "llave_aes_bio_v1"
    private let cuentaPayloadBio = "payload_bio_cifrado_v1"

    private let kBiometriaActiva = "ct_ios_biometria_activa"
    private let kColaOffline = "ct_ios_cola_offline"
    private let kBioId = "ct_ios_bio_login_id"
    private let kBioNombre = "ct_ios_bio_login_nombre"

    private init() {}

    // MARK: - Biometria del dispositivo (Face ID / Touch ID / Codigo)

    func soportaBiometria() -> Bool {
        let ctx = LAContext()
        var err: NSError?
        if ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) {
            return true
        }
        return ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &err)
    }

    func tipoBiometria() -> String {
        let ctx = LAContext()
        var err: NSError?
        _ = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
        switch ctx.biometryType {
        case .faceID:
            return "faceid"
        case .touchID:
            return "touchid"
        default:
            if #available(iOS 17.0, *) {
                if ctx.biometryType == .opticID {
                    return "opticid"
                }
            }
            return soportaBiometria() ? "passcode" : "none"
        }
    }

    func autenticar(
        motivo: String,
        completar: @escaping (_ exito: Bool, _ cancelado: Bool, _ mensajeError: String) -> Void
    ) {
        let ctx = LAContext()
        ctx.localizedFallbackTitle = "Usar código"
        var err: NSError?

        let politica: LAPolicy = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
            ? .deviceOwnerAuthentication
            : .deviceOwnerAuthentication

        guard ctx.canEvaluatePolicy(politica, error: &err) else {
            DispatchQueue.main.async {
                completar(false, false, "Configura primero Face ID, Touch ID o un código de bloqueo en tu iPhone.")
            }
            return
        }

        ctx.evaluatePolicy(politica, localizedReason: motivo) { ok, evalErr in
            DispatchQueue.main.async {
                if ok {
                    completar(true, false, "")
                    return
                }
                var fueCancelado = false
                if let laErr = evalErr as? LAError {
                    switch laErr.code {
                    case .userCancel, .systemCancel, .appCancel, .userFallback:
                        fueCancelado = true
                    default:
                        fueCancelado = false
                    }
                }
                let detalle = evalErr?.localizedDescription ?? "No se pudo verificar tu identidad."
                completar(false, fueCancelado, detalle)
            }
        }
    }

    // MARK: - Sesion y preferencias locales

    var sesionToken: String {
        get {
            guard let data = leerKeychain(cuenta: cuentaSesion),
                  let txt = String(data: data, encoding: .utf8) else {
                return ""
            }
            return txt
        }
        set {
            let limpio = newValue.trimmingCharacters(in: .whitespacesAndNewlines)
            if limpio.isEmpty {
                borrarKeychain(cuenta: cuentaSesion)
            } else if let data = limpio.data(using: .utf8) {
                guardarKeychain(cuenta: cuentaSesion, datos: data)
            }
        }
    }

    var biometriaActiva: Bool {
        get { UserDefaults.standard.bool(forKey: kBiometriaActiva) }
        set { UserDefaults.standard.set(newValue, forKey: kBiometriaActiva) }
    }

    var colaOffline: String {
        get { UserDefaults.standard.string(forKey: kColaOffline) ?? "[]" }
        set { UserDefaults.standard.set(newValue.isEmpty ? "[]" : newValue, forKey: kColaOffline) }
    }

    // MARK: - Credenciales cifradas AES-GCM 256 en Keychain para login biometrico

    var tieneLoginBiometricoGuardado: Bool {
        guard soportaBiometria() else { return false }
        return leerKeychain(cuenta: cuentaPayloadBio) != nil
            && !(identificadorLoginBiometrico.isEmpty)
    }

    var identificadorLoginBiometrico: String {
        UserDefaults.standard.string(forKey: kBioId) ?? ""
    }

    var nombreLoginBiometrico: String {
        UserDefaults.standard.string(forKey: kBioNombre) ?? ""
    }

    func guardarCredencialBiometrica(identificador: String, clave: String, nombre: String) throws {
        let llave = try obtenerOCrearLlaveSimetrica()
        let plano = "\(identificador)\n\(clave)"
        guard let datosPlano = plano.data(using: .utf8) else {
            throw NSError(domain: "ConstruTrackIOS", code: 1, userInfo: [NSLocalizedDescriptionKey: "Datos inválidos"])
        }
        let cajaSellada = try AES.GCM.seal(datosPlano, using: llave)
        guard let combinado = cajaSellada.combined else {
            throw NSError(domain: "ConstruTrackIOS", code: 2, userInfo: [NSLocalizedDescriptionKey: "Error de cifrado AES-GCM"])
        }
        guardarKeychain(cuenta: cuentaPayloadBio, datos: combinado)
        UserDefaults.standard.set(identificador, forKey: kBioId)
        UserDefaults.standard.set(nombre.isEmpty ? identificador : nombre, forKey: kBioNombre)
    }

    func leerCredencialBiometrica() throws -> (identificador: String, clave: String) {
        guard let combinado = leerKeychain(cuenta: cuentaPayloadBio) else {
            throw NSError(domain: "ConstruTrackIOS", code: 3, userInfo: [NSLocalizedDescriptionKey: "No hay credenciales biométricas vinculadas en este iPhone."])
        }
        let llave = try obtenerOCrearLlaveSimetrica()
        let caja = try AES.GCM.SealedBox(combined: combinado)
        let datosPlano = try AES.GCM.open(caja, using: llave)
        guard let texto = String(data: datosPlano, encoding: .utf8),
              let salto = texto.firstIndex(of: "\n") else {
            throw NSError(domain: "ConstruTrackIOS", code: 4, userInfo: [NSLocalizedDescriptionKey: "Credenciales guardadas inválidas."])
        }
        let id = String(texto[..<salto])
        let clave = String(texto[texto.index(after: salto)...])
        return (id, clave)
    }

    func borrarCredencialBiometrica() {
        borrarKeychain(cuenta: cuentaPayloadBio)
        UserDefaults.standard.removeObject(forKey: kBioId)
        UserDefaults.standard.removeObject(forKey: kBioNombre)
    }

    private func obtenerOCrearLlaveSimetrica() throws -> SymmetricKey {
        if let existente = leerKeychain(cuenta: cuentaLlaveAes), existente.count == 32 {
            return SymmetricKey(data: existente)
        }
        let nueva = SymmetricKey(size: .bits256)
        let raw = nueva.withUnsafeBytes { Data($0) }
        guardarKeychain(cuenta: cuentaLlaveAes, datos: raw)
        return nueva
    }

    // MARK: - Operaciones Keychain de bajo nivel

    private func guardarKeychain(cuenta: String, datos: Data) {
        borrarKeychain(cuenta: cuenta)
        let consulta: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: servicioKeychain,
            kSecAttrAccount as String: cuenta,
            kSecValueData as String: datos,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        SecItemAdd(consulta as CFDictionary, nil)
    }

    private func leerKeychain(cuenta: String) -> Data? {
        let consulta: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: servicioKeychain,
            kSecAttrAccount as String: cuenta,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        let estado = SecItemCopyMatching(consulta as CFDictionary, &item)
        guard estado == errSecSuccess else { return nil }
        return item as? Data
    }

    private func borrarKeychain(cuenta: String) {
        let consulta: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: servicioKeychain,
            kSecAttrAccount as String: cuenta
        ]
        SecItemDelete(consulta as CFDictionary)
    }
}

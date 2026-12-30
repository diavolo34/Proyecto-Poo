import UIKit
import WebKit
import Network
import UserNotifications

final class MainViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    static let versionNativa = "3.1.0"
    static let hostWeb = "diavolo34.github.io"
    static let hostNetlify = "construtrackfm.netlify.app"
    static let hostApi = "construtrack-api.onrender.com"
    static let appUrlBase = "https://diavolo34.github.io/Proyecto-Poo/app.html"
    static let appUrlRespaldo = "https://construtrack-api.onrender.com/app.html"

    private let colorMarino = UIColor(red: 15.0 / 255.0, green: 23.0 / 255.0, blue: 42.0 / 255.0, alpha: 1.0)
    private let colorAzul = UIColor(red: 30.0 / 255.0, green: 78.0 / 255.0, blue: 121.0 / 255.0, alpha: 1.0)
    private let colorNaranja = UIColor(red: 224.0 / 255.0, green: 122.0 / 255.0, blue: 31.0 / 255.0, alpha: 1.0)
    private let colorTextoSuave = UIColor(red: 148.0 / 255.0, green: 163.0 / 255.0, blue: 184.0 / 255.0, alpha: 1.0)

    private var webView: WKWebView!
    private var progressView: UIProgressView!
    private var splashView: UIView!
    private var bloqueoView: UIView!
    private var offlineView: UIView!
    private var observadorProgreso: NSKeyValueObservation?

    private let boveda = BovedaSeguraIOS.compartida
    private let gestorUbicacion = GestorUbicacionIOS()
    private let monitorRed = NWPathMonitor()
    private let colaMonitorRed = DispatchQueue(label: "com.atestackdev.construtrack.network")

    private var tieneConexionRed = true
    private var cargoDocumentoPrincipal = false
    private var desbloqueadoEnSesion = false
    private var ultimoSegundoPlano: Date?
    private var urlPendienteProfunda: URL?

    override var preferredStatusBarStyle: UIStatusBarStyle {
        .lightContent
    }

    deinit {
        observadorProgreso?.invalidate()
        monitorRed.cancel()
        NotificationCenter.default.removeObserver(self)
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = colorMarino

        configurarWebView()
        configurarBarraProgreso()
        configurarVistaOffline()
        configurarSplashNativo()
        configurarVistaBloqueoBiometrico()
        configurarObservadoresCicloVida()
        iniciarMonitorRed()

        gestorUbicacion.alActualizarJson = { [weak self] json, simulada in
            self?.sincronizarUbicacionJs(json: json, simulada: simulada)
        }
        gestorUbicacion.activarSiAutorizado()

        let destino = urlPendienteProfunda ?? URL(string: Self.appUrlBase)!
        urlPendienteProfunda = nil
        cargarUrlPrincipal(destino)

        DispatchQueue.main.asyncAfter(deadline: .now() + 6.0) { [weak self] in
            self?.ocultarSplashSuave()
        }

        verificarBloqueoBiometricoAlEntrar()
    }

    // MARK: - Configuracion de WKWebView y Puente JS Nativo

    private func configurarWebView() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        config.applicationNameForUserAgent = "ConstruTrackIOS/\(Self.versionNativa)"

        let contentController = WKUserContentController()
        let scriptPuente = WKUserScript(
            source: generarScriptPuenteInicial(),
            injectionTime: .atDocumentStart,
            forMainFrameOnly: false
        )
        contentController.addUserScript(scriptPuente)
        contentController.add(ProxiScriptHandler(delegado: self), name: "ConstruTrackIOS")
        config.userContentController = contentController

        let wv = WKWebView(frame: .zero, configuration: config)
        wv.translatesAutoresizingMaskIntoConstraints = false
        wv.navigationDelegate = self
        wv.uiDelegate = self
        wv.isOpaque = false
        wv.backgroundColor = colorMarino
        wv.scrollView.backgroundColor = colorMarino
        wv.scrollView.contentInsetAdjustmentBehavior = .never
        wv.allowsBackForwardNavigationGestures = true
        if #available(iOS 16.4, *) {
            #if DEBUG
            wv.isInspectable = true
            #endif
        }

        view.addSubview(wv)
        NSLayoutConstraint.activate([
            wv.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            wv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            wv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            wv.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        ])
        self.webView = wv

        observadorProgreso = wv.observe(\.estimatedProgress, options: [.new]) { [weak self] webView, _ in
            guard let self = self else { return }
            let p = Float(webView.estimatedProgress)
            self.progressView.alpha = p >= 0.99 ? 0.0 : 1.0
            self.progressView.setProgress(p, animated: true)
        }
    }

    private func generarScriptPuenteInicial() -> String {
        let estadoJson = serializarEstadoPuenteJson()
        return """
        (function() {
          window.__ctEstadoIOS = \(estadoJson);
          function postIOS(accion, datos) {
            try {
              if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.ConstruTrackIOS) {
                window.webkit.messageHandlers.ConstruTrackIOS.postMessage(Object.assign({ accion: accion }, datos || {}));
              }
            } catch (e) {}
          }
          var puente = {
            esAppNativa: function() { return true; },
            plataforma: function() { return 'ios'; },
            versionApp: function() { return window.__ctEstadoIOS.version || '\(Self.versionNativa)'; },
            obtenerSesionNativa: function() { return String(window.__ctEstadoIOS.sesionToken || ''); },
            guardarSesionNativa: function(token) {
              var limpio = token == null ? '' : String(token).trim();
              window.__ctEstadoIOS.sesionToken = limpio;
              postIOS('guardarSesion', { token: limpio });
            },
            leerColaOffline: function() { return String(window.__ctEstadoIOS.colaOffline || '[]'); },
            guardarColaOffline: function(json) {
              var val = json == null ? '[]' : String(json);
              window.__ctEstadoIOS.colaOffline = val;
              postIOS('guardarColaOffline', { json: val });
            },
            tieneBiometria: function() { return Boolean(window.__ctEstadoIOS.tieneBiometria); },
            tipoBiometria: function() { return String(window.__ctEstadoIOS.tipoBiometria || 'faceid'); },
            biometriaActiva: function() { return Boolean(window.__ctEstadoIOS.biometriaActiva); },
            activarBiometria: function(activar) {
              if (activar && !window.__ctEstadoIOS.tieneBiometria) return false;
              var val = Boolean(activar);
              window.__ctEstadoIOS.biometriaActiva = val;
              postIOS('activarBiometria', { activar: val });
              return true;
            },
            tieneLoginHuellaGuardado: function() { return Boolean(window.__ctEstadoIOS.tieneLoginBio); },
            nombreLoginHuella: function() { return String(window.__ctEstadoIOS.bioNombre || ''); },
            identificadorLoginHuella: function() { return String(window.__ctEstadoIOS.bioId || ''); },
            guardarLoginHuella: function(identificador, clave, nombreMostrar) {
              postIOS('guardarLoginHuella', {
                identificador: String(identificador || ''),
                clave: String(clave || ''),
                nombre: String(nombreMostrar || '')
              });
            },
            solicitarLoginHuella: function() {
              postIOS('solicitarLoginHuella', {});
            },
            borrarLoginHuella: function() {
              window.__ctEstadoIOS.tieneLoginBio = false;
              window.__ctEstadoIOS.bioNombre = '';
              window.__ctEstadoIOS.bioId = '';
              postIOS('borrarLoginHuella', {});
            },
            esUbicacionSimulada: function() { return Boolean(window.__ctEstadoIOS.ubicacionSimulada); },
            obtenerUbicacionNativa: function() { return String(window.__ctEstadoIOS.ubicacionJson || ''); },
            mostrarNotificacion: function(titulo, texto) {
              postIOS('mostrarNotificacion', { titulo: String(titulo || 'ConstruTrack'), texto: String(texto || '') });
            },
            guardarArchivo: function(nombre, mime, base64Limpio) {
              postIOS('guardarArchivo', {
                nombre: String(nombre || 'reporte_construtrack.xlsx'),
                mime: String(mime || 'application/octet-stream'),
                base64: String(base64Limpio || '')
              });
              return true;
            },
            vibrar: function() {
              postIOS('vibrar', {});
            }
          };
          window.ConstruTrackIOS = puente;
          window.ConstruTrackNativo = puente;
        })();
        """
    }

    private func serializarEstadoPuenteJson() -> String {
        let dict: [String: Any] = [
            "version": Self.versionNativa,
            "sesionToken": boveda.sesionToken,
            "colaOffline": boveda.colaOffline,
            "tieneBiometria": boveda.soportaBiometria(),
            "tipoBiometria": boveda.tipoBiometria(),
            "biometriaActiva": boveda.biometriaActiva,
            "tieneLoginBio": boveda.tieneLoginBiometricoGuardado,
            "bioNombre": boveda.nombreLoginBiometrico,
            "bioId": boveda.identificadorLoginBiometrico,
            "ubicacionSimulada": gestorUbicacion.esSimuladaActual(),
            "ubicacionJson": gestorUbicacion.jsonUbicacionActual()
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
              let txt = String(data: data, encoding: .utf8) else {
            return "{}"
        }
        return txt
    }

    private func sincronizarEstadoPuenteEnVivo() {
        let json = serializarEstadoPuenteJson()
        evaluarJs("if(window.__ctEstadoIOS){Object.assign(window.__ctEstadoIOS,\(json));}")
    }

    private func sincronizarUbicacionJs(json: String, simulada: Bool) {
        let jsonEsc = Self.literalJs(json)
        let simTxt = simulada ? "true" : "false"
        evaluarJs("if(window.__ctEstadoIOS){window.__ctEstadoIOS.ubicacionJson=\(jsonEsc);window.__ctEstadoIOS.ubicacionSimulada=\(simTxt);}")
    }

    private func evaluarJs(_ script: String) {
        DispatchQueue.main.async { [weak self] in
            self?.webView?.evaluateJavaScript(script, completionHandler: nil)
        }
    }

    private static func literalJs(_ texto: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [texto], options: []),
              let arr = String(data: data, encoding: .utf8),
              arr.count >= 2 else {
            return "\"\""
        }
        return String(arr.dropFirst().dropLast())
    }

    // MARK: - Recepcion de mensajes desde JavaScript

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "ConstruTrackIOS",
              let cuerpo = message.body as? [String: Any],
              let accion = cuerpo["accion"] as? String else { return }

        switch accion {
        case "guardarSesion":
            let token = (cuerpo["token"] as? String) ?? ""
            boveda.sesionToken = token
            desbloqueadoEnSesion = !token.isEmpty

        case "guardarColaOffline":
            let json = (cuerpo["json"] as? String) ?? "[]"
            boveda.colaOffline = json

        case "activarBiometria":
            let activar = (cuerpo["activar"] as? Bool) ?? false
            if activar && !boveda.soportaBiometria() {
                boveda.biometriaActiva = false
            } else {
                boveda.biometriaActiva = activar
            }
            sincronizarEstadoPuenteEnVivo()

        case "guardarLoginHuella":
            let id = ((cuerpo["identificador"] as? String) ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let clave = (cuerpo["clave"] as? String) ?? ""
            let nombre = ((cuerpo["nombre"] as? String) ?? id).trimmingCharacters(in: .whitespacesAndNewlines)
            iniciarGuardadoBiometrico(identificador: id, clave: clave, nombre: nombre)

        case "solicitarLoginHuella":
            iniciarLoginBiometrico()

        case "borrarLoginHuella":
            boveda.borrarCredencialBiometrica()
            sincronizarEstadoPuenteEnVivo()

        case "mostrarNotificacion":
            let titulo = (cuerpo["titulo"] as? String) ?? "ConstruTrack"
            let texto = (cuerpo["texto"] as? String) ?? ""
            publicarNotificacionLocal(titulo: titulo, texto: texto)

        case "guardarArchivo":
            let nombre = (cuerpo["nombre"] as? String) ?? "reporte_construtrack.xlsx"
            let base64 = (cuerpo["base64"] as? String) ?? ""
            exportarArchivoNativo(nombre: nombre, base64Crudo: base64)

        case "vibrar":
            let gen = UIImpactFeedbackGenerator(style: .light)
            gen.impactOccurred()

        default:
            break
        }
    }

    // MARK: - Flujos Face ID / Touch ID para inicio de sesion

    private func iniciarGuardadoBiometrico(identificador: String, clave: String, nombre: String) {
        guard !identificador.isEmpty, !clave.isEmpty else {
            notificarEventoBiometricoJs(tipo: "error", detalle: "Faltan las credenciales para vincular Face ID / Touch ID.")
            return
        }
        boveda.autenticar(motivo: "Confirma tu identidad para activar el acceso rápido en ConstruTrack") { [weak self] ok, cancelado, detalle in
            guard let self = self else { return }
            if !ok {
                self.notificarEventoBiometricoJs(tipo: cancelado ? "cancelado" : "error", detalle: detalle)
                return
            }
            do {
                try self.boveda.guardarCredencialBiometrica(identificador: identificador, clave: clave, nombre: nombre)
                self.sincronizarEstadoPuenteEnVivo()
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                self.notificarEventoBiometricoJs(tipo: "guardado", detalle: "")
            } catch {
                self.notificarEventoBiometricoJs(tipo: "error", detalle: "No se pudo cifrar la credencial en el Llavero de iOS.")
            }
        }
    }

    private func iniciarLoginBiometrico() {
        guard boveda.tieneLoginBiometricoGuardado else {
            notificarEventoBiometricoJs(tipo: "error", detalle: "No hay una cuenta vinculada con Face ID / Touch ID en este iPhone.")
            return
        }
        let nombre = boveda.nombreLoginBiometrico
        let motivo = nombre.isEmpty ? "Inicia sesión en ConstruTrack" : "Iniciar sesión como \(nombre)"
        boveda.autenticar(motivo: motivo) { [weak self] ok, cancelado, detalle in
            guard let self = self else { return }
            if !ok {
                self.notificarEventoBiometricoJs(tipo: cancelado ? "cancelado" : "error", detalle: detalle)
                return
            }
            do {
                let cred = try self.boveda.leerCredencialBiometrica()
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                let idJs = Self.literalJs(cred.identificador)
                let clJs = Self.literalJs(cred.clave)
                self.evaluarJs("if(typeof window.__recibirLoginHuellaNativo==='function'){window.__recibirLoginHuellaNativo(\(idJs),\(clJs));}")
            } catch {
                self.notificarEventoBiometricoJs(tipo: "error", detalle: "No se pudo leer el Llavero seguro. Inicia sesión con tu clave.")
            }
        }
    }

    private func notificarEventoBiometricoJs(tipo: String, detalle: String) {
        let t = Self.literalJs(tipo)
        let d = Self.literalJs(detalle)
        evaluarJs("if(typeof window.__eventoHuellaNativa==='function'){window.__eventoHuellaNativa(\(t),\(d));}")
    }

    // MARK: - Exportacion nativa de Excel (.xlsx), CSV, TXT y PDF en iPhone / iPad

    private func exportarArchivoNativo(nombre: String, base64Crudo: String) {
        let caracteresInvalidos = CharacterSet(charactersIn: "\\/:*?\"<>|")
        let limpioNombre = nombre
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .components(separatedBy: caracteresInvalidos)
            .joined(separator: "_")
        let nombreFinal = limpioNombre.isEmpty ? "reporte_construtrack.xlsx" : limpioNombre

        let payload: String
        if let rangoComa = base64Crudo.range(of: ",") {
            payload = String(base64Crudo[rangoComa.upperBound...])
        } else {
            payload = base64Crudo
        }

        guard let datos = Data(base64Encoded: payload, options: [.ignoreUnknownCharacters]), !datos.isEmpty else {
            mostrarAlertaSimple(titulo: "ConstruTrack", mensaje: "No se pudo preparar el archivo para exportar.")
            return
        }

        let carpetaTmp = FileManager.default.temporaryDirectory.appendingPathComponent("exportaciones", isDirectory: true)
        try? FileManager.default.createDirectory(at: carpetaTmp, withIntermediateDirectories: true)
        let destino = carpetaTmp.appendingPathComponent(nombreFinal)

        do {
            if FileManager.default.fileExists(atPath: destino.path) {
                try FileManager.default.removeItem(at: destino)
            }
            try datos.write(to: destino, options: .atomic)
            UINotificationFeedbackGenerator().notificationOccurred(.success)

            let actividad = UIActivityViewController(activityItems: [destino], applicationActivities: nil)
            if let pop = actividad.popoverPresentationController {
                pop.sourceView = self.view
                pop.sourceRect = CGRect(x: self.view.bounds.midX, y: self.view.bounds.midY, width: 1, height: 1)
                pop.permittedArrowDirections = []
            }
            present(actividad, animated: true)
        } catch {
            mostrarAlertaSimple(titulo: "ConstruTrack", mensaje: "No se pudo guardar el archivo temporal: \(error.localizedDescription)")
        }
    }

    // MARK: - Notificaciones locales

    private func publicarNotificacionLocal(titulo: String, texto: String) {
        let centro = UNUserNotificationCenter.current()
        centro.requestAuthorization(options: [.alert, .sound, .badge]) { concedido, _ in
            guard concedido else { return }
            let contenido = UNMutableNotificationContent()
            contenido.title = titulo
            contenido.body = texto
            contenido.sound = .default
            let req = UNNotificationRequest(
                identifier: "ct_ios_\(UUID().uuidString)",
                content: contenido,
                trigger: nil
            )
            centro.add(req, withCompletionHandler: nil)
        }
    }

    // MARK: - Navegacion, enlaces profundos y permisos de camara/microfono

    func abrirEnlaceProfundo(_ url: URL) {
        guard isViewLoaded, webView != nil else {
            urlPendienteProfunda = url
            return
        }
        if url.scheme?.lowercased() == "construtrack" {
            let frag = url.fragment.map { "#\($0)" } ?? ""
            let query = url.query.map { "?\($0)" } ?? ""
            if let destino = URL(string: "\(Self.appUrlBase)\(query)\(frag)") {
                cargarUrlPrincipal(destino)
            }
            return
        }
        if let host = url.host?.lowercased(), host == Self.hostWeb {
            cargarUrlPrincipal(url)
        }
    }

    private func cargarUrlPrincipal(_ url: URL) {
        offlineView?.isHidden = true
        var req = URLRequest(url: url)
        req.timeoutInterval = 25.0
        webView.load(req)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.allow)
            return
        }
        let esquema = (url.scheme ?? "").lowercased()
        if esquema == "mailto" || esquema == "tel" || esquema == "whatsapp" {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
            decisionHandler(.cancel)
            return
        }
        if esquema == "about" || esquema == "blob" || esquema == "data" {
            decisionHandler(.allow)
            return
        }
        if let host = url.host?.lowercased() {
            let permitido = host == Self.hostWeb
                || host == Self.hostNetlify
                || host.hasSuffix(".netlify.app")
                || host.hasSuffix(".pages.dev")
                || host == Self.hostApi
                || host == "localhost"
                || host == "127.0.0.1"
            if !permitido && navigationAction.targetFrame?.isMainFrame == true {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
                decisionHandler(.cancel)
                return
            }
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        cargoDocumentoPrincipal = true
        offlineView.isHidden = true
        sincronizarEstadoPuenteEnVivo()
        gestorUbicacion.solicitarPermisoSuave()
        ocultarSplashSuave()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        manejarFalloCarga(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        manejarFalloCarga(error)
    }

    private func manejarFalloCarga(_ error: Error) {
        let nsErr = error as NSError
        if nsErr.domain == NSURLErrorDomain && nsErr.code == NSURLErrorCancelled {
            return
        }
        ocultarSplashSuave()
        if !cargoDocumentoPrincipal {
            offlineView.isHidden = false
        }
    }

    func webView(
        _ webView: WKWebView,
        decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
        initiatedBy frame: WKFrameInfo,
        type: WKMediaCaptureType,
        decisionHandler: @escaping (WKPermissionDecision) -> Void
    ) {
        let host = origin.host.lowercased()
        if host == Self.hostWeb || host == Self.hostNetlify || host.hasSuffix(".netlify.app") || host.hasSuffix(".pages.dev") || host == Self.hostApi || host == "localhost" {
            decisionHandler(.grant)
        } else {
            decisionHandler(.prompt)
        }
    }

    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
            if let host = url.host?.lowercased(), host == Self.hostWeb {
                webView.load(navigationAction.request)
            } else {
                UIApplication.shared.open(url, options: [:], completionHandler: nil)
            }
        }
        return nil
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptAlertPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping () -> Void
    ) {
        let alerta = UIAlertController(title: "ConstruTrack", message: message, preferredStyle: .alert)
        alerta.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in completionHandler() })
        present(alerta, animated: true)
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptConfirmPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping (Bool) -> Void
    ) {
        let alerta = UIAlertController(title: "ConstruTrack", message: message, preferredStyle: .alert)
        alerta.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
        alerta.addAction(UIAlertAction(title: "Confirmar", style: .default) { _ in completionHandler(true) })
        present(alerta, animated: true)
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptTextInputPanelWithPrompt prompt: String,
        defaultText: String?,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping (String?) -> Void
    ) {
        let alerta = UIAlertController(title: "ConstruTrack", message: prompt, preferredStyle: .alert)
        alerta.addTextField { tf in tf.text = defaultText }
        alerta.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(nil) })
        alerta.addAction(UIAlertAction(title: "Aceptar", style: .default) { _ in
            completionHandler(alerta.textFields?.first?.text)
        })
        present(alerta, animated: true)
    }

    // MARK: - Vistas nativas (Progreso, Splash, Bloqueo Face ID, Sin Conexion)

    private func configurarBarraProgreso() {
        let pv = UIProgressView(progressViewStyle: .bar)
        pv.translatesAutoresizingMaskIntoConstraints = false
        pv.progressTintColor = colorNaranja
        pv.trackTintColor = .clear
        view.addSubview(pv)
        NSLayoutConstraint.activate([
            pv.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            pv.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            pv.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            pv.heightAnchor.constraint(equalToConstant: 3.0)
        ])
        self.progressView = pv
    }

    private func configurarSplashNativo() {
        let contenedor = crearPanelCentrado(
            titulo: "ConstruTrack",
            subtitulo: "Asistencia GPS y control de proyectos · AteStackDev",
            textoBoton: nil,
            accionBoton: nil,
            conIndicadorCarga: true
        )
        view.addSubview(contenedor)
        anclarPantallaCompleta(contenedor)
        self.splashView = contenedor
    }

    private func ocultarSplashSuave() {
        guard let sp = splashView, !sp.isHidden else { return }
        UIView.animate(withDuration: 0.25, animations: {
            sp.alpha = 0.0
        }, completion: { _ in
            sp.isHidden = true
        })
    }

    private func configurarVistaBloqueoBiometrico() {
        let contenedor = crearPanelCentrado(
            titulo: "Sesión protegida",
            subtitulo: "Verifica tu identidad con Face ID, Touch ID o el código de tu iPhone para continuar en ConstruTrack.",
            textoBoton: "Desbloquear ahora",
            accionBoton: #selector(pulsarDesbloquearSesion),
            conIndicadorCarga: false
        )
        contenedor.isHidden = true
        view.addSubview(contenedor)
        anclarPantallaCompleta(contenedor)
        self.bloqueoView = contenedor
    }

    private func configurarVistaOffline() {
        let contenedor = crearPanelCentrado(
            titulo: "Sin conexión a internet",
            subtitulo: "Comprueba tus datos móviles o Wi-Fi en obra. ConstruTrack se reconectará automáticamente en cuanto vuelva la señal.",
            textoBoton: "Reintentar conexión",
            accionBoton: #selector(pulsarReintentarConexion),
            conIndicadorCarga: false
        )
        contenedor.isHidden = true
        view.addSubview(contenedor)
        anclarPantallaCompleta(contenedor)
        self.offlineView = contenedor
    }

    private func crearPanelCentrado(
        titulo: String,
        subtitulo: String,
        textoBoton: String?,
        accionBoton: Selector?,
        conIndicadorCarga: Bool
    ) -> UIView {
        let base = UIView()
        base.translatesAutoresizingMaskIntoConstraints = false
        base.backgroundColor = colorMarino

        let pila = UIStackView()
        pila.translatesAutoresizingMaskIntoConstraints = false
        pila.axis = .vertical
        pila.alignment = .center
        pila.spacing = 12.0

        let emblema = VistaEmblemaConstruTrack()
        emblema.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            emblema.widthAnchor.constraint(equalToConstant: 82.0),
            emblema.heightAnchor.constraint(equalToConstant: 82.0)
        ])
        pila.addArrangedSubview(emblema)
        pila.setCustomSpacing(18.0, after: emblema)

        let lblTitulo = UILabel()
        lblTitulo.text = titulo
        lblTitulo.textColor = .white
        lblTitulo.font = .systemFont(ofSize: 25.0, weight: .bold)
        lblTitulo.textAlignment = .center
        lblTitulo.numberOfLines = 0
        pila.addArrangedSubview(lblTitulo)

        let lblSub = UILabel()
        lblSub.text = subtitulo
        lblSub.textColor = colorTextoSuave
        lblSub.font = .systemFont(ofSize: 14.5, weight: .regular)
        lblSub.textAlignment = .center
        lblSub.numberOfLines = 0
        pila.addArrangedSubview(lblSub)
        pila.setCustomSpacing(22.0, after: lblSub)

        if conIndicadorCarga {
            let spinner = UIActivityIndicatorView(style: .medium)
            spinner.color = colorNaranja
            spinner.startAnimating()
            pila.addArrangedSubview(spinner)
        }

        if let txt = textoBoton, let sel = accionBoton {
            let btn = UIButton(type: .system)
            btn.setTitle(txt, for: .normal)
            btn.setTitleColor(.white, for: .normal)
            btn.titleLabel?.font = .systemFont(ofSize: 15.5, weight: .bold)
            btn.backgroundColor = colorNaranja
            btn.layer.cornerRadius = 12.0
            btn.contentEdgeInsets = UIEdgeInsets(top: 12.0, left: 24.0, bottom: 12.0, right: 24.0)
            btn.addTarget(self, action: sel, for: .touchUpInside)
            pila.addArrangedSubview(btn)
        }

        base.addSubview(pila)
        NSLayoutConstraint.activate([
            pila.centerXAnchor.constraint(equalTo: base.centerXAnchor),
            pila.centerYAnchor.constraint(equalTo: base.centerYAnchor),
            pila.leadingAnchor.constraint(greaterThanOrEqualTo: base.leadingAnchor, constant: 28.0),
            pila.trailingAnchor.constraint(lessThanOrEqualTo: base.trailingAnchor, constant: -28.0)
        ])
        return base
    }

    private func anclarPantallaCompleta(_ subvista: UIView) {
        NSLayoutConstraint.activate([
            subvista.topAnchor.constraint(equalTo: view.topAnchor),
            subvista.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            subvista.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            subvista.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])
    }

    // MARK: - Ciclo de vida, bloqueo por inactividad y reconexion automatica

    private func configurarObservadoresCicloVida() {
        let nc = NotificationCenter.default
        nc.addObserver(self, selector: #selector(appPasoASegundoPlano), name: UIApplication.didEnterBackgroundNotification, object: nil)
        nc.addObserver(self, selector: #selector(appVolvioAPrimerPlano), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    @objc private func appPasoASegundoPlano() {
        ultimoSegundoPlano = Date()
    }

    @objc private func appVolvioAPrimerPlano() {
        if let ultimo = ultimoSegundoPlano, Date().timeIntervalSince(ultimo) > 180.0 {
            desbloqueadoEnSesion = false
            verificarBloqueoBiometricoAlEntrar()
        }
    }

    private func verificarBloqueoBiometricoAlEntrar() {
        if boveda.biometriaActiva && !boveda.sesionToken.isEmpty && !desbloqueadoEnSesion && boveda.soportaBiometria() {
            bloqueoView.isHidden = false
            pulsarDesbloquearSesion()
        } else {
            bloqueoView.isHidden = true
        }
    }

    @objc private func pulsarDesbloquearSesion() {
        boveda.autenticar(motivo: "Desbloquea tu sesión activa en ConstruTrack") { [weak self] ok, _, _ in
            guard let self = self else { return }
            if ok {
                self.desbloqueadoEnSesion = true
                self.bloqueoView.isHidden = true
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            }
        }
    }

    @objc private func pulsarReintentarConexion() {
        let actual = webView.url ?? URL(string: Self.appUrlBase)!
        cargarUrlPrincipal(actual)
    }

    private func iniciarMonitorRed() {
        monitorRed.pathUpdateHandler = { [weak self] ruta in
            let conectado = (ruta.status == .satisfied)
            DispatchQueue.main.async {
                guard let self = self else { return }
                let recupero = !self.tieneConexionRed && conectado
                self.tieneConexionRed = conectado
                if recupero {
                    if !self.cargoDocumentoPrincipal || !self.offlineView.isHidden {
                        self.pulsarReintentarConexion()
                    } else {
                        self.evaluarJs("if(typeof Api!=='undefined'&&typeof Api.sincronizarColaOffline==='function'){Api.sincronizarColaOffline();}")
                    }
                }
            }
        }
        monitorRed.start(queue: colaMonitorRed)
    }

    private func mostrarAlertaSimple(titulo: String, mensaje: String) {
        let alerta = UIAlertController(title: titulo, message: mensaje, preferredStyle: .alert)
        alerta.addAction(UIAlertAction(title: "Aceptar", style: .default))
        present(alerta, animated: true)
    }
}

private final class ProxiScriptHandler: NSObject, WKScriptMessageHandler {
    private weak var delegado: WKScriptMessageHandler?

    init(delegado: WKScriptMessageHandler) {
        self.delegado = delegado
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        delegado?.userContentController(userContentController, didReceive: message)
    }
}

# ConstruTrack iOS v3.0.8 — Guía para tu Mac y Apple App Store

Este directorio (`ios-app/`) contiene la aplicación nativa oficial de **ConstruTrack** para **iPhone y iPad (iOS 15.0 en adelante)** escrita 100 % en **Swift 5** sin dependencias externas (`npm`, `CocoaPods` ni paquetes de terceros que puedan fallar), lista para abrir directamente en **Xcode**.

---

## 1. Qué incluye la aplicación nativa iOS (`ios-app/`)

- **Face ID / Touch ID + Llavero Seguro (`Keychain` + `CryptoKit AES-GCM 256`):** inicio de sesión en un toque y bloqueo automático tras 3 minutos en segundo plano (`BovedaSeguraIOS.swift`).
- **Cámara en vivo + GPS de alta precisión + Anti-Fake-GPS:** integración nativa con `AVFoundation` (`allowsInlineMediaPlayback`) y `CoreLocation` (`sourceInformation.isSimulatedBySoftware`) para evidencias fotográficas verificadas en obra (`GestorUbicacionIOS.swift`).
- **Exportación nativa de Planillas Excel (`.xlsx`), CSV, TXT y PDF:** abre la hoja oficial de compartir de iOS (`UIActivityViewController`) para guardar en *Archivos*, enviar por *WhatsApp / Correo / AirDrop* o abrir directo en *Microsoft Excel / Numbers*.
- **Modo sin señal en obra (`NWPathMonitor`):** respaldo de cola de asistencia sin conexión, pantalla de recuperación nativa y reconexión automática en cuanto regresa la señal móvil.
- **Actualización automática en línea (OTA):** igual que en Android, los cambios visuales y funcionales publicados en Netlify aparecen automáticamente sin obligar al usuario a reinstalar la app.
- **Cumplimiento de revisión de Apple (Reglas 2.3.10, 3.1.1 y 4.2):** oculta automáticamente enlaces de descarga de Android dentro de iOS y mantiene la gestión comercial fuera de compras integradas de iOS.

---

## 2. Cómo probarla GRATIS ($0) en tu Mac y en un iPhone real por cable

No necesitas pagar todavía los **$99 USD/año** de *Apple Developer* para instalarla y probarla en tu propio iPhone:

1. Enciende tu Mac e instala **Xcode** desde la *Mac App Store* (y abre Xcode una vez para que instale los componentes de iOS).
2. Descarga o clona tu repositorio en la Mac:
   ```bash
   git clone https://github.com/francisco200422/construtrack-web.git
   cd construtrack-web/ios-app
   open ConstruTrack.xcodeproj
   ```
3. En Xcode, haz clic sobre **ConstruTrack** (icono azul arriba a la izquierda en el panel de archivos) → pestaña **Signing & Capabilities**:
   - Marca **Automatically manage signing**.
   - En **Team**, haz clic en *Add an Account…* e inicia sesión con cualquier **Apple ID gratuito** (aparecerá como *Personal Team*).
   - Si Apple te avisa que el identificador `com.atestackdev.construtrack` requiere tu cuenta de pago, cambia temporalmente *Bundle Identifier* a `com.atestackdev.construtrack.dev` para tu prueba gratuita por cable.
4. **Para probar en el Simulador de iPhone en pantalla:** elige arriba cualquier modelo (ej. *iPhone 16 Pro*) y pulsa **Run (`▶` o `Cmd + R`)**.
5. **Para probar en un iPhone físico por cable USB:**
   - En el iPhone ve a *Ajustes → Privacidad y seguridad → Modo desarrollador → Activar* (en iOS 16+).
   - Conecta el iPhone a la Mac, selecciónalo arriba en Xcode y pulsa **Run (`▶`)**.
   - La primera vez en el iPhone ve a *Ajustes → General → Administración de dispositivos y VPN → Confiar en tu Apple ID*.

---

## 3. Cómo publicarla oficialmente en TestFlight y Apple App Store

Cuando actives tu cuenta **Apple Developer Program ($99 USD/año)** en `developer.apple.com`:

1. Abre `ios-app/ConstruTrack.xcodeproj` en Xcode en tu Mac.
2. En **Signing & Capabilities**, selecciona tu equipo oficial (**AteStackDev**) y deja el *Bundle Identifier* oficial `com.atestackdev.construtrack`.
3. Arriba en el selector de dispositivos elige **Any iOS Device (arm64)**.
4. En la barra superior de Xcode pulsa **Product → Archive**.
5. Al abrirse la ventana **Organizer**, haz clic en **Distribute App → TestFlight & App Store → Distribute**.
6. En `appstoreconnect.apple.com` podrás enviar enlaces de prueba inmediata por **TestFlight** hasta a 10.000 usuarios o enviarla a revisión pública en la **App Store**.

---

## 4. Opción inmediata sin App Store ($0): Instalación directa desde Safari (PWA iOS)

Mientras decides cuándo activar *Apple Developer*, cualquier cliente con iPhone ya puede instalar **ConstruTrack v3.0.8** gratis entrando desde **Safari** a `https://construtrackfm.netlify.app`:
1. Tocar el botón **«🍏 Instalar en iPhone (iOS)»** en la página (o el icono **Compartir** de Safari).
2. Seleccionar **«Agregar a pantalla de inicio»**.
3. Se crea el icono oficial de **ConstruTrack** a pantalla completa con cámara GPS, Face ID (*WebAuthn*) y soporte sin conexión (`sw.js`).

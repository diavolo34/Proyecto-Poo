# Aviso Legal, Propiedad Intelectual y Licencias de Terceros

**Producto:** ConstruTrack por **AteStackDev** (`v3.0.8`)  
**Titular de Derechos de Autor:** © 2026 AteStackDev (`atestackdev@gmail.com`). Todos los derechos reservados.

---

## 1. Propiedad Intelectual Original e Independencia de Diseño
Todo el código fuente propio en Java, HTML5, CSS3, JavaScript, Android nativo y Swift iOS nativo (`com.atestackdev.construtrack`), así como la redacción comercial, los iconos e ilustraciones vectoriales SVG diseñados a medida, el asistente virtual **Arqui**, las capturas propias del sistema y las fotografías generadas específicamente para el proyecto, son obra original e independiente de **AteStackDev**.

- **Cero activos ni código copiado de terceros:** El software no contiene código fuente, hojas de estilo, eslóganes, marcas, logotipos, fuentes tipográficas sujetas a licencia cerrada ni fotografías de bancos con derechos restringidos de ninguna plataforma externa o competidora.
- **Tipografía del sistema:** Utiliza exclusivamente pilas tipográficas nativas del sistema operativo (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`), libres de licencias de redistribución de fuentes.

## 2. Cumplimiento de Licencias de Código Abierto y Datos Abiertos (Uso Comercial Permitido)

1. **PostgreSQL JDBC Driver (`postgresql-42.7.4.jar`)**
   - **Licencia:** BSD-2-Clause License (Permisiva, 100 % apta para uso comercial y software propietario cerrado).
   - **Aviso requerido:** *Copyright (c) 1997-2024, PostgreSQL Global Development Group. All rights reserved. Redistribution and use in source and binary forms, with or without modification, are permitted provided that the BSD-2-Clause conditions and disclaimer are retained.*

2. **OpenStreetMap & Nominatim**
   - **Licencia de datos:** Open Database License (**ODbL 1.0**).
   - **Atribución cumplida en toda la interfaz e imágenes:** `© OpenStreetMap contributors` con enlace a `https://www.openstreetmap.org/copyright` en el selector de proyectos, en los visores de mapa de asistencia, en el mini-mapa en vivo de la cámara y estampado directamente en cada fotografía GPS generada.
   - **Nota operativa al escalar:** Para alto volumen comercial de empresas simultáneas, se recomienda configurar un proveedor comercial de teselas ODbL (como MapTiler, Stadia Maps o servidor propio de teselas) manteniendo la atribución `© OpenStreetMap contributors`.

3. **Eclipse Temurin / OpenJDK (Java Runtime)**
   - **Licencia:** GNU General Public License v2 con **Classpath Exception (GPLv2+CPE)**. Permite compilar, distribuir y alojar aplicaciones comerciales propietarias sin obligación de abrir el código fuente propio.

4. **JUnit 5 (`junit-platform-console-standalone-1.10.2.jar`)**
   - **Licencia:** Eclipse Public License v2.0 (**EPL-2.0**).
   - **Aislamiento:** Utilizado exclusivamente en entorno local de pruebas unitarias (`ConstruTrack/test`). Excluido explícitamente del paquete de producción (`ConstruTrack.jar`, `Dockerfile` y `ConstruTrack.apk`).

## 3. Uso Nominativo de Marcas Registradas de Terceros
- **Microsoft Excel®** y **Microsoft Authenticator™** son marcas comerciales de Microsoft Corporation.
- **Android™**, **Google Play™** y **Google Authenticator™** son marcas comerciales de Google LLC.
- **Apple®**, **iPhone®**, **iPad®**, **iOS®**, **Safari®**, **App Store®**, **Face ID®** y **Touch ID®** son marcas comerciales de Apple Inc.
- **WhatsApp®** es una marca comercial de WhatsApp LLC.
- Cualquier mención en ConstruTrack se realiza a título estrictamente descriptivo e informativo de interoperabilidad con estándares abiertos (hojas de cálculo OpenXML `.xlsx` ECMA-376 / ISO/IEC 29500 y códigos TOTP RFC 6238), sin implicar afiliación, patrocinio ni respaldo por parte de dichos titulares.

## 4. Protección Legal Frente a Reclamaciones Laborales y de Privacidad
- **Consentimiento expreso en registro:** Todo usuario debe aceptar expresamente los Términos de Uso y la Política de Privacidad antes de crear una cuenta o empresa.
- **Geolocalización puntual:** El sistema solo captura coordenadas GPS en el acto voluntario de marcación (entrada/salida), sin rastreo permanente fuera de turno.
- **Biometría local:** La autenticación con huella/rostro utiliza `AndroidKeyStore` + `BiometricPrompt`, Llavero de iOS (`Keychain` + `LocalAuthentication` Face ID / Touch ID) o `WebAuthn` del propio dispositivo sin transmitir ni almacenar rasgos biométricos en servidores externos.
- **Delimitación de responsabilidad:** AteStackDev opera como proveedor tecnológico (*Encargado del Tratamiento*), siendo cada empresa cliente la única responsable de su relación laboral, nómina y gestión interna.

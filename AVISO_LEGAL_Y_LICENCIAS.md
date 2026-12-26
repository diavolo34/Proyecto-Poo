# Aviso Legal, Propiedad Intelectual y Licencias de Terceros

**Producto:** ConstruTrack por **AteStackDev** (`v3.0.5`)  
**Titular de Derechos de Autor:** © 2026 AteStackDev (`atestackdev@gmail.com`). Todos los derechos reservados.

---

## 1. Propiedad Intelectual Original
Todo el código fuente propio en Java, HTML5, CSS3, JavaScript y Android nativo (`com.atestackdev.construtrack`), así como los iconos SVG diseñados a medida, el asistente virtual **Arqui** y las imágenes generadas específicamente para el proyecto, son obra original de **AteStackDev**. El software no contiene código propietario copiado de terceros ni activos gráficos sujetos a regalías pendientes.

## 2. Cumplimiento de Licencias de Código Abierto y Datos Abiertos (Uso Comercial Permitido)

1. **PostgreSQL JDBC Driver (`postgresql-42.7.4.jar`)**
   - **Licencia:** BSD-2-Clause License (Permisiva, 100 % apta para uso comercial y software propietario cerrado).
   - **Aviso requerido:** *Copyright (c) 1997-2024, PostgreSQL Global Development Group. All rights reserved. Redistribution and use in source and binary forms, with or without modification, are permitted provided that the BSD-2-Clause conditions and disclaimer are retained.*

2. **OpenStreetMap & Nominatim**
   - **Licencia de datos:** Open Database License (**ODbL 1.0**).
   - **Atribución cumplida en interfaz e imágenes:** `© OpenStreetMap contributors` con enlace a `https://www.openstreetmap.org/copyright`.
   - **Nota operativa al escalar:** Para alto volumen comercial de empresas simultáneas, se recomienda configurar un proveedor comercial de teselas ODbL (como MapTiler, Stadia Maps o servidor propio de teselas) manteniendo la atribución `© OpenStreetMap contributors`.

3. **Eclipse Temurin / OpenJDK (Java Runtime)**
   - **Licencia:** GNU General Public License v2 con **Classpath Exception (GPLv2+CPE)**. Permite compilar, distribuir y alojar aplicaciones comerciales propietarias sin obligación de abrir el código fuente propio.

4. **JUnit 5 (`junit-platform-console-standalone-1.10.2.jar`)**
   - **Licencia:** Eclipse Public License v2.0 (**EPL-2.0**).
   - **Aislamiento:** Utilizado exclusivamente en entorno local de pruebas unitarias (`ConstruTrack/test`). Excluido explícitamente del paquete de producción (`ConstruTrack.jar`, `Dockerfile` y `ConstruTrack.apk`).

## 3. Protección Legal Frente a Reclamaciones Laborales y de Privacidad
- **Consentimiento expreso en registro:** Todo usuario debe aceptar expresamente los Términos de Uso y la Política de Privacidad antes de crear una cuenta o empresa.
- **Geolocalización puntual:** El sistema solo captura coordenadas GPS en el acto voluntario de marcación (entrada/salida), sin rastreo permanente fuera de turno.
- **Biometría local:** La autenticación con huella/rostro en Android utiliza `BiometricPrompt` del sistema operativo sin transmitir ni almacenar datos biométricos en servidores externos.
- **Delimitación de responsabilidad:** AteStackDev opera como proveedor tecnológico (*Encargado del Tratamiento*), siendo cada empresa cliente la única responsable de su relación laboral, nómina y gestión interna.

const Legal = {
  abrir(seccionInicial = 'terminos') {
    const modal = Modal.abrir('Aviso Legal, Privacidad y Licencias · AteStackDev', `
      <div class="legal-contenedor">
        <div class="pestanas" role="tablist" aria-label="Secciones legales">
          <button type="button" class="pestana ${seccionInicial === 'terminos' ? 'activa' : ''}" data-tab-legal="terminos">Términos de Uso</button>
          <button type="button" class="pestana ${seccionInicial === 'privacidad' ? 'activa' : ''}" data-tab-legal="privacidad">Privacidad, GPS y Cámara</button>
          <button type="button" class="pestana ${seccionInicial === 'licencias' ? 'activa' : ''}" data-tab-legal="licencias">Propiedad Intelectual y Licencias</button>
        </div>

        <div class="legal-cuerpo" id="legal-panel-terminos" ${seccionInicial === 'terminos' ? '' : 'hidden'}>
          <h3>1. Titularidad y Objeto del Servicio</h3>
          <p class="pequeno suave"><strong>ConstruTrack</strong> (desarrollado y operado por <strong>AteStackDev</strong>, contacto oficial: <code>atestackdev@gmail.com</code>) es una plataforma tecnológica empresarial de gestión de asistencia laboral, supervisión de proyectos, control de inventario y administración documental.</p>
          <h3>2. Rol de AteStackDev y Limitación de Responsabilidad Laboral</h3>
          <p class="pequeno suave">La empresa empleadora que contrata o crea un espacio corporativo actúa como única <strong>Responsable del Tratamiento</strong> y de las decisiones laborales, salariales, disciplinarias o de nómina. <strong>AteStackDev</strong> actúa exclusivamente como proveedor tecnológico (<em>Encargado del Tratamiento</em>) y no asume vínculo laboral ni responsabilidad solidaria frente a reclamaciones obrero-patronales, cálculos de liquidación, cortes de telecomunicaciones de terceros o uso indebido de credenciales por parte de los usuarios.</p>
          <h3>3. Uso Permitido y Veracidad</h3>
          <p class="pequeno suave">Queda estrictamente prohibido alterar registros horarios, compartir credenciales personales, suplantar identidad, emplear simuladores de ubicación (<em>Fake GPS</em>) o cargar archivos ajenos a la operación legítima de la empresa.</p>
        </div>

        <div class="legal-cuerpo" id="legal-panel-privacidad" ${seccionInicial === 'privacidad' ? '' : 'hidden'}>
          <h3>1. Captura Puntual de Geolocalización (Sin Rastreo Continuo)</h3>
          <p class="pequeno suave">ConstruTrack solicita ubicación GPS <strong>únicamente en el instante voluntario en que el usuario registra su entrada o salida</strong> (o cuando un gerente ubica un proyecto en el mapa). La aplicación <strong>no realiza rastreo continuo en segundo plano</strong> fuera del acto de marcación.</p>
          <h3>2. Evidencia Fotográfica y Documentos Confidenciales</h3>
          <p class="pequeno suave">La fotografía tomada al marcar entrada tiene como finalidad exclusiva comprobar la presencia física en el frente de trabajo asignado e integrarse en los reportes internos de asistencia de su empresa. Los justificativos médicos y comprobantes laborales se almacenan con acceso restringido únicamente a los roles autorizados (Supervisión y Gerencia de la misma empresa).</p>
          <h3>3. Biometría Local en el Dispositivo</h3>
          <p class="pequeno suave">Cuando el usuario activa el desbloqueo con huella dactilar, Touch ID® o Face ID® en Android o iOS, la validación ocurre <strong>100 % dentro del hardware seguro del propio teléfono</strong> mediante las APIs oficiales del sistema operativo. AteStackDev jamás lee, transmite ni almacena huellas dactilares o rasgos biométricos en sus servidores.</p>
          <h3>4. Derechos del Titular</h3>
          <p class="pequeno suave">El usuario puede consultar su historial completo dentro de la plataforma y solicitar rectificación o baja a través de la gerencia de su empresa o escribiendo a <code>atestackdev@gmail.com</code>.</p>
        </div>

        <div class="legal-cuerpo" id="legal-panel-licencias" ${seccionInicial === 'licencias' ? '' : 'hidden'}>
          <h3>1. Derechos de Autor y Obra Original de AteStackDev</h3>
          <p class="pequeno suave">© 2026 <strong>AteStackDev</strong>. Todos los derechos reservados. El código fuente original (Java, HTML5, CSS3, JavaScript, Android nativo e iOS Swift nativo), la arquitectura del sistema, las fotografías generadas a medida, las ilustraciones vectoriales SVG propias, el asistente operativo <strong>Arqui</strong> y el diseño visual de ConstruTrack son propiedad intelectual exclusiva de AteStackDev, desarrollados de forma 100 % independiente sin reutilizar código, textos comerciales, logotipos ni activos gráficos protegidos de terceros.</p>
          <h3>2. Atribuciones de Componentes, Datos Abiertos y Marcas</h3>
          <ul class="pequeno suave" style="padding-left:18px;display:grid;gap:8px">
            <li><strong>Cartografía y Geocodificación:</strong> Datos cartográficos © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>, distribuidos bajo licencia abierta <em>Open Database License (ODbL 1.0)</em>.</li>
            <li><strong>PostgreSQL JDBC Driver (pgjdbc 42.7.4):</strong> Copyright © 1997–2024 PostgreSQL Global Development Group. Distribuido bajo licencia permisiva <em>BSD-2-Clause License</em> (uso comercial autorizado).</li>
            <li><strong>Entorno de Ejecución Java SE (Eclipse Temurin / OpenJDK):</strong> Distribuido bajo licencia <em>GPLv2 with Classpath Exception</em> (permite ejecución comercial propietaria sin restricciones copyleft).</li>
            <li><strong>Uso Nominativo de Marcas de Terceros:</strong> Microsoft Excel® y Microsoft Authenticator™ son marcas de Microsoft Corporation; Android™, Google Play™ y Google Authenticator™ son marcas de Google LLC; Apple®, iPhone®, iPad®, iOS®, Safari®, App Store®, Face ID® y Touch ID® son marcas de Apple Inc.; WhatsApp® es marca de WhatsApp LLC. Su mención en la plataforma es estrictamente descriptiva e informativa sobre compatibilidad con sistemas operativos y formatos estándar (OpenXML <code>.xlsx</code>, TOTP RFC 6238 y canales de mensajería), sin implicar afiliación, patrocinio ni respaldo.</li>
          </ul>
        </div>

        <div class="acciones">
          <button type="button" class="btn btn-primario" data-cerrar>Entendido</button>
        </div>
      </div>`);

    modal.querySelectorAll('[data-tab-legal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const destino = btn.dataset.tabLegal;
        modal.querySelectorAll('[data-tab-legal]').forEach((b) => b.classList.toggle('activa', b === btn));
        ['terminos', 'privacidad', 'licencias'].forEach((id) => {
          const panel = modal.querySelector('#legal-panel-' + id);
          if (panel) panel.hidden = id !== destino;
        });
      });
    });
  },
};
window.Legal = Legal;

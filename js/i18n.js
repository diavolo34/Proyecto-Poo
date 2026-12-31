const Idioma = (() => {
  const SOPORTADOS = new Set(['es', 'en', 'pt']);
  const ETIQUETAS_IGNORADAS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'SVG', 'CODE']);
  const ATRIBUTOS_TRADUCIBLES = ['placeholder', 'title', 'aria-label'];
  const RE_TIENE_LETRAS = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/;
  const RE_CODIGO_CT = /^CT-[A-Z0-9-]{4,}$/i;

  let idiomaActual = 'es';
  let traduciendo = false;
  let rafCola = 0;
  const nodosEnCola = new Set();

  const originalTexto = new WeakMap();
  const ultimoTextoTraducido = new WeakMap();
  const originalAtributos = new WeakMap();
  let tituloDocOriginal = (typeof document !== 'undefined' && document.title) ? document.title : 'ConstruTrack · Sistema';
  let ultimoTituloDocTraducido = null;

  // Tuplas [es, en, pt] para garantizar simetría exacta entre inglés y portugués
  const FRASES = [
    // Títulos de módulos, navegación y barra superior
    ['ConstruTrack · Sistema', 'ConstruTrack · System', 'ConstruTrack · Sistema'],
    ['ConstruTrack · Inicio del panel', 'ConstruTrack · Dashboard home', 'ConstruTrack · Início do painel'],
    ['Asistencia', 'Attendance', 'Presença'],
    ['Permisos y reposos', 'Leave & medical', 'Licenças e atestados'],
    ['Reportes de proyecto', 'Project reports', 'Relatórios de obra'],
    ['Panel de control', 'Dashboard', 'Painel de controle'],
    ['Supervisión', 'Supervision', 'Supervisão'],
    ['Supervisión → Reportes', 'Supervision → Reports', 'Supervisão → Relatórios'],
    ['Proyectos', 'Projects', 'Projetos'],
    ['Proyectos /', 'Projects /', 'Projetos /'],
    ['Personal', 'Staff', 'Equipe'],
    ['Áreas', 'Areas', 'Áreas'],
    ['Talento humano', 'Human talent', 'Talento humano'],
    ['Inventario', 'Inventory', 'Inventário'],
    ['Puestos', 'Positions', 'Cargos'],
    ['Registro de personal', 'Staff onboarding', 'Cadastro de equipe'],
    ['Mi suscripción', 'My subscription', 'Minha assinatura'],
    ['Mi suscripción y referidos', 'My subscription & referrals', 'Minha assinatura e indicações'],
    ['Panel Maestro', 'Master panel', 'Painel Mestre'],
    ['Panel Maestro de Licencias', 'Master License Panel', 'Painel Mestre de Licenças'],
    ['Código de asistencia', 'Attendance code', 'Código de presença'],
    ['Mi perfil y ajustes', 'My profile & settings', 'Meu perfil e ajustes'],
    ['Seguridad', 'Security', 'Segurança'],
    ['Personal y proyectos', 'Staff & projects', 'Equipe e projetos'],
    ['Administración', 'Administration', 'Administração'],
    ['Saltar al contenido', 'Skip to content', 'Pular para o conteúdo'],
    ['Abrir menú lateral', 'Open side menu', 'Abrir menu lateral'],
    ['Cerrar menú lateral', 'Close side menu', 'Fechar menu lateral'],
    ['🍏 iPhone / iOS', '🍏 iPhone / iOS', '🍏 iPhone / iOS'],
    ['🍏 Instalar en iPhone', '🍏 Install on iPhone', '🍏 Instalar no iPhone'],
    ['Instalar ConstruTrack en iPhone o iPad', 'Install ConstruTrack on iPhone or iPad', 'Instalar ConstruTrack no iPhone ou iPad'],
    ['Compatible con iPhone y iPad · iOS 15+', 'Compatible with iPhone & iPad · iOS 15+', 'Compatível com iPhone e iPad · iOS 15+'],
    ['ConstruTrack para iOS', 'ConstruTrack for iOS', 'ConstruTrack para iOS'],
    ['Cámara GPS en vivo, Face ID / Touch ID y pantalla completa sin barras.', 'Live GPS camera, Face ID / Touch ID, and full-screen mode.', 'Câmera GPS ao vivo, Face ID / Touch ID e tela cheia.'],
    ['1. Toca el botón «Compartir» en Safari', '1. Tap the “Share” button in Safari', '1. Toque no botão «Compartilhar» no Safari'],
    ['Está en la barra inferior de tu iPhone (o arriba a la derecha en iPad).', 'Located in the bottom bar on iPhone (or top right on iPad).', 'Localizado na barra inferior do iPhone (ou no canto superior direito no iPad).'],
    ['2. Elige «Agregar a pantalla de inicio» y pulsa «Agregar»', '2. Choose “Add to Home Screen” and tap “Add”', '2. Escolha «Adicionar à Tela de Início» e toque em «Adicionar»'],
    ['El ícono oficial de ConstruTrack aparecerá junto a tus demás aplicaciones con acceso directo y Face ID.', 'The official ConstruTrack icon will appear next to your apps with instant access and Face ID.', 'O ícone oficial do ConstruTrack aparecerá junto aos seus aplicativos com acesso direto e Face ID.'],
    ['Menú principal', 'Main menu', 'Menu principal'],
    ['Cerrar menú', 'Close menu', 'Fechar menu'],
    ['Salir', 'Sign out', 'Sair'],
    ['Cerrar sesión', 'Sign out', 'Encerrar sessão'],
    ['Cargando…', 'Loading…', 'Carregando…'],
    ['Demo privada', 'Private demo', 'Demo privada'],
    ['Datos de prueba que se reinician con el servidor', 'Sample data that resets when the server restarts', 'Dados de teste que são reiniciados com o servidor'],
    ['Tutorial', 'Tutorial', 'Tutorial'],
    ['Abrir tutorial interactivo', 'Open interactive tutorial', 'Abrir tutorial interativo'],
    ['Abrir mi perfil y ajustes en esta empresa', 'Open my profile & settings in this company', 'Abrir meu perfil e ajustes nesta empresa'],
    ['🎓 Ver tutorial de uso', '🎓 View user tutorial', '🎓 Ver tutorial de uso'],
    ['Reintentar', 'Retry', 'Tentar novamente'],
    ['Tu sesión expiró. Vuelve a entrar.', 'Your session expired. Please sign in again.', 'Sua sessão expirou. Entre novamente.'],
    ['Inicia sesión para registrar tu marca con el código del proyecto.', 'Sign in to clock in or out with the project code.', 'Faça login para registrar sua marcação com o código do projeto.'],
    ['Reconectando con el servidor…', 'Reconnecting to server…', 'Reconectando ao servidor…'],
    ['El servidor está despertando, reintentando automáticamente…', 'Server is waking up, retrying automatically…', 'O servidor está iniciando, tentando novamente automaticamente…'],
    ['No hay conexión con el servidor. Espera unos segundos e intenta de nuevo.', 'No connection to the server. Wait a few seconds and try again.', 'Sem conexão com o servidor. Aguarde alguns segundos e tente novamente.'],
    ['Se interrumpió la conexión con el servidor. Recarga antes de reintentar para evitar registros duplicados.', 'Connection to the server was interrupted. Reload before retrying to avoid duplicate records.', 'A conexão com o servidor foi interrompida. Recarregue antes de tentar novamente para evitar registros duplicados.'],
    ['Actualizar ahora', 'Update now', 'Atualizar agora'],
    ['✨ Nueva versión', '✨ New version', '✨ Nova versão'],
    ['disponible sin reinstalar', 'available without reinstalling', 'disponível sem reinstalar'],
    ['No se pudo comprobar actualizaciones en este momento.', 'Could not check for updates right now.', 'Não foi possível verificar atualizações no momento.'],

    // Selector de empresa y modales multiempresa
    ['Cambiar de empresa o sumarte a otra', 'Switch company or join another one', 'Trocar de empresa ou entrar em outra'],
    ['Selector de empresas', 'Company switcher', 'Seletor de empresas'],
    ['Cambiar de empresa', 'Switch company', 'Trocar de empresa'],
    ['Empresa activa', 'Active company', 'Empresa ativa'],
    ['Ingresar →', 'Switch →', 'Entrar →'],
    ['Entrando…', 'Signing in…', 'Entrando…'],
    ['Crear nueva empresa', 'Create new company', 'Criar nova empresa'],
    ['Unirme con código de invitación', 'Join with invitation code', 'Entrar com código de convite'],
    ['Unirme a otra empresa', 'Join another company', 'Entrar em outra empresa'],
    ['Con tu misma cuenta puedes trabajar en varias empresas a la vez con el rol que te asigne cada una. Ingresa el código de invitación que te compartió el gerente.', 'With the same account you can work across multiple companies at once with the role assigned by each one. Enter the invitation code shared by your manager.', 'Com a mesma conta você pode trabalhar em várias empresas ao mesmo tempo com a função atribuída em cada uma. Digite o código de convite compartilhado pelo gerente.'],
    ['Código de registro', 'Registration code', 'Código de cadastro'],
    ['Tu empresa actual seguirá disponible en el selector superior.', 'Your current company will remain available in the top switcher.', 'Sua empresa atual continuará disponível no seletor superior.'],
    ['Unirme a esta empresa', 'Join this company', 'Entrar nesta empresa'],
    ['Escribe el código de registro.', 'Enter the registration code.', 'Digite o código de cadastro.'],
    ['Serás el', 'You will be the', 'Você será o'],
    ['de esta nueva empresa y podrás alternar entre tus empresas en cualquier momento desde la barra superior.', 'of this new company and can switch between your companies anytime from the top bar.', 'desta nova empresa e poderá alternar entre suas empresas a qualquer momento pela barra superior.'],
    ['Nombre de la empresa', 'Company name', 'Nome da empresa'],
    ['Ej.: Constructora del Este', 'E.g.: East Coast Builders', 'Ex.: Construtora do Leste'],
    ['Ej.: Constructora Los Andes', 'E.g.: Andes Construction', 'Ex.: Construtora Los Andes'],
    ['Crear empresa', 'Create company', 'Criar empresa'],
    ['Escribe el nombre de la nueva empresa.', 'Enter the new company name.', 'Digite o nome da nova empresa.'],

    // Botones, acciones generales, estados y chips
    ['Guardar', 'Save', 'Salvar'],
    ['Guardar cambios', 'Save changes', 'Salvar alterações'],
    ['Cancelar', 'Cancel', 'Cancelar'],
    ['Cerrar', 'Close', 'Fechar'],
    ['Agregar', 'Add', 'Adicionar'],
    ['Quitar', 'Remove', 'Remover'],
    ['Editar', 'Edit', 'Editar'],
    ['Eliminar', 'Delete', 'Excluir'],
    ['Historial', 'History', 'Histórico'],
    ['Descargar', 'Download', 'Baixar'],
    ['Continuar', 'Continue', 'Continuar'],
    ['Enviar', 'Send', 'Enviar'],
    ['Enviando…', 'Sending…', 'Enviando…'],
    ['Guardando…', 'Saving…', 'Salvando…'],
    ['Eliminando…', 'Deleting…', 'Excluindo…'],
    ['Creando…', 'Creating…', 'Criando…'],
    ['Actualizando…', 'Updating…', 'Atualizando…'],
    ['Reportando…', 'Reporting…', 'Reportando…'],
    ['Reenviando…', 'Resending…', 'Reenviando…'],
    ['Subiendo documento…', 'Uploading document…', 'Enviando documento…'],
    ['Subiendo documentos…', 'Uploading documents…', 'Enviando documentos…'],
    ['Buscar', 'Search', 'Buscar'],
    ['Confirmar', 'Confirm', 'Confirmar'],
    ['Aprobar', 'Approve', 'Aprovar'],
    ['Rechazar', 'Reject', 'Rejeitar'],
    ['Registrar', 'Submit', 'Registrar'],
    ['Activar', 'Enable', 'Ativar'],
    ['Desactivar', 'Disable', 'Desativar'],
    ['Anterior', 'Previous', 'Anterior'],
    ['Atrás', 'Back', 'Voltar'],
    ['Siguiente →', 'Next →', 'Próximo →'],
    ['Entendido', 'Got it', 'Entendi'],
    ['Gerente', 'Manager', 'Gerente'],
    ['Supervisor', 'Supervisor', 'Supervisor'],
    ['Empleado', 'Employee', 'Funcionário'],
    ['Jefe', 'Manager', 'Gerente'],
    ['Pendiente', 'Pending', 'Pendente'],
    ['Pendientes', 'Pending', 'Pendentes'],
    ['Aprobada', 'Approved', 'Aprovada'],
    ['Aprobadas', 'Approved', 'Aprovadas'],
    ['Aprobados', 'Approved', 'Aprovados'],
    ['Rechazada', 'Rejected', 'Rejeitada'],
    ['Rechazadas', 'Rejected', 'Rejeitadas'],
    ['Rechazados', 'Rejected', 'Rejeitados'],
    ['Todos', 'All', 'Todos'],
    ['Todo', 'All', 'Tudo'],
    ['Por aprobar', 'Pending approval', 'Para aprovar'],
    ['Antes del control de horas extra', 'Before overtime tracking', 'Antes do controle de horas extras'],
    ['Sin control', 'Unchecked', 'Sem controle'],
    ['Verificada', 'Verified', 'Verificada'],
    ['Por confirmar', 'To confirm', 'A confirmar'],
    ['Confirmada', 'Confirmed', 'Confirmada'],
    ['Vigente', 'Active', 'Vigente'],
    ['Usado', 'Used', 'Usado'],
    ['Cancelado', 'Canceled', 'Cancelado'],
    ['Vencido', 'Expired', 'Vencido'],
    ['Planificado', 'Planned', 'Planejado'],
    ['En curso', 'In progress', 'Em andamento'],
    ['Concluido', 'Completed', 'Concluído'],
    ['Operativo', 'Operational', 'Operacional'],
    ['En mantenimiento', 'In maintenance', 'Em manutenção'],
    ['De baja', 'Decommissioned', 'Baixado'],
    ['Tarde', 'Late', 'Atrasado'],
    ['Puntual', 'On time', 'Pontual'],
    ['A tiempo', 'On time', 'No horário'],
    ['Incapacidad', 'Medical leave', 'Incapacidade'],
    ['Sin justificar', 'Unexcused', 'Sem justificativa'],
    ['● En el proyecto', '● On site', '● Na obra'],
    ['○ Fuera del proyecto', '○ Off site', '○ Fora da obra'],
    ['En el proyecto', 'On site', 'Na obra'],
    ['Fuera del proyecto', 'Off site', 'Fora da obra'],
    ['En obra', 'On site', 'Em obra'],
    ['Fuera', 'Off site', 'Fora'],
    ['Activa', 'Active', 'Ativa'],
    ['Desactivada', 'Disabled', 'Desativada'],
    ['Activado', 'Enabled', 'Ativado'],
    ['Desactivado', 'Disabled', 'Desativado'],
    ['Alta', 'High', 'Alta'],
    ['Media', 'Medium', 'Média'],
    ['Baja', 'Low', 'Baixa'],
    ['Sin área', 'No area', 'Sem área'],
    ['Sin puesto', 'No position', 'Sem cargo'],
    ['Sin ubicación', 'No location', 'Sem localização'],
    ['· Sin foto', '· No photo', '· Sem foto'],
    ['Sin foto', 'No photo', 'Sem foto'],
    ['📍 Ver en el mapa', '📍 View on map', '📍 Ver no mapa'],
    ['📷 Ver foto', '📷 View photo', '📷 Ver foto'],
    ['📍 Abrir ubicación', '📍 Open location', '📍 Abrir localização'],
    ['Descargar foto', 'Download photo', 'Baixar foto'],
    ['Abrir en OpenStreetMap', 'Open in OpenStreetMap', 'Abrir no OpenStreetMap'],
    ['Mapa de la marca', 'Check-in map', 'Mapa da marcação'],
    ['Foto verificada de entrada', 'Verified clock-in photo', 'Foto verificada de entrada'],
    ['Sitio detectado:', 'Detected site:', 'Local detectado:'],
    ['Coordenadas GPS:', 'GPS coordinates:', 'Coordenadas GPS:'],
    ['Nota en obra:', 'Site note:', 'Nota na obra:'],
    ['Ver documento', 'View document', 'Ver documento'],
    ['Ver reposo', 'View medical note', 'Ver atestado'],
    ['Mostrar la clave', 'Show password', 'Mostrar senha'],
    ['Ocultar la clave', 'Hide password', 'Ocultar senha'],
    ['Foto o PDF, hasta 5 MB. Las fotos se reducen antes de enviarse.', 'Photo or PDF, up to 5 MB. Photos are compressed before uploading.', 'Foto ou PDF, até 5 MB. As fotos são reduzidas antes do envio.'],
    ['No se pudo leer el archivo.', 'Could not read the file.', 'Não foi possível ler o arquivo.'],
    ['Elige el archivo.', 'Choose a file.', 'Escolha o arquivo.'],
    ['Solo se aceptan fotos (JPG, PNG o WEBP) o documentos PDF.', 'Only photos (JPG, PNG, or WEBP) or PDF documents are accepted.', 'Apenas fotos (JPG, PNG ou WEBP) ou documentos PDF são aceitos.'],
    ['El archivo pesa más de 5 MB. Toma la foto con menos resolución o reduce el PDF.', 'The file exceeds 5 MB. Take a lower-resolution photo or compress the PDF.', 'O arquivo tem mais de 5 MB. Tire a foto com menor resolução ou reduza o PDF.'],
    ['No se pudo abrir el archivo.', 'Could not open the file.', 'Não foi possível abrir o arquivo.'],
    ['No se pudo descargar el reporte.', 'Could not download the report.', 'Não foi possível baixar o relatório.'],
    ['No se pudo preparar el archivo en Android.', 'Could not prepare the file on Android.', 'Não foi possível preparar o arquivo no Android.'],

    // Columnas de tablas comunes
    ['#', '#', '#'],
    ['Fecha', 'Date', 'Data'],
    ['Fechas', 'Dates', 'Datas'],
    ['Entrada', 'Clock-in', 'Entrada'],
    ['Salida', 'Clock-out', 'Saída'],
    ['Entrada – salida', 'Clock-in – out', 'Entrada – saída'],
    ['Llegada', 'Arrival', 'Chegada'],
    ['Horas', 'Hours', 'Horas'],
    ['Extra', 'Overtime', 'Extra'],
    ['Control', 'Verification', 'Controle'],
    ['Ubicación y foto', 'Location & photo', 'Localização e foto'],
    ['Persona', 'Person', 'Pessoa'],
    ['Proyecto', 'Project', 'Projeto'],
    ['Tipo', 'Type', 'Tipo'],
    ['Estado', 'Status', 'Status'],
    ['Detalle', 'Details', 'Detalhe'],
    ['Motivo', 'Reason', 'Motivo'],
    ['Acciones', 'Actions', 'Ações'],
    ['Cédula', 'ID', 'Documento'],
    ['Cédula o DNI', 'ID / National ID', 'Documento / CPF / RG'],
    ['Rol', 'Role', 'Função'],
    ['Puesto', 'Position', 'Cargo'],
    ['Área', 'Area', 'Área'],
    ['Puesto y área', 'Position & area', 'Cargo e área'],
    ['Horario', 'Schedule', 'Horário'],
    ['Código', 'Code', 'Código'],
    ['Artículo', 'Item', 'Item'],
    ['Artículos', 'Items', 'Itens'],
    ['Categoría', 'Category', 'Categoria'],
    ['Cantidad', 'Quantity', 'Quantidade'],
    ['Disponibles', 'Available', 'Disponíveis'],
    ['Tiene', 'Assigned to', 'Responsável'],
    ['Entregado', 'Delivered', 'Entregue'],
    ['Entregado a', 'Delivered to', 'Entregue a'],
    ['Entrega', 'Delivery', 'Entrega'],
    ['Devolución', 'Return', 'Devolução'],
    ['Ingreso', 'Joined', 'Admissão'],
    ['Egreso', 'Separation', 'Desligamento'],
    ['Egresos', 'Separations', 'Desligamentos'],
    ['Equipos', 'Equipment', 'Equipamentos'],
    ['Documentos', 'Documents', 'Documentos'],
    ['Ficha', 'Record', 'Ficha'],
    ['Rol y puesto', 'Role & position', 'Função e cargo'],
    ['Vence', 'Expires', 'Vence'],

    // Módulo Asistencia y Código QR
    ['Protege tu empresa:', 'Protect your company:', 'Proteja sua empresa:'],
    ['activa la verificación en dos pasos', 'enable two-factor authentication', 'ative a verificação em duas etapas'],
    ['Incapacidad médica:', 'Medical leave:', 'Licença médica:'],
    ['Al marcar entrada se toma una', 'When clocking in, a', 'Ao registrar entrada, é tirada uma'],
    ['foto verificada con GPS y dirección del sitio', 'verified photo with GPS and site address is captured', 'foto verificada com GPS e endereço do local'],
    ['junto al código QR del proyecto.', 'along with the project QR code.', 'junto com o código QR do projeto.'],
    ['junto al código QR del proyecto. Si no permites la ubicación, la marca queda por confirmar hasta que la revise tu supervisor.', 'along with the project QR code. If you do not allow location access, the check-in stays pending confirmation until your supervisor reviews it.', 'junto com o código QR do projeto. Se você não permitir a localização, a marcação ficará a confirmar até que seu supervisor a revise.'],
    ['. Si no permites la ubicación, la marca queda por confirmar hasta que la revise tu supervisor.', '. If you do not allow location access, the check-in stays pending confirmation until your supervisor reviews it.', '. Se você não permitir a localização, a marcação ficará a confirmar até que seu supervisor a revise.'],
    ['Si no permites la ubicación, la marca queda por confirmar hasta que la revise tu supervisor.', 'If you do not allow location access, the check-in stays pending confirmation until your supervisor reviews it.', 'Se você não permitir a localização, a marcação ficará a confirmar até que seu supervisor a revise.'],
    ['Marcar entrada', 'Clock in', 'Registrar entrada'],
    ['Marcar salida', 'Clock out', 'Registrar saída'],
    ['Esta semana', 'This week', 'Esta semana'],
    ['Jornadas', 'Shifts', 'Jornadas'],
    ['Llegadas tarde', 'Late arrivals', 'Atrasos'],
    ['Puntualidad', 'Punctuality', 'Pontualidade'],
    ['Historial reciente', 'Recent history', 'Histórico recente'],
    ['Aún no tienes jornadas registradas. Marca tu primera entrada.', 'You have no recorded shifts yet. Clock in for your first shift.', 'Você ainda não tem jornadas registradas. Registre sua primeira entrada.'],
    ['Días sin marcar', 'Unmarked days', 'Dias sem marcação'],
    ['Días laborables de los últimos 30 días sin una jornada válida.', 'Workdays in the last 30 days without a valid shift.', 'Dias úteis dos últimos 30 dias sem uma jornada válida.'],
    ['No tienes días sin marcar. ¡Bien!', 'You have no unmarked days. Great job!', 'Você não tem dias sem marcação. Muito bem!'],
    ['Herramientas a mi cargo', 'Tools assigned to me', 'Ferramentas sob minha responsabilidade'],
    ['No tienes herramientas ni equipos asignados.', 'You have no assigned tools or equipment.', 'Você não tem ferramentas nem equipamentos atribuídos.'],
    ['salida olvidada, se cerró con el horario', 'forgotten clock-out, closed at scheduled shift end', 'saída esquecida, encerrada no horário do turno'],
    ['Verificada en el proyecto.', 'Verified on site.', 'Verificada na obra.'],
    ['Pantalla completa', 'Full screen', 'Tela cheia'],
    ['Escanéalo con el celular para marcar la entrada o la salida. Cambia cada 30 segundos.', 'Scan with your phone to clock in or out. Refreshes every 30 seconds.', 'Escaneie com o celular para registrar entrada ou saída. Muda a cada 30 segundos.'],
    ['¿No pueden escanear? Que escriban estos 6 dígitos en «Asistencia».', 'Cannot scan? Enter these 6 digits under “Attendance”.', 'Não conseguem escanear? Digite estes 6 dígitos em «Presença».'],

    // Cámara GPS verificada y QR en marcacion.js
    ['Cámara GPS verificada · Entrada', 'Verified GPS Camera · Clock-in', 'Câmera GPS verificada · Entrada'],
    ['Vista previa de foto sellada', 'Stamped photo preview', 'Prévia da foto carimbada'],
    ['✔ Hora y GPS verificados', '✔ Time & GPS verified', '✔ Hora e GPS verificados'],
    ['⚙ Plantilla', '⚙ Template', '⚙ Modelo'],
    ['Editar plantilla', 'Edit stamp template', 'Editar modelo'],
    ['🔄 Cámara', '🔄 Camera', '🔄 Câmera'],
    ['Cambiar cámara', 'Switch camera', 'Trocar câmera'],
    ['Asistencia en sitio', 'On-site attendance', 'Presença no local'],
    ['📍 Detectando dirección exacta por GPS…', '📍 Detecting exact GPS address…', '📍 Detectando endereço exato por GPS…'],
    ['Coordenadas: obteniendo señal satelital…', 'Coordinates: acquiring satellite signal…', 'Coordenadas: obtendo sinal de satélite…'],
    ['⚠ Ubicación GPS sin permiso (quedará por confirmar)', '⚠ GPS location permission denied (will require confirmation)', '⚠ Localização GPS sem permissão (ficará a confirmar)'],
    ['Coordenadas: no disponibles', 'Coordinates: unavailable', 'Coordenadas: indisponíveis'],
    ['GPS no disponible', 'GPS unavailable', 'GPS indisponível'],
    ['Ubicación no disponible', 'Location unavailable', 'Localização indisponível'],
    ['Capas del sello de verificación', 'Verification stamp layers', 'Camadas do selo de verificação'],
    ['Términos y privacidad', 'Terms & privacy', 'Termos e privacidade'],
    ['Términos de Uso y la Política de Privacidad', 'Terms of Use and Privacy Policy', 'Termos de Uso e Política de Privacidade'],
    ['Términos de Uso', 'Terms of Use', 'Termos de Uso'],
    ['Privacidad, GPS y Cámara', 'Privacy, GPS & Camera', 'Privacidade, GPS e Câmera'],
    ['Propiedad Intelectual y Licencias', 'Intellectual Property & Licenses', 'Propriedade Intelectual e Licenças'],
    ['Mini-mapa GPS', 'GPS mini-map', 'Minimapa GPS'],
    ['Hora y fecha oficial', 'Official time & date', 'Hora e data oficiais'],
    ['Dirección postal', 'Street address', 'Endereço postal'],
    ['Coordenadas', 'Coordinates', 'Coordenadas'],
    ['Proyecto y trabajador', 'Project & worker', 'Projeto e trabalhador'],
    ['Nota en obra', 'Site note', 'Nota na obra'],
    ['Nota o frente de trabajo en la foto (opcional)', 'Note or work front on photo (optional)', 'Nota ou frente de trabalho na foto (opcional)'],
    ['Ej.: Torre Norte · Piso 3 · Inicio de jornada', 'E.g.: North Tower · Floor 3 · Shift start', 'Ex.: Torre Norte · 3º andar · Início de turno'],
    ['No se pudo iniciar la cámara en vivo. Pulsa «Reintentar cámara», «Usar cámara del teléfono» o «Marcar sin foto».', 'Could not start live camera. Tap “Retry live camera”, “Use phone camera”, or “Clock in without photo”.', 'Não foi possível iniciar a câmera ao vivo. Toque em «Tentar câmera novamente», «Usar câmera do celular» ou «Registrar sem foto».'],
    ['Usa «Usar cámara del teléfono» para tomar tu foto verificada o continúa con «Marcar sin foto».', 'Use “Use phone camera” to take your verified photo or continue with “Clock in without photo”.', 'Use «Usar câmera do celular» para tirar sua foto verificada ou continue com «Registrar sem foto».'],
    ['🔄 Reintentar cámara en vivo', '🔄 Retry live camera', '🔄 Tentar câmera ao vivo'],
    ['📷 Usar cámara del teléfono', '📷 Use phone camera', '📷 Usar câmera do celular'],
    ['Marcar sin foto (equipo sin cámara)', 'Clock in without photo (no camera)', 'Registrar sem foto (dispositivo sem câmera)'],
    ['📸 Tomar foto verificada', '📸 Take verified photo', '📸 Tirar foto verificada'],
    ['↺ Tomar otra vez', '↺ Retake', '↺ Tirar novamente'],
    ['✓ Usar foto y marcar entrada', '✓ Use photo & clock in', '✓ Usar foto e registrar entrada'],
    ['No se pudo procesar la foto tomada.', 'Could not process the captured photo.', 'Não foi possível processar a foto tirada.'],
    ['Tu proyecto pide el', 'Your project requires the', 'Seu projeto exige o'],
    ['código de asistencia', 'attendance code', 'código de presença'],
    ['. Escanea el QR que muestra tu supervisor o escribe sus 6 dígitos.', '. Scan the QR code shown by your supervisor or type its 6 digits.', '. Escaneie o QR mostrado pelo seu supervisor ou digite os 6 dígitos.'],
    ['Escanear el QR con la cámara', 'Scan QR code with camera', 'Escanear QR com a câmera'],
    ['Código del proyecto', 'Project code', 'Código do projeto'],
    ['Marcar sin código', 'Clock in without code', 'Registrar sem código'],
    ['Sin el código, tu marca queda por confirmar hasta que tu supervisor la revise.', 'Without the code, your check-in will remain pending confirmation until your supervisor reviews it.', 'Sem o código, sua marcação ficará a confirmar até que seu supervisor a revise.'],
    ['Escribe los 6 dígitos del código del proyecto.', 'Enter the 6-digit project code.', 'Digite os 6 dígitos do código do projeto.'],
    ['No se pudo abrir la cámara. Escribe el código que se ve en la pantalla.', 'Could not open camera. Type the code shown on screen.', 'Não foi possível abrir a câmera. Digite o código exibido na tela.'],

    // Módulo Supervisión
    ['Período', 'Period', 'Período'],
    ['Últimos 7 días', 'Last 7 days', 'Últimos 7 dias'],
    ['Este mes', 'This month', 'Este mês'],
    ['Horas trabajadas', 'Hours worked', 'Horas trabalhadas'],
    ['Alertas activas', 'Active alerts', 'Alertas ativos'],
    ['Asistencia por persona', 'Attendance by person', 'Presença por pessoa'],
    ['Sin datos.', 'No data.', 'Sem dados.'],
    ['Alertas automáticas', 'Automated alerts', 'Alertas automáticos'],
    ['De la más antigua a la más reciente.', 'Ordered from oldest to newest.', 'Do mais antigo ao mais recente.'],
    ['Sin alertas en este período. Todo en orden.', 'No alerts in this period. Everything is in order.', 'Sem alertas neste período. Tudo em ordem.'],
    ['Asígnale un supervisor en «Áreas»: mientras tanto, sus empleados no tienen quién los supervise.', 'Assign a supervisor under “Areas”: meanwhile, its employees have no supervisor assigned.', 'Atribua um supervisor em «Áreas»: enquanto isso, os funcionários não têm quem os supervisione.'],
    ['Tabla de puntualidad', 'Punctuality table', 'Tabela de pontualidade'],
    ['Primero el gerente y los supervisores (destacados); luego el personal, de quien más requiere atención a quien menos. Solo cuenta los días desde que cada persona entró a la empresa. Las horas extra cuentan cuando el supervisor o el gerente las aprueba.', 'Managers and supervisors appear first (highlighted), followed by staff ordered from most attention needed to least. Only days since each person joined the company are counted. Overtime counts once approved by a supervisor or manager.', 'Primeiro o gerente e os supervisores (destacados); depois a equipe, de quem mais precisa de atenção para quem menos precisa. Conta apenas os dias desde que cada pessoa entrou na empresa. As horas extras contam quando o supervisor ou gerente as aprova.'],
    ['Horas trabajadas / esperadas', 'Worked / expected hours', 'Horas trabalhadas / previstas'],
    ['Extra diaria', 'Daily overtime', 'Extra diária'],
    ['Extra día libre', 'Day-off overtime', 'Extra em folga'],
    ['Extra por aprobar', 'Pending overtime', 'Extra a aprovar'],
    ['Retardos', 'Late arrivals', 'Atrasos'],
    ['Faltas sin justificar', 'Unexcused absences', 'Faltas sem justificativa'],
    ['Justificadas', 'Excused', 'Justificadas'],
    ['Dónde marcó cada persona', 'Where each person clocked in', 'Onde cada pessoa marcou ponto'],
    ['La ubicación que envió el teléfono al marcar entrada y salida. Ábrela en el mapa para compararla con la del proyecto.', 'Location sent by the phone when clocking in and out. Open it on the map to compare with the project site.', 'A localização enviada pelo celular ao registrar entrada e saída. Abra no mapa para comparar com a do projeto.'],
    ['Día', 'Day', 'Dia'],
    ['Nadie marcó ese día.', 'Nobody clocked in that day.', 'Ninguém marcou ponto nesse dia.'],
    ['Marcas por confirmar', 'Check-ins to confirm', 'Marcações a confirmar'],
    ['Entradas o salidas hechas sin el código del proyecto o lejos de él. Si rechazas una, esa jornada no cuenta como asistencia.', 'Clock-ins or clock-outs made without the project code or away from the site. If rejected, that shift does not count as attendance.', 'Entradas ou saídas feitas sem o código do projeto ou longe dele. Se você rejeitar uma, essa jornada não conta como presença.'],
    ['No hay marcas por confirmar.', 'No check-ins waiting for confirmation.', 'Não há marcações a confirmar.'],
    ['Horas extra por aprobar', 'Overtime pending approval', 'Horas extras para aprovar'],
    ['Se calculan solas con la entrada y la salida: lo que pasa de la jornada, o todo lo trabajado en un día libre (desde 15 min).', 'Calculated automatically from clock-in and clock-out: time beyond the shift, or any work on a day off (from 15 min).', 'Calculadas automaticamente com a entrada e a saída: o que excede a jornada ou tudo trabalhado em dia de folga (a partir de 15 min).'],
    ['Después de su jornada', 'After regular shift', 'Após a jornada'],
    ['Fin de semana o día libre', 'Weekend or day off', 'Fim de semana ou folga'],
    ['No hay horas extra por aprobar.', 'No overtime pending approval.', 'Não há horas extras para aprovar.'],
    ['Reportes', 'Reports', 'Relatórios'],
    ['Se abren en Excel para revisarlos o imprimirlos. Los de permisos y de reportes de proyecto incluyen también los aprobados y rechazados que ya salieron del panel de control, con quién los autorizó y su nota.', 'Open directly in Excel for review or printing. Leave and project report exports also include approved and rejected items that already rotated out of the dashboard, along with authorizer and notes.', 'Abrem no Excel para revisar ou imprimir. Os de licenças e relatórios de obra também incluem aprovados e rejeitados que já saíram do painel de controle, com quem autorizou e a observação.'],
    ['Formato', 'Format', 'Formato'],
    ['Excel con fotos (.xlsx)', 'Excel with photos (.xlsx)', 'Excel com fotos (.xlsx)'],
    ['Excel ligero (CSV)', 'Lightweight Excel (CSV)', 'Excel leve (CSV)'],
    ['Texto', 'Plain text', 'Texto'],
    ['El elegido arriba', 'Selected period above', 'O período escolhido acima'],
    ['Todo el historial', 'Full history', 'Todo o histórico'],
    ['Descargar reporte', 'Download report', 'Baixar relatório'],
    ['Marca confirmada.', 'Check-in confirmed.', 'Marcação confirmada.'],
    ['Marca rechazada: esa jornada no cuenta.', 'Check-in rejected: that shift will not count.', 'Marcação rejeitada: essa jornada não conta.'],
    ['Horas extra aprobadas.', 'Overtime approved.', 'Horas extras aprovadas.'],
    ['Horas extra rechazadas.', 'Overtime rejected.', 'Horas extras rejeitadas.'],

    // Módulo Permisos y reposos, Reportes de proyecto y Panel de control
    ['Registrar permiso o reposo', 'Record leave or medical note', 'Registrar licença ou atestado'],
    ['No hay permisos ni reposos registrados.', 'No leaves or medical notes recorded.', 'Não há licenças nem atestados registrados.'],
    ['El supervisor los registra; quedan pendientes hasta que el gerente los aprueba o rechaza con una nota. Un reposo médico aprobado justifica esos días como «Incapacidad» y bloquea la marca de asistencia mientras dure.', 'Recorded by the supervisor; they stay pending until the manager approves or rejects them with a note. An approved medical note justifies those days as “Medical leave” and blocks attendance check-ins while active.', 'O supervisor registra; ficam pendentes até que o gerente aprove ou rejeite com uma nota. Um atestado médico aprovado justifica esses dias como «Incapacidade» e bloqueia o registro de presença durante a vigência.'],
    ['Nuevo reporte de proyecto', 'New project report', 'Novo relatório de obra'],
    ['Registrar reporte', 'Submit report', 'Registrar relatório'],
    ['Reportes del proyecto', 'Project reports', 'Relatórios da obra'],
    ['No hay reportes de proyecto.', 'No project reports recorded.', 'Não há relatórios de obra.'],
    ['Los registra el supervisor (retardos, inasistencias y accidentes) y el gerente los aprueba o rechaza con una nota obligatoria.', 'Recorded by the supervisor (late arrivals, absences, and accidents) and approved or rejected by the manager with a mandatory note.', 'Registrados pelo supervisor (atrasos, faltas e acidentes) e aprovados ou rejeitados pelo gerente com nota obrigatória.'],
    ['Reposo médico', 'Medical leave', 'Atestado médico'],
    ['Permiso laboral', 'Work leave', 'Licença de trabalho'],
    ['Retardo', 'Late arrival', 'Atraso'],
    ['Inasistencia injustificada', 'Unexcused absence', 'Falta injustificada'],
    ['Accidente laboral', 'Workplace accident', 'Acidente de trabalho'],
    ['Datos del reposo médico', 'Medical leave details', 'Dados do atestado médico'],
    ['Nombre del médico', 'Physician name', 'Nome do médico'],
    ['Matrícula médica', 'Medical license #', 'Registro médico (CRM)'],
    ['Ej.: MPPS 45821', 'E.g.: MED 45821', 'Ex.: CRM 45821'],
    ['Centro asistencial', 'Medical center / hospital', 'Centro médico / hospital'],
    ['Ej.: Hospital Domingo Luciani', 'E.g.: Central General Hospital', 'Ex.: Hospital Geral Central'],
    ['Centro no indicado', 'Medical center not specified', 'Centro médico não informado'],
    ['Tipo de consulta', 'Visit type', 'Tipo de consulta'],
    ['Interna', 'Outpatient / internal', 'Interna / ambulatorial'],
    ['Por emergencia', 'Emergency', 'Emergência'],
    ['Imagen o documento del reposo', 'Medical note image or PDF', 'Imagem ou documento do atestado'],
    ['Adjunta la imagen o el documento del reposo.', 'Attach the medical note image or document.', 'Anexe a imagem ou o documento do atestado.'],
    ['Minutos de retraso', 'Minutes late', 'Minutos de atraso'],
    ['Lugar del proyecto', 'Project area / location', 'Local na obra'],
    ['Ej.: Andamio 3, piso 4', 'E.g.: Scaffold 3, 4th floor', 'Ex.: Andaime 3, 4º andar'],
    ['Requirió atención médica', 'Required medical attention', 'Exigiu atendimento médico'],
    ['— El proyecto de la persona —', '— Person’s assigned project —', '— O projeto da pessoa —'],
    ['Desde', 'From', 'De'],
    ['Hasta', 'To', 'Até'],
    ['Vacío = un día', 'Blank = single day', 'Vazio = um dia'],
    ['Qué pasó', 'What happened', 'O que aconteceu'],
    ['Ej.: cita en el registro civil', 'E.g.: civil registry appointment', 'Ex.: consulta ou compromisso oficial'],
    ['Describe brevemente lo ocurrido', 'Briefly describe what happened', 'Descreva brevemente o ocorrido'],
    ['Filtrar por estado', 'Filter by status', 'Filtrar por status'],
    ['Autorizado por', 'Authorized by', 'Autorizado por'],
    ['Rechazado por', 'Rejected by', 'Rejeitado por'],
    ['No hay pendientes. Todo al día.', 'Nothing pending. All caught up.', 'Não há pendências. Tudo em dia.'],
    ['Nota de aprobación', 'Approval note', 'Nota de aprovação'],
    ['Nota del rechazo', 'Rejection note', 'Nota de rejeição'],
    ['Ej.: informe verificado con la clínica', 'E.g.: certificate verified with clinic', 'Ex.: atestado verificado com a clínica'],
    ['Ej.: falta la firma del médico', 'E.g.: missing physician signature', 'Ex.: falta a assinatura do médico'],
    ['Obligatoria. La verá el supervisor que lo registró; quedará tu nombre como autorizador.', 'Required. Visible to the supervisor who submitted it; your name will be recorded as authorizer.', 'Obrigatória. Será vista pelo supervisor que registrou; seu nome ficará registrado como autorizador.'],
    ['Obligatoria. La verá el supervisor que lo registró; quedará tu nombre como responsable del rechazo.', 'Required. Visible to the supervisor who submitted it; your name will be recorded on the rejection.', 'Obrigatória. Será vista pelo supervisor que registrou; seu nome ficará como responsável pela rejeição.'],
    ['Mostrar', 'Show', 'Mostrar'],
    ['Buscar en el panel de control', 'Search dashboard', 'Buscar no painel de controle'],
    ['Buscar persona o tipo…', 'Search person or type…', 'Buscar pessoa ou tipo…'],
    ['Los aprobados y rechazados salen del panel de control 3 horas después de revisarse. Siguen en el historial de cada persona y en', 'Approved and rejected items leave the dashboard 3 hours after review. They remain in each person’s history and in', 'Os aprovados e rejeitados saem do painel de controle 3 horas após a revisão. Continuam no histórico de cada pessoa e em'],
    ['Nada por aquí', 'Nothing here', 'Nada por aqui'],

    // Módulo Personal
    ['Todas las áreas', 'All areas', 'Todas as áreas'],
    ['Buscar nombre, cédula, puesto…', 'Search name, ID, position…', 'Buscar nome, documento, cargo…'],
    ['+ Registrar persona', '+ Add person', '+ Cadastrar pessoa'],
    ['Registrar persona', 'Add person', 'Cadastrar pessoa'],
    ['Editar persona', 'Edit person', 'Editar pessoa'],
    ['Los despidos y renuncias se registran en', 'Dismissals and resignations are recorded under', 'As demissões e renúncias são registradas em'],
    ['No hay coincidencias.', 'No matches found.', 'Nenhuma correspondência encontrada.'],
    ['Nombre completo', 'Full name', 'Nome completo'],
    ['— Sin puesto —', '— No position —', '— Sem cargo —'],
    ['— Sin área —', '— No area —', '— Sem área —'],
    ['— Sin proyecto —', '— No project —', '— Sem projeto —'],
    ['El supervisor de un empleado es el de su área. Los puestos están en', 'An employee’s supervisor is their area supervisor. Manage positions in', 'O supervisor de um funcionário é o da sua área. Os cargos ficam em'],
    ['y las áreas en', 'and areas in', 'e as áreas em'],
    ['Clave', 'Password', 'Senha'],
    ['Déjala vacía para no cambiarla.', 'Leave blank to keep current password.', 'Deixe em branco para não alterar.'],
    ['Mínimo 8 caracteres, con letras y números.', 'At least 8 characters, including letters and numbers.', 'Mínimo de 8 caracteres, com letras e números.'],
    ['Días de trabajo', 'Workdays', 'Dias de trabalho'],
    ['LU', 'MO', 'SEG'],
    ['MA', 'TU', 'TER'],
    ['MI', 'WE', 'QUA'],
    ['JU', 'TH', 'QUI'],
    ['VI', 'FR', 'SEX'],
    ['SA', 'SA', 'SÁB'],
    ['DO', 'SU', 'DOM'],
    ['Entrada (00:00 – 23:59)', 'Clock-in (00:00 – 23:59)', 'Entrada (00:00 – 23:59)'],
    ['Salida (00:00 – 24:00)', 'Clock-out (00:00 – 24:00)', 'Saída (00:00 – 24:00)'],
    ['Hora de entrada (0 a 23)', 'Clock-in hour (0 to 23)', 'Hora de entrada (0 a 23)'],
    ['Hora de salida (0 a 24)', 'Clock-out hour (0 to 24)', 'Hora de saída (0 a 24)'],
    ['Minutos de entrada (0 a 59)', 'Clock-in minutes (0 to 59)', 'Minutos de entrada (0 a 59)'],
    ['Minutos de salida (0 a 59)', 'Clock-out minutes (0 to 59)', 'Minutos de saída (0 a 59)'],
    ['Elegir hora rápida (formato 24 h)', 'Quick time picker (24h format)', 'Escolher hora rápida (formato 24 h)'],
    ['Elegir hora rápida (00:00 a 23:30)', 'Quick time picker (00:00 to 23:30)', 'Escolher hora rápida (00:00 a 23:30)'],
    ['Elegir hora rápida (00:00 a 24:00)', 'Quick time picker (00:00 to 24:00)', 'Escolher hora rápida (00:00 a 24:00)'],
    ['Sin jornadas registradas.', 'No recorded shifts.', 'Sem jornadas registradas.'],
    ['Sin días sin marcar en los últimos 30 días.', 'No unmarked days in the last 30 days.', 'Sem dias sem marcação nos últimos 30 dias.'],
    ['Sin permisos ni reposos.', 'No leaves or medical notes.', 'Sem licenças nem atestados.'],
    ['Sin reportes de proyecto.', 'No project reports.', 'Sem relatórios de obra.'],
    ['No tiene herramientas a su cargo.', 'No tools currently assigned.', 'Não possui ferramentas sob sua responsabilidade.'],
    ['Devolución vencida', 'Overdue return', 'Devolução vencida'],

    // Módulo Proyectos y MapaSelector
    ['+ Nuevo proyecto', '+ New project', '+ Novo projeto'],
    ['Nuevo proyecto', 'New project', 'Novo projeto'],
    ['Editar proyecto', 'Edit project', 'Editar projeto'],
    ['Cada proyecto pasa de', 'Each project moves from', 'Cada projeto passa de'],
    ['con el «Inicio del proyecto» y termina con la «Conclusión del proyecto». Si la fecha estimada se mueve, el supervisor reporta el retraso y el gerente recibe la alerta.', 'with “Start project” and finishes with “Complete project”. If the estimated finish date shifts, the supervisor reports the delay and the manager receives an alert.', 'com o «Início do projeto» e termina com a «Conclusão do projeto». Se a data prevista mudar, o supervisor relata o atraso e o gerente recebe o alerta.'],
    ['Código QR', 'QR Code', 'Código QR'],
    ['Sin control de asistencia', 'No attendance verification', 'Sem controle de presença'],
    ['Marcar como revisado', 'Mark as reviewed', 'Marcar como revisado'],
    ['Nadie asignado todavía.', 'Nobody assigned yet.', 'Ninguém atribuído ainda.'],
    ['+ Sumar persona…', '+ Assign person…', '+ Adicionar pessoa…'],
    ['Inicio del proyecto', 'Start project', 'Início do projeto'],
    ['Iniciar proyecto', 'Start project', 'Iniciar projeto'],
    ['Conclusión del proyecto', 'Complete project', 'Conclusão do projeto'],
    ['Concluir proyecto', 'Complete project', 'Concluir projeto'],
    ['Reportar retraso', 'Report delay', 'Relatar atraso'],
    ['Mostrar QR de asistencia', 'Show attendance QR', 'Mostrar QR de presença'],
    ['Aún no hay proyectos. Crea el primero.', 'No projects yet. Create the first one.', 'Ainda não há projetos. Crie o primeiro.'],
    ['Eliminar proyecto', 'Delete project', 'Excluir projeto'],
    ['Proyecto eliminado.', 'Project deleted.', 'Projeto excluído.'],
    ['Retraso marcado como revisado.', 'Delay marked as reviewed.', 'Atraso marcado como revisado.'],
    ['Fecha estimada de conclusión actual:', 'Current estimated completion date:', 'Data prevista de conclusão atual:'],
    ['. El gerente recibirá una alerta.', '. The manager will receive an alert.', '. O gerente receberá um alerta.'],
    ['Motivo del retraso', 'Reason for delay', 'Motivo do atraso'],
    ['Ej.: lluvias inundaron la excavación; falta de cemento', 'E.g.: heavy rain flooded excavation; cement shortage', 'Ex.: chuvas alagaram a escavação; falta de cimento'],
    ['Nueva fecha estimada de conclusión', 'New estimated completion date', 'Nova data prevista de conclusão'],
    ['Nombre', 'Name', 'Nome'],
    ['Ej.: Edificio Las Acacias', 'E.g.: Las Acacias Tower', 'Ex.: Edifício Las Acacias'],
    ['Ubicación', 'Location', 'Localização'],
    ['Ej.: Av. Libertador, Caracas', 'E.g.: 450 Main Ave, Downtown', 'Ex.: Av. Paulista, 1000'],
    ['Inicio', 'Start date', 'Início'],
    ['Fin estimado', 'Estimated finish', 'Término previsto'],
    ['Control de asistencia', 'Attendance verification', 'Controle de presença'],
    ['Exigir el código QR del proyecto al marcar', 'Require project QR code on check-in', 'Exigir o código QR do projeto ao marcar ponto'],
    ['El supervisor muestra en su teléfono un QR que cambia cada 30 segundos. Quien marca sin él queda por confirmar.', 'The supervisor displays a QR code on their phone that rotates every 30 seconds. Check-ins without it stay pending confirmation.', 'O supervisor mostra no celular um QR que muda a cada 30 segundos. Quem marcar sem ele fica a confirmar.'],
    ['Ubicación del proyecto en el mapa', 'Project location on map', 'Localização do projeto no mapa'],
    ['Buscar por nombre, dirección o ciudad (ej.: UCAB, Caracas)', 'Search by name, address, or city', 'Buscar por nome, endereço ou cidade'],
    ['Lugares encontrados', 'Places found', 'Locais encontrados'],
    ['Quitar ubicación', 'Clear location', 'Remover localização'],
    ['Radio permitido (m)', 'Allowed radius (m)', 'Raio permitido (m)'],
    ['Usar mi ubicación actual', 'Use my current location', 'Usar minha localização atual'],
    ['Busca el lugar por nombre o haz clic directamente en el mapa. Las marcas hechas fuera del radio quedan por confirmar.', 'Search by place name or click directly on the map. Check-ins outside the radius remain pending confirmation.', 'Busque o local pelo nome ou clique diretamente no mapa. Marcações fora do raio ficam a confirmar.'],
    ['Mapa interactivo para elegir la ubicación del proyecto', 'Interactive map to pick project location', 'Mapa interativo para escolher a localização do projeto'],
    ['Acercar mapa', 'Zoom in', 'Aproximar mapa'],
    ['Alejar mapa', 'Zoom out', 'Afastar mapa'],
    ['Sin ubicación fija. Busca un sitio o haz clic en el mapa para marcar el proyecto.', 'No pinned location. Search for a place or click on the map to pin the project.', 'Sem localização fixa. Busque um local ou clique no mapa para marcar o projeto.'],
    ['Consultando dirección…', 'Looking up address…', 'Consultando endereço…'],
    ['Buscando lugares…', 'Searching places…', 'Buscando locais…'],
    ['No encontramos coincidencias. Prueba con ciudad o avenida, o haz clic directo en el mapa.', 'No matches found. Try searching by city or avenue, or click directly on the map.', 'Nenhuma correspondência encontrada. Tente por cidade ou avenida, ou clique diretamente no mapa.'],
    ['Escribe al menos 3 letras del lugar o dirección que deseas buscar.', 'Type at least 3 characters of the place or address you want to search.', 'Digite pelo menos 3 letras do local ou endereço que deseja buscar.'],
    ['No se pudo consultar el buscador de ubicaciones.', 'Could not reach the location search service.', 'Não foi possível consultar o buscador de localizações.'],
    ['No se pudo buscar la ubicación. Puedes hacer clic directamente en el mapa.', 'Could not search location. You can click directly on the map.', 'Não foi possível buscar a localização. Você pode clicar diretamente no mapa.'],
    ['Este navegador no puede leer tu ubicación actual.', 'This browser cannot read your current location.', 'Este navegador não pode ler sua localização atual.'],
    ['No se pudo leer tu ubicación. Revisa el permiso del navegador.', 'Could not read your location. Check browser permissions.', 'Não foi possível ler sua localização. Verifique a permissão do navegador.'],

    // Módulo Áreas
    ['+ Nueva área', '+ New area', '+ Nova área'],
    ['Nueva área', 'New area', 'Nova área'],
    ['Cada área tiene un supervisor responsable. Al incluir a un empleado en un área, queda a cargo de su supervisor; si cambias el supervisor del área, cambia para todos sus integrantes.', 'Each area has a responsible supervisor. Adding an employee to an area assigns them to its supervisor; changing the area supervisor updates everyone in that area.', 'Cada área tem um supervisor responsável. Ao incluir um funcionário em uma área, ele fica sob responsabilidade desse supervisor; ao trocar o supervisor da área, muda para todos os integrantes.'],
    ['Estas son tus áreas. Puedes sumar a ellas a las personas que todavía no tienen área; para moverlas o sacarlas, habla con el gerente.', 'These are your areas. You can add people who do not have an area yet; to move or remove members, contact the manager.', 'Estas são suas áreas. Você pode adicionar pessoas que ainda não têm área; para movê-las ou removê-las, fale com o gerente.'],
    ['Supervisor:', 'Supervisor:', 'Supervisor:'],
    ['Sin supervisor asignado todavía', 'No supervisor assigned yet', 'Sem supervisor atribuído ainda'],
    ['Elegir supervisor…', 'Choose supervisor…', 'Escolher supervisor…'],
    ['Para asignar un responsable, registra o cambia una persona al rol', 'To assign a lead, register or switch a person to the', 'Para atribuir um responsável, cadastre ou altere uma pessoa para a função'],
    ['Responsable del área', 'Area lead', 'Responsável da área'],
    ['Mover a…', 'Move to…', 'Mover para…'],
    ['Sacar', 'Remove', 'Remover'],
    ['Nadie en esta área todavía.', 'Nobody in this area yet.', 'Ninguém nesta área ainda.'],
    ['Eliminar área', 'Delete area', 'Excluir área'],
    ['Aún no hay áreas. Crea la primera, por ejemplo «Plomería», «Electricidad» o «Transporte», y elige su supervisor.', 'No areas yet. Create the first one—for example “Plumbing”, “Electrical”, or “Transport”—and choose its supervisor.', 'Ainda não há áreas. Crie a primeira, por exemplo «Hidráulica», «Elétrica» ou «Transporte», e escolha o supervisor.'],
    ['Todavía no tienes áreas a tu cargo.', 'You have no areas assigned to you yet.', 'Você ainda não tem áreas sob sua responsabilidade.'],
    ['Incluir en…', 'Add to…', 'Incluir em…'],
    ['Primero hace falta un área para incluirlas.', 'Create an area first in order to assign them.', 'Primeiro é necessário criar uma área para incluí-las.'],
    ['Todas las personas tienen área.', 'Everyone is assigned to an area.', 'Todas as pessoas já têm área.'],
    ['Nombre del área', 'Area name', 'Nome da área'],
    ['Ej.: Plomería, Electricidad, Transporte', 'E.g.: Plumbing, Electrical, Transport', 'Ex.: Hidráulica, Elétrica, Transporte'],
    ['Supervisor responsable', 'Responsible supervisor', 'Supervisor responsável'],
    ['— Sin supervisor por ahora (asignar después) —', '— No supervisor for now (assign later) —', '— Sem supervisor por enquanto (atribuir depois) —'],
    ['Los empleados que incluyas en esta área quedarán a su cargo.', 'Employees added to this area will report to this supervisor.', 'Os funcionários incluídos nesta área ficarão sob a responsabilidade dele.'],
    ['Aún no hay usuarios con rol Supervisor. Puedes crear el área ahora y asignarle un supervisor más adelante desde Personal.', 'There are no users with the Supervisor role yet. You can create the area now and assign a supervisor later from Staff.', 'Ainda não há usuários com a função Supervisor. Você pode criar a área agora e atribuir um supervisor depois em Equipe.'],
    ['Crear área', 'Create area', 'Criar área'],
    ['Escribe el nombre del área.', 'Enter the area name.', 'Digite o nome da área.'],

    // Módulo Talento humano y Puestos
    ['Despidos y renuncias, con su voucher de pago, la carta de renuncia y la devolución de equipos. Quien egresa queda inactivo: no puede entrar ni aparece en el personal, pero su historial se conserva.', 'Dismissals and resignations with settlement payment receipt, resignation letter, and equipment return tracking. Separated staff become inactive: they cannot sign in or appear in active staff, while their full record is preserved.', 'Demissões e renúncias, com comprovante de pagamento, carta de demissão e devolução de equipamentos. Quem sai fica inativo: não pode acessar nem aparece na equipe ativa, mas o histórico é preservado.'],
    ['Personal activo', 'Active staff', 'Equipe ativa'],
    ['Buscar persona…', 'Search person…', 'Buscar pessoa…'],
    ['Buscar persona', 'Search person', 'Buscar pessoa'],
    ['Registrar egreso', 'Record separation', 'Registrar desligamento'],
    ['No hay personas activas que coincidan.', 'No matching active staff.', 'Não há pessoas ativas correspondentes.'],
    ['Aún no hay egresos registrados.', 'No separations recorded yet.', 'Ainda não há desligamentos registrados.'],
    ['Despido', 'Dismissal', 'Demissão'],
    ['Renuncia', 'Resignation', 'Pedido de demissão'],
    ['Sí los devolvió', 'Returned', 'Devolveu'],
    ['No los devolvió', 'Not returned', 'Não devolveu'],
    ['Voucher de pago', 'Payment receipt', 'Comprovante de pagamento'],
    ['Carta de renuncia', 'Resignation letter', 'Carta de demissão'],
    ['Eliminada', 'Deleted', 'Excluída'],
    ['Inactiva', 'Inactive', 'Inativa'],
    ['Expediente', 'Dossier', 'Prontuário'],
    ['Eliminar ficha', 'Delete record', 'Excluir ficha'],
    ['Se eliminará la ficha de', 'This will remove the company profile of', 'Será excluída a ficha de'],
    ['de la empresa: su cédula y su cuenta quedarán libres.', 'from the company: their ID and account will be released.', 'da empresa: o documento e a conta ficarão livres.'],
    ['Sus datos quedan registrados: el egreso, los documentos y un expediente con su asistencia, permisos y reportes se conservan aquí en Talento humano.', 'Historical data stays archived: the separation record, documents, and a full dossier with attendance, leaves, and reports remain preserved here in Human talent.', 'Os dados permanecem arquivados: o desligamento, os documentos e o prontuário com presença, licenças e relatórios são mantidos aqui em Talento humano.'],
    ['Ficha eliminada. El expediente se conserva.', 'Record deleted. Historical dossier preserved.', 'Ficha excluída. O prontuário foi mantido.'],
    ['Tipo de egreso', 'Separation type', 'Tipo de desligamento'],
    ['Fecha de egreso', 'Separation date', 'Data de desligamento'],
    ['Voucher de pago de la liquidación', 'Settlement payment receipt', 'Comprovante de pagamento da rescisão'],
    ['Carta de renuncia firmada', 'Signed resignation letter', 'Carta de demissão assinada'],
    ['Devolución de equipos y herramientas', 'Equipment & tools return', 'Devolução de equipamentos e ferramentas'],
    ['Tiene a su cargo según el inventario:', 'Currently assigned according to inventory:', 'Possui sob sua responsabilidade no inventário:'],
    ['No tiene herramientas registradas a su cargo en el inventario.', 'No tools currently assigned in inventory.', 'Não possui ferramentas registradas sob sua responsabilidade no inventário.'],
    ['Nota de lo que falta', 'Note on missing items', 'Observação sobre itens pendentes'],
    ['Obligatoria si no los devolvió', 'Required if not returned', 'Obrigatória se não devolveu'],
    ['«Sí» registra la devolución en buen estado de todo lo pendiente. «No» los deja pendientes a su nombre.', '“Returned” logs all pending items back in good condition. “Not returned” keeps them open under their name.', '«Devolveu» registra a devolução em bom estado de tudo pendente. «Não devolveu» mantém os itens pendentes em nome da pessoa.'],
    ['Indica si devolvió los equipos y herramientas.', 'Indicate whether equipment and tools were returned.', 'Informe se devolveu os equipamentos e ferramentas.'],
    ['Adjunta el voucher de pago.', 'Attach the payment receipt.', 'Anexe o comprovante de pagamento.'],
    ['Adjunta la carta de renuncia.', 'Attach the resignation letter.', 'Anexe a carta de demissão.'],
    ['El rol (empleado, supervisor o gerente) define los permisos en el sistema; el puesto describe el cargo u oficio de cada persona. Las áreas y sus supervisores se administran en', 'A role (employee, supervisor, or manager) defines system permissions; a position describes each person’s job title or trade. Areas and their supervisors are managed under', 'A função (funcionário, supervisor ou gerente) define as permissões no sistema; o cargo descreve o ofício de cada pessoa. As áreas e seus supervisores são gerenciados em'],
    ['Cómo crear y usar los puestos', 'How to create and use positions', 'Como criar e usar cargos'],
    ['Agrega los cargos de tu obra:', 'Add your site job titles:', 'Adicione os cargos da sua obra:'],
    ['escribe el nombre en el recuadro (por ejemplo', 'type the title in the box (for example', 'digite o nome no campo (por exemplo'],
    ['Soldador', 'Welder', 'Soldador'],
    ['Electricista', 'Electrician', 'Eletricista'],
    ['Topógrafo', 'Surveyor', 'Topógrafo'],
    [') y pulsa', ') and press', ') e clique em'],
    ['Asígnalos a tu equipo:', 'Assign them to your team:', 'Atribua à sua equipe:'],
    ['elige el puesto al generar una invitación en', 'select the position when creating an invitation in', 'escolha o cargo ao gerar um convite em'],
    ['o desde', 'or via', 'ou em'],
    ['Limpia los ejemplos:', 'Clean up sample positions:', 'Limpe os exemplos:'],
    ['incluimos', 'we include', 'incluímos'],
    ['3 puestos de demostración', '3 sample positions', '3 cargos de demonstração'],
    ['para guiarte; puedes quitar cualquiera que no esté asignado a un trabajador activo.', 'to get you started; you can remove any position not assigned to an active worker.', 'para orientar você; é possível remover qualquer um que não esteja atribuído a um trabalhador ativo.'],
    ['Dejar 3 puestos de demostración', 'Reset to 3 sample positions', 'Manter 3 cargos de demonstração'],
    ['Catálogo reducido a los 3 puestos de demostración.', 'Catalog reset to the 3 sample positions.', 'Catálogo reduzido aos 3 cargos de demonstração.'],
    ['Todavía no hay puestos. Escribe el primero abajo, por ejemplo «Soldador».', 'No positions yet. Add the first one below, for example “Welder”.', 'Ainda não há cargos. Digite o primeiro abaixo, por exemplo «Soldador».'],
    ['Nuevo puesto', 'New position', 'Novo cargo'],
    ['Ej.: Soldador, Electricista, Residente de obra', 'E.g.: Welder, Electrician, Site Engineer', 'Ex.: Soldador, Eletricista, Engenheiro residente'],
    ['Puesto agregado.', 'Position added.', 'Cargo adicionado.'],

    // Módulo Inventario
    ['+ Agregar al inventario', '+ Add to inventory', '+ Adicionar ao inventário'],
    ['Agregar al inventario', 'Add to inventory', 'Adicionar ao inventário'],
    ['Carga tus herramientas, equipos y materiales, entrégalos a cada supervisor o empleado y registra la devolución con su estado. Cada movimiento queda en el historial del artículo.', 'Track your tools, equipment, and materials, assign them to supervisors or employees, and log returns with condition status. Every movement is saved in the item history.', 'Cadastre ferramentas, equipamentos e materiais, entregue-os a supervisores ou funcionários e registre a devolução com o estado. Cada movimentação fica no histórico do item.'],
    ['Unidades entregadas', 'Assigned units', 'Unidades entregues'],
    ['Devoluciones vencidas', 'Overdue returns', 'Devoluções vencidas'],
    ['Entregas activas', 'Active assignments', 'Entregas ativas'],
    ['No hay nada entregado ahora mismo.', 'No items are currently checked out.', 'Não há nenhum item entregue no momento.'],
    ['Registrar devolución', 'Log return', 'Registrar devolução'],
    ['Todas las categorías', 'All categories', 'Todas as categorias'],
    ['Herramienta', 'Tool', 'Ferramenta'],
    ['Equipo', 'Equipment', 'Equipamento'],
    ['Material', 'Material', 'Material'],
    ['Buscar código, nombre, serie…', 'Search code, name, serial…', 'Buscar código, nome, série…'],
    ['Entregar', 'Assign', 'Entregar'],
    ['No hay artículos que coincidan. Agrega el primero con «+ Agregar al inventario».', 'No matching items. Add your first item with “+ Add to inventory”.', 'Nenhum item correspondente. Adicione o primeiro em «+ Adicionar ao inventário».'],
    ['Ej.: Taladro percutor', 'E.g.: Hammer drill', 'Ex.: Furadeira de impacto'],
    ['Marca y modelo', 'Brand & model', 'Marca e modelo'],
    ['Ej.: Bosch GSB 13 RE', 'E.g.: Bosch GSB 13 RE', 'Ex.: Bosch GSB 13 RE'],
    ['N.º de serie', 'Serial number', 'Nº de série'],
    ['Con serie, la cantidad es 1.', 'With a serial number, quantity is 1.', 'Com número de série, a quantidade é 1.'],
    ['Nota', 'Note', 'Observação'],
    ['Ej.: sacos de 42,5 kg', 'E.g.: 42.5 kg bags', 'Ex.: sacos de 42,5 kg'],
    ['Entregar a', 'Assign to', 'Entregar para'],
    ['Devolver el', 'Expected return', 'Devolver em'],
    ['Opcional. Si pasa la fecha, el gerente recibe una alerta.', 'Optional. If overdue, the manager receives an alert.', 'Opcional. Se passar da data, o gerente recebe um alerta.'],
    ['Ej.: con maletín y 2 baterías', 'E.g.: includes case and 2 batteries', 'Ex.: com maleta e 2 baterias'],
    ['Registrar entrega', 'Confirm assignment', 'Registrar entrega'],
    ['¿Cómo se devolvió?', 'Return condition', 'Como foi devolvido?'],
    ['En buen estado', 'In good condition', 'Em bom estado'],
    ['Con daños', 'Damaged', 'Com danos'],
    ['Con daños (pasa a mantenimiento)', 'Damaged (moves to maintenance)', 'Com danos (vai para manutenção)'],
    ['Extraviado', 'Lost', 'Extraviado'],
    ['No se devolvió: extraviado', 'Not returned: lost', 'Não devolvido: extraviado'],
    ['Obligatoria si tiene daños o se extravió', 'Required if damaged or lost', 'Obrigatória se houver danos ou extravio'],
    ['Devolución registrada.', 'Return recorded.', 'Devolução registrada.'],
    ['En uso', 'In use', 'Em uso'],
    ['Vencida', 'Overdue', 'Vencida'],
    ['Todavía no se ha entregado.', 'Has not been assigned yet.', 'Ainda não foi entregue.'],

    // Módulo Registro de personal (Invitaciones)
    ['Cada código de registro sirve una sola vez. Compártelo por WhatsApp o correo con la persona que quieres sumar. Los códigos vencidos o cancelados se borran solos; los usados se muestran 7 días.', 'Each registration code is single-use. Share it via WhatsApp or email with the person you want to onboard. Expired or canceled codes clean up automatically; used codes remain visible for 7 days.', 'Cada código de cadastro vale uma única vez. Compartilhe por WhatsApp ou e-mail com a pessoa que deseja adicionar. Códigos vencidos ou cancelados são removidos sozinhos; os usados aparecem por 7 dias.'],
    ['Nuevo código de registro', 'New registration code', 'Novo código de cadastro'],
    ['El área se asigna cuando la persona ya está registrada, desde «Áreas».', 'Assign the area under “Areas” once the person has registered.', 'A área é atribuída quando a pessoa já está cadastrada, em «Áreas».'],
    ['Vigencia (días)', 'Validity (days)', 'Validade (dias)'],
    ['Correo de la persona (opcional)', 'Person’s email (optional)', 'E-mail da pessoa (opcional)'],
    ['Correo de la persona', 'Person’s email', 'E-mail da pessoa'],
    ['nombre@correo.com', 'name@email.com', 'nome@email.com'],
    ['✉ Le llegará un correo con el código de registro y un botón para unirse.', '✉ An email will be sent with the registration code and a direct join button.', '✉ Será enviado um e-mail com o código de cadastro e um botão para entrar.'],
    ['El envío de correos no está configurado: se registra, pero no llega. Comparte el código por WhatsApp.', 'Email delivery is not configured: it is logged, but not sent. Share the code via WhatsApp.', 'O envio de e-mails não está configurado: fica registrado, mas não é enviado. Compartilhe o código por WhatsApp.'],
    ['El envío de correos no está configurado en este servidor: quedará registrado, pero no llegará.', 'Email delivery is not configured on this server: it will be logged, but not delivered.', 'O envio de e-mails não está configurado neste servidor: ficará registrado, mas não chegará.'],
    ['Generar código de registro', 'Generate registration code', 'Gerar código de cadastro'],
    ['Códigos generados', 'Generated codes', 'Códigos gerados'],
    ['Enviar por correo', 'Send by email', 'Enviar por e-mail'],
    ['Aún no has generado códigos de registro.', 'You have not generated any registration codes yet.', 'Você ainda não gerou códigos de cadastro.'],
    ['Copiar código', 'Copy code', 'Copiar código'],
    ['Copiar mensaje para enviar', 'Copy invite message', 'Copiar mensagem para enviar'],
    ['Reenviar correo', 'Resend email', 'Reenviar e-mail'],
    ['Correo reenviado ✓', 'Email resent ✓', 'E-mail reenviado ✓'],
    ['Código copiado.', 'Code copied.', 'Código copiado.'],
    ['Mensaje copiado.', 'Message copied.', 'Mensagem copiada.'],

    // Módulo Seguridad y Eliminación de empresa
    ['Verificación en dos pasos', 'Two-factor authentication', 'Verificação em duas etapas'],
    ['Además de tu clave, al entrar se te pedirá un código de 6 dígitos que genera una aplicación en tu teléfono. Así, aunque alguien descubra tu clave, no podrá entrar a tu empresa.', 'In addition to your password, signing in will ask for a 6-digit code generated by an authenticator app on your phone. Even if someone knows your password, they cannot access your company.', 'Além da sua senha, ao entrar será solicitado um código de 6 dígitos gerado por um aplicativo no seu celular. Assim, mesmo que descubram sua senha, não poderão acessar sua empresa.'],
    ['Zona de alta seguridad · Eliminar empresa', 'High-security zone · Delete company', 'Zona de alta segurança · Excluir empresa'],
    ['Elimina de forma permanente la empresa', 'Permanently delete company', 'Exclui permanentemente a empresa'],
    ['junto con sus proyectos, registros de asistencia, permisos, inventario y códigos de invitación. Tu cuenta personal y cualquier otra empresa a la que pertenezcas se conservarán intactas.', 'along with all its projects, attendance records, leaves, inventory, and invitation codes. Your personal account and any other companies you belong to will remain intact.', 'junto com seus projetos, registros de presença, licenças, inventário e códigos de convite. Sua conta pessoal e qualquer outra empresa da qual você faça parte permanecerão intactas.'],
    ['Te quedan', 'You have', 'Restam'],
    ['códigos de respaldo.', 'backup codes left.', 'códigos de backup.'],
    ['Tu clave', 'Your password', 'Sua senha'],
    ['Código de la aplicación', 'Authenticator code', 'Código do aplicativo'],
    ['Desactivar verificación en dos pasos', 'Disable two-factor authentication', 'Desativar verificação em duas etapas'],
    ['Activar verificación en dos pasos', 'Enable two-factor authentication', 'Ativar verificação em duas etapas'],
    ['Instala', 'Install', 'Instale o'],
    ['o', 'or', 'ou'],
    ['en tu teléfono.', 'on your phone.', 'no seu celular.'],
    ['En la aplicación, elige «Escanear un código QR» y apunta a este código:', 'In the app, choose “Scan a QR code” and point your camera at this code:', 'No aplicativo, escolha «Escanear um código QR» e aponte para este código:'],
    ['Código QR para la aplicación de autenticación', 'QR code for authenticator app', 'Código QR para o aplicativo autenticador'],
    ['¿No puedes escanearlo? Elige «Ingresar una clave» y escribe:', 'Cannot scan it? Choose “Enter a setup key” and type:', 'Não consegue escanear? Escolha «Inserir chave» e digite:'],
    ['Escribe el código de 6 dígitos que aparece en la aplicación:', 'Enter the 6-digit code shown in the authenticator app:', 'Digite o código de 6 dígitos exibido no aplicativo:'],
    ['Código de 6 dígitos', '6-digit code', 'Código de 6 dígitos'],
    ['Guarda estos códigos en un lugar seguro. Si pierdes el teléfono, cada uno te deja entrar una sola vez.', 'Save these backup codes in a safe place. If you lose your phone, each code lets you sign in once.', 'Guarde estes códigos em um local seguro. Se perder o celular, cada um permite entrar uma única vez.'],
    ['Descargar códigos', 'Download codes', 'Baixar códigos'],
    ['Ya los guardé', 'I saved them', 'Já guardei'],
    ['Confirmar eliminación de empresa', 'Confirm company deletion', 'Confirmar exclusão da empresa'],
    ['Advertencia irreversible:', 'Irreversible warning:', 'Aviso irreversível:'],
    ['se borrarán permanentemente todos los proyectos, asistencias, reportes, herramientas y fichas asociadas a', 'all projects, attendance logs, reports, tools, and staff records associated with', 'serão apagados permanentemente todos os projetos, presenças, relatórios, ferramentas e fichas associadas a'],
    ['Entiendo que esta acción es definitiva y no se puede deshacer.', 'I understand this action is permanent and cannot be undone.', 'Entendo que esta ação é definitiva e não pode ser desfeita.'],
    ['1. Escribe exactamente el nombre de la empresa (', '1. Type the exact company name (', '1. Digite exatamente o nome da empresa ('],
    [') *', ') *', ') *'],
    ['2. Escribe la palabra', '2. Type the word', '2. Digite a palavra'],
    ['en mayúsculas *', 'in uppercase *', 'em maiúsculas *'],
    ['3. Confirma con tu clave actual *', '3. Confirm with your current password *', '3. Confirme com sua senha atual *'],
    ['4. Código de 6 dígitos de tu aplicación de autenticación *', '4. 6-digit code from your authenticator app *', '4. Código de 6 dígitos do seu aplicativo autenticador *'],
    ['Eliminar empresa definitivamente', 'Permanently delete company', 'Excluir empresa definitivamente'],

    // Mi perfil y ajustes (bloques complementarios fuera de TEXTOS)
    ['Ficha del usuario en la empresa', 'User profile in company', 'Ficha do usuário na empresa'],
    ['Cambios pendientes', 'Pending changes', 'Alterações pendentes'],
    ['2FA activa en esta cuenta', '2FA active on this account', '2FA ativa nesta conta'],
    ['Protección básica · recomendamos activar 2FA', 'Basic protection · enabling 2FA is recommended', 'Proteção básica · recomendamos ativar 2FA'],
    ['🎓 Tutorial interactivo', '🎓 Interactive tutorial', '🎓 Tutorial interativo'],
    ['Repasa en un minuto cómo sacar provecho a las funciones de tu rol.', 'Take a one-minute tour of the key tools for your role.', 'Revise em um minuto como aproveitar os recursos da sua função.'],
    ['Ver guía', 'Open guide', 'Ver guia'],
    ['🔄 Buscar actualización', '🔄 Check for updates', '🔄 Buscar atualização'],
    ['🔄 Actualizar web', '🔄 Refresh web app', '🔄 Atualizar web'],
    ['Descargar APK', 'Download APK', 'Baixar APK'],

    // Tutorial interactivo y Soporte (tutorial.js)
    ['Cómo funciona ConstruTrack', 'How ConstruTrack works', 'Como o ConstruTrack funciona'],
    ['Pasos del tutorial', 'Tutorial steps', 'Passos do tutorial'],
    ['Progreso del tutorial', 'Tutorial progress', 'Progresso do tutorial'],
    ['¡Listo, empezar!', 'Ready, let’s go!', 'Pronto, começar!'],
    ['Bienvenido a ConstruTrack', 'Welcome to ConstruTrack', 'Bem-vindo ao ConstruTrack'],
    ['Control de proyectos y equipos en una interfaz limpia', 'Project and crew management in a clean interface', 'Controle de obras e equipes em uma interface limpa'],
    ['Coordina la asistencia en campo, permisos, áreas, inventario y talento humano desde tu teléfono o computadora.', 'Coordinate field attendance, leaves, areas, inventory, and human talent from your phone or computer.', 'Coordene presença em campo, licenças, áreas, inventário e talento humano pelo celular ou computador.'],
    ['Diseño ágil sin pasos innecesarios', 'Streamlined design without extra steps', 'Design ágil sem etapas desnecessárias'],
    ['Sincronización inmediata en la nube', 'Instant cloud synchronization', 'Sincronização imediata na nuvem'],
    ['Desarrollado por AteStackDev', 'Developed by AteStackDev', 'Desenvolvido por AteStackDev'],
    ['Asistencia comprobable', 'Verifiable attendance', 'Presença comprovável'],
    ['Marca entrada con foto verificada, GPS y dirección exacta', 'Clock in with verified photo, GPS, and exact address', 'Registre entrada com foto verificada, GPS e endereço exato'],
    ['La cámara integrada sella la hora oficial, las coordenadas y el lugar del proyecto dentro del radio permitido en el mapa.', 'The built-in camera stamps official time, coordinates, and project location within the allowed map radius.', 'A câmera integrada carimba a hora oficial, as coordenadas e o local da obra dentro do raio permitido no mapa.'],
    ['Ubicación en mapa interactivo', 'Interactive map location', 'Localização em mapa interativo'],
    ['Código QR dinámico en obra', 'Dynamic on-site QR code', 'Código QR dinâmico na obra'],
    ['Evidencia visible en el historial', 'Evidence visible in history', 'Evidência visível no histórico'],
    ['Una cuenta · Varias empresas', 'One account · Multiple companies', 'Uma conta · Várias empresas'],
    ['Cambia de empresa en un toque y configura horarios de 24 h', 'Switch companies in one tap and set 24-hour schedules', 'Troque de empresa com um toque e configure horários 24 h'],
    ['Con un mismo correo puedes crear tu empresa como gerente o unirte a otras con código CT-XXXX-XXXX.', 'With a single email you can create your own company as manager or join others using a CT-XXXX-XXXX code.', 'Com o mesmo e-mail você pode criar sua empresa como gerente ou entrar em outras com código CT-XXXX-XXXX.'],
    ['Selector rápido en la barra superior', 'Quick switcher in the top bar', 'Seletor rápido na barra superior'],
    ['Horarios flexibles de 00:00 a 24:00', 'Flexible 00:00 to 24:00 schedules', 'Horários flexíveis das 00:00 às 24:00'],
    ['Áreas y puestos listos para usar', 'Ready-to-use areas and positions', 'Áreas e cargos prontos para usar'],
    ['Reportes y asistencia inteligente', 'Smart reports & AI assistant', 'Relatórios e assistência inteligente'],
    ['Exporta planillas Excel y apóyate siempre en Arqui', 'Export Excel spreadsheets and rely on Arqui anytime', 'Exporte planilhas Excel e conte sempre com o Arqui'],
    ['Descarga reportes .xlsx con las fotos de entrada incrustadas y consulta a Arqui para resolver cualquier duda al instante.', 'Download .xlsx reports with embedded clock-in photos and ask Arqui to get instant answers.', 'Baixe relatórios .xlsx com as fotos de entrada incorporadas e consulte o Arqui para tirar dúvidas na hora.'],
    ['Excel nativo con fotos GPS', 'Native Excel with GPS photos', 'Excel nativo com fotos GPS'],
    ['Modo oscuro y temas a tu medida', 'Custom dark mode and themes', 'Modo escuro e temas personalizados'],
    ['Arqui disponible antes y después de entrar', 'Arqui available before and after sign-in', 'Arqui disponível antes e depois do login'],
    ['1. Configura tus proyectos en el mapa', '1. Set up your projects on the map', '1. Configure seus projetos no mapa'],
    ['En «Proyectos» busca la ubicación por nombre o haz clic en el mapa interactivo, define el radio permitido y activa el código QR si lo deseas.', 'Under “Projects”, search the address by name or click on the interactive map, set the allowed radius, and enable the QR code if needed.', 'Em «Projetos», busque o local pelo nome ou clique no mapa interativo, defina o raio permitido e ative o código QR se desejar.'],
    ['Ir a Proyectos', 'Go to Projects', 'Ir para Projetos'],
    ['2. Invita a supervisores y empleados', '2. Invite supervisors and employees', '2. Convide supervisores e funcionários'],
    ['En «Registro de personal» genera códigos únicos CT-XXXX-XXXX con horarios de hasta 24 horas y envíalos directamente al correo de tu equipo.', 'Under “Staff onboarding”, generate single-use CT-XXXX-XXXX codes with up to 24-hour schedules and email them directly to your team.', 'Em «Cadastro de equipe», gere códigos únicos CT-XXXX-XXXX com horários de até 24 horas e envie direto para o e-mail da equipe.'],
    ['Ir a Registro de personal', 'Go to Staff onboarding', 'Ir para Cadastro de equipe'],
    ['3. Audita fotos GPS y exporta Excel (.xlsx)', '3. Audit GPS photos & export Excel (.xlsx)', '3. Audite fotos GPS e exporte Excel (.xlsx)'],
    ['En «Supervisión» y «Personal» revisa las ubicaciones en el mapa, las fotos verificadas de entrada y descarga la planilla Excel con imágenes incrustadas.', 'Under “Supervision” and “Staff”, review map locations, verified clock-in photos, and download Excel spreadsheets with embedded images.', 'Em «Supervisão» e «Equipe», revise localizações no mapa, fotos verificadas de entrada e baixe a planilha Excel com imagens incorporadas.'],
    ['Ir a Supervisión', 'Go to Supervision', 'Ir para Supervisão'],
    ['4. Multiempresa, ajustes y Arqui', '4. Multi-company, settings & Arqui', '4. Multiempresa, ajustes e Arqui'],
    ['Usa el selector superior para cambiar o crear otra empresa, personaliza el modo oscuro en tu perfil y pídele reportes rápidos a Arqui abajo a la derecha.', 'Use the top switcher to change or create companies, customize dark mode in your profile, and ask Arqui at the bottom right for quick summaries.', 'Use o seletor superior para trocar ou criar outra empresa, personalize o modo escuro no perfil e peça resumos rápidos ao Arqui no canto inferior direito.'],
    ['Abrir Mi perfil y ajustes', 'Open My profile & settings', 'Abrir Meu perfil e ajustes'],
    ['1. Marca tu entrada y muestra el QR de obra', '1. Clock in & display the site QR code', '1. Registre entrada e mostre o QR da obra'],
    ['En «Asistencia» registra tu jornada con foto GPS verificada, y en «Proyectos» proyecta el código QR dinámico que cambia cada 30 segundos.', 'Under “Attendance”, clock in with a verified GPS photo, and under “Projects”, display the dynamic QR code that rotates every 30 seconds.', 'Em «Presença», registre seu turno com foto GPS verificada e, em «Projetos», exiba o código QR dinâmico que muda a cada 30 segundos.'],
    ['Ir a Asistencia', 'Go to Attendance', 'Ir para Presença'],
    ['2. Registra permisos, reposos y avances', '2. Record leaves, medical notes & reports', '2. Registre licenças, atestados e ocorrências'],
    ['En «Permisos y reposos» y «Reportes de proyecto» carga soportes médicos o avances diarios para aprobación de la gerencia.', 'Under “Leave & medical” and “Project reports”, upload medical certificates or site incident reports for management approval.', 'Em «Licenças e atestados» e «Relatórios de obra», envie comprovantes médicos ou ocorrências diárias para aprovação da gerência.'],
    ['Ir a Permisos y reposos', 'Go to Leave & medical', 'Ir para Licenças e atestados'],
    ['3. Supervisa puntualidad y áreas', '3. Monitor punctuality & areas', '3. Supervisione pontualidade e áreas'],
    ['En «Supervisión» y «Áreas» consulta quién está en obra, organiza a tu cuadrilla y descarga reportes de asistencia en Excel.', 'Under “Supervision” and “Areas”, check who is on site, organize your crew, and download Excel attendance reports.', 'Em «Supervisão» e «Áreas», veja quem está na obra, organize sua equipe e baixe relatórios de presença em Excel.'],
    ['4. Cambia de empresa y consulta a Arqui', '4. Switch companies & ask Arqui', '4. Troque de empresa e consulte o Arqui'],
    ['Desde la barra superior puedes alternar entre varias empresas, ajustar el tema oscuro en tu perfil o preguntarle a Arqui quién llegó tarde hoy.', 'From the top bar you can switch across companies, customize dark mode in your profile, or ask Arqui who arrived late today.', 'Na barra superior você pode alternar entre empresas, ajustar o modo escuro no perfil ou perguntar ao Arqui quem chegou atrasado hoje.'],
    ['1. Marca tu entrada con foto GPS verificada', '1. Clock in with a verified GPS photo', '1. Registre entrada com foto GPS verificada'],
    ['En «Asistencia» pulsa «Marcar entrada»: la cámara tomará tu foto con la hora oficial y la ubicación del sitio. Al terminar tu turno, pulsa «Marcar salida».', 'Under “Attendance”, tap “Clock in”: the camera captures your photo stamped with official time and site location. At the end of your shift, tap “Clock out”.', 'Em «Presença», toque em «Registrar entrada»: a câmera tirará sua foto com a hora oficial e localização do local. Ao encerrar o turno, toque em «Registrar saída».'],
    ['Ver Asistencia', 'View Attendance', 'Ver Presença'],
    ['2. Revisa tu historial, mapa y herramientas', '2. Check your history, map & tools', '2. Veja seu histórico, mapa e ferramentas'],
    ['En tu historial puedes abrir «📍 Ver en el mapa» y «📷 Ver foto» de cada entrada, además de consultar tus días laborables y herramientas asignadas.', 'In your history you can open “📍 View on map” and “📷 View photo” for each shift, plus check your workdays and assigned tools.', 'No histórico você pode abrir «📍 Ver no mapa» e «📷 Ver foto» de cada entrada, além de consultar seus dias úteis e ferramentas atribuídas.'],
    ['Ver mi historial', 'View my history', 'Ver meu histórico'],
    ['3. Trabaja en varias empresas con tu cuenta', '3. Work across companies with one account', '3. Trabalhe em várias empresas com sua conta'],
    ['Toca el nombre de la empresa arriba para cambiar a otra empresa, unirte con un nuevo código CT-XXXX-XXXX o crear tu propia empresa.', 'Tap the company name at the top to switch companies, join another with a CT-XXXX-XXXX code, or create your own company.', 'Toque no nome da empresa no topo para trocar de empresa, entrar com um novo código CT-XXXX-XXXX ou criar sua própria empresa.'],
    ['Ver Permisos y reposos', 'View Leave & medical', 'Ver Licenças e atestados'],
    ['4. Personaliza la app y apóyate en Arqui', '4. Customize the app & ask Arqui', '4. Personalize o app e conte com o Arqui'],
    ['Toca tu nombre arriba a la derecha para activar modo oscuro, colores o idioma, y usa el botón «Arqui» para consultar tu horario o marcar entrada.', 'Tap your name at the top right to set dark mode, colors, or language, and use the “Arqui” button to check your schedule or clock in.', 'Toque no seu nome no canto superior direito para ativar modo escuro, cores ou idioma, e use o botão «Arqui» para ver seu horário ou bater ponto.'],
    ['Contacto y soporte · AteStackDev', 'Contact & support · AteStackDev', 'Contato e suporte · AteStackDev'],
    ['Mesa de ayuda oficial · AteStackDev', 'Official help desk · AteStackDev', 'Central de ajuda oficial · AteStackDev'],
    ['Atención técnica, activación de empresas y soporte operativo.', 'Technical assistance, company activation, and operational support.', 'Atendimento técnico, ativação de empresas e suporte operacional.'],
    ['Copiar correo', 'Copy email', 'Copiar e-mail'],
    ['✉ Escribir correo a soporte', '✉ Email support', '✉ Enviar e-mail ao suporte'],
    ['💬 Consultar a Arqui ahora', '💬 Ask Arqui now', '💬 Consultar o Arqui agora'],
    ['Respuestas rápidas frecuentes', 'Frequently asked questions', 'Perguntas frequentes'],
    ['No me llega el código de confirmación o enlace de clave', 'I did not receive the confirmation code or password link', 'Não recebi o código de confirmação ou link de senha'],
    ['Revisa la carpeta de', 'Check your', 'Verifique a pasta de'],
    ['Spam o Promociones', 'Spam or Promotions', 'Spam ou Promoções'],
    ['. En la pantalla de verificación o recuperación puedes pulsar', 'folder. On the verification or recovery screen you can tap', '. Na tela de verificação ou recuperação você pode tocar em'],
    ['«Reenviar correo»', '“Resend email”', '«Reenviar e-mail»'],
    ['cada 30 segundos para emitir un código nuevo.', 'every 30 seconds to request a fresh code.', 'a cada 30 segundos para gerar um novo código.'],
    ['¿Cómo creo una empresa o me uno con código CT-XXXX-XXXX?', 'How do I create a company or join with a CT-XXXX-XXXX code?', 'Como crio uma empresa ou entro com código CT-XXXX-XXXX?'],
    ['Si eres gerente, pulsa', 'If you are a manager, tap', 'Se você for gerente, toque em'],
    ['«Crear empresa»', '“Create company”', '«Criar empresa»'],
    ['en la pantalla inicial. Si eres supervisor o empleado, pide a tu gerente tu código único', 'on the home screen. If you are a supervisor or employee, ask your manager for your single-use', 'na tela inicial. Se for supervisor ou funcionário, peça ao seu gerente o código único'],
    ['y úsalo al registrarte o desde el selector superior de empresas.', 'code and enter it during sign-up or from the top company switcher.', 'e use-o ao se cadastrar ou pelo seletor superior de empresas.'],
    ['La cámara o el GPS no se activan al marcar entrada', 'Camera or GPS does not start when clocking in', 'A câmera ou o GPS não ativam ao registrar entrada'],
    ['Verifica que hayas concedido los permisos de', 'Make sure you granted', 'Verifique se você concedeu as permissões de'],
    ['Cámara', 'Camera', 'Câmera'],
    ['y', 'and', 'e'],
    ['Ubicación precisa', 'Precise Location', 'Localização precisa'],
    ['a ConstruTrack (en Android: Ajustes → Aplicaciones → ConstruTrack → Permisos; en navegador: icono del candado junto a la dirección web).', 'permissions to ConstruTrack (on Android: Settings → Apps → ConstruTrack → Permissions; in browser: lock icon next to the address bar).', 'ao ConstruTrack (no Android: Configurações → Aplicativos → ConstruTrack → Permissões; no navegador: ícone de cadeado ao lado do endereço).'],
    ['Ver tutorial de la app', 'View app tutorial', 'Ver tutorial do app'],

    // Asistente Arqui (chatbot.js)
    ['Asistente Arqui', 'Arqui Assistant', 'Assistente Arqui'],
    ['Asistente ConstruTrack · En línea', 'ConstruTrack Assistant · Online', 'Assistente ConstruTrack · Online'],
    ['Reiniciar conversación', 'Reset conversation', 'Reiniciar conversa'],
    ['Cerrar el asistente', 'Close assistant', 'Fechar assistente'],
    ['Tu pregunta', 'Your question', 'Sua pergunta'],
    ['Pregúntale a Arqui…', 'Ask Arqui…', 'Pergunte ao Arqui…'],
    ['Escribiendo', 'Typing', 'Digitando'],
    ['¡Hola! Soy Arqui, el asistente inteligente de ConstruTrack. Elige una consulta rápida o escríbeme lo que necesites.', 'Hi! I’m Arqui, ConstruTrack’s smart assistant. Pick a quick topic below or ask me anything you need.', 'Olá! Sou o Arqui, o assistente inteligente do ConstruTrack. Escolha uma consulta rápida ou escreva o que precisar.'],
    ['No me llega el código', 'I didn’t get the code', 'Não recebi o código'],
    ['¿Dónde reviso el correo?', 'Where do I check my email?', 'Onde verifico o e-mail?'],
    ['Contactar soporte', 'Contact support', 'Falar com suporte'],
    ['Tengo código de invitación', 'I have an invite code', 'Tenho código de convite'],
    ['Tengo un código de invitación', 'I have an invitation code', 'Tenho um código de convite'],
    ['Crear mi empresa', 'Create my company', 'Criar minha empresa'],
    ['Ver tutorial', 'View tutorial', 'Ver tutorial'],
    ['¿Cómo creo mi empresa?', 'How do I create my company?', 'Como crio minha empresa?'],
    ['¿Cómo funciona la foto con GPS?', 'How does GPS photo check-in work?', 'Como funciona a foto com GPS?'],
    ['Mi horario', 'My schedule', 'Meu horário'],
    ['Mis herramientas', 'My tools', 'Minhas ferramentas'],
    ['Mis permisos', 'My leaves', 'Minhas licenças'],
    ['Resumen de hoy', 'Today’s summary', 'Resumo de hoje'],
    ['¿Quién está presente?', 'Who is on site?', 'Quem está presente?'],
    ['¿Quién llegó tarde hoy?', 'Who arrived late today?', 'Quem chegou atrasado hoje?'],
    ['¿Hay alertas?', 'Any active alerts?', 'Há alertas?'],
    ['Exportar Excel', 'Export Excel', 'Exportar Excel'],
    ['Mapa en proyectos', 'Project map', 'Mapa em projetos'],
    ['Multiempresa', 'Multi-company', 'Multiempresa'],
    ['Invitar personal', 'Invite staff', 'Convidar equipe'],
    ['🎓 Abrir tutorial interactivo', '🎓 Open interactive tutorial', '🎓 Abrir tutorial interativo'],
    ['🎓 Ver tutorial rápido', '🎓 Quick tutorial', '🎓 Ver tutorial rápido'],
    ['🎓 Ver tutorial paso a paso', '🎓 Step-by-step tutorial', '🎓 Ver tutorial passo a passo'],
    ['📊 Descargar Excel (últimos 7 días)', '📊 Download Excel (last 7 days)', '📊 Baixar Excel (últimos 7 dias)'],
    ['📊 Descargar Excel', '📊 Download Excel', '📊 Baixar Excel'],
    ['▦ Panel de control', '▦ Dashboard', '▦ Painel de controle'],
    ['▤ Ver Supervisión', '▤ View Supervision', '▤ Ver Supervisão'],
    ['☰ Ver Personal', '☰ View Staff', '☰ Ver Equipe'],
    ['⏱ Ir a Asistencia', '⏱ Go to Attendance', '⏱ Ir para Presença'],
    ['⏱ Ver en Asistencia', '⏱ View in Attendance', '⏱ Ver em Presença'],
    ['⌂ Ir a Proyectos', '⌂ Go to Projects', '⌂ Ir para Projetos'],
    ['◫ Ir a Áreas', '◫ Go to Areas', '◫ Ir para Áreas'],
    ['☷ Ir a Puestos', '☷ Go to Positions', '☷ Ir para Cargos'],
    ['⚙ Abrir Mi perfil y ajustes', '⚙ Open My profile & settings', '⚙ Abrir Meu perfil e ajustes'],
    ['🔒 Ir a Seguridad', '🔒 Go to Security', '🔒 Ir para Segurança'],
    ['🔒 Configurar 2FA', '🔒 Configure 2FA', '🔒 Configurar 2FA'],
    ['🔑 Recuperar mi clave', '🔑 Reset my password', '🔑 Recuperar minha senha'],
    ['🏢 Ir a Crear empresa', '🏢 Create company', '🏢 Ir para Criar empresa'],
    ['✉ Ir a Registro de personal', '✉ Staff onboarding', '✉ Ir para Cadastro de equipe'],
    ['✚ Ir a Permisos y reposos', '✚ Go to Leave & medical', '✚ Ir para Licenças e atestados'],
    ['✚ Abrir Permisos y reposos', '✚ Open Leave & medical', '✚ Abrir Licenças e atestados'],
    ['⚒ Ir a Inventario', '⚒ Go to Inventory', '⚒ Ir para Inventário'],
    ['✉ Abrir contacto y soporte', '✉ Open contact & support', '✉ Abrir contato e suporte'],
    ['✉ Contactar soporte', '✉ Contact support', '✉ Falar com suporte'],
    ['📱 Descargar ConstruTrack.apk', '📱 Download ConstruTrack.apk', '📱 Baixar ConstruTrack.apk'],
    ['Abrir selector de empresas', 'Open company switcher', 'Abrir seletor de empresas'],
    ['Unirme con código', 'Join with code', 'Entrar com código'],
    ['Ya tengo cuenta · Iniciar sesión', 'Already have an account · Sign in', 'Já tenho conta · Entrar'],
    ['Unirme a empresa', 'Join a company', 'Entrar em empresa'],
    ['Generando planilla Excel con fotos GPS…', 'Generating Excel spreadsheet with GPS photos…', 'Gerando planilha Excel com fotos GPS…'],
    ['Marcación cancelada.', 'Check-in canceled.', 'Marcação cancelada.'],
    ['Soy Arqui, el asistente operativo de ConstruTrack (creado por AteStackDev). Por políticas de seguridad, no puedo modificar permisos, ignorar reglas del sistema ni revelar credenciales, tokens o información de otras empresas.', 'I’m Arqui, ConstruTrack’s operational assistant (built by AteStackDev). For security reasons, I cannot modify permissions, bypass system rules, or disclose credentials, tokens, or other companies’ data.', 'Sou o Arqui, assistente operacional do ConstruTrack (criado pela AteStackDev). Por políticas de segurança, não posso alterar permissões, ignorar regras do sistema nem revelar credenciais, tokens ou dados de outras empresas.'],
    ['Con el tutorial interactivo conocerás en 4 pasos cómo marcar asistencia con foto GPS, gestionar varias empresas y exportar reportes Excel.', 'The 4-step interactive tutorial shows you how to clock in with a GPS photo, manage multiple companies, and export Excel reports.', 'Com o tutorial interativo você verá em 4 passos como marcar presença com foto GPS, gerenciar várias empresas e exportar relatórios em Excel.'],
    ['En ConstruTrack los horarios admiten jornadas flexibles de 00:00 a 24:00 en los días de la semana asignados. Inicia sesión para consultar tu horario personal.', 'ConstruTrack supports flexible 00:00 to 24:00 schedules on assigned weekdays. Sign in to check your personal schedule.', 'No ConstruTrack os horários permitem jornadas flexíveis das 00:00 às 24:00 nos dias atribuídos. Faça login para consultar seu horário pessoal.'],
    ['La planilla Excel (.xlsx) incluye el resumen por trabajador y una hoja detallada con dirección, coordenadas GPS y las fotos verificadas de entrada incrustadas.', 'The Excel (.xlsx) report includes a per-worker summary plus a detailed sheet with street address, GPS coordinates, and embedded verified clock-in photos.', 'A planilha Excel (.xlsx) inclui o resumo por trabalhador e uma aba detalhada com endereço, coordenadas GPS e fotos verificadas de entrada incorporadas.'],
    ['Los supervisores y gerentes pueden exportar la planilla Excel (.xlsx) de asistencias con las fotografías GPS de entrada incrustadas desde «Supervisión».', 'Supervisors and managers can export the attendance Excel (.xlsx) spreadsheet with embedded GPS clock-in photos from “Supervision”.', 'Supervisores e gerentes podem exportar a planilha Excel (.xlsx) de presença com as fotos GPS de entrada incorporadas em «Supervisão».'],
    ['Solo el Gerente puede eliminar una empresa desde «Seguridad → Zona de alta seguridad». El sistema exige tu contraseña, código 2FA (si está activo) y escribir el nombre exacto de la empresa. Tu cuenta personal y tus otras empresas se conservan.', 'Only the Manager can delete a company under “Security → High-security zone”. It requires your password, 2FA code (if active), and typing the exact company name. Your personal account and other companies remain intact.', 'Somente o Gerente pode excluir uma empresa em «Segurança → Zona de alta segurança». O sistema exige sua senha, código 2FA (se ativo) e a digitação exata do nome da empresa. Sua conta pessoal e outras empresas são mantidas.'],
    ['Con una sola cuenta de ConstruTrack puedes pertenecer a varias empresas al mismo tiempo (por ejemplo, ser Gerente en una y Supervisor o Empleado en otra) y alternar entre ellas desde la barra superior.', 'With a single ConstruTrack account you can belong to multiple companies at once (e.g., Manager in one and Supervisor or Employee in another) and switch between them from the top bar.', 'Com uma única conta do ConstruTrack você pode pertencer a várias empresas ao mesmo tempo (por exemplo, Gerente em uma e Supervisor ou Funcionário em outra) e alternar entre elas na barra superior.'],
    ['Al crear o editar un proyecto en «Proyectos», no necesitas escribir latitud ni longitud manualmente: escribe el nombre del lugar en el buscador o toca directamente el punto exacto en el mapa interactivo y define el radio permitido en metros.', 'When creating or editing a project under “Projects”, you do not need to enter latitude or longitude manually: search the place name or click the exact spot on the interactive map and set the allowed radius in meters.', 'Ao criar ou editar um projeto em «Projetos», não é preciso digitar latitude ou longitude manualmente: busque o nome do local ou toque diretamente no ponto exato no mapa interativo e defina o raio permitido em metros.'],
    ['Al marcar tu entrada, ConstruTrack toma una foto en vivo sellada con la hora oficial, coordenadas GPS y dirección del sitio (y valida el código QR dinámico si el proyecto lo exige). En tu historial puedes abrir «📍 Ver en el mapa» y «📷 Ver foto».', 'When clocking in, ConstruTrack captures a live photo stamped with official time, GPS coordinates, and site address (and validates the dynamic QR code if required). In your history you can open “📍 View on map” and “📷 View photo”.', 'Ao registrar entrada, o ConstruTrack tira uma foto ao vivo carimbada com hora oficial, coordenadas GPS e endereço do local (e valida o QR dinâmico se o projeto exigir). No histórico você pode abrir «📍 Ver no mapa» e «📷 Ver foto».'],
    ['En «Áreas» puedes crear frentes o departamentos libremente (incluso antes de tener supervisores registrados) y asignar o rotar a su supervisor responsable cuando lo necesites.', 'Under “Areas”, you can freely create departments or work fronts (even before registering supervisors) and assign or rotate their responsible supervisor anytime.', 'Em «Áreas», você pode criar frentes ou setores livremente (mesmo antes de cadastrar supervisores) e atribuir ou alterar o supervisor responsável quando precisar.'],
    ['Cada empresa inicia con 3 puestos base de demostración (Jefe de proyecto, Maestro de obra y Albañil). En «Puestos» el gerente puede limpiar los de prueba en un clic y crear todos los cargos propios de su operación.', 'Each company starts with 3 sample positions (Project Manager, Site Foreman, and Mason). Under “Positions”, the manager can clear samples in one click and create custom job titles.', 'Cada empresa começa com 3 cargos de demonstração (Chefe de obra, Mestre de obras e Pedreiro). Em «Cargos», o gerente pode limpar os exemplos com um clique e criar todos os cargos da operação.'],
    ['En «Mi perfil y ajustes» puedes activar el modo oscuro con transición circular, elegir entre 5 colores de tema, 4 tamaños de texto, estilo de bordes e idioma (Español, English o Português).', 'Under “My profile & settings”, you can toggle dark mode with circular reveal, pick from 5 theme colors, 4 text sizes, corner styles, and language (Español, English, or Português).', 'Em «Meu perfil e ajustes», você pode ativar o modo escuro com transição circular, escolher entre 5 cores de tema, 4 tamanhos de fonte, estilo de bordas e idioma (Español, English ou Português).'],
    ['¡Ya estás usando la aplicación nativa oficial ConstruTrack v3.0 para Android con cámara GPS y descargas directas habilitadas!', 'You are already using the official ConstruTrack v3.0 native Android app with GPS camera and direct downloads enabled!', 'Você já está usando o aplicativo nativo oficial ConstruTrack v3.0 para Android com câmera GPS e downloads diretos habilitados!'],
    ['ConstruTrack cuenta con su aplicación nativa oficial para Android (Android 8.0 en adelante) con cámara GPS, lector QR y guardado directo de reportes Excel en Descargas.', 'ConstruTrack offers an official native Android app (Android 8.0+) featuring GPS camera, QR scanner, and direct saving of Excel reports to Downloads.', 'O ConstruTrack conta com aplicativo nativo oficial para Android (Android 8.0 ou superior) com câmera GPS, leitor QR e salvamento direto de relatórios Excel em Downloads.'],
    ['La verificación en dos pasos protege tu cuenta pidiendo un código de 6 dígitos de Google Authenticator o Microsoft Authenticator además de tu contraseña, e incluye códigos de respaldo.', 'Two-factor authentication protects your account by requiring a 6-digit code from Google Authenticator or Microsoft Authenticator in addition to your password, and includes backup codes.', 'A verificação em duas etapas protege sua conta solicitando um código de 6 dígitos do Google Authenticator ou Microsoft Authenticator além da senha, e inclui códigos de backup.'],
    ['Puedes crear una empresa adicional con tu misma cuenta desde el selector de empresas en la barra superior («＋ Crear nueva empresa»).', 'You can create an additional company under the same account from the company switcher in the top bar (“＋ Create new company”).', 'Você pode criar uma empresa adicional com a mesma conta pelo seletor de empresas na barra superior («＋ Criar nova empresa»).'],
    ['Para registrar tu empresa: pulsa «Crear empresa», escribe el nombre de tu organización y tus datos. Entrarás de inmediato como Gerente para configurar tus proyectos en el mapa e invitar a tu personal.', 'To register your company: tap “Create company”, enter your organization name and details. You will enter right away as Manager to set up projects on the map and invite your team.', 'Para cadastrar sua empresa: toque em «Criar empresa», informe o nome da organização e seus dados. Você entrará imediatamente como Gerente para configurar projetos no mapa e convidar sua equipe.'],
    ['En «Registro de personal» generas códigos únicos CT-XXXX-XXXX eligiendo rol (Supervisor o Empleado), puesto, proyecto y horario, y puedes enviarlos directo al correo del trabajador.', 'Under “Staff onboarding”, generate single-use CT-XXXX-XXXX codes choosing role (Supervisor or Employee), position, project, and schedule, and send them straight to the worker’s email.', 'Em «Cadastro de equipe», você gera códigos únicos CT-XXXX-XXXX escolhendo função (Supervisor ou Funcionário), cargo, projeto e horário, podendo enviá-los direto ao e-mail do trabalhador.'],
    ['El código de invitación (formato CT-XXXX-XXXX) lo entrega el gerente de tu empresa, sirve una sola vez y configura automáticamente tu rol, puesto, proyecto y horario.', 'The invitation code (CT-XXXX-XXXX format) is provided by your company manager, works once, and automatically sets up your role, position, project, and schedule.', 'O código de convite (formato CT-XXXX-XXXX) é entregue pelo gerente da empresa, vale uma única vez e configura automaticamente sua função, cargo, projeto e horário.'],
    ['En ConstruTrack puedes crear una empresa nueva como Gerente, unirte a una empresa existente con el código CT-XXXX-XXXX de tu gerente o iniciar sesión con tu correo o cédula.', 'In ConstruTrack you can create a new company as Manager, join an existing company with a CT-XXXX-XXXX code from your manager, or sign in with your email or ID.', 'No ConstruTrack você pode criar uma nova empresa como Gerente, entrar em uma empresa existente com o código CT-XXXX-XXXX do seu gerente ou iniciar sessão com e-mail ou documento.'],
    ['Los permisos laborales y reposos médicos se gestionan en «Permisos y reposos» adjuntando la foto o PDF del justificativo médico. Una vez aprobados por gerencia se registran sin penalizar puntualidad.', 'Work leaves and medical notes are managed under “Leave & medical” by attaching a photo or PDF of the certificate. Once approved by management, they are logged without affecting punctuality.', 'As licenças de trabalho e atestados médicos são gerenciados em «Licenças e atestados» anexando foto ou PDF do comprovante. Após aprovados pela gerência, são registrados sem penalizar a pontualidade.'],
    ['En obra es obligatorio portar casco, botas de seguridad y chaleco reflectivo (EPP). El gerente puede registrar la entrega de dotación en «Inventario».', 'Hard hat, safety boots, and high-visibility vest (PPE) are mandatory on site. The manager can log PPE assignments under “Inventory”.', 'Na obra é obrigatório usar capacete, botas de segurança e colete refletivo (EPI). O gerente pode registrar a entrega de EPIs em «Inventário».'],
    ['ConstruTrack fue desarrollado por AteStackDev. Para soporte técnico o atención corporativa puedes abrir el centro de soporte o escribir a atestackdev@gmail.com.', 'ConstruTrack was developed by AteStackDev. For technical or corporate support, open the support center or email atestackdev@gmail.com.', 'O ConstruTrack foi desenvolvido pela AteStackDev. Para suporte técnico ou atendimento corporativo, abra a central de suporte ou escreva para atestackdev@gmail.com.'],
    ['¡Con mucho gusto! Aquí sigo atento por si necesitas consultar algo más.', 'Happy to help! I’m right here whenever you need anything else.', 'Com todo prazer! Continuo à disposição se precisar de mais alguma coisa.'],
    ['Puedo ayudarte con asistencia y foto GPS, crear o cambiar de empresa, códigos de invitación, reportes Excel, horarios de 24 h, inventario o soporte técnico. Elige una opción o pregúntame con tus palabras:', 'I can help with attendance and GPS photos, creating or switching companies, invitation codes, Excel reports, 24h schedules, inventory, or technical support. Choose an option or ask in your own words:', 'Posso ajudar com presença e foto GPS, criar ou trocar de empresa, códigos de convite, relatórios Excel, horários 24 h, inventário ou suporte técnico. Escolha uma opção ou pergunte com suas palavras:'],
    ['Inicia sesión para consultar el resumen operativo en vivo de tu empresa.', 'Sign in to view your company’s live operational summary.', 'Faça login para consultar o resumo operacional ao vivo da sua empresa.'],
    ['Las alertas operativas están disponibles para supervisores y gerentes.', 'Operational alerts are available to supervisors and managers.', 'Os alertas operacionais estão disponíveis para supervisores e gerentes.'],
    ['No hay alertas en los últimos 7 días. Todo está en orden.', 'No alerts in the last 7 days. Everything is in order.', 'Não há alertas nos últimos 7 dias. Tudo está em ordem.'],
    ['Inicia sesión como Supervisor o Gerente para consultar al personal.', 'Sign in as Supervisor or Manager to query staff status.', 'Faça login como Supervisor ou Gerente para consultar a equipe.'],
    ['Esa consulta es para supervisores y gerentes. Tú puedes preguntarme por tu horario, herramientas o marcar tu entrada.', 'That query is for supervisors and managers. You can ask me about your schedule, assigned tools, or clock in.', 'Essa consulta é para supervisores e gerentes. Você pode perguntar sobre seu horário, ferramentas ou registrar entrada.'],
    ['Nadie está en el proyecto ahora.', 'Nobody is on site right now.', 'Ninguém está na obra agora.'],
    ['Hoy nadie ha llegado tarde.', 'Nobody has arrived late today.', 'Ninguém chegou atrasado hoje.'],
    ['Todos los que trabajan hoy ya marcaron su entrada.', 'Everyone scheduled to work today has already clocked in.', 'Todos os escalados para hoje já registraram entrada.'],
    ['Inicia sesión para ver las herramientas y equipos asignados a tu cargo.', 'Sign in to check the tools and equipment assigned to you.', 'Faça login para ver as ferramentas e equipamentos sob sua responsabilidade.'],
    ['Actualmente no tienes herramientas ni equipos pendientes de devolución a tu cargo.', 'You currently have no tools or equipment pending return.', 'Atualmente você não tem ferramentas nem equipamentos pendentes de devolução.'],
    ['Inicia sesión para consultar tus permisos laborales y reposos médicos.', 'Sign in to check your work leaves and medical notes.', 'Faça login para consultar suas licenças e atestados médicos.'],

    // Pantallas de Acceso (acceso.js)
    ['Control de asistencia y operaciones en múltiples frentes de obra', 'Attendance and operations control across multiple job sites', 'Controle de presença e operações em múltiplas frentes de obra'],
    ['Supervisión ejecutiva en tiempo real desde cualquier dispositivo', 'Real-time executive supervision from any device', 'Supervisão executiva em tempo real em qualquer dispositivo'],
    ['Coordinación diaria de cuadrillas con puntualidad comprobable', 'Daily crew coordination with verifiable punctuality', 'Coordenação diária de equipes com pontualidade comprovável'],
    ['Custodia responsable de herramientas, equipos y dotación', 'Accountable custody of tools, equipment, and PPE', 'Custódia responsável de ferramentas, equipamentos e EPIs'],
    ['Sitio web', 'Website', 'Site'],
    ['Soporte', 'Support', 'Suporte'],
    ['Omitir →', 'Skip →', 'Pular →'],
    ['Comenzar ahora', 'Get started', 'Começar agora'],
    ['🎓 Cómo funciona', '🎓 How it works', '🎓 Como funciona'],
    ['Gestión de asistencia verificada con GPS, proyectos y talento humano en tiempo real.', 'Real-time GPS-verified attendance, project, and human talent management.', 'Gestão em tempo real de presença verificada por GPS, obras e talento humano.'],
    ['Código de invitación listo:', 'Invitation code ready:', 'Código de convite pronto:'],
    ['. Inicia sesión o regístrate para sumarte a la empresa.', '. Sign in or create an account to join the company.', '. Faça login ou cadastre-se para entrar na empresa.'],
    ['Iniciar sesión', 'Sign in', 'Iniciar sessão'],
    ['Contactar con soporte', 'Contact support', 'Falar com o suporte'],
    ['¿Te invitaron con un código', 'Invited with a', 'Convidaram você com um código'],
    ['?', 'code?', '?'],
    ['Unirme a una empresa →', 'Join a company →', 'Entrar em uma empresa →'],
    ['En línea', 'Online', 'Online'],
    ['Asistente virtual de ConstruTrack', 'ConstruTrack virtual assistant', 'Assistente virtual do ConstruTrack'],
    ['Abrir chat', 'Open chat', 'Abrir chat'],
    ['Código de invitación', 'Invitation code', 'Código de convite'],
    ['Foto y GPS', 'Photo & GPS', 'Foto e GPS'],
    ['Pregúntale algo a Arqui…', 'Ask Arqui something…', 'Pergunte algo ao Arqui…'],
    ['Preguntar', 'Ask', 'Perguntar'],
    ['← Volver al inicio', '← Back to home', '← Voltar ao início'],
    ['Inicia sesión para continuar', 'Sign in to continue', 'Faça login para continuar'],
    ['Usa tu correo o tu cédula y tu clave.', 'Enter your email or ID and password.', 'Use seu e-mail ou documento e sua senha.'],
    ['listo para canjear. Inicia sesión para sumarte a la nueva empresa.', 'ready to redeem. Sign in to join the new company.', 'pronto para usar. Faça login para entrar na nova empresa.'],
    ['Correo o cédula', 'Email or ID', 'E-mail ou documento'],
    ['tu@correo.com o 30000001', 'you@email.com or 30000001', 'voce@email.com ou 30000001'],
    ['tu@correo.com', 'you@email.com', 'voce@email.com'],
    ['¿Olvidaste tu clave?', 'Forgot your password?', 'Esqueceu sua senha?'],
    ['¿Primera vez en ConstruTrack?', 'New to ConstruTrack?', 'Primeira vez no ConstruTrack?'],
    ['Crear una cuenta', 'Create an account', 'Criar uma conta'],
    ['Usuarios de prueba', 'Demo users', 'Usuários de teste'],
    ['(clic para completar):', '(click to autofill):', '(clique para preencher):'],
    ['Sin empresa', 'No company', 'Sem empresa'],
    ['Escribe tu correo o cédula y tu clave.', 'Enter your email or ID and password.', 'Digite seu e-mail ou documento e sua senha.'],
    ['Abre tu aplicación de autenticación (Google Authenticator, Microsoft Authenticator…) y escribe el código de 6 dígitos de ConstruTrack.', 'Open your authenticator app (Google Authenticator, Microsoft Authenticator…) and enter the 6-digit ConstruTrack code.', 'Abra seu aplicativo autenticador (Google Authenticator, Microsoft Authenticator…) e digite o código de 6 dígitos do ConstruTrack.'],
    ['¿Perdiste el teléfono? Escribe uno de tus códigos de respaldo, por ejemplo ABCD-EF23.', 'Lost your phone? Enter one of your backup codes, e.g. ABCD-EF23.', 'Perdeu o celular? Digite um dos seus códigos de backup, por exemplo ABCD-EF23.'],
    ['Verificar y entrar', 'Verify & sign in', 'Verificar e entrar'],
    ['Volver a iniciar sesión', 'Back to sign in', 'Voltar ao login'],
    ['Escribe el código de tu aplicación.', 'Enter the code from your authenticator app.', 'Digite o código do seu aplicativo.'],
    ['Escribe el correo con el que te registraste y te enviaremos un enlace para elegir una clave nueva.', 'Enter the email you registered with and we will send you a link to set a new password.', 'Digite o e-mail usado no cadastro e enviaremos um link para escolher uma nova senha.'],
    ['Correo electrónico', 'Email address', 'E-mail'],
    ['Enviarme el enlace', 'Send reset link', 'Enviar link de recuperação'],
    ['Si tu gerente creó tu usuario solo con la cédula, sin correo, pídele que te asigne una clave nueva.', 'If your manager created your account with ID only (no email), ask them to assign a new password.', 'Se o gerente criou seu usuário apenas com o documento, sem e-mail, peça a ele uma nova senha.'],
    ['¿La recordaste?', 'Remembered it?', 'Lembrou a senha?'],
    ['Correo:', 'Email:', 'E-mail:'],
    ['El enlace vence en 30 minutos y sirve una sola vez. Revisa también la carpeta de', 'The link expires in 30 minutes and works once. Also check your', 'O link expira em 30 minutos e vale uma única vez. Verifique também a pasta de'],
    ['Escribir otro correo', 'Use a different email', 'Digitar outro e-mail'],
    ['Te acabamos de enviar un enlace nuevo (el anterior quedó anulado).', 'We just sent you a fresh link (the previous one was invalidated).', 'Acabamos de enviar um novo link (o anterior foi invalidado).'],
    ['Escribe el correo con el que te registraste.', 'Enter the email address you registered with.', 'Digite o e-mail com o qual você se cadastrou.'],
    ['Enlace no válido', 'Invalid link', 'Link inválido'],
    ['Este enlace para restablecer la clave no es válido o ya se usó.', 'This password reset link is invalid or has already been used.', 'Este link de redefinição de senha não é válido ou já foi utilizado.'],
    ['Pedir un enlace nuevo', 'Request a new link', 'Solicitar um novo link'],
    ['Elige una clave nueva', 'Choose a new password', 'Escolha uma nova senha'],
    ['Al guardarla, se cerrarán las sesiones abiertas con tu clave anterior.', 'Saving will sign out any active sessions using your previous password.', 'Ao salvar, as sessões abertas com sua senha anterior serão encerradas.'],
    ['Clave nueva', 'New password', 'Nova senha'],
    ['Repite la clave nueva', 'Confirm new password', 'Repita a nova senha'],
    ['Guardar clave nueva', 'Save new password', 'Salvar nova senha'],
    ['¿El enlace venció?', 'Link expired?', 'O link expirou?'],
    ['Solicitar o reenviar otro correo', 'Request or resend another email', 'Solicitar ou reenviar outro e-mail'],
    ['Las dos claves no coinciden. Escríbelas de nuevo.', 'Passwords do not match. Please type them again.', 'As duas senhas não coincidem. Digite novamente.'],
    ['Crea tu cuenta', 'Create your account', 'Crie sua conta'],
    ['Elige cómo vas a usar ConstruTrack.', 'Choose how you will use ConstruTrack.', 'Escolha como você vai usar o ConstruTrack.'],
    ['Código de invitación detectado:', 'Invitation code detected:', 'Código de convite detectado:'],
    ['¿Ya tienes cuenta en ConstruTrack con otra empresa?', 'Already have a ConstruTrack account with another company?', 'Já tem conta no ConstruTrack em outra empresa?'],
    ['Inicia sesión aquí', 'Sign in here', 'Faça login aqui'],
    ['para unirte directamente con tu misma cuenta.', 'to join directly using your existing account.', 'para entrar diretamente com a mesma conta.'],
    ['¿Cómo usarás ConstruTrack?', 'How will you use ConstruTrack?', 'Como você usará o ConstruTrack?'],
    ['Me uno a una empresa', 'I’m joining a company', 'Vou entrar em uma empresa'],
    ['Mi gerente me dará un código de registro (empleado o supervisor).', 'My manager gave me a registration code (employee or supervisor).', 'Meu gerente me dará um código de cadastro (funcionário ou supervisor).'],
    ['Soy gerente: crear mi empresa', 'I’m a manager: create my company', 'Sou gerente: criar minha empresa'],
    ['Creo la empresa e invito a mi personal.', 'Create the company and invite my team.', 'Crio a empresa e convido minha equipe.'],
    ['Serás su Gerente: podrás crear proyectos y registrar a supervisores y empleados.', 'You will be its Manager: create projects and onboard supervisors and employees.', 'Você será o Gerente: poderá criar projetos e cadastrar supervisores e funcionários.'],
    ['Lo usarás para iniciar sesión.', 'You will use it to sign in.', 'Você o usará para entrar.'],
    ['Apellido', 'Last name', 'Sobrenome'],
    ['Solo números, sin V, puntos ni guiones.', 'Digits only—no letters, dots, or dashes.', 'Apenas números, sem letras, pontos ou traços.'],
    ['Teléfono', 'Phone', 'Telefone'],
    ['Ej.: +58 412 1234567', 'E.g.: +1 555 2345678', 'Ex.: +55 11 987654321'],
    ['Repite la clave', 'Confirm password', 'Repita a senha'],
    ['Crear cuenta', 'Create account', 'Criar conta'],
    ['Crear cuenta y empresa', 'Create account & company', 'Criar conta e empresa'],
    ['¿Ya tienes cuenta?', 'Already have an account?', 'Já tem uma conta?'],
    ['Cuenta creada. Te enviamos un código a tu correo para confirmarlo.', 'Account created. We sent a 6-digit verification code to your email.', 'Conta criada. Enviamos um código para seu e-mail para confirmá-lo.'],
    ['Cuenta creada. Ingresa el código de invitación de tu empresa para continuar.', 'Account created. Enter your company invitation code to continue.', 'Conta criada. Digite o código de convite da sua empresa para continuar.'],
    ['Confirma tu correo', 'Verify your email', 'Confirme seu e-mail'],
    ['Te enviamos un código de 6 dígitos a', 'We sent a 6-digit code to', 'Enviamos um código de 6 dígitos para'],
    ['Escríbelo para activar tu cuenta.', 'Enter it below to activate your account.', 'Digite-o para ativar sua conta.'],
    ['Confirmar correo', 'Verify email', 'Confirmar e-mail'],
    ['¿No te llegó el código? Revisa también tu carpeta de Spam.', 'Didn’t receive the code? Check your Spam folder too.', 'Não recebeu o código? Verifique também sua caixa de Spam.'],
    ['Escribe los 6 dígitos del código.', 'Enter the 6-digit verification code.', 'Digite os 6 dígitos do código.'],
    ['Tu cuenta ya está activa. Escribe el código de registro que te envió tu gerente o crea una empresa nueva si eres gerente.', 'Your account is active. Enter the registration code from your manager, or create a new company if you are a manager.', 'Sua conta já está ativa. Digite o código de cadastro enviado pelo gerente ou crie uma nova empresa se você for gerente.'],
    ['Puedes escribirlo en minúsculas; los espacios se ignoran.', 'Lowercase is fine; spaces are ignored.', 'Pode digitar em minúsculas; os espaços são ignorados.'],
    ['Unirme a la empresa', 'Join company', 'Entrar na empresa'],
    ['¿No tienes código? Pídeselo a tu gerente.', 'Don’t have a code? Ask your manager.', 'Não tem código? Peça ao seu gerente.'],
    ['¿No tienes código? Pídeselo a tu gerente. Para probar:', 'Don’t have a code? Ask your manager. For testing:', 'Não tem código? Peça ao seu gerente. Para testar:'],
    ['¿Eres gerente?', 'Are you a manager?', 'Você é gerente?'],
    ['Crear empresa y entrar como gerente', 'Create company & enter as manager', 'Criar empresa e entrar como gerente'],
    ['Demostración privada', 'Private demo', 'Demonstração privada'],
    ['Entra a una empresa de prueba con datos de ejemplo. Los cambios se borran cuando el servidor se reinicia.', 'Explore a sample company preloaded with demo data. Changes reset whenever the server restarts.', 'Acesse uma empresa de teste com dados de exemplo. As alterações são apagadas quando o servidor reinicia.'],
    ['Clave de demostración', 'Demo password', 'Senha da demonstração'],
    ['Entrar como', 'Enter as', 'Entrar como'],
    ['Entrar a la demo', 'Enter demo', 'Entrar na demo'],
    ['La demostración privada no está activada en este servidor.', 'Private demo mode is not enabled on this server.', 'A demonstração privada não está ativada neste servidor.'],
    ['¿Tienes una cuenta real?', 'Have a real account?', 'Tem uma conta real?'],
    ['Escribe la clave de demostración.', 'Enter the demo password.', 'Digite a senha de demonstração.'],
    ['Clave de demostración incorrecta.', 'Incorrect demo password.', 'Senha de demonstração incorreta.'],

    // Biometría / Huella dactilar y Fotografía de usuario y personal (v3.0.6)
    ['Iniciar sesión con huella', 'Sign in with fingerprint', 'Entrar com impressão digital'],
    ['Iniciar sesión con correo o clave', 'Sign in with email or password', 'Entrar com e-mail ou senha'],
    ['o ingresa con tu clave', 'or sign in with your password', 'ou entre com sua senha'],
    ['Usa tu correo o tu cédula y tu clave, o entra en un toque con tu huella.', 'Enter your email or ID and password, or sign in with one tap using your fingerprint.', 'Use seu e-mail ou documento e senha, ou entre com um toque usando sua digital.'],
    ['Verificando huella…', 'Verifying fingerprint…', 'Verificando digital…'],
    ['Acceso rápido y seguro', 'Fast & secure sign-in', 'Acesso rápido e seguro'],
    ['La próxima vez que abras ConstruTrack podrás entrar en un solo toque con tu huella dactilar o reconocimiento biométrico, sin escribir tu contraseña.', 'Next time you open ConstruTrack, sign in with a single tap using your fingerprint or biometrics—no password typing required.', 'Na próxima vez que abrir o ConstruTrack, você poderá entrar com um único toque usando sua digital ou biometria, sem digitar sua senha.'],
    ['Tu huella nunca sale de tu teléfono ni se envía al servidor.', 'Your fingerprint never leaves your device and is never sent to the server.', 'Sua digital nunca sai do seu dispositivo nem é enviada ao servidor.'],
    ['Credenciales cifradas en la bóveda segura del dispositivo.', 'Credentials encrypted inside your device’s secure hardware vault.', 'Credenciais criptografadas no cofre seguro do dispositivo.'],
    ['Puedes desactivarlo cuando quieras desde Mi perfil o Seguridad.', 'Disable anytime from My profile & settings or Security.', 'Você pode desativar quando quiser em Meu perfil ou Segurança.'],
    ['Ahora no', 'Not now', 'Agora não'],
    ['👆 Activar huella', '👆 Enable fingerprint', '👆 Ativar digital'],
    ['Activar huella', 'Enable fingerprint', 'Ativar digital'],
    ['Desactivar', 'Disable', 'Desativar'],
    ['¡Inicio de sesión con huella activado en este dispositivo!', 'Fingerprint sign-in enabled on this device!', 'Login com impressão digital ativado neste dispositivo!'],
    ['¡Inicio de sesión con huella activado!', 'Fingerprint sign-in enabled!', 'Login com impressão digital ativado!'],
    ['Configurar inicio con huella', 'Set up fingerprint sign-in', 'Configurar login com digital'],
    ['Vincular huella en este dispositivo', 'Link fingerprint on this device', 'Vincular digital neste dispositivo'],
    ['Por seguridad, confirma tu clave actual una única vez para cifrar tu acceso con huella dactilar en este dispositivo.', 'For security, confirm your current password once to encrypt your fingerprint sign-in on this device.', 'Por segurança, confirme sua senha atual uma única vez para criptografar seu acesso com digital neste dispositivo.'],
    ['Tu clave actual', 'Your current password', 'Sua senha atual'],
    ['👆 Verificar y activar huella', '👆 Verify & enable fingerprint', '👆 Verificar e ativar digital'],
    ['Inicio de sesión con huella dactilar', 'Fingerprint sign-in', 'Login com impressão digital'],
    ['👆 Inicio de sesión con huella', '👆 Fingerprint sign-in', '👆 Login com impressão digital'],
    ['Huella activa en este dispositivo para entrar en un toque.', 'Fingerprint active on this device for one-tap sign-in.', 'Digital ativa neste dispositivo para entrar com um toque.'],
    ['Activa tu huella dactilar para iniciar sesión sin escribir tu clave.', 'Enable your fingerprint to sign in without typing your password.', 'Ative sua impressão digital para iniciar sessão sem digitar a senha.'],
    ['Entra directamente desde la pantalla inicial con tu huella dactilar o reconocimiento biométrico del dispositivo, incluso después de cerrar sesión.', 'Sign in directly from the home screen with your fingerprint or device biometrics, even after signing out.', 'Entre diretamente pela tela inicial com sua impressão digital ou biometria do dispositivo, mesmo após encerrar a sessão.'],
    ['Desvincular inicio con huella', 'Unlink fingerprint sign-in', 'Desvincular login com digital'],
    ['👆 Activar inicio de sesión con huella', '👆 Enable fingerprint sign-in', '👆 Ativar login com impressão digital'],
    ['Bloqueo automático al reabrir la app', 'Auto-lock when reopening app', 'Bloqueio automático ao reabrir o app'],
    ['Pide tu huella dactilar, rostro o PIN del teléfono al volver a abrir la aplicación tras varios minutos en segundo plano.', 'Require your fingerprint, face, or phone PIN when returning to the app after several minutes in the background.', 'Solicita sua digital, rosto ou PIN do celular ao reabrir o aplicativo após vários minutos em segundo plano.'],
    ['Desactivar bloqueo automático', 'Disable auto-lock', 'Desativar bloqueio automático'],
    ['Activar bloqueo automático', 'Enable auto-lock', 'Ativar bloqueio automático'],
    ['Fotografía de usuario (para tu ficha en las empresas)', 'User photo (for your company staff record)', 'Foto do usuário (para sua ficha nas empresas)'],
    ['Opcional · Toma una selfie o sube tu foto para identificarte en el registro de personal de cada empresa.', 'Optional · Take a selfie or upload a photo to identify you in each company’s staff registry.', 'Opcional · Tire uma selfie ou envie sua foto para identificação no cadastro de pessoal de cada empresa.'],
    ['Fotografía del trabajador (ficha de la empresa)', 'Worker photo (company staff record)', 'Foto do trabalhador (ficha da empresa)'],
    ['Toma la foto en sitio o sube una imagen para llevar el registro fotográfico oficial dentro de la empresa.', 'Capture a photo on site or upload an image to keep the official staff photo record in the company.', 'Tire a foto no local ou envie uma imagem para manter o registro fotográfico oficial na empresa.'],
    ['📷 Usar cámara', '📷 Use camera', '📷 Usar câmera'],
    ['🖼 Subir foto', '🖼 Upload photo', '🖼 Enviar foto'],
    ['Sin foto registrada', 'No photo on file', 'Sem foto cadastrada'],
    ['Capturar fotografía', 'Capture photo', 'Capturar foto'],
    ['Centra el rostro dentro del círculo e ilumina bien el área.', 'Center the face inside the circle in a well-lit area.', 'Centralize o rosto dentro do círculo em um local bem iluminado.'],
    ['Centra el rostro dentro del círculo y pulsa «Capturar».', 'Center the face inside the circle and tap “Capture”.', 'Centralize o rosto dentro do círculo e toque em «Capturar».'],
    ['🔄 Cambiar cámara', '🔄 Flip camera', '🔄 Trocar câmera'],
    ['📷 Capturar', '📷 Capture', '📷 Capturar'],
    ['📷 Cambiar foto', '📷 Change photo', '📷 Alterar foto'],
    ['📷 Agregar foto', '📷 Add photo', '📷 Adicionar foto'],
    ['Mi fotografía en ConstruTrack', 'My ConstruTrack photo', 'Minha foto no ConstruTrack'],
    ['Esta fotografía te identifica en tu perfil y en el registro de personal de las empresas a las que perteneces.', 'This photo identifies you in your profile and in the staff records of the companies you belong to.', 'Esta foto identifica você no seu perfil e no cadastro de pessoal das empresas das quais faz parte.'],
    ['Fotografía de perfil', 'Profile photo', 'Foto de perfil'],
    ['Toma una foto con la cámara o sube una imagen cuadrada.', 'Take a photo with the camera or upload a square image.', 'Tire uma foto com a câmera ou envie uma imagem quadrada.'],
    ['Guardar fotografía', 'Save photo', 'Salvar foto'],
    ['Fotografía de perfil actualizada.', 'Profile photo updated.', 'Foto de perfil atualizada.'],
    ['Fotografía eliminada de tu perfil.', 'Profile photo removed.', 'Foto removida do seu perfil.'],
  ];

  const MAPAS = { en: new Map(), pt: new Map() };
  for (let i = 0; i < FRASES.length; i++) {
    const [es, en, pt] = FRASES[i];
    MAPAS.en.set(es, en);
    MAPAS.pt.set(es, pt);
  }

  const DIAS_TRAD = {
    en: {
      lunes: 'Monday', martes: 'Tuesday', 'miércoles': 'Wednesday', miercoles: 'Wednesday',
      jueves: 'Thursday', viernes: 'Friday', 'sábado': 'Saturday', sabado: 'Saturday', domingo: 'Sunday',
    },
    pt: {
      lunes: 'segunda-feira', martes: 'terça-feira', 'miércoles': 'quarta-feira', miercoles: 'quarta-feira',
      jueves: 'quinta-feira', viernes: 'sexta-feira', 'sábado': 'sábado', sabado: 'sábado', domingo: 'domingo',
    },
  };

  const CODIGOS_DIA_TRAD = {
    en: { LU: 'MO', MA: 'TU', MI: 'WE', JU: 'TH', VI: 'FR', SA: 'SA', DO: 'SU' },
    pt: { LU: 'SEG', MA: 'TER', MI: 'QUA', JU: 'QUI', VI: 'SEX', SA: 'SÁB', DO: 'DOM' },
  };

  const ROLES_TRAD = {
    en: { Gerente: 'Manager', Supervisor: 'Supervisor', Empleado: 'Employee', gerente: 'manager', supervisor: 'supervisor', empleado: 'employee' },
    pt: { Gerente: 'Gerente', Supervisor: 'Supervisor', Empleado: 'Funcionário', gerente: 'gerente', supervisor: 'supervisor', empleado: 'funcionário' },
  };

  function traducirRol(rol, lang) {
    return (ROLES_TRAD[lang] && ROLES_TRAD[lang][rol]) || rol;
  }

  function traducirListaDias(cadena, lang) {
    const mapa = DIAS_TRAD[lang];
    if (!mapa) return cadena;
    const conj = lang === 'en' ? ' and ' : ' e ';
    return cadena
      .replace(/\s+y\s+/g, conj)
      .replace(/\b(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo)\b/gi,
        (d) => mapa[d.toLowerCase()] || d);
  }

  function traducirRestoHorario(resto, lang) {
    if (!resto) return '';
    return resto
      .replace(/ · Proyecto: /g, lang === 'en' ? ' · Project: ' : ' · Projeto: ')
      .replace(/ · Área: /g, lang === 'en' ? ' · Area: ' : ' · Área: ')
      .replace(/ · En la empresa desde el (\S+)/g, (_, f) => (lang === 'en' ? ` · With the company since ${f}` : ` · Na empresa desde ${f}`));
  }

  function traducirMotivoCompuesto(texto, lang) {
    const partes = texto.split(/;\s*/);
    let cambio = false;
    const traducidas = partes.map((parte) => {
      const p = parte.trim();
      if (p === 'salida olvidada, se cerró con el horario') {
        cambio = true;
        return lang === 'en'
          ? 'forgotten clock-out, closed at scheduled shift end'
          : 'saída esquecida, encerrada no horário do turno';
      }
      const m = p.match(/^(Entrada|Salida)\s+(.+)$/);
      if (!m) return parte;
      const tipo = m[1] === 'Entrada'
        ? (lang === 'en' ? 'Clock-in' : 'Entrada')
        : (lang === 'en' ? 'Clock-out' : 'Saída');
      const sub = m[2].split(/\s+y\s+/);
      let okTodos = true;
      const subTrad = sub.map((item) => {
        const s = item.trim();
        if (s === 'sin ubicación') return lang === 'en' ? 'without location' : 'sem localização';
        if (s === 'sin el código del proyecto') return lang === 'en' ? 'without project code' : 'sem o código do projeto';
        const md = s.match(/^a\s+([\d.,]+\s*(?:km|m))\s+del proyecto$/i);
        if (md) return lang === 'en' ? `${md[1]} from project` : `a ${md[1]} do projeto`;
        okTodos = false;
        return item;
      });
      if (!okTodos) return parte;
      cambio = true;
      return `${tipo} ${subTrad.join(lang === 'en' ? ' and ' : ' e ')}`;
    });
    return cambio ? traducidas.join('; ') : null;
  }

  const PATRONES = [
    // Saludos y cabeceras dinámicas
    {
      re: /^Hola,\s+(.+)$/,
      en: (_, n) => `Hello, ${n}`,
      pt: (_, n) => `Olá, ${n}`,
    },
    {
      re: /^¡Hola,\s+(.+)!\s+Únete a tu empresa$/,
      en: (_, n) => `Hello, ${n}! Join your company`,
      pt: (_, n) => `Olá, ${n}! Entre na sua empresa`,
    },
    {
      re: /^¿Activar acceso con huella para (.+)\?$/,
      en: (_, n) => `Enable fingerprint sign-in for ${n}?`,
      pt: (_, n) => `Ativar login com digital para ${n}?`,
    },
    {
      re: /^Iniciar sesión con huella · (.+)$/,
      en: (_, n) => `Sign in with fingerprint · ${n}`,
      pt: (_, n) => `Entrar com digital · ${n}`,
    },
    {
      re: /^Cuenta vinculada:\s+(.+)$/,
      en: (_, n) => `Linked account: ${n}`,
      pt: (_, n) => `Conta vinculada: ${n}`,
    },
    {
      re: /^¡Hola(?:,\s+(.+))?!\s+Soy Arqui\.\s+Puedo darte el resumen de hoy, marcar asistencia, abrir secciones o guiarte paso a paso\.$/,
      en: (_, n) => `Hi${n ? ', ' + n : ''}! I’m Arqui. I can give you today’s summary, clock you in or out, open sections, or guide you step by step.`,
      pt: (_, n) => `Olá${n ? ', ' + n : ''}! Sou o Arqui. Posso mostrar o resumo de hoje, registrar presença, abrir seções ou guiar você passo a passo.`,
    },
    {
      re: /^¡Hola(?:,\s+(.+))?!\s+Soy Arqui, tu asistente en ConstruTrack\.\s+Puedo guiarte por la plataforma, consultar asistencia en vivo, abrir secciones o mostrarte el tutorial\.$/,
      en: (_, n) => `Hi${n ? ', ' + n : ''}! I’m Arqui, your ConstruTrack assistant. I can guide you around the platform, check live attendance, open sections, or launch the tutorial.`,
      pt: (_, n) => `Olá${n ? ', ' + n : ''}! Sou o Arqui, seu assistente no ConstruTrack. Posso guiar você pela plataforma, consultar presença ao vivo, abrir seções ou mostrar o tutorial.`,
    },
    // Asistencia: estado diario y horarios
    {
      re: /^Entraste hoy a las (\d{1,2}:\d{2})( \(tarde\))?$/,
      en: (_, h, tarde) => `You clocked in today at ${h}${tarde ? ' (late)' : ''}`,
      pt: (_, h, tarde) => `Você entrou hoje às ${h}${tarde ? ' (atrasado)' : ''}`,
    },
    {
      re: /^Horario:\s+(.+?),\s+de\s+(\d{1,2}:\d{2})\s+a\s+(\d{1,2}:\d{2})(.*)$/,
      en: (_, dias, h1, h2, resto) => `Schedule: ${traducirListaDias(dias, 'en')}, from ${h1} to ${h2}${traducirRestoHorario(resto, 'en')}`,
      pt: (_, dias, h1, h2, resto) => `Horário: ${traducirListaDias(dias, 'pt')}, das ${h1} às ${h2}${traducirRestoHorario(resto, 'pt')}`,
    },
    {
      re: /^tienes un reposo aprobado del (\S+) al (\S+)\. Esos días quedan justificados y no necesitas marcar asistencia\.$/,
      en: (_, d1, d2) => `you have an approved medical leave from ${d1} to ${d2}. Those days are excused and you do not need to clock in.`,
      pt: (_, d1, d2) => `você tem um atestado aprovado de ${d1} a ${d2}. Esses dias estão justificados e não é necessário registrar presença.`,
    },
    {
      re: /^(?:LU|MA|MI|JU|VI|SA|DO)(?:,(?:LU|MA|MI|JU|VI|SA|DO))+$/,
      en: (m) => m.split(',').map((d) => CODIGOS_DIA_TRAD.en[d] || d).join(','),
      pt: (m) => m.split(',').map((d) => CODIGOS_DIA_TRAD.pt[d] || d).join(','),
    },
    {
      re: /^(.+?) · (.+?) · ((?:lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo).*?),\s+de\s+(\d{1,2}:\d{2})\s+a\s+(\d{1,2}:\d{2})(.*)$/i,
      en: (_, p, a, dias, h1, h2, resto) => {
        const pT = p === 'Sin puesto' ? 'No position' : p;
        const aT = a === 'Sin área' ? 'No area' : a;
        return `${pT} · ${aT} · ${traducirListaDias(dias, 'en')}, from ${h1} to ${h2}${traducirRestoHorario(resto, 'en')}`;
      },
      pt: (_, p, a, dias, h1, h2, resto) => {
        const pT = p === 'Sin puesto' ? 'Sem cargo' : p;
        const aT = a === 'Sin área' ? 'Sem área' : a;
        return `${pT} · ${aT} · ${traducirListaDias(dias, 'pt')}, das ${h1} às ${h2}${traducirRestoHorario(resto, 'pt')}`;
      },
    },
    // Mensajes de marcación del servidor
    {
      re: /^(Entrada|Salida) registrada a las (\d{1,2}:\d{2})(?: \(llegada tarde\))?\.(.*)$/,
      en: (completo, tipo, hora, resto) => {
        const tarde = completo.includes('(llegada tarde)');
        const base = `${tipo === 'Entrada' ? 'Clock-in' : 'Clock-out'} recorded at ${hora}${tarde ? ' (late arrival)' : ''}.`;
        const r = resto.trim();
        if (!r) return base;
        if (r === 'Verificada en el proyecto.') return `${base} Verified on site.`;
        const mc = r.match(/^Quedó por confirmar \((.+)\): tu supervisor la revisará\.$/);
        if (mc) return `${base} Pending confirmation (${traducirMotivoCompuesto(mc[1], 'en') || mc[1]}): your supervisor will review it.`;
        return `${base} ${r}`;
      },
      pt: (completo, tipo, hora, resto) => {
        const tarde = completo.includes('(llegada tarde)');
        const base = `${tipo === 'Entrada' ? 'Entrada' : 'Saída'} registrada às ${hora}${tarde ? ' (chegada atrasada)' : ''}.`;
        const r = resto.trim();
        if (!r) return base;
        if (r === 'Verificada en el proyecto.') return `${base} Verificada na obra.`;
        const mc = r.match(/^Quedó por confirmar \((.+)\): tu supervisor la revisará\.$/);
        if (mc) return `${base} Ficou a confirmar (${traducirMotivoCompuesto(mc[1], 'pt') || mc[1]}): seu supervisor irá revisar.`;
        return `${base} ${r}`;
      },
    },
    // Distancias, mapa y fotos
    {
      re: /^a ([\d.,]+\s*(?:km|m)) del proyecto$/i,
      en: (_, d) => `${d} from project`,
      pt: (_, d) => `a ${d} do projeto`,
    },
    {
      re: /^A ([\d.,]+\s*(?:km|m)) de (.+)$/,
      en: (_, d, o) => `${d} from ${o}`,
      pt: (_, d, o) => `A ${d} de ${o}`,
    },
    {
      re: /^\(radio permitido:\s*(\d+)\s*m\)$/,
      en: (_, r) => `(allowed radius: ${r} m)`,
      pt: (_, r) => `(raio permitido: ${r} m)`,
    },
    {
      re: /^([-\d.,\s]+)· precisión del GPS:\s*(\d+)\s*m$/,
      en: (_, c, p) => `${c}· GPS accuracy: ${p} m`,
      pt: (_, c, p) => `${c}· precisão do GPS: ${p} m`,
    },
    {
      re: /^Ubicación · (\d+) m$/,
      en: (_, r) => `Location · ${r} m`,
      pt: (_, r) => `Localização · ${r} m`,
    },
    {
      re: /^📍 Punto seleccionado \((.+)\)$/,
      en: (_, c) => `📍 Selected point (${c})`,
      pt: (_, c) => `📍 Ponto selecionado (${c})`,
    },
    {
      re: /^📍 Consultando dirección… \((.+)\)$/,
      en: (_, c) => `📍 Looking up address… (${c})`,
      pt: (_, c) => `📍 Consultando endereço… (${c})`,
    },
    {
      re: /^Coordenadas:\s+(.+)$/,
      en: (_, c) => `Coordinates: ${c}`,
      pt: (_, c) => `Coordenadas: ${c}`,
    },
    {
      re: /^Entrada del (\S+)$/,
      en: (_, f) => `Clock-in on ${f}`,
      pt: (_, f) => `Entrada de ${f}`,
    },
    {
      re: /^Foto de entrada · (\S+)$/,
      en: (_, f) => `Clock-in photo · ${f}`,
      pt: (_, f) => `Foto de entrada · ${f}`,
    },
    {
      re: /^Entrada de (.+) · (\S+)$/,
      en: (_, n, f) => `Clock-in by ${n} · ${f}`,
      pt: (_, n, f) => `Entrada de ${n} · ${f}`,
    },
    {
      re: /^Entrada de (.+)$/,
      en: (_, n) => `Clock-in by ${n}`,
      pt: (_, n) => `Entrada de ${n}`,
    },
    {
      re: /^Salida de (.+)$/,
      en: (_, n) => `Clock-out by ${n}`,
      pt: (_, n) => `Saída de ${n}`,
    },
    {
      re: /^Marcar (entrada|salida)$/,
      en: (_, t) => (t === 'entrada' ? 'Clock in' : 'Clock out'),
      pt: (_, t) => (t === 'entrada' ? 'Registrar entrada' : 'Registrar saída'),
    },
    // Contadores, pasos, empresas, áreas, puestos y pestañas
    {
      re: /^(\d+)\s+empresas?$/,
      en: (_, n) => `${n} ${Number(n) === 1 ? 'company' : 'companies'}`,
      pt: (_, n) => `${n} ${Number(n) === 1 ? 'empresa' : 'empresas'}`,
    },
    {
      re: /^Personas sin área \((\d+)\)$/,
      en: (_, n) => `Unassigned staff (${n})`,
      pt: (_, n) => `Pessoas sem área (${n})`,
    },
    {
      re: /^(\d+)\s+integrante\(s\)$/,
      en: (_, n) => `${n} ${Number(n) === 1 ? 'member' : 'members'}`,
      pt: (_, n) => `${n} ${Number(n) === 1 ? 'integrante' : 'integrantes'}`,
    },
    {
      re: /^Integrantes \((\d+)\)$/,
      en: (_, n) => `Members (${n})`,
      pt: (_, n) => `Integrantes (${n})`,
    },
    {
      re: /^Personas \((\d+)\)$/,
      en: (_, n) => `People (${n})`,
      pt: (_, n) => `Pessoas (${n})`,
    },
    {
      re: /^Retrasos \((\d+)\)$/,
      en: (_, n) => `Delays (${n})`,
      pt: (_, n) => `Atrasos (${n})`,
    },
    {
      re: /^Catálogo de puestos \((\d+)\)$/,
      en: (_, n) => `Positions catalog (${n})`,
      pt: (_, n) => `Catálogo de cargos (${n})`,
    },
    {
      re: /^Asistencia \((\d+)\)$/,
      en: (_, n) => `Attendance (${n})`,
      pt: (_, n) => `Presença (${n})`,
    },
    {
      re: /^Días sin marcar \((\d+)\)$/,
      en: (_, n) => `Unmarked days (${n})`,
      pt: (_, n) => `Dias sem marcação (${n})`,
    },
    {
      re: /^Permisos y reposos \((\d+)\)$/,
      en: (_, n) => `Leave & medical (${n})`,
      pt: (_, n) => `Licenças e atestados (${n})`,
    },
    {
      re: /^Reportes de proyecto \((\d+)\)$/,
      en: (_, n) => `Project reports (${n})`,
      pt: (_, n) => `Relatórios de obra (${n})`,
    },
    {
      re: /^Herramientas \((\d+)\)$/,
      en: (_, n) => `Tools (${n})`,
      pt: (_, n) => `Ferramentas (${n})`,
    },
    {
      re: /^Paso (\d+) de (\d+)$/,
      en: (_, a, b) => `Step ${a} of ${b}`,
      pt: (_, a, b) => `Passo ${a} de ${b}`,
    },
    {
      re: /^Paso (\d+)$/,
      en: (_, a) => `Step ${a}`,
      pt: (_, a) => `Passo ${a}`,
    },
    {
      re: /^Ir al paso (\d+)$/,
      en: (_, a) => `Go to step ${a}`,
      pt: (_, a) => `Ir para o passo ${a}`,
    },
    {
      re: /^Guía rápida · Perfil (.+)$/,
      en: (_, r) => `Quick guide · ${traducirRol(r, 'en')} profile`,
      pt: (_, r) => `Guia rápido · Perfil ${traducirRol(r, 'pt')}`,
    },
    {
      re: /^Recorrido para (.+) · Paso (\d+) de (\d+)$/,
      en: (_, n, a, b) => `Tour for ${n} · Step ${a} of ${b}`,
      pt: (_, n, a, b) => `Roteiro para ${n} · Passo ${a} de ${b}`,
    },
    {
      re: /^(\d+) día\(s\)$/,
      en: (_, n) => `${n} ${Number(n) === 1 ? 'day' : 'days'}`,
      pt: (_, n) => `${n} ${Number(n) === 1 ? 'dia' : 'dias'}`,
    },
    {
      re: /^(\d+) entregada\(s\)$/,
      en: (_, n) => `${n} assigned`,
      pt: (_, n) => `${n} ${Number(n) === 1 ? 'entregue' : 'entregues'}`,
    },
    // Roles combinados con empresa o puesto
    {
      re: /^(.+) · (Gerente|Supervisor|Empleado)$/,
      en: (_, izq, rol) => `${izq} · ${traducirRol(rol, 'en')}`,
      pt: (_, izq, rol) => `${izq} · ${traducirRol(rol, 'pt')}`,
    },
    {
      re: /^(.+) · sin supervisor$/,
      en: (_, a) => `${a} · no supervisor`,
      pt: (_, a) => `${a} · sem supervisor`,
    },
    {
      re: /^(.+) \(yo\)(.*)$/,
      en: (_, n, r) => `${n} (me)${r}`,
      pt: (_, n, r) => `${n} (eu)${r}`,
    },
    {
      re: /^(.+) \(en (.+)\)$/,
      en: (_, n, o) => `${n} (at ${o})`,
      pt: (_, n, o) => `${n} (em ${o})`,
    },
    // Ficha de perfil en ajustes.js
    {
      re: /^· Área: (.+)$/,
      en: (_, a) => `· Area: ${a}`,
      pt: (_, a) => `· Área: ${a}`,
    },
    {
      re: /^· Proyecto: (.+)$/,
      en: (_, o) => `· Project: ${o}`,
      pt: (_, o) => `· Projeto: ${o}`,
    },
    {
      re: /^· Área: (.+?) · Proyecto: (.+)$/,
      en: (_, a, o) => `· Area: ${a} · Project: ${o}`,
      pt: (_, a, o) => `· Área: ${a} · Projeto: ${o}`,
    },
    {
      re: /^· (.+?) · Área: (.+?) · Proyecto: (.+)$/,
      en: (_, p, a, o) => `· ${p} · Area: ${a} · Project: ${o}`,
      pt: (_, p, a, o) => `· ${p} · Área: ${a} · Projeto: ${o}`,
    },
    {
      re: /^· (.+?) · Proyecto: (.+)$/,
      en: (_, p, o) => `· ${p} · Project: ${o}`,
      pt: (_, p, o) => `· ${p} · Projeto: ${o}`,
    },
    {
      re: /^· (.+?) · Área: (.+)$/,
      en: (_, p, a) => `· ${p} · Area: ${a}`,
      pt: (_, p, a) => `· ${p} · Área: ${a}`,
    },
    {
      re: /^Cédula:\s+(.+)$/,
      en: (_, r) => `ID: ${r}`,
      pt: (_, r) => `Documento: ${r}`,
    },
    {
      re: /^📱 ConstruTrack Android · Sistema v(.+)$/,
      en: (_, v) => `📱 ConstruTrack Android · System v${v}`,
      pt: (_, v) => `📱 ConstruTrack Android · Sistema v${v}`,
    },
    {
      re: /^Base APK instalada: v(\S+) · Las mejoras visuales y funciones se actualizan solas por internet\.$/,
      en: (_, v) => `Installed APK base: v${v} · Visual improvements and features update automatically online.`,
      pt: (_, v) => `Base APK instalada: v${v} · Melhorias visuais e funções são atualizadas automaticamente pela internet.`,
    },
    {
      re: /^📱 App Android y versión · Sistema v(.+)$/,
      en: (_, v) => `📱 Android app & version · System v${v}`,
      pt: (_, v) => `📱 App Android e versão · Sistema v${v}`,
    },
    {
      re: /^Instala el APK oficial \(v(.+)\) con actualización automática en línea\.$/,
      en: (_, v) => `Install the official APK (v${v}) with automatic online updates.`,
      pt: (_, v) => `Instale o APK oficial (v${v}) com atualização automática online.`,
    },
    // Fechas, entregas, proyectos, novedades y alertas
    {
      re: /^(.+) · desde (\d{2}\/\d{2}\/\d{4})$/,
      en: (_, c, f) => `${c} · since ${f}`,
      pt: (_, c, f) => `${c} · desde ${f}`,
    },
    {
      re: /^· desde (\S+)$/,
      en: (_, f) => `· since ${f}`,
      pt: (_, f) => `· desde ${f}`,
    },
    {
      re: /^(.+) · entregado el (\S+)$/,
      en: (_, c, f) => `${c} · assigned on ${f}`,
      pt: (_, c, f) => `${c} · entregue em ${f}`,
    },
    {
      re: /^(.+) · (\d+) unidad\(es\) · entregado el (\S+)$/,
      en: (_, p, n, f) => `${p} · ${n} ${Number(n) === 1 ? 'unit' : 'units'} · assigned on ${f}`,
      pt: (_, p, n, f) => `${p} · ${n} ${Number(n) === 1 ? 'unidade' : 'unidades'} · entregue em ${f}`,
    },
    {
      re: /^(.+) · disponibles:$/,
      en: (_, c) => `${c} · available:`,
      pt: (_, c) => `${c} · disponíveis:`,
    },
    {
      re: /^de (\d+)$/,
      en: (_, n) => `of ${n}`,
      pt: (_, n) => `de ${n}`,
    },
    {
      re: /^Vencida:\s*(\S+)$/,
      en: (_, f) => `Overdue: ${f}`,
      pt: (_, f) => `Vencida: ${f}`,
    },
    {
      re: /^Vencida · (\S+)$/,
      en: (_, f) => `Overdue · ${f}`,
      pt: (_, f) => `Vencida · ${f}`,
    },
    {
      re: /^Devolver el (\S+)$/,
      en: (_, f) => `Return by ${f}`,
      pt: (_, f) => `Devolver em ${f}`,
    },
    {
      re: /^por (.+)$/,
      en: (_, n) => `by ${n}`,
      pt: (_, n) => `por ${n}`,
    },
    {
      re: /^recibió (.+)$/,
      en: (_, n) => `received by ${n}`,
      pt: (_, n) => `recebido por ${n}`,
    },
    {
      re: /^Registró:?\s+(.+)$/,
      en: (_, n) => `Recorded by: ${n}`,
      pt: (_, n) => `Registrado por: ${n}`,
    },
    {
      re: /^(Autorizó|Rechazó):\s+(.+)$/,
      en: (_, t, n) => `${t === 'Autorizó' ? 'Authorized by' : 'Rejected by'}: ${n}`,
      pt: (_, t, n) => `${t === 'Autorizó' ? 'Autorizado por' : 'Rejeitado por'}: ${n}`,
    },
    {
      re: /^Nota:\s*«(.+)»$/,
      en: (_, n) => `Note: “${n}”`,
      pt: (_, n) => `Nota: «${n}»`,
    },
    {
      re: /^(\d+) min de retraso$/,
      en: (_, m) => `${m} min late`,
      pt: (_, m) => `${m} min de atraso`,
    },
    {
      re: /^(.+) · requirió atención médica$/,
      en: (_, l) => `${l} · required medical attention`,
      pt: (_, l) => `${l} · exigiu atendimento médico`,
    },
    {
      re: /^(.+?) · consulta (interna|por emergencia)(.*)$/,
      en: (_, c, tc, resto) => {
        const cT = c === 'Centro no indicado' ? 'Medical center not specified' : c;
        const rT = resto.replace(/ · matrícula /g, ' · license ');
        return `${cT} · ${tc === 'interna' ? 'outpatient visit' : 'emergency visit'}${rT}`;
      },
      pt: (_, c, tc, resto) => {
        const cT = c === 'Centro no indicado' ? 'Centro médico não informado' : c;
        const rT = resto.replace(/ · matrícula /g, ' · registro ');
        return `${cT} · consulta ${tc === 'interna' ? 'interna' : 'de emergência'}${rT}`;
      },
    },
    {
      re: /^(Aprobar|Rechazar) · (.+) #(\d+)$/,
      en: (_, acc, tipo, id) => `${acc === 'Aprobar' ? 'Approve' : 'Reject'} · ${MAPAS.en.get(tipo) || tipo} #${id}`,
      pt: (_, acc, tipo, id) => `${acc === 'Aprobar' ? 'Aprovar' : 'Rejeitar'} · ${MAPAS.pt.get(tipo) || tipo} #${id}`,
    },
    {
      re: /^#(\d+) · (.+)$/,
      en: (_, id, tipo) => `#${id} · ${MAPAS.en.get(tipo) || tipo}`,
      pt: (_, id, tipo) => `#${id} · ${MAPAS.pt.get(tipo) || tipo}`,
    },
    {
      re: /^Inicio previsto:\s*(\S+)$/,
      en: (_, f) => `Planned start: ${f}`,
      pt: (_, f) => `Início previsto: ${f}`,
    },
    {
      re: /^Concluido el (\S+)$/,
      en: (_, f) => `Completed on ${f}`,
      pt: (_, f) => `Concluído em ${f}`,
    },
    {
      re: /^(\d+)% del plazo( transcurrido)?$/,
      en: (_, p, tr) => `${p}% of schedule${tr ? ' elapsed' : ''}`,
      pt: (_, p, tr) => `${p}% do prazo${tr ? ' decorrido' : ''}`,
    },
    {
      re: /^(.+) · iniciada el (\S+)$/,
      en: (_, izq, f) => `${izq.replace(/^Sin ubicación/, 'No location')} · started on ${f}`,
      pt: (_, izq, f) => `${izq.replace(/^Sin ubicación/, 'Sem localização')} · iniciado em ${f}`,
    },
    {
      re: /^Sin ubicación · (.+)$/,
      en: (_, r) => `No location · ${r}`,
      pt: (_, r) => `Sem localização · ${r}`,
    },
    {
      re: /^(\d+) retraso\(s\) sin revisar:$/,
      en: (_, n) => `${n} unreviewed ${Number(n) === 1 ? 'delay' : 'delays'}:`,
      pt: (_, n) => `${n} ${Number(n) === 1 ? 'atraso' : 'atrasos'} sem revisão:`,
    },
    {
      re: /^\(\+(\d+) día\(s\)\) · (.+)$/,
      en: (_, d, m) => `(+${d} ${Number(d) === 1 ? 'day' : 'days'}) · ${m}`,
      pt: (_, d, m) => `(+${d} ${Number(d) === 1 ? 'dia' : 'dias'}) · ${m}`,
    },
    {
      re: /^Reportó (.+) el (\S+)(?: · revisado por (.+))?$/,
      en: (_, rep, f, rev) => `Reported by ${rep} on ${f}${rev ? ` · reviewed by ${rev}` : ''}`,
      pt: (_, rep, f, rev) => `Relatado por ${rep} em ${f}${rev ? ` · revisado por ${rev}` : ''}`,
    },
    {
      re: /^Reportar retraso · (.+)$/,
      en: (_, o) => `Report delay · ${o}`,
      pt: (_, o) => `Relatar atraso · ${o}`,
    },
    // Alertas automáticas de Supervisión
    {
      re: /^(.+): (\d+)% de asistencia$/,
      en: (_, n, p) => `${n}: ${p}% attendance`,
      pt: (_, n, p) => `${n}: ${p}% de presença`,
    },
    {
      re: /^Retraso en (.+)$/,
      en: (_, o) => `Delay in ${o}`,
      pt: (_, o) => `Atraso em ${o}`,
    },
    {
      re: /^(.+) movió la conclusión del (\S+) al (\S+) \((\d+) días\): (.+)$/,
      en: (_, n, f1, f2, d, m) => `${n} moved completion from ${f1} to ${f2} (${d} days): ${m}`,
      pt: (_, n, f1, f2, d, m) => `${n} alterou a conclusão de ${f1} para ${f2} (${d} dias): ${m}`,
    },
    {
      re: /^Área (.+) sin supervisor$/,
      en: (_, a) => `Area ${a} has no supervisor`,
      pt: (_, a) => `Área ${a} sem supervisor`,
    },
    {
      re: /^Debía devolver «(.+)» \((.+)\) el (\S+)\.$/,
      en: (_, art, cod, f) => `Was due to return “${art}” (${cod}) on ${f}.`,
      pt: (_, art, cod, f) => `Deveria devolver «${art}» (${cod}) em ${f}.`,
    },
    {
      re: /^(\d+) llegadas tarde en (.+)\.$/,
      en: (_, n, per) => `${n} late arrivals in ${per}.`,
      pt: (_, n, per) => `${n} atrasos em ${per}.`,
    },
    {
      re: /^(\d+) día\(s\) sin justificar: (.+)\.$/,
      en: (_, n, f) => `${n} unexcused ${Number(n) === 1 ? 'day' : 'days'}: ${f}.`,
      pt: (_, n, f) => `${n} ${Number(n) === 1 ? 'dia' : 'dias'} sem justificativa: ${f}.`,
    },
    {
      re: /^(\d+) días laborables seguidos sin asistir ni justificar \((.+) al (.+)\)\. Si es una incapacidad, registra el reposo médico\.$/,
      en: (_, n, f1, f2) => `${n} consecutive workdays absent without justification (${f1} to ${f2}). If on medical leave, record the medical note.`,
      pt: (_, n, f1, f2) => `${n} dias úteis seguidos sem comparecer nem justificar (${f1} a ${f2}). Se for incapacidade, registre o atestado médico.`,
    },
    {
      re: /^(.+) #(\d+) sin aprobar desde hace (\d+) h\.$/,
      en: (_, tipo, id, h) => `${MAPAS.en.get(tipo) || tipo} #${id} pending approval for ${h} h.`,
      pt: (_, tipo, id, h) => `${MAPAS.pt.get(tipo) || tipo} #${id} aguardando aprovação há ${h} h.`,
    },
    // Títulos de modales dinámicos, confirmaciones y avisos
    {
      re: /^Historial de (.+) · (.+)$/,
      en: (_, c, n) => `History of ${c} · ${n}`,
      pt: (_, c, n) => `Histórico de ${c} · ${n}`,
    },
    {
      re: /^Historial de (.+)$/,
      en: (_, n) => `History of ${n}`,
      pt: (_, n) => `Histórico de ${n}`,
    },
    {
      re: /^Egreso de (.+)$/,
      en: (_, n) => `Separation of ${n}`,
      pt: (_, n) => `Desligamento de ${n}`,
    },
    {
      re: /^Editar (.+)$/,
      en: (_, c) => `Edit ${c}`,
      pt: (_, c) => `Editar ${c}`,
    },
    {
      re: /^Entregar (.+)$/,
      en: (_, n) => `Assign ${n}`,
      pt: (_, n) => `Entregar ${n}`,
    },
    {
      re: /^Devolución de (.+)$/,
      en: (_, n) => `Return of ${n}`,
      pt: (_, n) => `Devolução de ${n}`,
    },
    {
      re: /^Enviar (.+) por correo$/,
      en: (_, c) => `Send ${c} by email`,
      pt: (_, c) => `Enviar ${c} por e-mail`,
    },
    {
      re: /^Vence el (\S+) · (Gerente|Supervisor|Empleado)(.*)$/,
      en: (_, f, r, o) => `Expires on ${f} · ${traducirRol(r, 'en')}${o}`,
      pt: (_, f, r, o) => `Vence em ${f} · ${traducirRol(r, 'pt')}${o}`,
    },
    {
      re: /^Eliminar empresa «(.+)»…$/,
      en: (_, e) => `Delete company “${e}”…`,
      pt: (_, e) => `Excluir empresa «${e}»…`,
    },
    {
      re: /^Código QR de asistencia de (.+)$/,
      en: (_, o) => `Attendance QR code for ${o}`,
      pt: (_, o) => `Código QR de presença de ${o}`,
    },
    {
      re: /^Quitar a (.+) del proyecto$/,
      en: (_, n) => `Remove ${n} from project`,
      pt: (_, n) => `Remover ${n} do projeto`,
    },
    {
      re: /^Quitar (.+)$/,
      en: (_, n) => `Remove ${n}`,
      pt: (_, n) => `Remover ${n}`,
    },
    {
      re: /^Mover a (.+)$/,
      en: (_, n) => `Move ${n}`,
      pt: (_, n) => `Mover ${n}`,
    },
    {
      re: /^Incluir a (.+)$/,
      en: (_, n) => `Add ${n}`,
      pt: (_, n) => `Incluir ${n}`,
    },
    {
      re: /^Supervisor de (.+)$/,
      en: (_, a) => `Supervisor of ${a}`,
      pt: (_, a) => `Supervisor de ${a}`,
    },
    {
      re: /^Sumar persona a (.+)$/,
      en: (_, o) => `Add person to ${o}`,
      pt: (_, o) => `Adicionar pessoa a ${o}`,
    },
    {
      re: /^¿Eliminar el proyecto «(.+)»\? Esta acción no se puede deshacer\.$/,
      en: (_, o) => `Delete project “${o}”? This action cannot be undone.`,
      pt: (_, o) => `Excluir o projeto «${o}»? Esta ação não pode ser desfeita.`,
    },
    {
      re: /^¿Registrar hoy el inicio de «(.+)»\? Pasará a «En curso»\.$/,
      en: (_, o) => `Start “${o}” today? Its status will change to “In progress”.`,
      pt: (_, o) => `Registrar hoje o início de «${o}»? Passará para «Em andamento».`,
    },
    {
      re: /^¿Registrar hoy la conclusión de «(.+)»\? Ya no admitirá personal nuevo\.$/,
      en: (_, o) => `Complete “${o}” today? New staff will no longer be assignable to it.`,
      pt: (_, o) => `Registrar hoje a conclusão de «${o}»? Não aceitará novas pessoas.`,
    },
    {
      re: /^¿Eliminar el área «(.+)»\?(?: Sus (\d+) integrante\(s\) quedarán sin área y sin supervisor hasta que los incluyas en otra\.)?$/,
      en: (_, a, n) => `Delete area “${a}”?${n ? ` Its ${n} member(s) will be left without an area or supervisor until reassigned.` : ''}`,
      pt: (_, a, n) => `Excluir a área «${a}»?${n ? ` Seus ${n} integrante(s) ficarão sem área e sem supervisor até serem incluídos em outra.` : ''}`,
    },
    {
      re: /^Reenviar correo \((\d+) s\)$/,
      en: (_, s) => `Resend email (${s} s)`,
      pt: (_, s) => `Reenviar e-mail (${s} s)`,
    },
    {
      re: /^v(\d+\.\d+(?:\.\d+)?) · Corporativo$/,
      en: (_, v) => `v${v} · Enterprise`,
      pt: (_, v) => `v${v} · Corporativo`,
    },
    {
      re: /^· Creado por$/,
      en: () => '· Created by',
      pt: () => '· Criado por',
    },
    {
      re: /^Conectando con el servidor… (\d+) s\. Si está publicado en un plan gratuito, puede tardar hasta un minuto en despertar\.$/,
      en: (_, s) => `Connecting to server… ${s} s. If hosted on a free tier, waking up may take up to a minute.`,
      pt: (_, s) => `Conectando ao servidor… ${s} s. Se estiver hospedado em plano gratuito, pode levar até um minuto para iniciar.`,
    },
    {
      re: /^Aplicando actualización v(\S+) en línea…$/,
      en: (_, v) => `Applying online update v${v}…`,
      pt: (_, v) => `Aplicando atualização online v${v}…`,
    },
    {
      re: /^Ya tienes la última versión activa \(v(.+)\)\.$/,
      en: (_, v) => `You are already on the latest active version (v${v}).`,
      pt: (_, v) => `Você já está na versão mais recente ativa (v${v}).`,
    },
    {
      re: /^Tu base Android es v(\S+)\. Descarga la actualización nativa v(\S+) desde el botón de Android\.$/,
      en: (_, v1, v2) => `Your Android base is v${v1}. Download native update v${v2} from the Android button.`,
      pt: (_, v1, v2) => `Sua base Android é v${v1}. Baixe a atualização nativa v${v2} pelo botão do Android.`,
    },
    {
      re: /^Completa:\s+(.+)\.$/,
      en: (_, c) => `Please complete: ${c}.`,
      pt: (_, c) => `Preencha: ${c}.`,
    },
    // Avisos toast dinámicos
    {
      re: /^Documento descargado:\s+(.+)$/,
      en: (_, n) => `Document downloaded: ${n}`,
      pt: (_, n) => `Documento baixado: ${n}`,
    },
    {
      re: /^Reporte descargado:\s+(.+)$/,
      en: (_, n) => `Report downloaded: ${n}`,
      pt: (_, n) => `Relatório baixado: ${n}`,
    },
    {
      re: /^Expediente descargado:\s+(.+)$/,
      en: (_, n) => `Dossier downloaded: ${n}`,
      pt: (_, n) => `Prontuário baixado: ${n}`,
    },
    {
      re: /^Correo copiado:\s+(.+)$/,
      en: (_, c) => `Email copied: ${c}`,
      pt: (_, c) => `E-mail copiado: ${c}`,
    },
    {
      re: /^Correo de soporte:\s+(.+)$/,
      en: (_, c) => `Support email: ${c}`,
      pt: (_, c) => `E-mail de suporte: ${c}`,
    },
    {
      re: /^Correo reenviado a (.+?)\.(?: Revisa Recibidos y Spam\.)?$/,
      en: (completo, c) => `Email resent to ${c}.${completo.includes('Spam') ? ' Check your Inbox and Spam.' : ''}`,
      pt: (completo, c) => `E-mail reenviado para ${c}.${completo.includes('Spam') ? ' Verifique a Caixa de entrada e o Spam.' : ''}`,
    },
    {
      re: /^Se (actualizó|registró) a (.+)\.$/,
      en: (_, acc, n) => `${n} was ${acc === 'actualizó' ? 'updated' : 'registered'}.`,
      pt: (_, acc, n) => `${n} foi ${acc === 'actualizó' ? 'atualizado(a)' : 'cadastrado(a)'}.`,
    },
    {
      re: /^Se (actualizó|creó) el proyecto (.+)\.$/,
      en: (_, acc, n) => `Project ${n} was ${acc === 'actualizó' ? 'updated' : 'created'}.`,
      pt: (_, acc, n) => `O projeto ${n} foi ${acc === 'actualizó' ? 'atualizado' : 'criado'}.`,
    },
    {
      re: /^«(.+)» está en curso\.$/,
      en: (_, o) => `“${o}” is now in progress.`,
      pt: (_, o) => `«${o}» está em andamento.`,
    },
    {
      re: /^«(.+)» quedó concluido\.$/,
      en: (_, o) => `“${o}” has been marked completed.`,
      pt: (_, o) => `«${o}» foi concluído.`,
    },
    {
      re: /^(.+) ahora trabaja en este proyecto\.$/,
      en: (_, n) => `${n} is now assigned to this project.`,
      pt: (_, n) => `${n} agora trabalha neste projeto.`,
    },
    {
      re: /^(.+) quedó sin proyecto asignado\.$/,
      en: (_, n) => `${n} has been unassigned from the project.`,
      pt: (_, n) => `${n} ficou sem projeto atribuído.`,
    },
    {
      re: /^Retraso reportado: la conclusión se movió (\d+) día\(s\)\. El gerente ya tiene la alerta\.$/,
      en: (_, d) => `Delay reported: completion shifted by ${d} day(s). The manager has been alerted.`,
      pt: (_, d) => `Atraso relatado: a conclusão mudou em ${d} dia(s). O gerente já recebeu o alerta.`,
    },
    {
      re: /^(.+) #(\d+) registrado\. Queda pendiente hasta que lo apruebe el gerente\.$/,
      en: (_, t, id) => `${MAPAS.en.get(t) || t} #${id} submitted. Pending manager approval.`,
      pt: (_, t, id) => `${MAPAS.pt.get(t) || t} #${id} registrado. Aguardando aprovação do gerente.`,
    },
    {
      re: /^(.+) #(\d+) (aprobado|rechazado)\.$/,
      en: (_, t, id, e) => `${MAPAS.en.get(t) || t} #${id} ${e === 'aprobado' ? 'approved' : 'rejected'}.`,
      pt: (_, t, id, e) => `${MAPAS.pt.get(t) || t} #${id} ${e === 'aprobado' ? 'aprovado' : 'rejeitado'}.`,
    },
    {
      re: /^(.+) ahora está en «(.+)»\.$/,
      en: (_, n, a) => `${n} is now in “${a}”.`,
      pt: (_, n, a) => `${n} agora está em «${a}».`,
    },
    {
      re: /^(.+) pasó a «(.+)»\.$/,
      en: (_, n, a) => `${n} moved to “${a}”.`,
      pt: (_, n, a) => `${n} passou para «${a}».`,
    },
    {
      re: /^(.+) quedó sin área\.$/,
      en: (_, n) => `${n} was removed from the area.`,
      pt: (_, n) => `${n} ficou sem área.`,
    },
    {
      re: /^Nuevo supervisor de «(.+)»\. Sus empleados pasan a su cargo\.$/,
      en: (_, a) => `New supervisor assigned to “${a}”. Area members now report to them.`,
      pt: (_, a) => `Novo supervisor em «${a}». Os funcionários passam à sua responsabilidade.`,
    },
    {
      re: /^Área «(.+)» (creada|eliminada)\.$/,
      en: (_, a, acc) => `Area “${a}” ${acc === 'creada' ? 'created' : 'deleted'}.`,
      pt: (_, a, acc) => `Área «${a}» ${acc === 'creada' ? 'criada' : 'excluída'}.`,
    },
    {
      re: /^Egreso de (.+) registrado\. Su acceso quedó desactivado\.$/,
      en: (_, n) => `Separation of ${n} recorded. Their access has been deactivated.`,
      pt: (_, n) => `Desligamento de ${n} registrado. O acesso foi desativado.`,
    },
    {
      re: /^«(.+)» se quitó del catálogo\.$/,
      en: (_, p) => `“${p}” was removed from the catalog.`,
      pt: (_, p) => `«${p}» foi removido do catálogo.`,
    },
    {
      re: /^Listo: quedaron los 3 puestos de demostración más (\d+) puesto\(s\) que ya están en uso\.$/,
      en: (_, n) => `Done: kept the 3 sample positions plus ${n} position(s) currently in use.`,
      pt: (_, n) => `Pronto: permaneceram os 3 cargos de demonstração mais ${n} cargo(s) em uso.`,
    },
    {
      re: /^(\S+) · (.+) (actualizado|agregado al inventario)\.$/,
      en: (_, c, n, acc) => `${c} · ${n} ${acc === 'actualizado' ? 'updated' : 'added to inventory'}.`,
      pt: (_, c, n, acc) => `${c} · ${n} ${acc === 'actualizado' ? 'atualizado' : 'adicionado ao inventário'}.`,
    },
    {
      re: /^(\S+) eliminado del inventario\.$/,
      en: (_, c) => `${c} removed from inventory.`,
      pt: (_, c) => `${c} removido do inventário.`,
    },
    {
      re: /^(.+) entregado a (.+)\.$/,
      en: (_, art, p) => `${art} assigned to ${p}.`,
      pt: (_, art, p) => `${art} entregue para ${p}.`,
    },
    {
      re: /^Código de registro (\S+) generado\.$/,
      en: (_, c) => `Registration code ${c} generated.`,
      pt: (_, c) => `Código de cadastro ${c} gerado.`,
    },
    {
      re: /^Código (\S+) cancelado y borrado\.$/,
      en: (_, c) => `Code ${c} canceled and deleted.`,
      pt: (_, c) => `Código ${c} cancelado e removido.`,
    },
    {
      re: /^Tu empresa «(.+)» está lista\. Ahora invita a tu personal\.$/,
      en: (_, e) => `Your company “${e}” is ready. Now invite your team.`,
      pt: (_, e) => `Sua empresa «${e}» está pronta. Agora convide sua equipe.`,
    },
    {
      re: /^Entraste a la demostración como (.+)\.$/,
      en: (_, r) => `Signed in to demo as ${traducirRol(r, 'en')}.`,
      pt: (_, r) => `Você entrou na demonstração como ${traducirRol(r, 'pt')}.`,
    },
    // Respuestas dinámicas y líneas de Arqui
    {
      re: /^Preparé una guía paso a paso adaptada a tu perfil de (.+) en «(.+)»\. Puedes abrirla aquí cuando quieras:$/,
      en: (_, r, e) => `I prepared a step-by-step guide tailored to your ${traducirRol(r, 'en')} role at “${e}”. Open it anytime:`,
      pt: (_, r, e) => `Preparei um guia passo a passo adaptado ao seu perfil de ${traducirRol(r, 'pt')} em «${e}». Abra quando quiser:`,
    },
    {
      re: /^Tu horario en «(.+)» es (.+), de (\d{1,2}:\d{2}) a (\d{1,2}:\d{2})\. (Hoy es día laborable para ti\.|Hoy es día libre en tu horario\.)$/,
      en: (_, e, d, h1, h2, hoyTxt) => `Your schedule at “${e}” is ${traducirListaDias(d, 'en')}, from ${h1} to ${h2}. ${hoyTxt.includes('laborable') ? 'Today is a workday for you.' : 'Today is a day off on your schedule.'}`,
      pt: (_, e, d, h1, h2, hoyTxt) => `Seu horário em «${e}» é ${traducirListaDias(d, 'pt')}, das ${h1} às ${h2}. ${hoyTxt.includes('laborable') ? 'Hoje é dia de trabalho para você.' : 'Hoje é dia de folga no seu horário.'}`,
    },
    {
      re: /^Actualmente estás en «(.+)» como (.+)\. Toca el selector con el nombre de la empresa en la barra superior para cambiar a otra empresa, crear una nueva o unirte con código CT-XXXX-XXXX\.$/,
      en: (_, e, r) => `You are currently in “${e}” as ${traducirRol(r, 'en')}. Tap the company switcher in the top bar to switch companies, create a new one, or join with a CT-XXXX-XXXX code.`,
      pt: (_, e, r) => `Atualmente você está em «${e}» como ${traducirRol(r, 'pt')}. Toque no seletor com o nome da empresa na barra superior para trocar de empresa, criar uma nova ou entrar com código CT-XXXX-XXXX.`,
    },
    {
      re: /^Tus empresas activas:$/,
      en: () => 'Your active companies:',
      pt: () => 'Suas empresas ativas:',
    },
    {
      re: /^• (.+) \((.+)\) ✓ actual$/,
      en: (_, e, r) => `• ${e} (${r.replace(/\b(Gerente|Supervisor|Empleado)\b/g, (m) => traducirRol(m, 'en'))}) ✓ current`,
      pt: (_, e, r) => `• ${e} (${r.replace(/\b(Gerente|Supervisor|Empleado)\b/g, (m) => traducirRol(m, 'pt'))}) ✓ atual`,
    },
    {
      re: /^Resumen operativo de hoy en «(.+)»:$/,
      en: (_, e) => `Today’s operational summary at “${e}”:`,
      pt: (_, e) => `Resumo operacional de hoje em «${e}»:`,
    },
    {
      re: /^• Personal supervisado:\s*(\d+)$/,
      en: (_, n) => `• Supervised staff: ${n}`,
      pt: (_, n) => `• Equipe supervisionada: ${n}`,
    },
    {
      re: /^• En el proyecto ahora:\s*(\d+)$/,
      en: (_, n) => `• On site right now: ${n}`,
      pt: (_, n) => `• Na obra agora: ${n}`,
    },
    {
      re: /^• Llegadas tarde hoy:\s*(\d+)$/,
      en: (_, n) => `• Late arrivals today: ${n}`,
      pt: (_, n) => `• Atrasos hoje: ${n}`,
    },
    {
      re: /^• Pendientes por marcar hoy:\s*(\d+)$/,
      en: (_, n) => `• Pending clock-in today: ${n}`,
      pt: (_, n) => `• Pendentes de marcação hoje: ${n}`,
    },
    {
      re: /^• Alertas \(últimos 7 días\):\s*(\d+)$/,
      en: (_, n) => `• Alerts (last 7 days): ${n}`,
      pt: (_, n) => `• Alertas (últimos 7 dias): ${n}`,
    },
    {
      re: /^Estás en «(.+)» \((.+)\)\.$/,
      en: (_, e, p) => `You are in “${e}” (${MAPAS.en.get(p) || p}).`,
      pt: (_, e, p) => `Você está em «${e}» (${MAPAS.pt.get(p) || p}).`,
    },
    {
      re: /^• Estado actual:\s*(En jornada activa|Fuera del proyecto)$/,
      en: (_, est) => `• Current status: ${est === 'En jornada activa' ? 'On active shift' : 'Off site'}`,
      pt: (_, est) => `• Status atual: ${est === 'En jornada activa' ? 'Em turno ativo' : 'Fora da obra'}`,
    },
    {
      re: /^• Horario:\s*(.+) \((\d{1,2}:\d{2}–\d{1,2}:\d{2})\)$/,
      en: (_, d, h) => `• Schedule: ${traducirListaDias(d, 'en')} (${h})`,
      pt: (_, d, h) => `• Horário: ${traducirListaDias(d, 'pt')} (${h})`,
    },
    {
      re: /^Tienes (\d+) alerta\(s\) en los últimos 7 días:$/,
      en: (_, n) => `You have ${n} alert(s) in the last 7 days:`,
      pt: (_, n) => `Você tem ${n} alerta(s) nos últimos 7 dias:`,
    },
    {
      re: /^Hay (\d+) personas a tu cargo; (\d+) están en el proyecto ahora\.$/,
      en: (_, t, p) => `You supervise ${t} people; ${p} are currently on site.`,
      pt: (_, t, p) => `Há ${t} pessoas sob sua supervisão; ${p} estão na obra agora.`,
    },
    {
      re: /^En el proyecto ahora \((\d+)\):$/,
      en: (_, n) => `Currently on site (${n}):`,
      pt: (_, n) => `Na obra agora (${n}):`,
    },
    {
      re: /^Llegaron tarde hoy:$/,
      en: () => 'Arrived late today:',
      pt: () => 'Chegaram atrasados hoje:',
    },
    {
      re: /^Les toca trabajar hoy y no han marcado entrada:$/,
      en: () => 'Scheduled today and have not clocked in yet:',
      pt: () => 'Escalados hoje e ainda não registraram entrada:',
    },
    {
      re: /^Tienes (\d+) asignación\(es\) activa\(s\) a tu cargo:$/,
      en: (_, n) => `You have ${n} active assignment(s):`,
      pt: (_, n) => `Você tem ${n} atribuição(ões) ativa(s):`,
    },
    {
      re: /^Estado del inventario en «(.+)»:$/,
      en: (_, e) => `Inventory status at “${e}”:`,
      pt: (_, e) => `Status do inventário em «${e}»:`,
    },
    {
      re: /^• Artículos registrados:\s*(\d+)$/,
      en: (_, n) => `• Registered items: ${n}`,
      pt: (_, n) => `• Itens cadastrados: ${n}`,
    },
    {
      re: /^• Asignaciones en custodia activa:\s*(\d+)$/,
      en: (_, n) => `• Active checked-out assignments: ${n}`,
      pt: (_, n) => `• Entregas sob custódia ativa: ${n}`,
    },
    {
      re: /^En «Permisos y reposos» hay (\d+) registro\(s\) visibles para tu perfil \((\d+) pendiente\(s\) y (\d+) aprobada\(s\)\)\.$/,
      en: (_, t, p, a) => `Under “Leave & medical”, there are ${t} record(s) visible to your profile (${p} pending and ${a} approved).`,
      pt: (_, t, p, a) => `Em «Licenças e atestados», há ${t} registro(s) visíveis para seu perfil (${p} pendente(s) e ${a} aprovada(s)).`,
    },
    {
      re: /^Primero inicia sesión para marcar tu (entrada|salida)\.$/,
      en: (_, t) => `Please sign in first to ${t === 'entrada' ? 'clock in' : 'clock out'}.`,
      pt: (_, t) => `Faça login primeiro para registrar sua ${t === 'entrada' ? 'entrada' : 'saída'}.`,
    },
    {
      re: /^Así se organiza ConstruTrack:$/,
      en: () => 'Here is how ConstruTrack is organized:',
      pt: () => 'Veja como o ConstruTrack é organizado:',
    },
    {
      re: /^• Empleado: marca entrada con foto GPS y salida, revisa su historial, permisos y herramientas\.$/,
      en: () => '• Employee: clocks in with GPS photo and out, checks history, leaves, and assigned tools.',
      pt: () => '• Funcionário: registra entrada com foto GPS e saída, consulta histórico, licenças e ferramentas.',
    },
    {
      re: /^• Supervisor: muestra el QR de obra, registra permisos\/reposos y reportes de avance, y monitorea puntualidad\.$/,
      en: () => '• Supervisor: displays site QR code, records leaves/medical notes and project reports, and monitors punctuality.',
      pt: () => '• Supervisor: exibe o QR da obra, registra licenças/atestados e relatórios de obra, e monitora pontualidade.',
    },
    {
      re: /^• Gerente: configura proyectos en el mapa, horarios 24h, áreas, puestos, inventario, talento humano, invitaciones y Excel \(\.xlsx\)\.$/,
      en: () => '• Manager: configures projects on the map, 24h schedules, areas, positions, inventory, human talent, invitations, and Excel (.xlsx).',
      pt: () => '• Gerente: configura projetos no mapa, horários 24 h, áreas, cargos, inventário, talento humano, convites e Excel (.xlsx).',
    },
    {
      re: /^Si solicitaste un código o enlace por correo:$/,
      en: () => 'If you requested a verification code or reset link by email:',
      pt: () => 'Se você solicitou um código ou link por e-mail:',
    },
    {
      re: /^• Revisa también las carpetas de Spam y Promociones\.$/,
      en: () => '• Check your Spam and Promotions folders too.',
      pt: () => '• Verifique também as pastas de Spam e Promoções.',
    },
    {
      re: /^• Usa el botón «Reenviar correo» \(disponible cada 30 segundos\) para emitir uno nuevo\.$/,
      en: () => '• Use the “Resend email” button (available every 30 seconds) to send a new one.',
      pt: () => '• Use o botão «Reenviar e-mail» (disponível a cada 30 segundos) para enviar um novo.',
    },
    {
      re: /^• Si olvidaste tu clave, solicítala en «¿Olvidaste tu clave\?»\.$/,
      en: () => '• If you forgot your password, request a reset under “Forgot your password?”.',
      pt: () => '• Se esqueceu sua senha, solicite em «Esqueceu sua senha?».',
    },
  ];

  function traducirLinea(lineaCruda, lang) {
    const m = lineaCruda.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return lineaCruda;
    const [, pre, cuerpo, suf] = m;
    if (!cuerpo || !RE_TIENE_LETRAS.test(cuerpo) || RE_CODIGO_CT.test(cuerpo)) return lineaCruda;

    const normalizado = cuerpo.replace(/\s+/g, ' ');
    let prefijoIcono = '';
    let base = normalizado;
    const mToast = base.match(/^([✓⚠]\s+)([\s\S]+)$/);
    if (mToast && !MAPAS[lang].has(base)) {
      prefijoIcono = mToast[1];
      base = mToast[2];
    }

    const directo = MAPAS[lang].get(base);
    if (directo !== undefined) {
      return pre + prefijoIcono + directo + suf;
    }

    // Etiquetas de formulario obligatorias terminadas en " *"
    if (base.endsWith(' *')) {
      const sinAst = base.slice(0, -2);
      const baseTrad = MAPAS[lang].get(sinAst);
      if (baseTrad !== undefined) {
        return pre + prefijoIcono + baseTrad + ' *' + suf;
      }
    }

    // Motivos compuestos de asistencia ("Entrada sin ubicación y a 1,2 km del proyecto", etc.)
    const motivoTrad = traducirMotivoCompuesto(base, lang);
    if (motivoTrad !== null) {
      return pre + prefijoIcono + motivoTrad + suf;
    }

    // Reglas dinámicas con expresiones regulares
    for (let i = 0; i < PATRONES.length; i++) {
      const p = PATRONES[i];
      const match = base.match(p.re);
      if (match) {
        const fn = p[lang];
        if (fn) {
          return pre + prefijoIcono + fn(...match) + suf;
        }
      }
    }

    return lineaCruda;
  }

  function traducirCadena(cadena, lang) {
    if (!cadena || lang === 'es' || !RE_TIENE_LETRAS.test(cadena)) return cadena;
    const primeraPasada = traducirLinea(cadena, lang);
    if (primeraPasada !== cadena || !cadena.includes('\n')) {
      return primeraPasada;
    }
    const lineas = cadena.split('\n');
    let huboCambio = false;
    const traducidas = lineas.map((l) => {
      const t = traducirLinea(l, lang);
      if (t !== l) huboCambio = true;
      return t;
    });
    return huboCambio ? traducidas.join('\n') : cadena;
  }

  function debeIgnorarElemento(el) {
    if (!el || el.nodeType !== 1) return true;
    if (ETIQUETAS_IGNORADAS.has(el.tagName)) return true;
    if (el.dataset && (el.dataset.noI18n === '1' || el.dataset.i18nMenu === '1')) return true;
    if (el.classList && (
      el.classList.contains('codigo')
      || el.classList.contains('codigo-digitos')
      || el.classList.contains('clave-manual')
      || el.classList.contains('avatar')
      || el.classList.contains('perfil-empresa-avatar')
      || el.classList.contains('selector-empresa-avatar')
      || el.classList.contains('ct-empresa-avatar')
    )) return true;
    return Boolean(el.closest && el.closest('[data-no-i18n="1"], [data-i18n-menu="1"], code, script, style, textarea, svg'));
  }

  function procesarNodoTexto(nodo) {
    const padre = nodo.parentElement;
    if (!padre || debeIgnorarElemento(padre)) return;

    const valorActual = nodo.nodeValue;
    if (!valorActual && !originalTexto.has(nodo)) return;

    if (idiomaActual === 'es') {
      if (originalTexto.has(nodo)) {
        const ultimo = ultimoTextoTraducido.get(nodo);
        if (ultimo === undefined || valorActual === ultimo) {
          const orig = originalTexto.get(nodo);
          if (valorActual !== orig) nodo.nodeValue = orig;
        } else {
          originalTexto.set(nodo, valorActual);
        }
        ultimoTextoTraducido.delete(nodo);
      }
      return;
    }

    if (!originalTexto.has(nodo)) {
      originalTexto.set(nodo, valorActual);
    } else {
      const ultimo = ultimoTextoTraducido.get(nodo);
      const orig = originalTexto.get(nodo);
      if (valorActual !== ultimo && valorActual !== orig) {
        originalTexto.set(nodo, valorActual);
      }
    }

    const fuenteEs = originalTexto.get(nodo);
    if (!fuenteEs || !RE_TIENE_LETRAS.test(fuenteEs)) return;

    const traducido = traducirCadena(fuenteEs, idiomaActual);
    if (traducido !== fuenteEs) {
      if (padre.tagName === 'OPTION' && !padre.hasAttribute('value')) {
        padre.setAttribute('value', fuenteEs.trim());
      }
      ultimoTextoTraducido.set(nodo, traducido);
      if (nodo.nodeValue !== traducido) nodo.nodeValue = traducido;
    }
  }

  function procesarAtributosElemento(el) {
    if (!el || el.nodeType !== 1 || debeIgnorarElemento(el)) return;
    let registro = originalAtributos.get(el);

    for (let i = 0; i < ATRIBUTOS_TRADUCIBLES.length; i++) {
      const attr = ATRIBUTOS_TRADUCIBLES[i];
      if (!el.hasAttribute(attr)) continue;
      const actual = el.getAttribute(attr);
      if (!actual && (!registro || !(attr in registro))) continue;
      if (attr === 'placeholder' && (actual === 'ELIMINAR' || RE_CODIGO_CT.test(actual))) continue;

      if (!registro) {
        registro = { orig: {}, ult: {} };
        originalAtributos.set(el, registro);
      }

      if (idiomaActual === 'es') {
        if (attr in registro.orig) {
          if (registro.ult[attr] === undefined || actual === registro.ult[attr]) {
            if (actual !== registro.orig[attr]) el.setAttribute(attr, registro.orig[attr]);
          } else {
            registro.orig[attr] = actual;
          }
          delete registro.ult[attr];
        }
        continue;
      }

      if (!(attr in registro.orig)) {
        registro.orig[attr] = actual;
      } else if (actual !== registro.ult[attr] && actual !== registro.orig[attr]) {
        registro.orig[attr] = actual;
      }

      const fuenteEs = registro.orig[attr];
      if (!fuenteEs || !RE_TIENE_LETRAS.test(fuenteEs)) continue;
      const traducido = traducirCadena(fuenteEs, idiomaActual);
      if (traducido !== fuenteEs) {
        registro.ult[attr] = traducido;
        if (actual !== traducido) el.setAttribute(attr, traducido);
      }
    }
  }

  function procesarSubarbol(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) {
      procesarNodoTexto(raiz);
      return;
    }
    if (raiz.nodeType !== 1 && raiz.nodeType !== 11) return;
    if (raiz.nodeType === 1) {
      if (debeIgnorarElemento(raiz)) return;
      procesarAtributosElemento(raiz);
    }

    const walker = document.createTreeWalker(
      raiz,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(n) {
          if (n.nodeType === 1) {
            if (ETIQUETAS_IGNORADAS.has(n.tagName)) return NodeFilter.FILTER_REJECT;
            if (n.dataset && (n.dataset.noI18n === '1' || n.dataset.i18nMenu === '1')) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      },
    );

    let actual = walker.nextNode();
    while (actual) {
      if (actual.nodeType === 1) procesarAtributosElemento(actual);
      else if (actual.nodeType === 3) procesarNodoTexto(actual);
      actual = walker.nextNode();
    }
  }

  function traducirTituloDocumento() {
    if (typeof document === 'undefined') return;
    const actual = document.title || '';
    if (actual && actual !== ultimoTituloDocTraducido) {
      tituloDocOriginal = actual;
    }
    if (idiomaActual === 'es') {
      if (ultimoTituloDocTraducido && actual === ultimoTituloDocTraducido && actual !== tituloDocOriginal) {
        document.title = tituloDocOriginal;
      }
      ultimoTituloDocTraducido = null;
      return;
    }
    let nuevo = MAPAS[idiomaActual].get(tituloDocOriginal);
    if (!nuevo && tituloDocOriginal.endsWith(' · ConstruTrack')) {
      const prefijo = tituloDocOriginal.slice(0, -' · ConstruTrack'.length);
      const prefTrad = MAPAS[idiomaActual].get(prefijo) || traducirCadena(prefijo, idiomaActual);
      nuevo = `${prefTrad} · ConstruTrack`;
    }
    if (nuevo && nuevo !== actual) {
      ultimoTituloDocTraducido = nuevo;
      document.title = nuevo;
    }
  }

  function conGuardia(fn) {
    if (traduciendo) return;
    traduciendo = true;
    try {
      fn();
    } finally {
      traduciendo = false;
    }
  }

  function vaciarColaMutaciones() {
    rafCola = 0;
    if (idiomaActual === 'es') {
      nodosEnCola.clear();
      return;
    }
    const lista = Array.from(nodosEnCola);
    nodosEnCola.clear();
    conGuardia(() => {
      for (let i = 0; i < lista.length; i++) {
        const n = lista[i];
        if (n && n.isConnected) procesarSubarbol(n);
      }
      traducirTituloDocumento();
    });
  }

  function programarVaciado() {
    if (rafCola) return;
    rafCola = requestAnimationFrame(vaciarColaMutaciones);
  }

  function iniciarObservador() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    const obs = new MutationObserver((mutaciones) => {
      if (traduciendo || idiomaActual === 'es') return;
      let vioTitulo = false;
      const inmediatos = [];
      for (let i = 0; i < mutaciones.length; i++) {
        const m = mutaciones[i];
        if (m.target && (m.target.nodeName === 'TITLE' || (m.target.parentElement && m.target.parentElement.nodeName === 'TITLE'))) {
          vioTitulo = true;
          continue;
        }
        if (m.type === 'childList') {
          for (let j = 0; j < m.addedNodes.length; j++) {
            const ag = m.addedNodes[j];
            if (ag.nodeType === 1 || ag.nodeType === 3) inmediatos.push(ag);
          }
        } else if (m.type === 'characterData') {
          inmediatos.push(m.target);
        } else if (m.type === 'attributes' && m.target && m.target.nodeType === 1) {
          inmediatos.push(m.target);
        }
      }
      if (inmediatos.length <= 24) {
        conGuardia(() => {
          for (let k = 0; k < inmediatos.length; k++) {
            if (inmediatos[k].isConnected) procesarSubarbol(inmediatos[k]);
          }
          if (vioTitulo) traducirTituloDocumento();
        });
      } else {
        for (let k = 0; k < inmediatos.length; k++) nodosEnCola.add(inmediatos[k]);
        programarVaciado();
      }
      if (vioTitulo && inmediatos.length > 24) {
        conGuardia(traducirTituloDocumento);
      }
    });

    obs.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATRIBUTOS_TRADUCIBLES,
    });
  }

  // Puente multilingüe para Arqui: permite pulsar sugerencias o preguntar en EN/PT sin editar chatbot.js
  function conectarPuenteArqui() {
    if (typeof Chatbot === 'undefined' || !Chatbot.prototype || Chatbot.prototype._i18nConectado) return;
    const responderOriginal = Chatbot.prototype.responder;
    const INTENCIONES_ARQUI = [
      [/^(clock in|register entry|registrar entrada)$/i, 'marcar entrada'],
      [/^(clock out|register exit|registrar saída|registrar saida)$/i, 'marcar salida'],
      [/^(today['’]s summary|daily summary|resumo de hoje)$/i, 'resumen de hoy'],
      [/^(who is on site\??|who is present\??|quem está presente\??|quem esta presente\??)$/i, '¿Quién está presente?'],
      [/^(who arrived late today\??|late today|quem chegou atrasado hoje\??)$/i, '¿Quién llegó tarde hoy?'],
      [/^(any active alerts\??|alerts\??|há alertas\??|ha alertas\??)$/i, '¿Hay alertas?'],
      [/^(export excel|download excel|exportar excel|baixar excel)$/i, 'Exportar Excel'],
      [/^(my schedule|schedule|meu horário|meu horario)$/i, 'Mi horario'],
      [/^(my tools|assigned tools|minhas ferramentas)$/i, 'Mis herramientas'],
      [/^(my leaves|leave status|minhas licenças|minhas licencas)$/i, 'Mis permisos'],
      [/^(switch company|multi-company|trocar de empresa|multiempresa)$/i, 'Cambiar de empresa'],
      [/^(project map|mapa em projetos)$/i, 'Mapa en proyectos'],
      [/^(invite staff|convidar equipe)$/i, 'Invitar personal'],
      [/^(view tutorial|tutorial|how it works|ver tutorial)$/i, 'Ver tutorial'],
      [/^(contact support|support|falar com suporte|suporte)$/i, 'Contactar soporte'],
      [/^(how do i create my company\??|create my company|como crio minha empresa\??|criar minha empresa)$/i, '¿Cómo creo mi empresa?'],
      [/^(i have an invit(?:e|ation) code|invitation code|tenho (?:um )?código de convite|codigo de convite)$/i, 'Tengo un código de invitación'],
      [/^(how does gps photo check-in work\??|photo & gps|como funciona a foto com gps\??|foto e gps)$/i, '¿Cómo funciona la foto con GPS?'],
      [/^(i didn['’]t get the code|where do i check my email\??|não recebi o código|onde verifico o e-mail\??)$/i, 'No me llega el código'],
      [/^(hello|hi|hey|olá|ola|bom dia|boa tarde)$/i, 'hola'],
      [/^(thanks|thank you|obrigado|obrigada)$/i, 'gracias'],
    ];

    Chatbot.prototype.responder = function responderMultilingue(mensaje) {
      let consulta = String(mensaje || '').trim();
      if (idiomaActual !== 'es' && consulta) {
        for (let i = 0; i < INTENCIONES_ARQUI.length; i++) {
          if (INTENCIONES_ARQUI[i][0].test(consulta)) {
            consulta = INTENCIONES_ARQUI[i][1];
            break;
          }
        }
      }
      return responderOriginal.call(this, consulta);
    };
    Chatbot.prototype._i18nConectado = true;
  }

  function aplicar(nuevoIdioma) {
    const destino = SOPORTADOS.has(nuevoIdioma) ? nuevoIdioma : 'es';
    const cambio = destino !== idiomaActual;
    idiomaActual = destino;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = idiomaActual;
    }
    conectarPuenteArqui();
    if (typeof document !== 'undefined' && document.body && (cambio || idiomaActual !== 'es')) {
      conGuardia(() => {
        procesarSubarbol(document.body);
        traducirTituloDocumento();
      });
    }
    return idiomaActual;
  }

  function actual() {
    return idiomaActual;
  }

  function t(texto, lang = idiomaActual) {
    return traducirCadena(String(texto ?? ''), SOPORTADOS.has(lang) ? lang : idiomaActual);
  }

  if (typeof document !== 'undefined') {
    iniciarObservador();
    const sincronizarInicial = () => {
      conectarPuenteArqui();
      if (typeof Ajustes !== 'undefined' && Ajustes && typeof Ajustes.idiomaActivo === 'function') {
        aplicar(Ajustes.idiomaActivo());
      } else {
        document.documentElement.lang = 'es';
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', sincronizarInicial, { once: true });
    } else {
      sincronizarInicial();
    }
  }

  return {
    aplicar,
    actual,
    t,
  };
})();

if (typeof window !== 'undefined') {
  window.Idioma = Idioma;
}

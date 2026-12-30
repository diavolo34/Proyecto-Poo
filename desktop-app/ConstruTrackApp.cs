using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("ConstruTrack Desktop")]
[assembly: AssemblyDescription("Aplicacion de escritorio oficial de ConstruTrack para control de asistencia, proyectos y personal en obra.")]
[assembly: AssemblyConfiguration("Release")]
[assembly: AssemblyCompany("AteStackDev")]
[assembly: AssemblyProduct("ConstruTrack")]
[assembly: AssemblyCopyright("Copyright (c) 2026 AteStackDev. Todos los derechos reservados.")]
[assembly: AssemblyTrademark("ConstruTrack by AteStackDev")]
[assembly: AssemblyVersion("3.1.0.0")]
[assembly: AssemblyFileVersion("3.1.0.0")]

namespace ConstruTrackDesktop
{
    internal static class Program
    {
        internal const string VersionActual = "3.1.0";
        internal const string UrlPrimaria = "https://diavolo34.github.io/Proyecto-Poo/app.html";
        internal const string UrlRespaldo = "https://construtrack-api.onrender.com/app.html";
        internal const string UrlPortada = "https://diavolo34.github.io/Proyecto-Poo/";

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static void Main(string[] args)
        {
            try { SetProcessDPIAware(); } catch { }
            try
            {
                // Activar TLS 1.2 y TLS 1.3 (si disponible) en Windows 10 y Windows 11
                ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072;
                try { ServicePointManager.SecurityProtocol |= (SecurityProtocolType)12288; } catch { }
            }
            catch { }

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool modoPanel = false;
            bool soloInstalar = false;
            if (args != null)
            {
                foreach (string a in args)
                {
                    if (string.Equals(a, "--panel", StringComparison.OrdinalIgnoreCase)) modoPanel = true;
                    if (string.Equals(a, "--instalar", StringComparison.OrdinalIgnoreCase)) soloInstalar = true;
                }
            }

            string rutaInstalada = AsegurarInstalacionLocal(crearAccesosDirectosSiPrimeraVez: true);
            if (soloInstalar)
            {
                CrearAccesosDirectos(rutaInstalada);
                MessageBox.Show(
                    "ConstruTrack Desktop v" + VersionActual + " quedó instalado correctamente.\n\nSe creó el acceso directo oficial en tu Escritorio y en el Menú Inicio.",
                    "ConstruTrack · AteStackDev",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information);
                return;
            }

            Application.Run(new VentanaArranque(rutaInstalada, modoPanel));
        }

        internal static string DirectorioInstalacion()
        {
            string baseLocal = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            return Path.Combine(baseLocal, "AteStackDev", "ConstruTrack");
        }

        internal static string AsegurarInstalacionLocal(bool crearAccesosDirectosSiPrimeraVez)
        {
            string exeActual = Assembly.GetExecutingAssembly().Location;
            try
            {
                string dirDestino = DirectorioInstalacion();
                Directory.CreateDirectory(dirDestino);
                string exeDestino = Path.Combine(dirDestino, "ConstruTrack_PC.exe");
                string marcador = Path.Combine(dirDestino, "instalado_v" + VersionActual + ".ok");

                if (!string.Equals(Path.GetFullPath(exeActual), Path.GetFullPath(exeDestino), StringComparison.OrdinalIgnoreCase))
                {
                    File.Copy(exeActual, exeDestino, true);
                }

                if (crearAccesosDirectosSiPrimeraVez && !File.Exists(marcador))
                {
                    CrearAccesosDirectos(exeDestino);
                    File.WriteAllText(marcador, DateTime.UtcNow.ToString("o"));
                }
                return File.Exists(exeDestino) ? exeDestino : exeActual;
            }
            catch
            {
                return exeActual;
            }
        }

        internal static bool CrearAccesosDirectos(string rutaExe)
        {
            bool exito = false;
            try
            {
                string escritorio = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
                if (!string.IsNullOrEmpty(escritorio) && Directory.Exists(escritorio))
                {
                    CrearLnk(Path.Combine(escritorio, "ConstruTrack.lnk"), rutaExe);
                    exito = true;
                }
            }
            catch { }

            try
            {
                string menuInicio = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
                if (!string.IsNullOrEmpty(menuInicio) && Directory.Exists(menuInicio))
                {
                    CrearLnk(Path.Combine(menuInicio, "ConstruTrack.lnk"), rutaExe);
                    exito = true;
                }
            }
            catch { }
            return exito;
        }

        private static void CrearLnk(string rutaLnk, string rutaExe)
        {
            Type tipoShell = Type.GetTypeFromProgID("WScript.Shell");
            if (tipoShell == null) return;
            object shell = Activator.CreateInstance(tipoShell);
            object lnk = tipoShell.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { rutaLnk });
            Type tipoLnk = lnk.GetType();
            tipoLnk.InvokeMember("TargetPath", BindingFlags.SetProperty, null, lnk, new object[] { rutaExe });
            tipoLnk.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, lnk, new object[] { Path.GetDirectoryName(rutaExe) });
            tipoLnk.InvokeMember("Description", BindingFlags.SetProperty, null, lnk, new object[] { "ConstruTrack · Control de Asistencia y Gestión de Obras (AteStackDev)" });
            tipoLnk.InvokeMember("IconLocation", BindingFlags.SetProperty, null, lnk, new object[] { rutaExe + ",0" });
            tipoLnk.InvokeMember("Save", BindingFlags.InvokeMethod, null, lnk, null);
        }

        internal static string ResolverUrlActiva()
        {
            if (UrlResponde(UrlPrimaria, 2600)) return UrlPrimaria;
            if (UrlResponde(UrlRespaldo, 4000)) return UrlRespaldo;
            return UrlPrimaria;
        }

        private static bool UrlResponde(string url, int timeoutMs)
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
                req.Method = "HEAD";
                req.Timeout = timeoutMs;
                req.ReadWriteTimeout = timeoutMs;
                req.UserAgent = "ConstruTrackDesktop/" + VersionActual + " (Windows NT; AteStackDev)";
                req.AllowAutoRedirect = true;
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    int code = (int)resp.StatusCode;
                    return code >= 200 && code < 400;
                }
            }
            catch
            {
                return false;
            }
        }

        internal static string BuscarMotorVentanaApp()
        {
            string[] candidatos = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                LeerAppPathRegistro("msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe"),
                LeerAppPathRegistro("chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"BraveSoftware\Brave-Browser\Application\brave.exe"),
                LeerAppPathRegistro("brave.exe")
            };

            foreach (string ruta in candidatos)
            {
                if (!string.IsNullOrEmpty(ruta) && File.Exists(ruta))
                {
                    return ruta;
                }
            }
            return null;
        }

        private static string LeerAppPathRegistro(string nombreExe)
        {
            string subClave = @"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + nombreExe;
            try
            {
                using (RegistryKey k = Registry.LocalMachine.OpenSubKey(subClave))
                {
                    if (k != null)
                    {
                        object v = k.GetValue(null);
                        if (v != null) return v.ToString().Trim('"');
                    }
                }
            }
            catch { }
            try
            {
                using (RegistryKey k = Registry.CurrentUser.OpenSubKey(subClave))
                {
                    if (k != null)
                    {
                        object v = k.GetValue(null);
                        if (v != null) return v.ToString().Trim('"');
                    }
                }
            }
            catch { }
            return null;
        }

        internal static bool AbrirEnVentanaDedicada(string url)
        {
            string motor = BuscarMotorVentanaApp();
            if (!string.IsNullOrEmpty(motor))
            {
                try
                {
                    string perfil = Path.Combine(DirectorioInstalacion(), "PerfilApp");
                    Directory.CreateDirectory(perfil);
                    string argumentos = string.Format(
                        "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1280,820 --no-first-run --no-default-browser-check",
                        url, perfil);

                    ProcessStartInfo psi = new ProcessStartInfo(motor, argumentos);
                    psi.UseShellExecute = false;
                    Process.Start(psi);
                    return true;
                }
                catch { }
            }

            try
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                return true;
            }
            catch
            {
                return false;
            }
        }
    }

    internal sealed class VentanaArranque : Form
    {
        private readonly string rutaInstalada;
        private readonly bool modoPanel;
        private readonly Label lblEstado;
        private readonly Button btnAbrir;
        private readonly Button btnAcceso;

        public VentanaArranque(string rutaInstalada, bool modoPanel)
        {
            this.rutaInstalada = rutaInstalada;
            this.modoPanel = modoPanel;

            Text = "ConstruTrack Desktop v" + Program.VersionActual + " · AteStackDev";
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(470, modoPanel ? 275 : 215);
            BackColor = Color.FromArgb(15, 23, 42);
            ForeColor = Color.FromArgb(248, 250, 252);

            try
            {
                Icon icono = Icon.ExtractAssociatedIcon(Assembly.GetExecutingAssembly().Location);
                if (icono != null) Icon = icono;
            }
            catch { }

            Panel barraSuperior = new Panel();
            barraSuperior.Dock = DockStyle.Top;
            barraSuperior.Height = 5;
            barraSuperior.BackColor = Color.FromArgb(224, 122, 31);
            Controls.Add(barraSuperior);

            Label lblMarca = new Label();
            lblMarca.Text = "ConstruTrack";
            lblMarca.Font = new Font("Segoe UI", 20F, FontStyle.Bold);
            lblMarca.ForeColor = Color.White;
            lblMarca.AutoSize = true;
            lblMarca.Location = new Point(28, 26);
            Controls.Add(lblMarca);

            Label lblSub = new Label();
            lblSub.Text = "Escritorio para Windows · v" + Program.VersionActual + " · by AteStackDev";
            lblSub.Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
            lblSub.ForeColor = Color.FromArgb(253, 186, 116);
            lblSub.AutoSize = true;
            lblSub.Location = new Point(30, 64);
            Controls.Add(lblSub);

            lblEstado = new Label();
            lblEstado.Text = "Conectando con el espacio corporativo seguro...";
            lblEstado.Font = new Font("Segoe UI", 10F, FontStyle.Regular);
            lblEstado.ForeColor = Color.FromArgb(203, 213, 225);
            lblEstado.AutoSize = false;
            lblEstado.Size = new Size(414, 44);
            lblEstado.Location = new Point(30, 100);
            Controls.Add(lblEstado);

            btnAbrir = new Button();
            btnAbrir.Text = "Abrir ConstruTrack";
            btnAbrir.Font = new Font("Segoe UI", 10F, FontStyle.Bold);
            btnAbrir.BackColor = Color.FromArgb(224, 122, 31);
            btnAbrir.ForeColor = Color.White;
            btnAbrir.FlatStyle = FlatStyle.Flat;
            btnAbrir.FlatAppearance.BorderSize = 0;
            btnAbrir.Size = new Size(195, 40);
            btnAbrir.Location = new Point(30, 158);
            btnAbrir.Cursor = Cursors.Hand;
            btnAbrir.Visible = modoPanel;
            btnAbrir.Click += delegate
            {
                lblEstado.Text = "Iniciando ventana dedicada de ConstruTrack...";
                ThreadPool.QueueUserWorkItem(delegate { LanzarYCerrar(false); });
            };
            Controls.Add(btnAbrir);

            btnAcceso = new Button();
            btnAcceso.Text = "Crear icono en Escritorio";
            btnAcceso.Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
            btnAcceso.BackColor = Color.FromArgb(30, 41, 59);
            btnAcceso.ForeColor = Color.FromArgb(226, 232, 240);
            btnAcceso.FlatStyle = FlatStyle.Flat;
            btnAcceso.FlatAppearance.BorderColor = Color.FromArgb(71, 85, 105);
            btnAcceso.Size = new Size(205, 40);
            btnAcceso.Location = new Point(237, 158);
            btnAcceso.Cursor = Cursors.Hand;
            btnAcceso.Visible = modoPanel;
            btnAcceso.Click += delegate
            {
                bool ok = Program.CrearAccesosDirectos(this.rutaInstalada);
                lblEstado.Text = ok
                    ? "✓ Acceso directo creado en tu Escritorio y Menú Inicio."
                    : "No se pudo crear el acceso directo automáticamente.";
            };
            Controls.Add(btnAcceso);

            if (modoPanel)
            {
                lblEstado.Text = "Aplicación instalada en tu PC. Abre ConstruTrack en ventana dedicada sin barras del navegador o restaura tu acceso directo.";
                LinkLabel lnkWeb = new LinkLabel();
                lnkWeb.Text = "Abrir portada comercial en el navegador";
                lnkWeb.Font = new Font("Segoe UI", 9F, FontStyle.Regular);
                lnkWeb.LinkColor = Color.FromArgb(147, 197, 253);
                lnkWeb.AutoSize = true;
                lnkWeb.Location = new Point(30, 222);
                lnkWeb.LinkClicked += delegate
                {
                    try { Process.Start(new ProcessStartInfo(Program.UrlPortada) { UseShellExecute = true }); } catch { }
                };
                Controls.Add(lnkWeb);
            }
            else
            {
                Shown += delegate
                {
                    ThreadPool.QueueUserWorkItem(delegate { LanzarYCerrar(true); });
                };
            }
        }

        private void LanzarYCerrar(bool cerrarAlAbrir)
        {
            string url = Program.ResolverUrlActiva();
            try
            {
                BeginInvoke((MethodInvoker)delegate
                {
                    lblEstado.Text = "Abriendo ConstruTrack v" + Program.VersionActual + "...";
                });
            }
            catch { }

            Thread.Sleep(320);
            bool abierto = Program.AbrirEnVentanaDedicada(url);

            try
            {
                BeginInvoke((MethodInvoker)delegate
                {
                    if (abierto && cerrarAlAbrir)
                    {
                        Close();
                    }
                    else if (!abierto)
                    {
                        ClientSize = new Size(470, 240);
                        btnAbrir.Visible = true;
                        btnAcceso.Visible = true;
                        lblEstado.Text = "No se detectó el navegador del sistema. Pulsa «Abrir ConstruTrack» para reintentar.";
                    }
                });
            }
            catch { }
        }
    }
}

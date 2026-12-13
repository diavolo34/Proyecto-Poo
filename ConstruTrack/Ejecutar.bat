@echo off
rem Ejecuta ConstruTrack · AteStackDev sin NetBeans (requiere Java 17 o superior)
cd /d "%~dp0"
java -cp "dist\ConstruTrack.jar;lib\*" construtrack.App %*
if errorlevel 1 (
  echo.
  echo No se pudo iniciar ConstruTrack. Verifica que tienes Java 17 o superior: java -version
  pause
)

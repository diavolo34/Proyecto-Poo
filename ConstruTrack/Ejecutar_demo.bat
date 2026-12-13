@echo off
rem Ejecuta ConstruTrack · AteStackDev en modo demostracion sin NetBeans
cd /d "%~dp0"
java -cp "dist\ConstruTrack.jar;lib\*" construtrack.App --demo %*
if errorlevel 1 (
  echo.
  echo No se pudo iniciar ConstruTrack. Verifica que tienes Java 17 o superior: java -version
  pause
)

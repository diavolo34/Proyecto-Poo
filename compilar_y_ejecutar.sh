#!/usr/bin/env bash
# =============================================================================
# ConstruTrack · Compilar y Ejecutar SIN NetBeans (Linux / macOS)
# Creado por AteStackDev (atestackdev@gmail.com)
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")"

mkdir -p ConstruTrack/lib ConstruTrack/build/classes ConstruTrack/dist
PG_JAR="ConstruTrack/lib/postgresql-42.7.4.jar"
if [ ! -f "$PG_JAR" ]; then
  echo "Descargando driver oficial PostgreSQL JDBC..."
  curl -sSfL --retry 3 -o "$PG_JAR" \
    https://repo1.maven.org/maven2/org/postgresql/postgresql/42.7.4/postgresql-42.7.4.jar || true
fi

echo "Compilando ConstruTrack (Java 17+)..."
rm -rf ConstruTrack/build/classes/*
javac --release 17 -encoding UTF-8 -cp "ConstruTrack/lib/*" -d ConstruTrack/build/classes $(find ConstruTrack/src -name "*.java")
(cd ConstruTrack/src && find . -type f ! -name "*.java" -exec cp --parents {} ../build/classes/ \;)

printf "Manifest-Version: 1.0\nMain-Class: construtrack.App\nClass-Path: ../lib/postgresql-42.7.4.jar lib/postgresql-42.7.4.jar\n" > ConstruTrack/build/MANIFEST.MF
jar cfm ConstruTrack/dist/ConstruTrack.jar ConstruTrack/build/MANIFEST.MF -C ConstruTrack/build/classes .

echo "Iniciando ConstruTrack · AteStackDev..."
exec java -cp "ConstruTrack/dist/ConstruTrack.jar:ConstruTrack/lib/*" construtrack.App "$@"

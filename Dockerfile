# Servidor Corporativo ConstruTrack · AteStackDev (Web + API REST + Conector JDBC PostgreSQL).
# Etapa 1: compila el código fuente y descarga el driver oficial JDBC de PostgreSQL.
FROM eclipse-temurin:21-jdk AS compilacion
WORKDIR /app
COPY ConstruTrack/src ./src
COPY ConstruTrack/lib ./lib
RUN mkdir -p out lib \
 && if [ ! -f lib/postgresql-42.7.4.jar ]; then \
      curl -sSfL --retry 5 --retry-delay 5 -o lib/postgresql-42.7.4.jar \
        https://repo1.maven.org/maven2/org/postgresql/postgresql/42.7.4/postgresql-42.7.4.jar; \
    fi \
 && rm -f lib/.gitkeep lib/junit-platform-console-standalone-1.10.2.jar \
 && javac --release 17 -encoding UTF-8 -cp "lib/*" -d out $(find src -name "*.java") \
 && cd src && find . -type f ! -name "*.java" -exec cp --parents {} ../out/ \;

# Etapa 2: imagen liviana solo con el JRE y el driver JDBC.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=compilacion /app/out ./out
COPY --from=compilacion /app/lib ./lib
ENV DATOS=/tmp/datos_construtrack.txt
ENV ADJUNTOS=/tmp/adjuntos_construtrack
ENV CORREO_REMITENTE=atestackdev@gmail.com
EXPOSE 8080
CMD ["java", "-Djava.awt.headless=true", "-cp", "out:lib/*", "construtrack.App", "--sin-ventana"]

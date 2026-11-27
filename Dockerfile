# ---- Etapa 1: compilar el backend (no hace falta Java ni Maven en tu equipo) ----
FROM docker.io/library/maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
# Las pruebas corren en el pipeline y con "mvn test"; aqui solo se empaqueta
RUN mvn -B -q -Dmaven.test.skip=true package

# ---- Etapa 2: imagen liviana, sin privilegios de root ----
FROM docker.io/library/eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --create-home appuser
COPY --from=build /app/target/icarus.jar app.jar
USER appuser
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]

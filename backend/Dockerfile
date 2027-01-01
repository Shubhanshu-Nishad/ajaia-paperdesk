FROM maven:3.9-eclipse-temurin-17 AS compile
WORKDIR /build
COPY pom.xml .
COPY src src
RUN mvn -ntp -B package
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=compile /build/target/paperdesk-1.0.jar server.jar
ENV BIND_ADDRESS=0.0.0.0
USER 10001
ENTRYPOINT ["java","-jar","server.jar"]

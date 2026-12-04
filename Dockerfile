FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /project
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM tomcat:10.1-jdk21-temurin
COPY --from=build /project/target/ROOT.war /usr/local/tomcat/webapps/ROOT.war

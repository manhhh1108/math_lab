# Build context là THƯ MỤC GỐC của monorepo, vì backend cần /contracts lúc build
# (xem phần <resources> trong pom.xml).
#   docker build -f backend/Dockerfile .

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src

# Tải phụ thuộc thành một lớp riêng để sửa mã nguồn không phải tải lại Maven.
COPY backend/pom.xml backend/pom.xml
RUN mvn -f backend/pom.xml -B -q dependency:go-offline

COPY contracts/ contracts/
COPY backend/src backend/src
RUN mvn -f backend/pom.xml -B -q -DskipTests package

FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Không chạy bằng root.
RUN addgroup -S mathlab && adduser -S mathlab -G mathlab
USER mathlab

COPY --from=build /src/backend/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]

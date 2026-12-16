# ---------- 1. Фронт ----------
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
# Сначала только package*.json: Docker закэширует установку пакетов,
# и при правке кода фронта npm ci не будет запускаться заново
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- 2. Бэк ----------
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app/backend
# Тот же приём: сначала pom.xml и зависимости, потом код
COPY backend/pom.xml ./
# До 8 попыток: при обрыве сети уже скачанное остаётся в этом же слое, и Maven продолжает с места сбоя
RUN for i in 1 2 3 4 5 6 7 8; do mvn -q dependency:go-offline && exit 0; echo "Попытка $i не удалась"; done; exit 1
COPY backend/src ./src
# Собранный фронт — внутрь статики Spring
COPY --from=frontend /app/frontend/dist ./src/main/resources/static
RUN mvn -q -DskipTests package

# ---------- 3. Запуск ----------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
# Не запускаем от root: если приложение взломают, у атакующего будет меньше прав
RUN addgroup -S app && adduser -S app -G app
COPY --from=backend /app/backend/target/*.jar app.jar
USER app
EXPOSE 8080
# Куча — не больше 60% памяти контейнера: остальное нужно самой JVM.
# На бесплатном облаке всего 512 МБ, и без ограничения Java упрётся в предел и упадёт
ENV JAVA_OPTS="-XX:MaxRAMPercentage=60"
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]

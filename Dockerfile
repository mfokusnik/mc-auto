FROM node:24-slim AS assets
WORKDIR /build/graphics
COPY graphics/package*.json ./
RUN npm ci --no-audit --no-fund
COPY graphics/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libcairo2 ffmpeg && rm -rf /var/lib/apt/lists/* && useradd --create-home garage && mkdir data && chown garage data
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
COPY --from=assets /build/static/ /app/static/
USER garage
CMD ["gunicorn","-b","0.0.0.0:8000","--threads","4","--timeout","120","app:app"]

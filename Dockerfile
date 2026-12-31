FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libcairo2 ffmpeg && rm -rf /var/lib/apt/lists/* && useradd --create-home garage && mkdir data && chown garage data
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER garage
CMD ["gunicorn","-b","0.0.0.0:8000","--threads","4","--timeout","120","app:app"]

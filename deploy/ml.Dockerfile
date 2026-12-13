FROM python:3.12-slim
WORKDIR /srv
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && mkdir artifacts && chown 10001:10001 artifacts
COPY --chown=10001:10001 app/ app/
USER 10001:10001
RUN python -c "import app.main"
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

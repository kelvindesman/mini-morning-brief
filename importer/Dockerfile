FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.9 /uv /bin/uv
WORKDIR /app
ENV UV_PROJECT_ENVIRONMENT=/venv PYTHONUNBUFFERED=1
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev
COPY morning_brief_import morning_brief_import
ENTRYPOINT ["/venv/bin/python", "-m", "morning_brief_import"]

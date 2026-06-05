# RafiqAI Backend

FastAPI backend for the RafiqAI voice-based reading assistant.

## Quick start

1. Create a virtual environment and install dependencies:

   ```bash
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Create a local environment file:

   ```bash
   copy .env.example .env
   ```

3. Run the API:

   ```bash
   uvicorn app.main:app --reload
   ```

## Tests

```bash
pytest
```

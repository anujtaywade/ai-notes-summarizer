# AI Notes Summarizer + Q&A

A RAG-lite study assistant that stores your notes, summarizes them with Gemini, and answers questions using relevant note chunks.

## Tech Stack

- Frontend: React, Tailwind CSS, Vite
- Backend: FastAPI, Python
- AI/LLM: Gemini API through LangChain
- Later: FAISS for vector search

## Project Structure

```text
ai-notes-summarizer/
|-- backend/
|   |-- app.py
|   |-- requirements.txt
|   `-- utils/
|       `-- prompts.py
|-- frontend/
|-- .env
|-- .gitignore
`-- README.md
```

## Backend Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --reload
```

Update `.env` with your Gemini API key:

```env
GOOGLE_API_KEY=your_gemini_api_key_here
```

The API runs at `http://localhost:8000`.

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

## API Endpoints

- `GET /` - health check
- `POST /notes` - save pasted notes
- `POST /upload` - upload a UTF-8 `.txt` file
- `POST /summarize` - summarize current notes
- `POST /ask` - ask a question about current notes

## Notes

This first version uses keyword-based chunk retrieval to keep the project simple. FAISS can be added later for embedding-based retrieval.

import os
import logging
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pydantic import BaseModel

from utils.prompts import QA_PROMPT, SUMMARY_PROMPT

load_dotenv(dotenv_path=Path(__file__).resolve().parents[1] / ".env")

logger = logging.getLogger(__name__)

app = FastAPI(title="AI Notes Summarizer + Q&A")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

notes_store: dict[str, List[str] | str] = {
    "raw_text": "",
    "chunks": [],
}


class NoteRequest(BaseModel):
    text: str


class QuestionRequest(BaseModel):
    question: str


def get_llm() -> ChatGoogleGenerativeAI:
    api_key = os.getenv("GOOGLE_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise HTTPException(
            status_code=500,
            detail="GOOGLE_API_KEY is missing or still set to the placeholder value. Add a valid Gemini API key to the .env file.",
        )

    return ChatGoogleGenerativeAI(
        model=os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
        google_api_key=api_key,
        temperature=0.2,
        max_retries=int(os.getenv("GEMINI_MAX_RETRIES", "1")),
        timeout=float(os.getenv("GEMINI_TIMEOUT_SECONDS", "30")),
    )


def invoke_llm(prompt: str) -> str:
    llm = get_llm()
    try:
        response = llm.invoke(prompt)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Gemini request failed")
        raise HTTPException(
            status_code=502,
            detail="Gemini request failed. Check your API key, proxy/network settings, and GEMINI_MODEL value.",
        ) from exc

    return str(response.content)


def chunk_notes(text: str) -> List[str]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=900,
        chunk_overlap=150,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    return splitter.split_text(text)


def retrieve_relevant_chunks(question: str, chunks: List[str], limit: int = 4) -> List[str]:
    question_terms = {
        term.strip(".,?!:;()[]{}").lower()
        for term in question.split()
        if len(term.strip(".,?!:;()[]{}")) > 2
    }

    scored_chunks = []
    for chunk in chunks:
        chunk_lower = chunk.lower()
        score = sum(1 for term in question_terms if term in chunk_lower)
        scored_chunks.append((score, chunk))

    scored_chunks.sort(key=lambda item: item[0], reverse=True)
    selected = [chunk for score, chunk in scored_chunks[:limit] if score > 0]
    return selected or chunks[:limit]


@app.get("/")
def health_check():
    return {"status": "ok", "message": "AI Notes Summarizer API is running"}


@app.post("/notes")
def save_notes(payload: NoteRequest):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Notes text cannot be empty.")

    chunks = chunk_notes(text)
    notes_store["raw_text"] = text
    notes_store["chunks"] = chunks

    return {
        "message": "Notes saved successfully.",
        "characters": len(text),
        "chunks": len(chunks),
    }


@app.post("/upload")
async def upload_notes(file: UploadFile = File(...)):
    content = await file.read()
    try:
        text = content.decode("utf-8").strip()
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=400,
            detail="Only UTF-8 text files are supported for now.",
        ) from exc

    if not text:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    chunks = chunk_notes(text)
    notes_store["raw_text"] = text
    notes_store["chunks"] = chunks

    return {
        "message": "File uploaded successfully.",
        "filename": file.filename,
        "characters": len(text),
        "chunks": len(chunks),
    }


@app.post("/summarize")
def summarize_notes():
    raw_text = str(notes_store["raw_text"])
    if not raw_text:
        raise HTTPException(status_code=400, detail="Add notes before summarizing.")

    prompt = SUMMARY_PROMPT.format(notes=raw_text)

    return {"summary": invoke_llm(prompt)}


@app.post("/ask")
def ask_question(payload: QuestionRequest):
    question = payload.question.strip()
    chunks = notes_store["chunks"]

    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    if not chunks:
        raise HTTPException(status_code=400, detail="Add notes before asking questions.")

    relevant_chunks = retrieve_relevant_chunks(question, list(chunks))
    context = "\n\n---\n\n".join(relevant_chunks)

    prompt = QA_PROMPT.format(context=context, question=question)

    return {
        "answer": invoke_llm(prompt),
        "sources": relevant_chunks,
    }

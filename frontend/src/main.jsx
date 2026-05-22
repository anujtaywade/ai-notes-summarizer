import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { FileText, HelpCircle, Loader2, Save, Sparkles, Upload } from "lucide-react";
import "./styles.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function App() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");
  const [summary, setSummary] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState("");

  async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Request failed");
    }

    return data;
  }

  async function saveNotes() {
    setLoading("save");
    setStatus("");
    try {
      const data = await request("/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: notes }),
      });
      setStatus(`${data.message} ${data.chunks} chunks created.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading("");
    }
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading("upload");
    setStatus("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const data = await request("/upload", {
        method: "POST",
        body: formData,
      });
      setStatus(`${data.message} ${data.chunks} chunks created.`);
      setNotes(await file.text());
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading("");
      event.target.value = "";
    }
  }

  async function summarize() {
    setLoading("summary");
    setStatus("");
    try {
      const data = await request("/summarize", { method: "POST" });
      setSummary(data.summary);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading("");
    }
  }

  async function askQuestion() {
    setLoading("question");
    setStatus("");
    try {
      const data = await request("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading("");
    }
  }

  return (
    <main className="min-h-screen bg-neutral-50 text-neutral-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-2 border-b border-neutral-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-600 text-white">
              <FileText size={22} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-normal">AI Notes Summarizer + Q&A</h1>
              <p className="text-sm text-neutral-600">Paste notes, summarize them, and ask focused questions.</p>
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Notes</h2>
              <div className="flex items-center gap-2">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium shadow-sm hover:bg-neutral-100">
                  <Upload size={17} aria-hidden="true" />
                  Upload .txt
                  <input className="sr-only" type="file" accept=".txt,text/plain" onChange={uploadFile} />
                </label>
                <button className="primary-button" onClick={saveNotes} disabled={loading === "save"}>
                  {loading === "save" ? <Loader2 className="animate-spin" size={17} /> : <Save size={17} />}
                  Save Notes
                </button>
              </div>
            </div>

            <textarea
              className="min-h-[520px] w-full resize-y rounded-lg border border-neutral-300 bg-white p-4 text-sm leading-6 shadow-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
              placeholder="Paste your notes here..."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />

            {status && <p className="rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700">{status}</p>}
          </div>

          <div className="flex flex-col gap-5">
            <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold">Summary</h2>
                <button className="primary-button" onClick={summarize} disabled={loading === "summary"}>
                  {loading === "summary" ? <Loader2 className="animate-spin" size={17} /> : <Sparkles size={17} />}
                  Summarize
                </button>
              </div>
              <div className="output-panel min-h-56">{summary || "Your generated summary will appear here."}</div>
            </section>

            <section className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <HelpCircle size={18} className="text-emerald-700" aria-hidden="true" />
                <h2 className="text-base font-semibold">Ask a Question</h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="h-11 flex-1 rounded-md border border-neutral-300 px-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  placeholder="What does this topic mean?"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                />
                <button className="primary-button h-11" onClick={askQuestion} disabled={loading === "question"}>
                  {loading === "question" ? <Loader2 className="animate-spin" size={17} /> : <HelpCircle size={17} />}
                  Ask
                </button>
              </div>

              <div className="output-panel mt-4 min-h-40">{answer || "The answer will appear here."}</div>

              {sources.length > 0 && (
                <details className="mt-4 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                  <summary className="cursor-pointer text-sm font-medium">Retrieved note chunks</summary>
                  <div className="mt-3 space-y-3">
                    {sources.map((source, index) => (
                      <pre key={index} className="whitespace-pre-wrap rounded-md bg-white p-3 text-xs leading-5 text-neutral-700">
                        {source}
                      </pre>
                    ))}
                  </div>
                </details>
              )}
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);

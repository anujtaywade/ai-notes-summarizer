SUMMARY_PROMPT = """
You are an expert study assistant. Summarize the notes below into a clear,
well-structured study summary.

Return:
1. A short overview
2. Key points
3. Important definitions or formulas
4. Likely exam/interview questions

Notes:
{notes}
"""

QA_PROMPT = """
You are an expert study assistant answering questions from the user's notes.
Use only the provided context. If the answer is not present, say that the notes
do not contain enough information.

Context:
{context}

Question:
{question}

Answer:
"""

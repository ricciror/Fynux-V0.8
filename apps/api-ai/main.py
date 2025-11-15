# api-ai/main.py
# (VERSI DUAL ENDPOINT: JSON & STREAM)

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.responses import StreamingResponse # Kembalikan StreamingResponse
import asyncio
import traceback
import json

# --- Impor fungsi Anda ---
try:
    print("Mencoba mengimpor DUA fungsi...")
    from vector_store import add_document, get_relevant_documents, delete_document
    
    # --- IMPOR KEDUA FUNGSI ---
    from llm_client import process_agent_json   # Untuk WA Worker
    from llm_client import process_agent_stream # Untuk React Chatbox
    
    print("Impor berhasil!")
    AGENT_LOADED = True
except ImportError as e:
    print(f"!!!!!!!!!!! GAGAL MENGIMPOR MODUL !!!!!!!!!!!\n{e}")
    traceback.print_exc()
    AGENT_LOADED = False
    # Dummy functions
    def add_document(doc_id: str, document: str) -> bool: return False
    def get_relevant_documents(query: str, n_results: int = 2): return []
    def delete_document(doc_id: str) -> bool: return False
    async def process_agent_json(user_query: str, rag_context: str, token: str | None, conversation_context: dict):
        return {"response": "Error: Modul Agent gagal di-load.", "newContext": {}}
    async def process_agent_stream(user_query: str, context: str, token: str | None):
        yield "Error: Modul Agent gagal di-load."

app = FastAPI()

# === MODEL DATA (Pydantic) ===
class IngestData(BaseModel): id: str; text: str
class DeleteData(BaseModel): id: str

class ChatRequest(BaseModel):
    query: str
    token: str | None = None
    context: dict | None = None 

# === Endpoint Ingest & Delete (Tidak Berubah) ===
@app.post("/ingest")
async def ingest_endpoint(data: IngestData):
    # (Logika /ingest Anda)
    try:
        success = add_document(doc_id=data.id, document=data.text)
        if success: return {"status": "success", "id": data.id}
        else: raise HTTPException(status_code=500, detail="Gagal di vector_store.")
    except Exception as e: raise HTTPException(status_code=500, detail=str(e))

@app.post("/delete")
async def delete_endpoint(data: DeleteData):
    # (Logika /delete Anda)
    try:
        success = delete_document(doc_id=data.id)
        if success: return {"status": "deleted", "id": data.id}
        else: raise HTTPException(status_code=500, detail="Gagal di vector_store.")
    except Exception as e: raise HTTPException(status_code=500, detail=str(e))


# === ENDPOINT 1: /process-chat (JSON untuk WA Worker) ===
@app.post("/process-chat")
async def process_chat_agent_json(request: ChatRequest):
    """
    Endpoint JSON (non-streaming) untuk Worker WhatsApp.
    """
    if not AGENT_LOADED:
         raise HTTPException(status_code=500, detail="Modul Agent gagal di-load.")
    try:
        relevant_docs = get_relevant_documents(query=request.query, n_results=2)
        context_string = "\n\n".join(relevant_docs) if relevant_docs else "Tidak ada konteks RAG ditemukan."
        
        json_response = await process_agent_json(
            user_query=request.query,
            rag_context=context_string,
            token=request.token,
            conversation_context=request.context or {}
        )
        return json_response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error internal server AI: {e}")

# === ENDPOINT 2: /process-chat-stream (STREAM untuk React) (BARU) ===
@app.post("/process-chat-stream")
async def process_chat_agent_stream(request: ChatRequest):
    """
    Endpoint STREAMING (text/plain) untuk Dashboard Chatbox.
    """
    if not AGENT_LOADED:
        async def error_stream():
            yield "Error: Modul Agent gagal di-load."
        return StreamingResponse(error_stream(), media_type="text/plain")

    async def stream_generator():
        try:
            relevant_docs = get_relevant_documents(query=request.query, n_results=2)
            context_string = "\n\n".join(relevant_docs) if relevant_docs else "Tidak ada konteks RAG ditemukan."
            
            async for chunk in process_agent_stream(
                user_query=request.query,
                context=context_string or "", # Kirim konteks (jika chatbox mendukungnya)
                token=request.token
            ):
                yield chunk
        except Exception as e:
            print(f"Error besar di stream_generator: {e}")
            traceback.print_exc()
            yield f"Maaf, terjadi error internal: {e}"
    
    return StreamingResponse(stream_generator(), media_type="text/plain")


@app.get("/")
def read_root():
    return {"Hello": "Fynux AI Service v6 (Dual Mode: JSON & Stream)"}
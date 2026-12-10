"""Assistant chat endpoint. Stateless by design: no conversation is stored."""

from __future__ import annotations

from fastapi import APIRouter

from ..assistant import answer
from ..schemas import ChatRequest, ChatResponse

router = APIRouter(prefix="/api", tags=["assistant"])


@router.post("/assistant/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    reply, engine, sources, notice = await answer(payload.message, payload.history)
    return ChatResponse(reply=reply, engine=engine, sources=sources, notice=notice)

"""DrapeMind image worker: turns a clothing photo into a cutout with a clear background.

Optional. The apps work without it. Only the `ai` edge function calls it, with a shared token, after it has
checked the person's session, consent and limits. Nothing is written to disk and photos are never logged.
"""
import asyncio
import base64
import hmac
import io
import os
from contextlib import asynccontextmanager

import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, Header, HTTPException, Request
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_BYTES = 12_000_000
MAX_SIDE = 1400
MIN_SIDE = 120
SIDE = 1024
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
STD = np.array([0.229, 0.224, 0.225], np.float32)
Image.MAX_IMAGE_PIXELS = 40_000_000  # refuse files that unpack into something enormous

state: dict = {"session": None}


@asynccontextmanager
async def lifespan(_: FastAPI):
    if len(os.environ.get("WORKER_TOKEN", "")) < 32:
        raise RuntimeError("Set WORKER_TOKEN to at least 32 random characters.")
    path = os.environ.get("MODEL_PATH", "/models/birefnet_lite.onnx")
    if state["session"] is None and os.path.exists(path):
        state["session"] = ort.InferenceSession(path, providers=ort.get_available_providers())
    state["one_at_a_time"] = asyncio.Semaphore(int(os.environ.get("CONCURRENCY", "1")))
    yield


app = FastAPI(title="DrapeMind image worker", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


@app.get("/health")
def health() -> dict:
    return {"ok": True, "model": state["session"] is not None}


async def read_limited(request: Request) -> bytes:
    data = bytearray()
    async for chunk in request.stream():
        data += chunk
        if len(data) > MAX_BYTES:
            raise HTTPException(413, "That photo is too large.")
    return bytes(data)


def open_photo(data: bytes) -> Image.Image:
    try:
        image = Image.open(io.BytesIO(data), formats=["JPEG", "PNG", "WEBP"])
        image = ImageOps.exif_transpose(image).convert("RGB")
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError, ValueError, SyntaxError) as e:
        raise HTTPException(415, "Please use a JPEG, PNG or WebP photo.") from e
    if min(image.size) < MIN_SIDE:
        raise HTTPException(422, "That photo is too small.")
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
    return image


def find_mask(session: ort.InferenceSession, image: Image.Image) -> Image.Image:
    x = np.asarray(image.resize((SIDE, SIDE), Image.Resampling.BILINEAR), np.float32) / 255
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None]
    wanted = session.get_inputs()[0]
    if "float16" in wanted.type:
        x = x.astype(np.float16)
    logits = session.run(None, {wanted.name: x})[-1].astype(np.float32).reshape(SIDE, SIDE)
    mask = 1 / (1 + np.exp(-np.clip(logits, -30, 30)))
    return Image.fromarray((mask * 255).astype(np.uint8)).resize(image.size, Image.Resampling.BILINEAR)


def cut_out(session: ort.InferenceSession, data: bytes) -> dict:
    image = open_photo(data)
    mask = find_mask(session, image)
    covered = float((np.asarray(mask) > 127).mean())
    if not 0.01 < covered < 0.98:
        raise HTTPException(422, "No clear piece of clothing was found in that photo.")
    image.putalpha(mask)
    box = mask.point(lambda v: 255 if v > 16 else 0).getbbox()
    pad = round(max(image.size) * 0.02)
    image = image.crop((max(box[0] - pad, 0), max(box[1] - pad, 0), min(box[2] + pad, image.width), min(box[3] + pad, image.height)))
    out = io.BytesIO()
    image.save(out, "WEBP", quality=88)  # re-encoding also drops camera and location data
    return {"mime": "image/webp", "data": base64.b64encode(out.getvalue()).decode(), "covered": round(covered, 3)}


@app.post("/v1/cutout")
async def cutout(request: Request, authorization: str = Header("")) -> dict:
    if not hmac.compare_digest(authorization.encode(), f"Bearer {os.environ['WORKER_TOKEN']}".encode()):
        raise HTTPException(401, "Not allowed.")
    if state["session"] is None:
        raise HTTPException(503, "The cutout model is not installed.")
    data = await read_limited(request)
    async with state["one_at_a_time"]:
        return await asyncio.to_thread(cut_out, state["session"], data)

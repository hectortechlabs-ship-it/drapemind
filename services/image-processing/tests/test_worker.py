"""Checks everything around the model. The model here is a tiny stand-in that marks dark pixels as clothing."""
import base64
import io
import os

import numpy as np
import onnxruntime as ort
import pytest
from fastapi.testclient import TestClient
from onnx import TensorProto, helper
from PIL import Image

os.environ["WORKER_TOKEN"] = "t" * 40
import main  # noqa: E402

AUTH = {"Authorization": "Bearer " + "t" * 40}


def stand_in() -> ort.InferenceSession:
    one = helper.make_tensor("k", TensorProto.FLOAT, [], [-20.0])
    nodes = [helper.make_node("ReduceMean", ["x"], ["m"], axes=[1], keepdims=1), helper.make_node("Mul", ["m", "k"], ["y"])]
    graph = helper.make_graph(nodes, "dark", [helper.make_tensor_value_info("x", TensorProto.FLOAT, [1, 3, 1024, 1024])], [helper.make_tensor_value_info("y", TensorProto.FLOAT, [1, 1, 1024, 1024])], [one])
    return ort.InferenceSession(helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)], ir_version=8).SerializeToString())


@pytest.fixture()
def client():
    main.state["session"] = stand_in()
    with TestClient(main.app) as c:
        yield c
    main.state["session"] = None


def photo(size=(600, 800), box=(150, 200, 450, 600), fmt="JPEG", exif=None) -> bytes:
    image = Image.new("RGB", size, "#f6f4f0")
    if box:
        image.paste("#1d2a44", box)
    out = io.BytesIO()
    image.save(out, fmt, **({"exif": exif} if exif else {}))
    return out.getvalue()


def test_cuts_the_garment_out(client):
    r = client.post("/v1/cutout", headers=AUTH, content=photo())
    assert r.status_code == 200
    image = Image.open(io.BytesIO(base64.b64decode(r.json()["data"])))
    assert image.mode == "RGBA" and image.format == "WEBP"
    alpha = np.asarray(image)[..., 3]
    assert alpha[alpha.shape[0] // 2, alpha.shape[1] // 2] > 250 and alpha[0, 0] < 5
    assert image.width < 400  # cropped to the piece


def test_drops_camera_data_and_follows_rotation(client):
    exif = Image.Exif()
    exif[0x0112], exif[0x010F] = 6, "Camera"
    image = Image.open(io.BytesIO(base64.b64decode(client.post("/v1/cutout", headers=AUTH, content=photo(exif=exif)).json()["data"])))
    assert not image.getexif() and image.width > image.height


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer wrong"}, {"Authorization": "t" * 40}])
def test_refuses_callers_without_the_token(client, headers):
    assert client.post("/v1/cutout", headers=headers, content=photo()).status_code == 401


@pytest.mark.parametrize("content,status", [(b"<svg/>", 415), (b"", 415), (photo((80, 80), None), 422), (photo(box=None), 422), (photo(fmt="GIF"), 415), (photo()[:900], 415), (b"0" * 12_000_001, 413)])
def test_refuses_bad_files(client, content, status):
    assert client.post("/v1/cutout", headers=AUTH, content=content).status_code == status


def test_refuses_an_image_that_unpacks_too_large(client):
    out = io.BytesIO()
    Image.new("1", (10_000, 9_000)).save(out, "PNG")
    assert client.post("/v1/cutout", headers=AUTH, content=out.getvalue()).status_code == 415


def test_says_so_without_a_model():
    with TestClient(main.app) as c:
        assert c.get("/health").json() == {"ok": True, "model": False}
        assert c.post("/v1/cutout", headers=AUTH, content=photo()).status_code == 503


def test_will_not_start_with_a_weak_token(monkeypatch):
    monkeypatch.setenv("WORKER_TOKEN", "short")
    with pytest.raises(RuntimeError):
        with TestClient(main.app):
            pass

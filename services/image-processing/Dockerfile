FROM python:3.13-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# BiRefNet lite, MIT licence. Pin MODEL_REVISION to a commit for repeatable builds.
ARG MODEL_REVISION=main
ADD https://huggingface.co/onnx-community/BiRefNet_lite-ONNX/resolve/${MODEL_REVISION}/onnx/model.onnx /models/birefnet_lite.onnx
COPY main.py .
RUN useradd --no-create-home worker && chmod 0444 /models/birefnet_lite.onnx
USER worker
EXPOSE 8080
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080}"]

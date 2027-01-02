#!/usr/bin/env python3
"""
SayItLikeUS — Local Web Server & Gemini Interactions API Proxy
Zero-dependency Python 3 server:
  - Serves static frontend assets (index.html, styles.css, app.js, engine.js, presets.js)
  - Exposes GET  /api/health  (checks server status & whether env GEMINI_API_KEY is present)
  - Exposes POST /api/rewrite (proxies structured JSON requests to Gemini Interactions API)
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
DEFAULT_PORT = int(os.environ.get("PORT", "8765"))
GEMINI_ENDPOINTS = [
    "https://generativelanguage.googleapis.com/v1/interactions",
    "https://generativelanguage.googleapis.com/v1beta/interactions",
]
ALLOWED_MODELS = {"gemini-helium", "gemini-4-neon", "gemini-4-carbon", "gemini-3.5-flash-lite"}

REWRITE_SCHEMA = {
    "type": "object",
    "properties": {
        "original_score": {"type": "integer"},
        "rewritten_score": {"type": "integer"},
        "detected_issue_summary_vi": {"type": "string"},
        "variants": {
            "type": "object",
            "properties": {
                "everyday": {"type": "string"},
                "casual": {"type": "string"},
                "workplace": {"type": "string"},
                "texting": {"type": "string"},
            },
            "required": ["everyday", "casual", "workplace", "texting"],
        },
        "saigon_vi": {
            "type": "object",
            "properties": {
                "everyday": {"type": "string"},
                "casual": {"type": "string"},
                "workplace": {"type": "string"},
                "texting": {"type": "string"},
            },
            "required": ["everyday", "casual", "workplace", "texting"],
        },
    },
    "required": [
        "original_score",
        "rewritten_score",
        "detected_issue_summary_vi",
        "variants",
        "saigon_vi",
    ],
}

SYSTEM_INSTRUCTION = """You are an American English coach who helps Vietnamese speakers turn awkward/broken English, Vietnamese sentences, or mixed Viet-Eng into genuinely natural, everyday American English.

Rules:
1. Preserve the user's exact intended meaning across all 4 variants (everyday, casual, workplace, texting).
2. Sound like a real person living in the US today — natural contractions and everyday idioms.
3. For `saigon_vi`, translate EACH of the 4 English variants into warm, natural everyday Southern Vietnamese as spoken in Saigon (miền Nam Sài Gòn — natural phrasing like 'hông', 'nha', 'nghen', 'nè', 'xíu', 'tụi nó', 'quá trời', 'giùm', 'á' matching each variant's tone naturally).
4. Keep `detected_issue_summary_vi` to 1 short crisp Vietnamese sentence.
5. Return ONLY valid JSON matching the requested schema."""


def extract_output_text(interaction: dict) -> str:
    """Extract concatenated text from trailing model_output steps per Interactions API spec."""
    steps = interaction.get("steps") or []
    chunks: list[str] = []
    for step in reversed(steps):
        if step.get("type") != "model_output":
            if chunks:
                break
            continue
        step_texts = [
            item.get("text", "")
            for item in (step.get("content") or [])
            if item.get("type") == "text" and item.get("text")
        ]
        if step_texts:
            chunks.insert(0, "".join(step_texts))
    return "".join(chunks).strip()


def discover_account_models(api_key: str) -> list[str]:
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=50",
        headers={"x-goog-api-key": api_key},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        out = []
        for m in data.get("models") or []:
            methods = m.get("supportedGenerationMethods") or []
            if "generateContent" not in methods:
                continue
            mid = str(m.get("name") or "").removeprefix("models/")
            if mid.startswith("gemini-") and not any(
                skip in mid.lower()
                for skip in ("embedding", "tts", "image", "vision", "audio", "live", "transcribe", "robotics")
            ):
                out.append(mid)
        return out
    except Exception:
        return []


def parse_json_clean(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
    return json.loads(cleaned.strip())


def call_gemini_rewrite(
    text: str,
    context: str,
    model: str,
    api_key: str,
    audio_base64: str = "",
    audio_mime_type: str = "",
) -> dict:
    chosen_model = model if (model in ALLOWED_MODELS or model.startswith("gemini-")) else "gemini-3.5-flash-lite"
    is_audio = bool(audio_base64 and audio_mime_type)

    schema = json.loads(json.dumps(REWRITE_SCHEMA))
    if is_audio:
        schema["properties"]["transcript"] = {"type": "string"}
        schema["required"] = ["transcript"] + list(schema["required"])
        user_prompt = (
            "Listen carefully to this audio clip. Automatically detect the language the speaker is using: "
            "English (including accented/broken English), Vietnamese, or mixed Vietnamese-English. "
            "Transcribe the spoken words accurately in the exact language(s) spoken into `transcript` "
            "(ignore brief hesitation fillers like 'uh', 'um', 'ờ', 'à' when rewriting). "
            "If the audio is silent or has no intelligible speech, set `transcript` to an empty string \"\". "
            "Otherwise, convert the speaker's intended meaning into 4 natural everyday American English variants "
            "(everyday, casual, workplace, texting) and 4 matching Southern Saigon Vietnamese meanings (`saigon_vi`)."
        )
        interactions_input = [
            {"type": "text", "text": user_prompt},
            {"type": "audio", "data": audio_base64, "mime_type": audio_mime_type},
        ]
        gc_parts = [
            {"text": user_prompt},
            {"inlineData": {"mimeType": audio_mime_type, "data": audio_base64}},
        ]
    else:
        user_prompt = (
            f"Context/Situation: {context}\n"
            f"User input (may be broken English, Vietnamese, or mixed):\n\"\"\"\n{text}\n\"\"\"\n\n"
            "Convert this into realistic everyday American English across all 4 variants "
            "(everyday, casual, workplace, texting) and Saigon Vietnamese meanings."
        )
        interactions_input = user_prompt
        gc_parts = [{"text": user_prompt}]

    payload = {
        "model": chosen_model,
        "system_instruction": SYSTEM_INSTRUCTION,
        "input": interactions_input,
        "store": False,
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": schema,
        },
        "generation_config": {
            "thinking_level": "minimal" if ("lite" in chosen_model or "3.6-flash" in chosen_model) else "low",
            "max_output_tokens": 720,
        },
    }

    raw = None
    last_error = "Unable to contact Gemini API"
    last_code = 0
    for endpoint in GEMINI_ENDPOINTS:
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        }
        if "v1beta" in endpoint:
            headers["Api-Revision"] = "2026-05-20"
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers=headers,
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=35) as resp:
                raw = resp.read().decode("utf-8")
                break
        except urllib.error.HTTPError as exc:
            last_code = exc.code
            err_body = exc.read().decode("utf-8", errors="replace")
            try:
                err_json = json.loads(err_body)
                msg = err_json.get("error", {}).get("message") or err_body
            except Exception:
                msg = err_body
            last_error = f"Gemini API HTTP {exc.code}: {msg}"
            if exc.code not in (400, 404):
                raise RuntimeError(last_error) from exc
        except urllib.error.URLError as exc:
            raise RuntimeError(f"Network error contacting Gemini API: {exc.reason}") from exc

    if raw is not None:
        interaction = json.loads(raw)
        output_text = extract_output_text(interaction)
        if not output_text:
            raise RuntimeError("Gemini API returned an empty response.")
        parsed = parse_json_clean(output_text)
        parsed["engine"] = "gemini"
        parsed["model"] = chosen_model
        return parsed

    # If the chosen model is unavailable on this key, auto-discover an available model on the account
    if last_code in (400, 404):
        available = discover_account_models(api_key)
        if available:
            picked = next((m for m in available if "flash" in m.lower() and "lite" not in m.lower()), available[0])
            gc_url = f"https://generativelanguage.googleapis.com/v1beta/models/{picked}:generateContent"
            gc_payload = {
                "systemInstruction": {"parts": [{"text": SYSTEM_INSTRUCTION}]},
                "contents": [{"role": "user", "parts": gc_parts}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "responseSchema": schema,
                    "maxOutputTokens": 1100,
                },
            }
            gc_req = urllib.request.Request(
                gc_url,
                data=json.dumps(gc_payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                method="POST",
            )
            try:
                with urllib.request.urlopen(gc_req, timeout=35) as resp:
                    gc_data = json.loads(resp.read().decode("utf-8"))
                parts = gc_data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
                output_text = "".join(p.get("text", "") for p in parts).strip()
                if output_text:
                    parsed = parse_json_clean(output_text)
                    parsed["engine"] = "gemini"
                    parsed["model"] = picked
                    return parsed
            except urllib.error.HTTPError as exc:
                err_body = exc.read().decode("utf-8", errors="replace")
                last_error = f"Gemini API HTTP {exc.code}: {err_body}"

    raise RuntimeError(last_error)


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, status: int, data: dict):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/health":
            self._send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "hasEnvApiKey": bool(os.environ.get("GEMINI_API_KEY")),
                    "models": sorted(ALLOWED_MODELS),
                },
            )
            return
        super().do_GET()

    def do_POST(self):
        route = self.path.split("?")[0]
        if route != "/api/rewrite":
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        if content_length <= 0 or content_length > 15_000_000:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid request payload size"})
            return

        try:
            body = json.loads(self.rfile.read(content_length).decode("utf-8"))
        except Exception:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid JSON body"})
            return

        text = str(body.get("text", "")).strip()
        audio_base64 = str(body.get("audio_base64", "")).strip()
        audio_mime_type = str(body.get("audio_mime_type", "")).strip()
        context = str(body.get("context", "everyday")).strip() or "everyday"
        model = str(body.get("model", "gemini-3.5-flash-lite")).strip() or "gemini-3.5-flash-lite"
        api_key = (self.headers.get("X-Gemini-Api-Key") or os.environ.get("GEMINI_API_KEY") or "").strip()

        if not text and not audio_base64:
            self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Please provide an English sentence or audio clip."})
            return

        if not api_key:
            self._send_json(
                HTTPStatus.UNAUTHORIZED,
                {"error": "Missing Gemini API key. Add your key in Settings or switch to Free Smart Engine."},
            )
            return

        try:
            result = call_gemini_rewrite(
                text=text,
                context=context,
                model=model,
                api_key=api_key,
                audio_base64=audio_base64,
                audio_mime_type=audio_mime_type,
            )
            self._send_json(HTTPStatus.OK, result)
        except Exception as exc:
            self._send_json(HTTPStatus.BAD_GATEWAY, {"error": str(exc)})

    def log_message(self, format, *args):
        sys.stdout.write(f"[SayItLikeUS] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()


def main():
    port = DEFAULT_PORT
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            pass
    server = ThreadingHTTPServer(("127.0.0.1", port), AppHandler)
    print(f"SayItLikeUS running at http://127.0.0.1:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down SayItLikeUS server.")
        server.server_close()


if __name__ == "__main__":
    main()

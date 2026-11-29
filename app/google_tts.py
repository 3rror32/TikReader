"""Google Translate's public speech endpoint (unofficial, no credentials)."""
import io
import urllib.error
import urllib.parse
import urllib.request

from flask import jsonify, request, send_file


class GoogleTTS:
    ENDPOINT = "https://translate.google.com/translate_tts"
    LANGUAGES = {"es", "en", "pt", "fr", "de", "it", "ja", "ko", "zh-CN", "hi", "id", "ru", "ar"}
    MAX_TEXT = 400
    MAX_AUDIO = 2 * 1024 * 1024

    def __init__(self, app):
        app.add_url_rule("/google-tts/render", view_func=self.render_route, methods=["POST"])

    @staticmethod
    def _chunks(text, limit=180):
        chunks, current = [], ""
        for word in text.split():
            while len(word) > limit:
                if current:
                    chunks.append(current)
                    current = ""
                chunks.append(word[:limit])
                word = word[limit:]
            candidate = f"{current} {word}".strip()
            if len(candidate) > limit and current:
                chunks.append(current)
                current = word
            else:
                current = candidate
        if current:
            chunks.append(current)
        return chunks

    def render_route(self):
        payload = request.get_json(silent=True)
        text = payload.get("text") if isinstance(payload, dict) else None
        language = payload.get("language", "es") if isinstance(payload, dict) else "es"
        if not isinstance(text, str) or not 1 <= len(text.strip()) <= self.MAX_TEXT:
            return jsonify(error="Escribe entre 1 y 400 caracteres."), 400
        if not isinstance(language, str) or language not in self.LANGUAGES:
            return jsonify(error="Idioma de Google Translate no disponible."), 400
        audio = bytearray()
        try:
            for chunk in self._chunks(text.strip()):
                query = urllib.parse.urlencode({"ie": "UTF-8", "client": "tw-ob", "tl": language, "q": chunk})
                req = urllib.request.Request(f"{self.ENDPOINT}?{query}", headers={
                    "User-Agent": "Mozilla/5.0 TikReader/1.0", "Accept": "audio/mpeg"})
                with urllib.request.urlopen(req, timeout=8) as response:
                    audio.extend(response.read(self.MAX_AUDIO + 1 - len(audio)))
                if len(audio) > self.MAX_AUDIO:
                    return jsonify(error="La respuesta de voz es demasiado grande."), 502
            if not audio:
                return jsonify(error="Google Translate no devolvió audio."), 502
        except (urllib.error.URLError, TimeoutError, OSError):
            return jsonify(error="Google Translate no está disponible. Vuelve a intentarlo."), 502
        return send_file(io.BytesIO(audio), mimetype="audio/mpeg", download_name="google-translate.mp3")

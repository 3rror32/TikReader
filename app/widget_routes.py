"""Rutas y validación de widgets para OBS y programas de streaming."""
from __future__ import annotations

import math
import re

from flask import jsonify, render_template, request

from widget_styles import widget_defaults


WIDGET_PANELS = {
    "chat", "gifts", "ranking", "top-donors", "top-likes", "stats", "goals", "highlight", "announcement",
    "goal-likes", "goal-shares", "goal-follows", "goal-viewers", "goal-coins",
    "goal-subscribers", "goal-custom-1", "goal-custom-2", "goal-custom-3",
    "countdown-likes", "countdown-shares", "countdown-follows", "countdown-viewers",
    "countdown-coins", "countdown-subscribers", "countdown-custom-1",
    "countdown-custom-2", "countdown-custom-3", "top-gift", "top-streak",
    "gift-counter-1", "gift-counter-2", "gift-counter-3", "latest-gifts",
    "latest-comments", "latest-events", "webcam-frame", "talking-banner", "timer", "fortune-wheel", "point-drop",
    "pixel-reactor",
}
WIDGET_DEFAULTS = dict(
    theme="dark", background="#101925", text_color="#f4f7fc", accent_color="#85dec5",
    border_color="#2c3a4b", font_family="system-ui", font_size=23, title_size=15, radius=16, opacity=93,
    show_background=True, show_avatar=True, show_name=True, show_time=True, show_details=True,
    show_connection=True, max_items=8, alignment="left", layout="stack", animation="fade",
    canvas_format="horizontal",
)


def validate_widget_settings(data, panel=None):
    if not isinstance(data, dict):
        raise ValueError("Configuración inválida")
    result = widget_defaults(WIDGET_DEFAULTS, panel)
    for key in ("theme", "font_family", "alignment", "layout", "animation", "canvas_format"):
        if key in data:
            result[key] = str(data[key])
    if result["theme"] not in ("dark", "light", "neon", "minimal", "custom"):
        raise ValueError("Tema inválido")
    if result["font_family"] not in ("Inter", "Arial", "Verdana", "Georgia", "Trebuchet MS", "Courier New", "Segoe UI", "system-ui"):
        raise ValueError("Fuente inválida")
    if result["alignment"] not in ("left", "center", "right") or result["layout"] not in ("stack", "grid"):
        raise ValueError("Distribución inválida")
    if result["animation"] not in ("none", "fade", "slide", "pop"):
        raise ValueError("Animación inválida")
    if result["canvas_format"] not in ("horizontal", "vertical"):
        raise ValueError("Formato de lienzo inválido")
    for key in ("background", "text_color", "accent_color", "border_color"):
        value = str(data.get(key, result[key]))
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            raise ValueError("Color inválido")
        result[key] = value.lower()
    for key, low, high in (("font_size", 12, 64), ("title_size", 10, 36), ("radius", 0, 40), ("opacity", 0, 100), ("max_items", 1, 50)):
        result[key] = max(low, min(high, int(data.get(key, result[key]))))
    for key in ("show_background", "show_avatar", "show_name", "show_time", "show_details", "show_connection"):
        if key in data and type(data[key]) is not bool:
            raise ValueError("Opción inválida")
        result[key] = data.get(key, result[key]) is True
    if panel == "pixel-reactor":
        result.update(pixel_mode="equalizer", pixel_color="#65f2cf", pixel_secondary="#ffcb69",
                      pixel_sensitivity=1.8, pixel_size=6, pixel_motion="system")
        result["pixel_mode"] = str(data.get("pixel_mode", result["pixel_mode"]))
        if result["pixel_mode"] not in ("equalizer", "wave", "rain", "aura"):
            raise ValueError("Modo de Pixel Reactor inválido")
        for key in ("pixel_color", "pixel_secondary"):
            color = str(data.get(key, result[key]))
            if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
                raise ValueError("Color de Pixel Reactor inválido")
            result[key] = color.lower()
        sensitivity = data.get("pixel_sensitivity", result["pixel_sensitivity"])
        if isinstance(sensitivity, bool) or not isinstance(sensitivity, (int, float)) or not math.isfinite(sensitivity):
            raise ValueError("Sensibilidad de Pixel Reactor inválida")
        result["pixel_sensitivity"] = max(.5, min(4, float(sensitivity)))
        size = data.get("pixel_size", result["pixel_size"])
        if isinstance(size, bool) or not isinstance(size, (int, float)) or not math.isfinite(size):
            raise ValueError("Tamaño de píxel de Pixel Reactor inválido")
        result["pixel_size"] = max(3, min(12, int(size)))
        result["pixel_motion"] = str(data.get("pixel_motion", result["pixel_motion"]))
        if result["pixel_motion"] not in ("system", "full", "reduced"):
            raise ValueError("Movimiento de Pixel Reactor inválido")
    if panel == "webcam-frame":
        result['frame_style'] = str(data.get('frame_style', result['frame_style']))
        if result['frame_style'] not in ('glow', 'double', 'corners'):
            raise ValueError("Diseño de marco inválido")
        result['frame_width'] = max(1, min(20, int(data.get('frame_width', result['frame_width']))))
        for label in ('primary', 'secondary'):
            prefix = 'label_' + label + '_'
            result[prefix + 'text'] = str(data.get(prefix + 'text', result[prefix + 'text']))[:60]
            visible = data.get(prefix + 'visible', result[prefix + 'visible'])
            if type(visible) is not bool:
                raise ValueError("Visibilidad de etiqueta inválida")
            result[prefix + 'visible'] = visible
            position = str(data.get(prefix + 'position', result[prefix + 'position']))
            if position not in ('top-left', 'top-right', 'bottom-left', 'bottom-right', 'custom'):
                raise ValueError("Posición de etiqueta inválida")
            result[prefix + 'position'] = position
            for axis in ('x', 'y'):
                result[prefix + axis] = max(0, min(100, int(data.get(prefix + axis, result[prefix + axis]))))
            for suffix in ('color', 'background'):
                color = str(data.get(prefix + suffix, result[prefix + suffix]))
                if not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
                    raise ValueError("Color de etiqueta inválido")
                result[prefix + suffix] = color.lower()
    if panel == "timer":
        title = str(data.get("timer_title", result["timer_title"])).strip()
        result["timer_title"] = title[:40] or "TIEMPO RESTANTE"
        result["timer_format"] = str(data.get("timer_format", result["timer_format"]))
        if result["timer_format"] not in ("auto", "hms", "ms"):
            raise ValueError("Formato de temporizador inválido")
        result["timer_digit_animation"] = str(data.get("timer_digit_animation", result["timer_digit_animation"]))
        if result["timer_digit_animation"] not in ("none", "pulse", "slide", "flip"):
            raise ValueError("Animación del temporizador inválida")
        for key in ("timer_show_label", "timer_show_state", "timer_glow"):
            if key in data and type(data[key]) is not bool:
                raise ValueError("Opción de temporizador inválida")
            result[key] = data.get(key, result[key]) is True
        result["timer_animation_speed"] = max(120, min(1400, int(data.get("timer_animation_speed", result["timer_animation_speed"]))))
        result["timer_warning_seconds"] = max(0, min(3600, int(data.get("timer_warning_seconds", result["timer_warning_seconds"]))))
    return result


def register_widget_routes(app, runtime):
    @app.get("/overlay")
    def overlay():
        return render_template("overlay.html", overlay_mode="all")

    @app.get("/overlay/likes")
    def overlay_likes():
        return render_template("overlay.html", overlay_mode="likes")

    @app.get("/overlay/gifts")
    def overlay_gifts():
        return render_template("overlay.html", overlay_mode="gifts")

    @app.get("/widget/<panel>")
    def widget(panel):
        if panel not in WIDGET_PANELS:
            return "Panel no encontrado", 404
        if panel == "pixel-reactor":
            return render_template("pixel_reactor_widget.html")
        return render_template("widget.html", panel=panel)

    @app.route("/widget-settings/<panel>", methods=["GET", "POST", "DELETE"])
    def widget_settings(panel):
        if panel not in WIDGET_PANELS:
            return jsonify(error="Panel desconocido"), 404
        saved = runtime.archive.settings().get("widget_customizations", {}) if runtime.archive else {}
        if not isinstance(saved, dict):
            saved = {}
        if request.method == "POST":
            try:
                settings = validate_widget_settings(request.get_json(silent=True), panel)
            except (ValueError, TypeError) as exc:
                return jsonify(error=str(exc)), 400
            saved = dict(saved)
            saved[panel] = settings
            if runtime.archive:
                runtime.archive.set_setting("widget_customizations", saved)
            return jsonify(panel=panel, settings=settings)
        if request.method == "DELETE":
            saved = dict(saved)
            saved.pop(panel, None)
            if runtime.archive:
                runtime.archive.set_setting("widget_customizations", saved)
        try:
            settings = validate_widget_settings(saved.get(panel, {}), panel)
        except (ValueError, TypeError):
            settings = widget_defaults(WIDGET_DEFAULTS, panel)
        return jsonify(panel=panel, settings=settings)

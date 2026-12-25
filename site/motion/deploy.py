#!/usr/bin/env python3
"""Publica motion.css y motion.js en el WordPress de Recercle.

Los guarda como fragmento de Elementor Pro > Custom Code ("Recercle - Movimiento"),
visible en toda la web, y vacía la caché. Requiere RECERCLE_WP_BASIC_AUTH
(base64 de usuario:contraseña de aplicación).
"""
import json, os, urllib.request
from pathlib import Path

SITE = os.environ.get("RECERCLE_WP_URL", "https://dutiful-plum-goose-69.hostingersite.com")
MCP = SITE + "/wp-json/mcp/mcp-adapter-default-server"
TITLE = "Recercle - Movimiento"
HERE = Path(__file__).parent


def call(url, body=None, session=None):
    headers = {
        "Authorization": "Basic " + os.environ["RECERCLE_WP_BASIC_AUTH"],
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "User-Agent": "Mozilla/5.0",
    }
    if session:
        headers["Mcp-Session-Id"] = session
    data = json.dumps(body).encode() if body is not None else None
    with urllib.request.urlopen(urllib.request.Request(url, data, headers), timeout=120) as r:
        return r.headers.get("Mcp-Session-Id"), json.loads(r.read())


def tool(name, args):
    session, _ = call(MCP, {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
        "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "deploy", "version": "1"}}})
    _, out = call(MCP, {"jsonrpc": "2.0", "id": 2, "method": "tools/call",
                        "params": {"name": name, "arguments": args}}, session)
    if "error" in out or out["result"].get("isError"):
        raise SystemExit(f"{name}: {json.dumps(out)[:600]}")
    return out["result"]


def main():
    css, js = (HERE / "motion.css").read_text(), (HERE / "motion.js").read_text()
    code = f'<style id="rcl-motion">{css}</style>\n<script data-no-optimize="1" data-no-defer="1">{js}</script>'
    api = SITE + "/wp-json/wp/v2/elementor_snippet"
    _, found = call(api + "?context=edit&status=publish,draft&per_page=100")
    post = next((p["id"] for p in found if p["title"]["raw"] == TITLE), None)
    if not post:
        tool("elementor-manage-site-parts", {"operations": [
            {"action": "create", "type": "code_snippet", "title": TITLE, "conditions": ["include/general"]}]})
        _, found = call(api + "?context=edit&status=draft&per_page=100")
        post = next(p["id"] for p in found if p["title"]["raw"] == TITLE)
    _, saved = call(f"{api}/{post}", {"status": "publish", "meta": {
        "_elementor_location": "elementor_head", "_elementor_priority": 1, "_elementor_code": code}})
    if saved["meta"]["_elementor_code"].strip() != code.strip():
        raise SystemExit("WordPress ha modificado el código al guardarlo; revisa el fragmento.")
    tool("mcp-adapter-execute-ability", {"ability_name": "hostinger-ai/litespeed-cache-flush", "parameters": {}})
    print("Publicado, fragmento", post)


if __name__ == "__main__":
    main()

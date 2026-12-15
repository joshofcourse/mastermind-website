#!/usr/bin/env python3
"""Review-notes saver for the Mastermind site. Not part of the site.

js/notes.js sends every change here, and this writes them to feedback.json in
the project root so they can be read and applied. Nothing else is served.

Run:  python3 tools/notes-server.py
"""
import json, os
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, 'feedback.json')
PORT = 4333


def read():
    try:
        with open(FILE) as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body=b''):
        self.send_response(code)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(204)

    def do_GET(self):
        if self.path.split('?')[0] != '/notes':
            return self._send(404)
        self._send(200, json.dumps(read()).encode())

    def do_POST(self):
        if self.path.split('?')[0] != '/notes':
            return self._send(404)
        try:
            length = min(int(self.headers.get('Content-Length', 0)), 2_000_000)
            notes = json.loads(self.rfile.read(length) or b'[]')
            assert isinstance(notes, list)
        except Exception:
            return self._send(400)
        with open(FILE, 'w') as f:
            json.dump(notes, f, indent=2, ensure_ascii=False)
            f.write('\n')
        self._send(200, b'{"ok":true}')

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    HTTPServer(('127.0.0.1', PORT), Handler).serve_forever()

#!/usr/bin/env python3
"""Review-notes saver for the Mastermind site. Not part of the site.

js/notes.js sends its notes here on every page load and every change. They are
merged by id into feedback.json in the project root, so nothing a browser sends
is ever dropped by another tab or an older copy.

  feedback.json            open notes, waiting to be applied
  tools/notes-applied.json ids of notes that have been applied (browsers drop these)
  tools/notes-history.jsonl every note ever received, as a backup

Run:    python3 tools/notes-server.py
Apply:  POST /applied with a JSON list of note ids (or ["*"] for all open notes)
"""
import json, os, time
from http.server import BaseHTTPRequestHandler, HTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FILE = os.path.join(ROOT, 'feedback.json')
APPLIED = os.path.join(HERE, 'notes-applied.json')
HISTORY = os.path.join(HERE, 'notes-history.jsonl')
PORT = 4333


def read(path):
    try:
        with open(path) as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def write(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write('\n')
    os.replace(tmp, path)


def state():
    return json.dumps({'notes': read(FILE), 'applied': read(APPLIED)}).encode()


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

    def _body(self):
        length = min(int(self.headers.get('Content-Length', 0)), 2_000_000)
        return json.loads(self.rfile.read(length) or b'null')

    def do_OPTIONS(self):
        self._send(204)

    def do_GET(self):
        self._send(200, state())

    def do_POST(self):
        path = self.path.split('?')[0]
        try:
            data = self._body()
        except Exception:
            return self._send(400)
        if path == '/applied':
            ids = data if isinstance(data, list) else []
            notes = read(FILE)
            if '*' in ids:
                ids = [n.get('id') for n in notes]
            applied = read(APPLIED)
            applied += [i for i in ids if i and i not in applied]
            write(APPLIED, applied[-2000:])
            write(FILE, [n for n in notes if n.get('id') not in ids])
            return self._send(200, state())
        if path != '/notes':
            return self._send(404)
        incoming = data.get('notes', []) if isinstance(data, dict) else (data if isinstance(data, list) else [])
        deleted = set(data.get('deleted', [])) if isinstance(data, dict) else set()
        applied = set(read(APPLIED))
        notes = read(FILE)
        known = {n.get('id'): i for i, n in enumerate(notes)}
        fresh = []
        for n in incoming:
            if not isinstance(n, dict) or not n.get('id') or n['id'] in applied:
                continue
            if n['id'] in known:
                notes[known[n['id']]] = n          # edited text
            else:
                known[n['id']] = len(notes)
                notes.append(n)
                fresh.append(n)
        notes = [n for n in notes if n.get('id') not in deleted]
        write(FILE, notes)
        if fresh:
            with open(HISTORY, 'a') as f:
                for n in fresh:
                    f.write(json.dumps({'received': time.strftime('%Y-%m-%dT%H:%M:%S'), **n}, ensure_ascii=False) + '\n')
        self._send(200, state())

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    HTTPServer(('127.0.0.1', PORT), Handler).serve_forever()

"""Listens for the wake word and passes what you say to the hub. Everything heard stays on the Pi;
only the words of a question that Maverick can't answer itself go to Claude, and only if you added a key.
Run: python -m hub.listen"""
import collections, io, json, logging, math, os, re, struct, subprocess, threading, time, urllib.parse, urllib.request, wave
from .store import DATA

HUB = f"http://localhost:{os.environ.get('FAMILYHUB_PORT', 8080)}"
RATE, CHUNK = 16000, 3200  # a tenth of a second of 16-bit sound
log = logging.getLogger("listen")


def post(path, data):
    req = urllib.request.Request(HUB + path, json.dumps(data).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read())


def chime(up=True):
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setparams((1, 2, 22050, 0, "NONE", ""))
        for f in ((660, 880) if up else (880, 660)):
            w.writeframes(b"".join(struct.pack("<h", int(6000 * math.sin(6.2832 * f * n / 22050) * (1 - n / 2200))) for n in range(2200)))
    return out.getvalue()


def play(wav):
    try:
        subprocess.run(["aplay", "-q", "-"], input=wav, check=False, timeout=180)
    except (OSError, subprocess.TimeoutExpired) as e:
        log.warning("can't play sound: %s", e)


def microphone():
    """Endless chunks of sound. If the microphone is unplugged, wait for it to come back."""
    cmd = ["arecord", "-q", "-f", "S16_LE", "-r", str(RATE), "-c", "1", "-t", "raw"]
    if dev := os.environ.get("FAMILYHUB_MIC"):
        cmd += ["-D", dev]
    while True:
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
        while chunk := p.stdout.read(CHUNK):
            yield chunk
        p.wait()
        log.warning("no microphone; trying again in 15 seconds")
        time.sleep(15)


class Listener:
    def __init__(self, model, name, send=post, sound=play):
        import vosk
        self.vosk, self.model, self.send, self.sound = vosk, model, send, sound
        self.name, self.quiet = name.lower(), False
        self.pressed = threading.Event()

    def recognizer(self, *grammar):
        return self.vosk.KaldiRecognizer(self.model, RATE, *grammar)

    def sentence(self, chunks, before=b"", seconds=8):
        """Words up to the next pause."""
        rec, quiet = self.recognizer(), time.monotonic()
        rec.AcceptWaveform(before)
        for n, chunk in enumerate(chunks):
            if rec.AcceptWaveform(chunk):
                if text := json.loads(rec.Result())["text"]:
                    return text
            if n > seconds * 10 and not json.loads(rec.PartialResult())["partial"] or n > 200:
                break
        return json.loads(rec.FinalResult())["text"]

    def run(self, chunks):
        chunks = iter(chunks)
        grammar = json.dumps([self.name, "hey " + self.name, "[unk]"])
        wake, recent = self.recognizer(grammar), collections.deque(maxlen=15)
        for chunk in chunks:
            recent.append(chunk)
            final = wake.AcceptWaveform(chunk)
            heard = json.loads(wake.Result() if final else wake.PartialResult())
            pressed = self.pressed.is_set()
            if not pressed and self.name not in (heard.get("text") or heard.get("partial") or "").split():
                continue
            self.pressed.clear()
            self.send("/api/voice", {"state": "listening"})
            text = self.sentence(chunks, b"" if pressed else b"".join(recent))
            if not pressed:
                m = re.search(rf"\b{re.escape(self.name)}\b", text)
                if not m:  # the full recognizer disagrees: it was some other word
                    self.send("/api/voice", {"state": "idle"})
                    wake = self.recognizer(grammar)
                    recent.clear()
                    continue
                text = text[m.end():].strip()
                if not text:  # just the name, then a pause
                    if not self.quiet:
                        self.sound(chime())
                    self.skip(chunks)
                    text = self.sentence(chunks)
            if text:
                self.answer(text)
            else:
                self.send("/api/voice", {"state": "idle"})
            self.skip(chunks)
            wake = self.recognizer(grammar)
            recent.clear()

    def skip(self, chunks):
        """Throw away what the microphone picked up while we were talking."""
        start = time.monotonic()
        for _ in chunks:
            now = time.monotonic()
            if now - start > 0.05:  # we had to wait for this one, so we've caught up
                return
            start = now

    def answer(self, text):
        self.send("/api/voice", {"state": "thinking", "text": text})
        try:
            out = self.send("/api/ask", {"text": text})
        except OSError:
            out = {"say": "Something went wrong. Please try again."}
        self.send("/api/voice", {"state": "answer", "text": out["say"], "result": out})
        try:
            if self.quiet:  # sounds are off in Settings: the answer is on the screen
                return
            with urllib.request.urlopen(HUB + "/api/speech?" + urllib.parse.urlencode({"text": out["say"]}), timeout=60) as r:
                self.sound(r.read())
        except OSError as e:
            log.warning("no speech: %s", e)
        finally:
            self.send("/api/voice", {"state": "idle"})


def follow(listener):
    """Watch the hub for the on-screen microphone button and for a new wake word."""
    while True:
        try:
            with urllib.request.urlopen(HUB + "/api/live", timeout=60) as r:
                for line in r:
                    if not line.startswith(b"data:"):
                        continue
                    msg = json.loads(line[5:])
                    if msg["type"] == "listen":
                        listener.pressed.set()
                    for c in msg.get("changes", []):
                        if c["col"] == "settings" and c["data"] and c["data"].get("assistant", "Maverick").lower() != listener.name:
                            os._exit(0)  # systemd starts us again with the new name
                        if c["col"] == "settings" and c["data"]:
                            listener.quiet = bool(c["data"].get("quiet"))
        except OSError:
            time.sleep(3)


def main():
    import vosk
    logging.basicConfig(level=logging.INFO)
    vosk.SetLogLevel(-1)
    model = vosk.Model(str(next((DATA / "models").glob("vosk-model*"))))
    while True:
        try:
            with urllib.request.urlopen(HUB + "/api/state", timeout=10) as r:
                settings = json.loads(r.read())["docs"]["settings"].get("main", {})
                name = settings.get("assistant") or "Maverick"
            break
        except OSError:
            time.sleep(2)
    if model.vosk_model_find_word(name.lower()) < 0:
        log.warning("%r isn't a word the recognizer knows; using Maverick", name)
        name = "Maverick"
    listener = Listener(model, name)
    listener.quiet = bool(settings.get("quiet"))
    threading.Thread(target=follow, args=(listener,), daemon=True).start()
    log.info("listening for %s", name)
    listener.run(microphone())


if __name__ == "__main__":
    main()

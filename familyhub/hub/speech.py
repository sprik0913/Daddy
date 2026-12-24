"""The hub's speaking voice: Piper, running on the Pi."""
import io, logging, threading, wave
from collections import OrderedDict

log = logging.getLogger("speech")


class Voice:
    def __init__(self, folder):
        self.folder, self.model, self.lock, self.cache = folder, None, threading.Lock(), OrderedDict()

    def file(self):
        return next(iter(sorted(self.folder.glob("*.onnx"))), None)

    def ready(self):
        return bool(self.file())

    def say(self, text):
        text = text.strip()
        if not text or not self.ready():
            return None
        with self.lock:
            if text not in self.cache:
                try:
                    if self.model is None:
                        from piper import PiperVoice
                        self.model = PiperVoice.load(self.file())
                    out = io.BytesIO()
                    with wave.open(out, "wb") as w:
                        self.model.synthesize_wav(text, w)
                    self.cache[text] = out.getvalue()
                except Exception:
                    log.exception("speaking")
                    return None
                while len(self.cache) > 20:
                    self.cache.popitem(last=False)
            return self.cache[text]

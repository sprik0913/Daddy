"""The hub used to listen for a wake word. It doesn't any more. Pis set up back then still start this file,
so all it does is switch itself off for good. The microphone is never opened."""
import subprocess, time


def main():
    subprocess.run(["systemctl", "--user", "--no-block", "disable", "--now", "familyhub-voice"])
    time.sleep(3600)


if __name__ == "__main__":
    main()

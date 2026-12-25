"""Resolve the compatible OpenChamber family against its published VOS package."""
import json
import os
import re
import urllib.request

APP = "com.ictrek.openchamber"
REPOSITORY = "ictrektech/ViviChamber"


def compatible_range(release):
    tag = release.get("tag_name", "")
    match = re.fullmatch(r"v(\d+)\.\d+\.\d+-vos\.\d+", tag)
    if not match or not release.get("published_at") or release.get("draft") or release.get("prerelease"):
        raise ValueError("Expected a published ViviChamber release")
    archive = "openchamber_" + tag[1:] + "_pull.tar"
    if not any(a["name"] == archive and a["size"] > 0 and a["state"] == "uploaded"
               for a in release.get("assets", [])):
        raise ValueError("Missing published VOS package " + archive)
    # Existing VOS installations can report 0.0.0 for padded vos.0x tags.
    # Keep those installations intact. Check the session contract at runtime.
    return f"<{int(match[1]) + 1}.0.0"


def resolve():
    headers = {"Accept": "application/vnd.github+json"}
    if os.environ.get("GH_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    req = urllib.request.Request(f"https://api.github.com/repos/{REPOSITORY}/releases/latest", headers=headers)
    with urllib.request.urlopen(req, timeout=30) as response:
        release = json.load(response)
    requirement = compatible_range(release)
    print("Dependency", APP, REPOSITORY, release["tag_name"], requirement)
    return requirement

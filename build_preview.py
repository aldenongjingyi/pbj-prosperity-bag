"""Publish the kiosk's shareable demo as static files in docs/."""

import os
from pathlib import Path
from shutil import copytree

import django
from django.template.loader import render_to_string

ROOT = Path(__file__).resolve().parent

if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "fortune.settings")
    os.environ.setdefault("FORTUNE_SECRET_KEY", "static-render-only")
    django.setup()

    output = ROOT / "docs"
    output.mkdir(exist_ok=True)
    copytree(ROOT / "fortune" / "static", output / "static", dirs_exist_ok=True)
    html = render_to_string("fortune/game.html", {
        "campaign": {"is_open": True},
        "bootstrap": {"shareDemo": True},
        "share_demo": True,
    })
    # GitHub Pages serves this project under a repository path.
    html = html.replace('"/static/', '"./static/')
    (output / "index.html").write_text(
        "\n".join(line.rstrip() for line in html.splitlines()).lstrip() + "\n",
        encoding="utf-8",
    )
    (output / ".nojekyll").touch()

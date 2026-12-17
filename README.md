# AIC Cabinet Pro · Hướng dẫn

Static copy of the public pages of https://cabinet.aicnc.click: home (`index.html`)
and the step-by-step guides (`huong-dan.html`). Plain HTML/CSS/JS, no build step and
no server: the data is `data/help.json` and the screenshots are in `images/`. All
paths are relative, so it works at a domain root or under a GitHub Pages project path.

Rebuild from the server (AIC Cabinet Pro repo, `server/tools/build_static.py`):

    python server/tools/build_static.py <this folder> https://cabinet.aicnc.click

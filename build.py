#!/usr/bin/env python3
"""Packs app.tsx and config.json into scene/ and writes dist/Home Assistant Coffee.zip for FrameOS import."""
import json, os, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
NAME = 'Home Assistant Coffee'
read = lambda *p: open(os.path.join(ROOT, *p)).read()

scenes = json.loads(read('scene', 'scenes.json'))
scenes[0]['apps']['haCoffee']['sources'] = {'config.json': read('config.json').strip(), 'app.tsx': read('app.tsx')}
with open(os.path.join(ROOT, 'scene', 'scenes.json'), 'w') as f:
    json.dump(scenes, f, indent=2)

os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', f'{NAME}.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ('scenes.json', 'template.json', 'image.jpg'):
        z.write(os.path.join(ROOT, 'scene', name), f'{NAME}/{name}')
print(out)

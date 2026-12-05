"""Writes art/manifest.json = list of picture files in art/. Run after adding a NEW file name (e.g. glubbb_left.png)."""
import os, json
d = os.path.join(os.path.dirname(__file__), '..', 'art')
files = sorted(f for f in os.listdir(d) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))
json.dump(files, open(os.path.join(d, 'manifest.json'), 'w'), indent=0); print(len(files), 'files')

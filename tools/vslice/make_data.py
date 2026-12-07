#!/usr/bin/env python3
"""Write the V-Slice data JSONs for Glubbb Week: _polymod_meta.json, characters, stages, level (story week)."""
from pathlib import Path
import json
ROOT = Path(__file__).resolve().parents[2]
MOD = ROOT / 'vslice-mod/glubbb-week'
def w(rel, obj):
    p = MOD / rel; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(obj, indent=2) + '\n')

w('_polymod_meta.json', {
    'title': "WORLDS FUNKIN': Glubbb Week",
    'description': "Glubbb from WORLDS (by Alejandro Jack & Poio) vs Boyfriend in the forest. 4 songs: Glubbb Glubbb, Nose to Nose, Almond Water, Glubbb Nation, plus a NIGHTMARE remix of Glubbb Glubbb.",
    'contributors': [{'name': 'Alejandro Jack', 'role': 'Glubbb design and drawings'}, {'name': 'Poio', 'role': 'WORLDS co-creator'}],
    'homepage': 'https://github.com/alejack77/worlds-funkin',
    'api_version': '0.8.0', 'mod_version': '1.0.0', 'license': 'All rights reserved (Glubbb and WORLDS art); Boyfriend/GF are the base game\'s',
})

def sing(prefix, name_map):
    return [{'name': n, 'prefix': p, 'frameRate': 24} for n, p in name_map]
G_ANIMS = sing('Glubbb', [('idle', 'Glubbb idle'), ('singLEFT', 'Glubbb LEFT0'), ('singDOWN', 'Glubbb DOWN0'), ('singUP', 'Glubbb UP0'), ('singRIGHT', 'Glubbb RIGHT0'),
                          ('singLEFTmiss', 'Glubbb LEFT MISS'), ('singDOWNmiss', 'Glubbb DOWN MISS'), ('singUPmiss', 'Glubbb UP MISS'), ('singRIGHTmiss', 'Glubbb RIGHT MISS'),
                          ('hey', 'Glubbb HEY'), ('cheer', 'Glubbb HEY')])
# frames are 508x590, untrimmed; his feet are at (221, 558): 33 px left of centre and 32 px above the bottom
w('data/characters/glubbb.json', {
    'version': '1.0.0', 'name': 'Glubbb', 'renderType': 'sparrow', 'assetPath': 'characters/glubbb',
    'singTime': 6.0, 'offsets': [33, 32], 'cameraOffsets': [40, -20],
    'healthIcon': {'id': 'glubbb', 'isPixel': False}, 'animations': G_ANIMS,
})
# Glubbb Nation: Glubbb stands with BF (girlfriend slot), facing NIGHTMARE
w('data/characters/glubbb-gf.json', {
    'version': '1.0.0', 'name': 'Glubbb (team)', 'renderType': 'sparrow', 'assetPath': 'characters/glubbb', 'flipX': True,
    'offsets': [-33, 32], 'danceEvery': 1, 'healthIcon': {'id': 'glubbb', 'isPixel': False}, 'animations': G_ANIMS,
})
w('data/characters/nightmare.json', {
    'version': '1.0.0', 'name': 'NIGHTMARE', 'renderType': 'sparrow', 'assetPath': 'characters/nightmare',
    'singTime': 6.0, 'offsets': [0, 30], 'cameraOffsets': [60, 0],
    'healthIcon': {'id': 'nightmare', 'isPixel': False},
    'animations': sing('NIGHTMARE', [('idle', 'NIGHTMARE idle'), ('singLEFT', 'NIGHTMARE LEFT'), ('singDOWN', 'NIGHTMARE DOWN'), ('singUP', 'NIGHTMARE UP'), ('singRIGHT', 'NIGHTMARE RIGHT')]),
})

# Stages: one painted forest image (3x the website's 960x600 logical frame) at scale 0.6 -> 1.8 world px per website px.
# Website feet: opponent (230..300, 480), BF (740, 482), speakers/GF spot (485, 425) -> world below.
for name, title in [('dusk', 'Forest (dusk)'), ('sunset', 'Forest (sunset)'), ('misty', 'Forest (misty)'), ('eerie', 'Forest (eerie)'), ('night', 'Forest (night)')]:
    eerie = name == 'eerie'
    w(f'data/stages/worlds-forest-{name}.json', {
        'version': '1.0.0', 'name': f'WORLDS {title}', 'cameraZoom': 1.2,
        'props': [{'name': 'forest', 'assetPath': f'stages/worlds/forest-{name}', 'position': [-342, 17], 'scale': [0.6, 0.6],
                   'scroll': [1, 1], 'zIndex': 10, 'danceEvery': 0, 'isPixel': False, 'animType': 'sparrow', 'animations': []}],
        'characters': {
            'bf': {'zIndex': 300, 'position': [990, 885], 'cameraOffsets': [-150, -100]},
            'dad': {'zIndex': 200, 'position': [200, 840 if eerie else 882], 'cameraOffsets': [150, -100]},
            'gf': {'zIndex': 250 if eerie else 100, 'position': [700, 884] if eerie else [600, 800], 'cameraOffsets': [0, 0]},
        },
    })

w('data/levels/glubbb-week.json', {
    'version': '1.0.0', 'name': 'GLUBBB FROM WORLDS', 'titleAsset': 'storymenu/titles/glubbb-week', 'background': '#5BD34A', 'visible': True,
    'songs': ['glubbb-glubbb', 'nose-to-nose', 'almond-water', 'glubbb-nation'],
    'props': [
        {'assetPath': 'storymenu/props/glubbb', 'scale': 1.0, 'offsets': [110, 40], 'animations': [{'name': 'idle', 'prefix': 'idle', 'frameRate': 24}, {'name': 'confirm', 'prefix': 'confirm', 'frameRate': 24}]},
        {'assetPath': 'storymenu/props/bf', 'scale': 1.0, 'offsets': [150, 80], 'animations': [{'name': 'idle', 'prefix': 'idle0', 'frameRate': 24}, {'name': 'confirm', 'prefix': 'confirm0', 'frameRate': 24}]},
        {'assetPath': 'storymenu/props/gf', 'scale': 1.0, 'offsets': [200, 80], 'animations': [
            {'name': 'danceLeft', 'prefix': 'idle0', 'frameIndices': [30, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]},
            {'name': 'danceRight', 'prefix': 'idle0', 'frameIndices': [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]}]},
    ],
})
print('data written')

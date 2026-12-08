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
    'description': "Glubbb from WORLDS (by Alejandro Jack & Poio) vs Boyfriend in the forest, and his friend Leafy.exe in the finale. 4 songs: Glubbb Glubbb, Nose to Nose, Almond Water, Glubbb Nation (you play Glubbb vs Leafy.exe, BF watches from the back, creepy stage). Every song has Easy/Normal/Hard plus an Erect variation with Erect and NIGHTMARE.",
    'contributors': [{'name': 'Alejandro Jack', 'role': 'Glubbb design and drawings'}, {'name': 'Poio', 'role': 'WORLDS co-creator'}],
    'homepage': 'https://github.com/alejack77/worlds-funkin',
    'api_version': '0.8.0', 'mod_version': '5.0.0', 'license': 'All rights reserved (Glubbb and WORLDS art); Boyfriend/GF are the base game\'s',
})

def sing(prefix, name_map):
    return [{'name': n, 'prefix': p, 'frameRate': 24} for n, p in name_map]
G_ANIMS = sing('Glubbb', [('idle', 'Glubbb idle'), ('singLEFT', 'Glubbb LEFT0'), ('singDOWN', 'Glubbb DOWN0'), ('singUP', 'Glubbb UP0'), ('singRIGHT', 'Glubbb RIGHT0'),
                          ('singLEFTmiss', 'Glubbb LEFT MISS'), ('singDOWNmiss', 'Glubbb DOWN MISS'), ('singUPmiss', 'Glubbb UP MISS'), ('singRIGHTmiss', 'Glubbb RIGHT MISS'),
                          ('hey', 'Glubbb HEY'), ('cheer', 'Glubbb HEY')])
# v12 frames are 836x722 (padded), feet at (418, 640): centred, 82 px above the bottom (tools/vslice/make_art_v4.py)
w('data/characters/glubbb.json', {
    'version': '1.0.0', 'name': 'Glubbb', 'renderType': 'sparrow', 'assetPath': 'characters/glubbb',
    'singTime': 6.0, 'offsets': [0, 82], 'cameraOffsets': [40, -20],
    'healthIcon': {'id': 'glubbb', 'isPixel': False}, 'animations': G_ANIMS,
})
L_ANIMS = sing('Leafy', [('idle', 'Leafy idle'), ('singLEFT', 'Leafy LEFT'), ('singDOWN', 'Leafy DOWN'), ('singUP', 'Leafy UP'), ('singRIGHT', 'Leafy RIGHT'),
                        ('singLEFTmiss', 'Leafy MISS'), ('singDOWNmiss', 'Leafy MISS'), ('singUPmiss', 'Leafy MISS'), ('singRIGHTmiss', 'Leafy MISS')])
w('data/characters/leafy.json', {
    'version': '1.0.0', 'name': 'Leafy', 'renderType': 'sparrow', 'assetPath': 'characters/leafy',
    'singTime': 6.0, 'offsets': [0, 30], 'cameraOffsets': [40, -20],
    'healthIcon': {'id': 'leafy', 'isPixel': False}, 'animations': L_ANIMS,
})
# Glubbb as the PLAYER in Glubbb Nation: same sheet; the engine mirrors player characters (his drawings face right) and swaps LEFT/RIGHT.
GP_ANIMS = G_ANIMS + [{'name': 'firstDeath', 'prefix': 'Glubbb LEFT MISS', 'frameRate': 24}, {'name': 'deathLoop', 'prefix': 'Glubbb LEFT MISS', 'frameRate': 24, 'looped': True},
                      {'name': 'deathConfirm', 'prefix': 'Glubbb HEY', 'frameRate': 24}]
w('data/characters/glubbb-player.json', {
    'version': '1.0.0', 'name': 'Glubbb (player)', 'renderType': 'sparrow', 'assetPath': 'characters/glubbb',
    'singTime': 6.0, 'offsets': [0, 82], 'cameraOffsets': [-40, -20], 'flipX': False,
    'healthIcon': {'id': 'glubbb', 'isPixel': False}, 'animations': GP_ANIMS, 'death': {'cameraOffsets': [0, 0]},
})
# BF without blush: the base game's BOYFRIEND sparrow sheet recolored by code (tools/vslice/make_art_v5.py). Offsets = the base game's (website BF_ANIMS).
def bfa(name, prefix, off, **kw):
    return dict({'name': name, 'prefix': prefix, 'frameRate': 24, 'offsets': off}, **kw)
BF_AN = [bfa('idle', 'BF idle dance', [-5, 0]), bfa('singLEFT', 'BF NOTE LEFT0', [12, -6]), bfa('singDOWN', 'BF NOTE DOWN0', [-10, -50]), bfa('singUP', 'BF NOTE UP0', [-29, 27]),
         bfa('singRIGHT', 'BF NOTE RIGHT0', [-38, -7]), bfa('singLEFTmiss', 'BF NOTE LEFT MISS', [12, 24]), bfa('singDOWNmiss', 'BF NOTE DOWN MISS', [-11, -19]),
         bfa('singUPmiss', 'BF NOTE UP MISS', [-29, 27]), bfa('singRIGHTmiss', 'BF NOTE RIGHT MISS', [-30, 21]), bfa('hey', 'BF HEY!!', [7, 4]), bfa('cheer', 'BF HEY!!', [7, 4]),
         bfa('firstDeath', 'BF dies', [37, 11]), bfa('deathLoop', 'BF Dead Loop', [37, 5], looped=True), bfa('deathConfirm', 'BF Dead confirm', [37, 69])]
w('data/characters/bf-noblush.json', {
    'version': '1.0.0', 'name': 'Boyfriend (no blush)', 'renderType': 'sparrow', 'assetPath': 'characters/bf-noblush', 'singTime': 6.0, 'flipX': True,
    'offsets': [0, 0], 'cameraOffsets': [-18, 36], 'healthIcon': {'id': 'bf', 'isPixel': False}, 'animations': BF_AN, 'death': {'cameraOffsets': [-73, 42]},
})
# the small dim BF who watches from the back in Glubbb Nation (sits in the girlfriend slot)
w('data/characters/bf-spectator.json', {
    'version': '1.0.0', 'name': 'Boyfriend (spectator)', 'renderType': 'sparrow', 'assetPath': 'characters/bf-spectator', 'singTime': 6.0, 'flipX': True,
    'offsets': [0, 0], 'cameraOffsets': [0, 0], 'animations': [{'name': 'danceLeft', 'prefix': 'BF idle dance', 'frameRate': 24}, {'name': 'danceRight', 'prefix': 'BF idle dance', 'frameRate': 24}],
})
# Stages: one painted forest image (3x the website's 960x600 logical frame) at scale 0.6 -> 1.8 world px per website px.
# Website feet: opponent (230..300, 480), BF (740, 482), speakers/GF spot (485, 425) -> world below.
for name, title, img in [('dusk', 'Forest (dusk)', 'dusk-v2'), ('sunset', 'Forest (sunset)', 'sunset-v2'), ('misty', 'Forest (misty)', 'misty-v2'), ('eerie', 'Forest (eerie)', 'eerie-v2'), ('creepy', 'Forest (creepy, Glubbb Nation)', 'creepy-v1')]:
    w(f'data/stages/worlds-forest-{name}.json', {
        'version': '1.0.0', 'name': f'WORLDS {title}', 'cameraZoom': 1.2,
        'props': [{'name': 'forest', 'assetPath': f'stages/worlds/forest-{img}', 'position': [-342, 17], 'scale': [0.6, 0.6],
                   'scroll': [1, 1], 'zIndex': 10, 'danceEvery': 0, 'isPixel': False, 'animType': 'sparrow', 'animations': []}],
        'characters': {
            'bf': {'zIndex': 300, 'position': [990, 885], 'cameraOffsets': [-150, -100]},
            'dad': {'zIndex': 200, 'position': [200, 882], 'cameraOffsets': [150, -100]},
            'gf': {'zIndex': 100, 'position': [600, 800] if name != 'creepy' else [560, 560], 'cameraOffsets': [0, 0]},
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

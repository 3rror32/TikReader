from pathlib import Path
from io import BytesIO
import json
import os
import statistics
import tempfile
import threading
import unittest
import zipfile
from unittest.mock import patch
from types import SimpleNamespace
from flask import Flask
from PIL import Image
from stream_buddies import StreamBuddies


class BuddiesTests(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, TIKREADER_DATA_DIR=directory))
        self.app = Flask(__name__, template_folder=str(Path(__file__).resolve().parent.parent / 'web' / 'templates'))
        self.saved = {}
        self.r = SimpleNamespace(feed_lock=threading.RLock(), feed_session='one',
            gifter_diamonds={'@luna': 10, '@alex': 300, '@unknown': 0},
            comment_history=[dict(id='1', session='one', user='@Alex', comment='hola'),
                             dict(id='2', session='one', user='@Alex', comment='<b>último</b>'),
                             dict(id='3', session='old', user='@Alex', comment='viejo')],
            archive=SimpleNamespace(settings=lambda: self.saved, set_setting=lambda k,v: self.saved.update({k:v})),
            production=SimpleNamespace(settings=dict(emergency=False,scene='talk'), sanitize=lambda d:d))
        self.buddies = StreamBuddies(self.app, self.r)
        self.client = self.app.test_client()

    def test_pack_lifecycle_and_pokemon_override(self):
        sprite = dict(id='owl', name='Night owl', frame_width=8, frame_height=12,
                      frames=3, directions=['left', 'down', 'up', 'right'])
        manifest = dict(version=1, id='woods', name='Woodland', characters=[sprite])
        png = BytesIO()
        Image.new('RGBA', (24, 48)).save(png, 'PNG')

        def upload(files, meta=manifest):
            payload = BytesIO()
            with zipfile.ZipFile(payload, 'w') as archive:
                archive.writestr('manifest.json', json.dumps(meta))
                for name, data in files:
                    archive.writestr(name, data)
            return self.client.post('/stream-buddies/packs', data=payload.getvalue(), content_type='application/zip')

        sheets = [('owl.png', png.getvalue())]
        link = zipfile.ZipInfo('owl.png')
        link.external_attr = 0o120777 << 16
        for invalid in [dict(manifest, version=True), dict(manifest, characters=[sprite, sprite]),
                        dict(manifest, characters=[dict(sprite, frames=2)]),
                        dict(manifest, characters=[dict(sprite, frames=129)]),
                        dict(manifest, characters=[dict(sprite, directions=['up'] * 4)])]:
            self.assertEqual(upload(sheets, invalid).status_code, 400)
        self.assertEqual(upload(sheets + [('notes.txt', b'notes')]).status_code, 400)
        self.assertEqual(upload([(link, png.getvalue())]).status_code, 400)
        self.assertEqual(upload([('owl.png', b'')]).status_code, 400)
        self.assertEqual(upload(sheets).status_code, 201)
        self.assertEqual(upload(sheets).status_code, 409)
        listed = self.client.get('/stream-buddies/packs').get_json()['packs']
        self.assertEqual(listed, [dict(id='woods', name='Woodland', theme='pack:woods', count=1)])
        catalog = self.client.get('/stream-buddies').get_json()
        character = next(c for c in catalog['characters'] if c['theme'] == 'pack:woods')
        self.assertEqual(character['sheet']['directions'], sprite['directions'])
        image = self.client.get(character['sheet']['url'])
        self.assertEqual(image.mimetype, 'image/png')
        self.assertEqual(Image.open(BytesIO(image.data)).size, (24, 48))
        self.client.post('/stream-buddies', json=dict(theme=character['theme'], speed=12))
        restarted = StreamBuddies(Flask('restart'), self.r)
        restarted.restore()
        self.assertEqual(restarted.snapshot()['members'][0]['character_id'], character['id'])
        self.buddies.record_donor('Alex')
        self.assertTrue(self.buddies.choose_pokemon('Alex', '!pokemon 25'))
        self.assertEqual(self.buddies.snapshot()['members'][0]['character_id'], 'pokemon-pikachu')
        self.assertEqual(self.client.delete('/stream-buddies/packs/woods').status_code, 200)
        self.assertEqual(self.buddies.settings['theme'], 'fantasia')
        self.assertEqual(self.saved['stream_buddies']['speed'], 12)
        self.assertEqual(self.client.get(character['sheet']['url']).status_code, 404)

    def test_ranks_coin_value_and_matches_latest_session_comment(self):
        d = self.client.get('/broadcast/stream-buddies').get_json()
        self.assertEqual([x['user'] for x in d['members']], ['@alex','@luna'])
        self.assertEqual(d['members'][0]['comment'], '<b>último</b>')
        self.assertEqual(d['members'][0]['comment_id'], '2')
        self.assertNotIn('@alex', d['members'][0]['id'])

    def test_follow_activity_does_not_replace_latest_comment_bubble(self):
        for kind in ('follow', 'share', 'subscribe', 'super_fan', 'super_fan_join'):
            self.r.comment_history.append(dict(id=kind, session='one', kind=kind, user='@Alex', comment='actividad'))
        member = self.buddies.snapshot()['members'][0]
        self.assertEqual(member['comment'], '<b>último</b>')
        self.assertEqual(member['comment_id'], '2')

    def test_settings_persist_validate_and_limit(self):
        for layout in ('vertical', 'horizontal'):
            self.assertEqual(self.client.post('/stream-buddies',json={'canvas_format':layout}).status_code,200)
            self.buddies.restore()
            self.assertEqual(self.buddies.settings['canvas_format'],layout)
        for layout in ('auto','square'):
            self.assertEqual(self.client.post('/stream-buddies',json={'canvas_format':layout}).status_code,400)
        self.assertEqual(self.client.post('/stream-buddies',json={'max_friends':1,'theme':'mascotas'}).status_code,200)
        self.buddies.restore()
        self.assertEqual(len(self.buddies.snapshot()['members']),1)
        for payload in ({'max_friends':500},{'base_size':250,'max_size':100},{'font':'url(x)'},{'bubbles':'yes'},[]):
            self.assertEqual(self.client.post('/stream-buddies',json=payload).status_code,400)

    def test_pokemon_collection_is_selectable_and_assigns_only_its_roster(self):
        expected = [
            'pokemon-pikachu', 'pokemon-eevee', 'pokemon-charizard', 'pokemon-bulbasaur',
            'pokemon-squirtle', 'pokemon-mewtwo', 'pokemon-gengar', 'pokemon-snorlax',
            'pokemon-charmander', 'pokemon-vulpix', 'pokemon-jigglypuff', 'pokemon-psyduck',
            'pokemon-mudkip', 'pokemon-gardevoir', 'pokemon-riolu', 'pokemon-lucario',
        ]
        response = self.client.get('/stream-buddies').get_json()
        pokemon = [character for character in response['characters'] if character['theme'] == 'pokemon']
        ids = {character['id'] for character in pokemon}
        self.assertTrue(set(expected) <= ids)
        self.assertEqual(len(ids), 154)
        self.assertEqual(next(c['static_sprite'] for c in pokemon if c['name'] == 'Ivysaur'),
                         '/static/stream-buddies/pokemon-150/2.png')
        self.assertEqual(self.client.post('/stream-buddies', json={'theme': 'pokemon'}).status_code, 200)
        first = {member['user']: member['character_id'] for member in self.buddies.snapshot()['members']}
        second = {member['user']: member['character_id'] for member in self.buddies.snapshot()['members']}
        self.assertTrue(all(character in ids for character in first.values()))
        self.assertEqual(first, second)
        self.assertEqual(len(set(first.values())), len(first))

    def test_gift_unlocks_choice_even_without_known_diamond_value(self):
        self.assertFalse(self.buddies.choose_pokemon('Nova', '!pokemon 002'))
        self.buddies.record_donor('Nova')
        for value, expected in [('002', 'ivysaur'), ('nIdOrAn♀', 'nidoran-f'),
                                ('Mr. Mime', 'mr-mime'), ('Farfetch’d', 'farfetchd'), ('150', 'mewtwo')]:
            self.assertTrue(self.buddies.choose_pokemon('@NOVA', '!pokemon ' + value))
            members = self.buddies.snapshot()['members']
            selected = next(member for member in members if member['user'] == 'Nova')
            self.assertEqual(selected['character_id'], 'pokemon-' + expected)
            self.assertEqual(selected['coins'], 0)
        for command in ('!pokemon 000', '!pokemon 151', 'hola !pokemon 1', '!pokemon Mudkip'):
            self.assertFalse(self.buddies.choose_pokemon('Nova', command))
        self.assertEqual(next(m for m in self.buddies.snapshot()['members'] if m['user'] == 'Nova')['character_id'],
                         'pokemon-mewtwo')
        self.buddies.record_donor(None)
        self.assertFalse(self.buddies.choose_pokemon('', '!pokemon 001'))
        self.assertFalse(self.buddies.choose_pokemon('Usuario', '!pokemon 001'))
        self.r.feed_session = 'two'
        self.assertFalse(self.buddies.choose_pokemon('Nova', '!pokemon 001'))
        self.assertFalse(any(member['user'] == 'Nova' for member in self.buddies.snapshot()['members']))

    def test_reconnect_restores_only_the_same_room_choice(self):
        self.buddies.bind_room('room-one')
        self.buddies.record_donor('Alex')
        self.buddies.choose_pokemon('alex', '!pokemon 25')
        for room, expected in [('room-one', True), ('room-two', False)]:
            self.r.feed_session += '-new'
            self.buddies.bind_room(room)
            self.buddies.record_donor('Alex')
            top = self.buddies.snapshot()['members'][0]
            self.assertEqual(top['character_id'] == 'pokemon-pikachu', expected)

    def test_pokemon_walk_and_idle_bounds_follow_ground_line(self):
        root = Path(__file__).resolve().parent.parent / 'assets' / 'sprites' / 'walk-v3'
        names = ('pikachu', 'eevee', 'charizard', 'bulbasaur', 'squirtle', 'mewtwo', 'gengar', 'snorlax',
                 'charmander', 'vulpix', 'jigglypuff', 'psyduck', 'mudkip', 'gardevoir', 'riolu', 'lucario')
        credits = json.loads((root / 'pokemon-credits.json').read_text(encoding='utf-8'))
        for name in names:
            with self.subTest(pokemon=name):
                entry = credits['attributions'][f'pokemon-{name}']
                walk = Image.open(root / f'pokemon-{name}.png').convert('RGBA')
                idle = Image.open(root / f'pokemon-{name}-idle.png').convert('RGBA')
                count = entry['source_walk_frame_count']
                boxes = [walk.crop((i * 128, 0, (i + 1) * 128, 128)).getchannel('A').getbbox()
                         for i in range(count)]
                idle_box = idle.getchannel('A').getbbox()
                self.assertTrue(all(boxes) and idle_box)
                self.assertTrue(all(abs(box[3] - 120) <= 2 for box in boxes), 'walk alpha should reach the ground line')
                self.assertLessEqual(abs(idle_box[3] - 120), 2, 'idle alpha should reach the ground line')

    def test_pokemon_walk_and_idle_use_consistent_visible_scale(self):
        root = Path(__file__).resolve().parent.parent / 'assets' / 'sprites' / 'walk-v3'
        names = ('pikachu', 'eevee', 'charizard', 'bulbasaur', 'squirtle', 'mewtwo', 'gengar', 'snorlax',
                 'charmander', 'vulpix', 'jigglypuff', 'psyduck', 'mudkip', 'gardevoir', 'riolu', 'lucario')
        credits = json.loads((root / 'pokemon-credits.json').read_text(encoding='utf-8'))
        for name in names:
            with self.subTest(pokemon=name):
                entry = credits['attributions'][f'pokemon-{name}']
                walk = Image.open(root / f'pokemon-{name}.png').convert('RGBA')
                idle = Image.open(root / f'pokemon-{name}-idle.png').convert('RGBA')
                count = entry['source_walk_frame_count']
                boxes = [walk.crop((i * 128, 0, (i + 1) * 128, 128)).getchannel('A').getbbox()
                         for i in range(count)]
                idle_box = idle.getchannel('A').getbbox()
                self.assertTrue(all(boxes) and idle_box)
                for axis in (0, 1):
                    walk_extent = statistics.median(box[axis + 2] - box[axis] for box in boxes)
                    idle_extent = idle_box[axis + 2] - idle_box[axis]
                    ratio = idle_extent / walk_extent
                    self.assertGreaterEqual(ratio, 0.75, 'idle should not shrink relative to walk')
                    self.assertLessEqual(ratio, 1.33, 'idle should not grow relative to walk')

    def test_pokemon_walk_and_idle_silhouettes_have_horizontal_cell_margins(self):
        root = Path(__file__).resolve().parent.parent / 'assets' / 'sprites' / 'walk-v3'
        names = ('pikachu', 'eevee', 'charizard', 'bulbasaur', 'squirtle', 'mewtwo', 'gengar', 'snorlax',
                 'charmander', 'vulpix', 'jigglypuff', 'psyduck', 'mudkip', 'gardevoir', 'riolu', 'lucario')
        credits = json.loads((root / 'pokemon-credits.json').read_text(encoding='utf-8'))
        for name in names:
            with self.subTest(pokemon=name):
                entry = credits['attributions'][f'pokemon-{name}']
                walk = Image.open(root / f'pokemon-{name}.png').convert('RGBA')
                idle = Image.open(root / f'pokemon-{name}-idle.png').convert('RGBA')
                frames = [walk.crop((i * 128, 0, (i + 1) * 128, 128))
                          for i in range(entry['source_walk_frame_count'])]
                for kind, cells in (('walk', frames), ('idle', [idle])):
                    for index, cell in enumerate(cells):
                        box = cell.getchannel('A').getbbox()
                        self.assertIsNotNone(box, f'{kind} {index} is empty')
                        self.assertGreaterEqual(box[0], 4, f'{kind} {index} lacks a left margin')
                        self.assertLessEqual(box[2], 124, f'{kind} {index} lacks a right margin')

    def test_every_builtin_pokemon_has_walk_assets_and_metadata(self):
        root = Path(__file__).resolve().parent.parent / 'assets' / 'sprites' / 'walk-v3'
        pokemon = [character for character in self.buddies.catalog() if character['theme'] == 'pokemon']
        self.assertEqual(len(pokemon), 154)
        self.assertEqual(sum('static_sprite' in character for character in pokemon), 138)
        metadata_source = (root.parent.parent.parent / 'web' / 'static' / 'buddies_walk_metadata.js').read_text(encoding='utf-8')
        metadata = json.loads(metadata_source.split('=', 1)[1].strip().removesuffix(';'))
        for character in pokemon:
            with self.subTest(pokemon=character['id']):
                self.assertNotIn('static_sprite', character)
                self.assertIn(character['id'], metadata)
                self.assertTrue((root / f"{character['id']}.png").is_file())
                self.assertTrue((root / f"{character['id']}-idle.png").is_file())

    def test_scene_emergency_disabled_and_session_reset(self):
        old=self.buddies.snapshot()['members'][0]['id']
        self.r.feed_session='two'
        self.assertNotEqual(self.buddies.snapshot()['members'][0]['id'],old)
        self.assertEqual(self.buddies.snapshot()['members'][0]['comment'],'')
        for key,value in [('scene','pause'),('emergency',True)]:
            self.r.production.settings[key]=value
            self.assertEqual(self.buddies.snapshot()['members'],[])
            self.r.production.settings.update(scene='talk',emergency=False)
        self.buddies.settings['enabled']=False
        self.assertEqual(self.buddies.snapshot()['members'],[])

    def test_widget_and_sanitization(self):
        self.assertEqual(self.client.get('/widget/stream-buddies?preview=1').status_code,200)
        self.r.production.sanitize=lambda d:{**d,'members':[],'sanitized':True}
        self.assertTrue(self.buddies.snapshot()['sanitized'])

    def test_shuffle_bag_and_identity_survive_ranking_and_collection_changes(self):
        self.r.gifter_diamonds = {f'user{i}': i + 1 for i in range(10)}
        first = {m['user']: m['character_id'] for m in self.buddies.snapshot()['members']}
        self.assertEqual(len(set(first.values())), 10)
        self.r.gifter_diamonds['user0'] = 5000
        self.r.gifter_diamonds['user10'] = 6000
        second = {m['user']: m['character_id'] for m in self.buddies.snapshot()['members']}
        self.assertEqual({k: second[k] for k in first}, first)
        self.assertIn(second['user10'], first.values())
        self.buddies.settings['theme'] = 'cyborgs'
        self.assertTrue(all(m['character_id'].startswith('cyborgs-') for m in self.buddies.snapshot()['members']))
        self.buddies.settings['theme'] = 'fantasia'
        self.assertEqual({m['user']: m['character_id'] for m in self.buddies.snapshot()['members']}, second)
        self.r.feed_session = 'new'
        self.r.gifter_diamonds = {'new-user': 1}
        self.buddies.snapshot()
        self.assertEqual(len(self.buddies.assignments), 1)

    def test_old_settings_migrate_and_threshold_persists(self):
        self.saved['stream_buddies'] = dict(theme='todos', base_size=100, max_size=250)
        self.buddies.restore()
        self.assertEqual(self.buddies.settings['theme'], 'fantasia')
        self.assertEqual(self.buddies.settings['max_size'], 112)
        self.assertEqual(self.client.post('/stream-buddies', json={'coins_to_max': 2000}).status_code, 200)
        self.buddies.restore()
        self.assertEqual(self.buddies.settings['coins_to_max'], 2000)
        self.assertEqual(self.client.post('/stream-buddies', json={'coins_to_max': 0}).status_code, 400)


if __name__ == '__main__':
    unittest.main()

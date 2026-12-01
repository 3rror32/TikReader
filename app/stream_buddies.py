"""Stream buddies: session donors, private previews and persisted appearance."""
import hashlib
import io
import json
import logging
import math
import random
import re
import sqlite3
import stat
import struct
import zipfile
import zlib
from contextlib import closing
from flask import Response, jsonify, render_template, request
from app_paths import data_dir

COLLECTIONS = dict(fantasia='Dragones', dinosaurios='Dinosaurios', cyborgs='Robots',
                   mascotas='Mascotas', goblins='Goblins', elfos='Elfos',
                   monstruos='Monstruos', chibis='Personas chibi', pokemon='Pokémon',
                   anime='Clásicos del anime', marvel_rivals='Marvel Rivals')
POKEMON = (('pikachu', 'Pikachu'), ('eevee', 'Eevee'), ('charizard', 'Charizard'),
           ('bulbasaur', 'Bulbasaur'), ('squirtle', 'Squirtle'), ('mewtwo', 'Mewtwo'),
           ('gengar', 'Gengar'), ('snorlax', 'Snorlax'), ('charmander', 'Charmander'),
           ('vulpix', 'Vulpix'), ('jigglypuff', 'Jigglypuff'), ('psyduck', 'Psyduck'),
           ('mudkip', 'Mudkip'), ('gardevoir', 'Gardevoir'), ('riolu', 'Riolu'), ('lucario', 'Lucario'))
ANIME = (('goku', 'Goku'), ('luffy', 'Luffy'), ('sailor-moon', 'Sailor Moon'),
         ('totoro', 'Totoro'), ('doraemon', 'Doraemon'), ('seiya', 'Seiya'),
         ('naruto', 'Naruto'), ('ichigo', 'Ichigo Kurosaki'), ('inuyasha', 'Inuyasha'),
         ('astro-boy', 'Astro Boy'), ('tanjiro', 'Tanjiro'))
MARVEL_RIVALS = (
    ('adam-warlock', 'Adam Warlock'),
    ('angela', 'Angela'),
    ('black-cat', 'Black Cat'),
    ('black-panther', 'Black Panther'),
    ('black-widow', 'Black Widow'),
    ('blade', 'Blade'),
    ('captain-america', 'Captain America'),
    ('cloak-and-dagger', 'Cloak and Dagger'),
    ('cyclops', 'Cyclops'),
    ('daredevil', 'Daredevil'),
    ('deadpool', 'Deadpool'),
    ('devil-dinosaur', 'Devil Dinosaur'),
    ('doctor-strange', 'Doctor Strange'),
    ('elsa-bloodstone', 'Elsa Bloodstone'),
    ('emma-frost', 'Emma Frost'),
    ('gambit', 'Gambit'),
    ('gorr-the-god-butcher', 'Gorr the God Butcher'),
    ('groot', 'Groot'),
    ('hawkeye', 'Hawkeye'),
    ('hela', 'Hela'),
    ('hulk', 'Hulk'),
    ('human-torch', 'Human Torch'),
    ('invisible-woman', 'Invisible Woman'),
    ('iron-fist', 'Iron Fist'),
    ('iron-man', 'Iron Man'),
    ('jeff-the-land-shark', 'Jeff the Land Shark'),
    ('jubilee', 'Jubilee'),
    ('loki', 'Loki'),
    ('luna-snow', 'Luna Snow'),
    ('magik', 'Magik'),
    ('magneto', 'Magneto'),
    ('mantis', 'Mantis'),
    ('mister-fantastic', 'Mister Fantastic'),
    ('moon-knight', 'Moon Knight'),
    ('namor', 'Namor'),
    ('nightcrawler', 'Nightcrawler'),
    ('peni-parker', 'Peni Parker'),
    ('phoenix', 'Phoenix'),
    ('psylocke', 'Psylocke'),
    ('rocket-raccoon', 'Rocket Raccoon'),
    ('rogue', 'Rogue'),
    ('scarlet-witch', 'Scarlet Witch'),
    ('squirrel-girl', 'Squirrel Girl'),
    ('star-lord', 'Star-Lord'),
    ('spider-man', 'Spider-Man'),
    ('storm', 'Storm'),
    ('the-hood', 'The Hood'),
    ('the-punisher', 'The Punisher'),
    ('the-thing', 'The Thing'),
    ('thor', 'Thor'),
    ('ultron', 'Ultron'),
    ('venom', 'Venom'),
    ('white-fox', 'White Fox'),
    ('winter-soldier', 'Winter Soldier'),
    ('wolverine', 'Wolverine'),
)
DEX_NAMES = (
    "Bulbasaur Ivysaur Venusaur Charmander Charmeleon Charizard Squirtle Wartortle Blastoise Caterpie "
    "Metapod Butterfree Weedle Kakuna Beedrill Pidgey Pidgeotto Pidgeot Rattata Raticate "
    "Spearow Fearow Ekans Arbok Pikachu Raichu Sandshrew Sandslash Nidoran♀ Nidorina "
    "Nidoqueen Nidoran♂ Nidorino Nidoking Clefairy Clefable Vulpix Ninetales Jigglypuff Wigglytuff "
    "Zubat Golbat Oddish Gloom Vileplume Paras Parasect Venonat Venomoth Diglett "
    "Dugtrio Meowth Persian Psyduck Golduck Mankey Primeape Growlithe Arcanine Poliwag "
    "Poliwhirl Poliwrath Abra Kadabra Alakazam Machop Machoke Machamp Bellsprout Weepinbell "
    "Victreebel Tentacool Tentacruel Geodude Graveler Golem Ponyta Rapidash Slowpoke Slowbro "
    "Magnemite Magneton Farfetch’d Doduo Dodrio Seel Dewgong Grimer Muk Shellder "
    "Cloyster Gastly Haunter Gengar Onix Drowzee Hypno Krabby Kingler Voltorb "
    "Electrode Exeggcute Exeggutor Cubone Marowak Hitmonlee Hitmonchan Lickitung Koffing Weezing "
    "Rhyhorn Rhydon Chansey Tangela Kangaskhan Horsea Seadra Goldeen Seaking Staryu "
    "Starmie Mr._Mime Scyther Jynx Electabuzz Magmar Pinsir Tauros Magikarp Gyarados "
    "Lapras Ditto Eevee Vaporeon Jolteon Flareon Porygon Omanyte Omastar Kabuto "
    "Kabutops Aerodactyl Snorlax Articuno Zapdos Moltres Dratini Dragonair Dragonite Mewtwo"
).split()


def species_slug(name):
    return (name.casefold().replace('♀', '-f').replace('♂', '-m').replace('’', '')
            .replace("'", '').replace('.', '').replace(' ', '-').replace('_', '-'))


DEX = {species_slug(name): number for number, name in enumerate(DEX_NAMES, 1)}
DEX_IDS = {number: f'pokemon-{slug}' for slug, number in DEX.items()}
ANIMATED_POKEMON = dict(POKEMON)
CHARACTERS = [(f'{theme}-{i}', theme, f'{label} {i + 1}')
              for theme, label in COLLECTIONS.items() if theme not in ('pokemon', 'anime', 'marvel_rivals') for i in range(10)] + [
                  (f'pokemon-{slug}', 'pokemon', name) for slug, name in POKEMON] + [
                  (f'anime-{slug}', 'anime', name) for slug, name in ANIME] + [
                  (f'marvel-rivals-{slug}', 'marvel_rivals', name) for slug, name in MARVEL_RIVALS]
CATALOG = [dict(id=key, theme=theme, name=name) for key, theme, name in CHARACTERS]
for slug, _ in MARVEL_RIVALS:
    if slug == 'daredevil':
        character = next(c for c in CATALOG if c['id'] == f'marvel-rivals-{slug}')
        character['static_sprite'] = f'/static/stream-buddies/walk-v3/marvel-rivals-{slug}.png?v=marvel-static-2'
for slug, number in DEX.items():
    if slug not in ANIMATED_POKEMON:
        character_id = DEX_IDS[number]
        name = DEX_NAMES[number - 1].replace('_', ' ')
        CATALOG.append(dict(id=character_id, theme='pokemon', name=name, walk_sheet=True))
DEFAULTS = dict(enabled=True, theme='fantasia', canvas_format='horizontal', font='Verdana', font_size=14,
                line_spacing=120, letter_spacing=0, max_friends=20, base_size=56,
                max_size=112, coins_to_max=1000, bubbles=True, speech_duration=4, speed=40, show_names=True,
                show_donor_count=False, donor_count_outline=True, show_commenter_name=True)
RANGES = dict(font_size=(10, 64), line_spacing=(80, 200), letter_spacing=(0, 10),
              max_friends=(1, 50), base_size=(32, 160), max_size=(32, 160), coins_to_max=(10, 1000000),
              speech_duration=(1, 20), speed=(0, 150))
FONTS = ['Verdana', 'Arial', 'Georgia', 'Trebuchet MS', 'Courier New', 'system-ui']

PACK_LIMIT = 8 * 1024 * 1024
DIRECTIONS = {'up', 'down', 'left', 'right'}


def require_pack(condition, message):
    if not condition:
        raise ValueError(message)


def unique_fields(pairs):
    fields = dict(pairs)
    require_pack(len(fields) == len(pairs), 'Campo JSON repetido')
    return fields


def clean_sheet(raw, width, height):
    """Accept non-interlaced RGBA8 PNGs. Retain only verified pixel chunks."""
    signature = b'\x89PNG\r\n\x1a\n'
    require_pack(raw.startswith(signature), 'Se requiere PNG RGBA')
    offset = len(signature)
    result = bytearray(signature)
    pixels = bytearray()
    ended = False
    header = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    while offset + 12 <= len(raw):
        length, kind = struct.unpack_from('>I4s', raw, offset)
        end = offset + length + 12
        require_pack(end <= len(raw), 'PNG incompleto')
        data = memoryview(raw)[offset + 8:end - 4]
        crc, = struct.unpack_from('>I', raw, end - 4)
        require_pack(zlib.crc32(data, zlib.crc32(kind)) == crc, 'PNG dañado')
        if offset == 8 or kind == b'IHDR':
            require_pack(offset == 8 and kind == b'IHDR' and data == header,
                         'Dimensiones o formato PNG incorrectos')
        elif kind == b'IDAT':
            pixels.extend(data)
        elif kind == b'IEND':
            require_pack(length == 0 and end == len(raw), 'Final PNG inválido')
            ended = True
        else:
            require_pack(kind[:1].islower() and kind not in (b'acTL', b'fcTL', b'fdAT'),
                         'El PNG debe ser una hoja estática RGBA')
            offset = end
            continue
        result.extend(memoryview(raw)[offset:end])
        offset = end
    require_pack(ended, 'PNG incompleto')
    stride = width * 4 + 1
    decoder = zlib.decompressobj()
    scanlines = decoder.decompress(pixels, stride * height + 1)
    require_pack(decoder.eof and not decoder.unused_data and len(scanlines) == stride * height
                 and max(scanlines[::stride]) <= 4, 'Píxeles PNG inválidos')
    return bytes(result)


def read_pack(payload):
    # Bound the central directory before ZipFile constructs an object for each entry.
    require_pack(len(payload) >= 22 and payload[-22:-18] == b'PK\x05\x06', 'ZIP inválido')
    require_pack(payload[-42:-38] != b'PK\x06\x07', 'ZIP64 no admitido')
    disk, start_disk, entries_disk, entries, central_size, central_at, comment = struct.unpack_from(
        '<4H2IH', payload, len(payload) - 18)
    require_pack(disk == start_disk == comment == 0 and entries_disk == entries
                 and 2 <= entries <= 56 and central_size <= 16384
                 and central_at + central_size == len(payload) - 22, 'Directorio ZIP inválido')
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        files = archive.infolist()
        names = {f.filename for f in files}
        require_pack(len(files) == len(names) == entries and 'manifest.json' in names
                     and sum(f.file_size for f in files) <= PACK_LIMIT, 'Archivos ZIP inválidos')
        for f in files:
            require_pack(f.orig_filename == f.filename and
                         re.fullmatch(r'manifest\.json|[a-z][a-z0-9-]{0,39}\.png', f.filename)
                         and stat.S_IFMT(f.external_attr >> 16) in (0, stat.S_IFREG)
                         and not (f.flag_bits & 1 or f.external_attr & 0x410)
                         and f.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED),
                         'Entrada ZIP no admitida')
        require_pack(archive.getinfo('manifest.json').file_size <= 32768, 'Manifiesto demasiado grande')
        def read_entry(name):
            with archive.open(name) as stream:
                return stream.read(archive.getinfo(name).file_size + 1)

        meta = json.loads(read_entry('manifest.json').decode('utf-8'), object_pairs_hook=unique_fields)
        require_pack(isinstance(meta, dict) and set(meta) == {'version', 'id', 'name', 'characters'}
                     and type(meta['version']) is int and meta['version'] == 1, 'Versión o manifiesto inválido')

        def identity(entry):
            require_pack(isinstance(entry.get('id'), str) and re.fullmatch(r'[a-z][a-z0-9-]{0,39}', entry['id'])
                         and isinstance(entry.get('name'), str) and entry['name'].strip() and len(entry['name']) <= 80
                         and entry['name'].isprintable(), 'ID o nombre inválido')

        identity(meta)
        characters = meta['characters']
        require_pack(isinstance(characters, list) and len(characters) == entries - 1, 'Lista de personajes inválida')
        sheets = {}
        catalog = []
        total_pixels = 0
        for c in characters:
            require_pack(isinstance(c, dict) and set(c) == {'id', 'name', 'frame_width', 'frame_height',
                         'frames', 'directions'}, 'Metadatos de personaje inválidos')
            identity(c)
            key = c['id']
            require_pack(key not in sheets and key + '.png' in names, 'Hoja ausente o ID repetido')
            rows = c['directions']
            require_pack(isinstance(rows, list) and len(rows) == 4 and all(isinstance(d, str) for d in rows)
                         and set(rows) == DIRECTIONS, 'Se requieren cuatro direcciones distintas')
            require_pack(all(type(c[k]) is int and 1 <= c[k] <= limit for k, limit in
                             [('frames', 128), ('frame_width', 512), ('frame_height', 512)]), 'Cuadrícula inválida')
            width, height = c['frame_width'] * c['frames'], c['frame_height'] * 4
            total_pixels += width * height
            require_pack(width <= 8192 and width * height <= 2**20 and total_pixels <= 2**22,
                         'Demasiados píxeles')
            sheets[key] = clean_sheet(read_entry(key + '.png'), width, height)
            theme = 'pack:' + meta['id']
            sheet = {k: c[k] for k in ('frames', 'frame_width', 'frame_height', 'directions')}
            digest = hashlib.sha256(sheets[key]).hexdigest()[:16]
            sheet['url'] = f"/broadcast/stream-buddies/packs/{meta['id']}/{key}.png?v={digest}"
            catalog.append(dict(id=f'{theme}:{key}', theme=theme, name=c['name'], sheet=sheet))
        return meta['id'], meta['name'], catalog, sheets


class StreamBuddies:
    def __init__(self, app, runtime):
        self.r = runtime
        self.settings = dict(DEFAULTS)
        self.assignment_session = None
        self.assignments = {}
        self.bags = {}
        self.donors = {}
        self.choices = {}
        self.room = None
        self.pack_db = data_dir() / 'stream-buddy-packs.sqlite3'
        self.packs = {}
        if self.pack_db.is_file():
            with closing(sqlite3.connect(self.pack_db)) as db:
                if db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='packs'").fetchone():
                    for key, name, catalog in db.execute('SELECT id, name, catalog FROM packs'):
                        if key != 'marvel-rivals':
                            self.packs[key] = (name, json.loads(catalog))
        self.register(app)

    def catalog(self):
        return CATALOG + [c for key, (_, chars) in self.packs.items()
                          if key != 'marvel-rivals' for c in chars]

    def pack_list(self):
        return [dict(id=key, name=name, theme='pack:' + key, count=len(chars))
                for key, (name, chars) in sorted(self.packs.items()) if key != 'marvel-rivals']

    def install_pack(self, key, name, chars, sheets):
        if key == 'marvel-rivals':
            raise ValueError('La colección anterior de Marvel Rivals ya no está disponible')
        self.pack_db.parent.mkdir(parents=True, exist_ok=True)
        with closing(sqlite3.connect(self.pack_db)) as db, db:
            db.execute('CREATE TABLE IF NOT EXISTS packs(id TEXT PRIMARY KEY, name TEXT, catalog TEXT)')
            db.execute('CREATE TABLE IF NOT EXISTS sheets(pack TEXT, id TEXT, png BLOB, PRIMARY KEY(pack,id))')
            db.execute('INSERT INTO packs VALUES (?,?,?)', (key, name, json.dumps(chars)))
            db.executemany('INSERT INTO sheets VALUES (?,?,?)', ((key, k, png) for k, png in sheets.items()))
        self.packs[key] = (name, chars)
        self.bags.pop('todos', None)

    def remove_pack(self, key):
        theme = 'pack:' + key
        with closing(sqlite3.connect(self.pack_db)) as db, db:
            db.execute('DELETE FROM sheets WHERE pack=?', (key,))
            db.execute('DELETE FROM packs WHERE id=?', (key,))
        del self.packs[key]
        self.assignments = {k: v for k, v in self.assignments.items() if not v.startswith(theme + ':')}
        self.bags.pop(theme, None)
        self.bags.pop('todos', None)
        if self.settings['theme'] == theme:
            self.settings = dict(self.settings, theme=DEFAULTS['theme'])
            if self.r.archive:
                self.r.archive.set_setting('stream_buddies', self.settings)

    def _sync_session(self, session):
        if self.assignment_session != session:
            self.assignment_session = session
            self.assignments.clear()
            self.bags.clear()
            self.donors.clear()
            self.choices.clear()
            self.room = None

    def bind_room(self, room):
        """Restore choices only after TikTok identifies this exact LIVE room."""
        self._sync_session(str(self.r.feed_session))
        if self.room and self.room != str(room):
            self.donors.clear()
            self.choices.clear()
        self.room = str(room)
        if self.r.archive:
            try:
                saved = self.r.archive.settings().get('stream_buddies_choices', {})
            except (OSError, ValueError, sqlite3.Error):
                logging.getLogger(__name__).warning('Stream Buddies choices could not be restored')
                return
            if isinstance(saved, dict) and saved.get('room') == self.room and isinstance(saved.get('choices'), dict):
                self.choices = {**saved['choices'], **self.choices}
                for identity in self.choices:
                    self.donors.setdefault(identity, identity)
            if self.choices:
                self._save_choices()

    def _save_choices(self):
        if self.r.archive and self.room:
            try:
                self.r.archive.set_setting('stream_buddies_choices', dict(room=self.room, choices=dict(self.choices)))
            except (OSError, sqlite3.Error):
                logging.getLogger(__name__).warning('Stream Buddies choices could not be saved')

    def record_donor(self, public_handle):
        """Only a public TikTok handle may establish eligibility, even for a zero-value gift."""
        self._sync_session(str(self.r.feed_session))
        if public_handle:
            self.donors[public_handle.lstrip('@').casefold()] = public_handle

    def choose_pokemon(self, public_handle, comment):
        command = comment.strip().split(maxsplit=1)
        if len(command) != 2 or command[0].casefold() not in ('!pokemon', '!pokémon'):
            return False
        self._sync_session(str(self.r.feed_session))
        identity = (public_handle or '').lstrip('@').casefold()
        if not identity or identity not in self.donors:
            return False
        species = command[1].strip()
        number = int(species) if re.fullmatch(r'[0-9]{1,3}', species) else DEX.get(species_slug(species))
        if number not in DEX_IDS:
            return False
        self.choices[identity] = DEX_IDS[number]
        self._save_choices()
        return True

    def choose_marvel_rivals(self, public_handle, comment):
        command = comment.strip().split(maxsplit=1)
        if len(command) != 2 or command[0].casefold() != '!marvel':
            return False
        self._sync_session(str(self.r.feed_session))
        identity = (public_handle or '').lstrip('@').casefold()
        if not identity or identity not in self.donors:
            return False
        normalize = lambda name: re.sub(r'[^a-z0-9]', '', name.casefold())
        characters = {normalize(name): f'marvel-rivals-{slug}' for slug, name in MARVEL_RIVALS}
        character_id = characters.get(normalize(command[1].strip()))
        if not character_id:
            return False
        self.choices[identity] = character_id
        self._save_choices()
        return True

    def character(self, session, identity, theme):
        """Session-owned shuffle bags shared by every browser source and preview-free."""
        self._sync_session(session)
        if identity in self.choices:
            return self.choices[identity]
        key = (theme, identity)
        if key not in self.assignments:
            bag = self.bags.setdefault(theme, [])
            if not bag:
                bag.extend(c['id'] for c in self.catalog() if theme == 'todos' or c['theme'] == theme)
                random.SystemRandom().shuffle(bag)
            self.assignments[key] = bag.pop()
        return self.assignments[key]

    def validate(self, data):
        if not isinstance(data, dict):
            raise ValueError('Configuración inválida')
        out = {**self.settings, **{k: v for k, v in data.items() if k in DEFAULTS}}
        if out['canvas_format'] not in ('vertical', 'horizontal'):
            raise ValueError('Formato de lienzo inválido')
        for k, (low, high) in RANGES.items():
            if isinstance(out[k], bool) or not isinstance(out[k], (int, float)) or not math.isfinite(out[k]) or not low <= out[k] <= high:
                raise ValueError('Fuera de rango: ' + k)
            out[k] = int(out[k])
        for k in ('enabled', 'bubbles', 'show_names', 'show_donor_count', 'donor_count_outline', 'show_commenter_name'):
            if not isinstance(out[k], bool):
                raise ValueError('Valor inválido: ' + k)
        if out['max_size'] < out['base_size']:
            raise ValueError('El tamaño máximo debe ser mayor o igual al tamaño base')
        if out['font'] not in FONTS or out['theme'] not in ['todos', *COLLECTIONS, *('pack:' + k for k in self.packs)]:
            raise ValueError('Fuente o tema inválido')
        return out

    def restore(self):
        try:
            saved = dict(self.r.archive.settings().get('stream_buddies', {})) if self.r.archive else {}
            if saved.get('canvas_format') == 'auto':
                saved['canvas_format'] = 'horizontal'
            if str(saved.get('theme', '')).startswith('pack:') and saved['theme'][5:] not in self.packs:
                saved['theme'] = DEFAULTS['theme']
            if saved and 'coins_to_max' not in saved:
                # Migrate the oversized static-sprite defaults to the mobile collections.
                saved.update(base_size=56, max_size=112, font_size=14, coins_to_max=1000)
                if saved.get('theme') == 'todos':
                    saved['theme'] = 'fantasia'
            self.settings = self.validate(saved)
        except (ValueError, TypeError):
            self.settings = dict(DEFAULTS)

    def tts_name_mode(self):
        try:
            stored = self.r.archive.settings().get('browser_preferences', {}) if self.r.archive else {}
            preferences = json.loads(stored.get('tikreader.preferences', '{}')) if isinstance(stored, dict) else {}
        except (OSError, ValueError, TypeError, sqlite3.Error):
            preferences = {}
        if not isinstance(preferences, dict):
            return 'account'
        mode = preferences.get('tts-name-mode')
        if mode in ('account', 'profile', 'both', 'none'):
            return mode
        if 'tts-read-name' in preferences or 'tts-use-profile-name' in preferences:
            if preferences.get('tts-read-name') is False:
                return 'none'
            return 'profile' if preferences.get('tts-use-profile-name') else 'account'
        return 'account'

    def snapshot(self):
        with self.r.feed_lock:
            settings = dict(self.settings)
            p = self.r.production.settings
            muted = not settings['enabled'] or p['emergency'] or p['scene'] != 'talk'
            session = str(self.r.feed_session)
            self._sync_session(session)
            totals = dict(self.r.gifter_diamonds)
            ranked_handles = {str(user).lstrip('@').casefold() for user in totals}
            for identity in self.choices:
                if identity in self.donors and identity not in ranked_handles:
                    totals[self.donors[identity]] = 0
            # Reserve characters in arrival order, including donors outside the visible ranking.
            for user, coins in self.r.gifter_diamonds.items():
                if coins > 0:
                    self.character(session, str(user).lstrip('@').casefold(), settings['theme'])
            members = []
            if not muted:
                comments = {}
                for c in self.r.comment_history:
                    if c.get('kind') in (None, 'comment') and str(c.get('session')) == session:
                        comments[str(c.get('user', '')).lstrip('@').casefold()] = c
                ranked = sorted(totals.items(), key=lambda x: (-x[1], x[0]))
                for user, coins in ranked:
                    identity = str(user).lstrip('@').casefold()
                    if coins <= 0 and identity not in self.choices:
                        continue
                    comment = comments.get(identity, {})
                    display_name = ('Participante' if self.r.production.settings['hide_names']
                                    else str(comment.get('display_name') or ''))
                    members.append(dict(id=hashlib.sha256((session+'\0'+identity).encode()).hexdigest()[:24],
                                        sprite_seed=int(hashlib.sha256(identity.encode()).hexdigest()[:8], 16),
                                        character_id=self.character(session, identity, settings['theme']),
                                        user=str(user), display_name=display_name, coins=coins,
                                        comment=str(comment.get('comment', ''))[:240] if settings['bubbles'] else '',
                                        comment_id=str(comment.get('id', '')) if settings['bubbles'] else ''))
                    if len(members) >= settings['max_friends']:
                        break
            custom = {m['character_id'] for m in members if m['character_id'].startswith('pack:')}
            sheets = [c for _, chars in self.packs.values() for c in chars if c['id'] in custom]
            return self.r.production.sanitize(dict(settings=settings, session=session, muted=muted,
                                                   tts_name_mode=self.tts_name_mode(), members=members,
                                                   pack_characters=sheets))

    def register(self, app):
        @app.route('/stream-buddies', methods=['GET', 'POST'])
        def stream_buddies_settings():
            if request.method == 'POST':
                try:
                    with self.r.feed_lock:
                        updated = self.validate(request.get_json(silent=True))
                        if self.r.archive:
                            self.r.archive.set_setting('stream_buddies', updated)
                        self.settings = updated
                except ValueError as exc:
                    return jsonify(error=str(exc)), 400
            with self.r.feed_lock:
                return jsonify(settings=self.settings, characters=self.catalog(), packs=self.pack_list())

        @app.route('/stream-buddies/packs', methods=['GET', 'POST'])
        def stream_buddies_packs():
            if request.method == 'POST':
                if request.mimetype != 'application/zip':
                    return jsonify(error='Envía un archivo ZIP'), 415
                request.max_content_length = PACK_LIMIT
                try:
                    pack = read_pack(request.get_data(cache=False))
                    with self.r.feed_lock:
                        self.install_pack(*pack)
                except sqlite3.IntegrityError:
                    return jsonify(error='Ya existe una colección con ese ID'), 409
                except ValueError as exc:
                    return jsonify(error=str(exc)), 400
                except (zipfile.BadZipFile, zlib.error, RecursionError, NotImplementedError, EOFError):
                    return jsonify(error='ZIP o PNG inválido'), 400
            with self.r.feed_lock:
                return jsonify(packs=self.pack_list()), 201 if request.method == 'POST' else 200

        @app.delete('/stream-buddies/packs/<key>')
        def remove_buddy_pack(key):
            with self.r.feed_lock:
                if key not in self.packs:
                    return jsonify(error='Colección desconocida'), 404
                self.remove_pack(key)
                return jsonify(packs=self.pack_list(), settings=self.settings)

        @app.get('/broadcast/stream-buddies/packs/<key>/<sprite>.png')
        def buddy_pack_sheet(key, sprite):
            with self.r.feed_lock:
                if key not in self.packs:
                    return '', 404
                with closing(sqlite3.connect(self.pack_db)) as db:
                    row = db.execute('SELECT png FROM sheets WHERE pack=? AND id=?', (key, sprite)).fetchone()
            if not row:
                return '', 404
            return Response(row[0], mimetype='image/png', headers={'X-Content-Type-Options': 'nosniff'})

        @app.route('/broadcast/stream-buddies')
        def stream_buddies_feed():
            return jsonify(self.snapshot())

        @app.route('/widget/stream-buddies')
        def stream_buddies_widget():
            with self.r.feed_lock:
                return render_template('stream_buddies.html', settings=self.settings,
                                       characters=self.catalog(), tts_name_mode=self.tts_name_mode())

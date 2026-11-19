"""Stream buddies: session donors, private previews and persisted appearance."""
import hashlib
import logging
import math
import random
import re
import sqlite3
from flask import jsonify, render_template, request

COLLECTIONS = dict(fantasia='Dragones', dinosaurios='Dinosaurios', cyborgs='Robots',
                   mascotas='Mascotas', goblins='Goblins', elfos='Elfos',
                   monstruos='Monstruos', chibis='Personas chibi', pokemon='Pokémon',
                   anime='Clásicos del anime')
POKEMON = (('pikachu', 'Pikachu'), ('eevee', 'Eevee'), ('charizard', 'Charizard'),
           ('bulbasaur', 'Bulbasaur'), ('squirtle', 'Squirtle'), ('mewtwo', 'Mewtwo'),
           ('gengar', 'Gengar'), ('snorlax', 'Snorlax'), ('charmander', 'Charmander'),
           ('vulpix', 'Vulpix'), ('jigglypuff', 'Jigglypuff'), ('psyduck', 'Psyduck'),
           ('mudkip', 'Mudkip'), ('gardevoir', 'Gardevoir'), ('riolu', 'Riolu'), ('lucario', 'Lucario'))
ANIME = (('goku', 'Goku'), ('luffy', 'Luffy'), ('sailor-moon', 'Sailor Moon'),
         ('totoro', 'Totoro'), ('doraemon', 'Doraemon'), ('seiya', 'Seiya'),
         ('naruto', 'Naruto'), ('ichigo', 'Ichigo Kurosaki'), ('inuyasha', 'Inuyasha'),
         ('astro-boy', 'Astro Boy'), ('tanjiro', 'Tanjiro'))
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
              for theme, label in COLLECTIONS.items() if theme not in ('pokemon', 'anime') for i in range(10)] + [
                  (f'pokemon-{slug}', 'pokemon', name) for slug, name in POKEMON] + [
                  (f'anime-{slug}', 'anime', name) for slug, name in ANIME]
CATALOG = [dict(id=key, theme=theme, name=name) for key, theme, name in CHARACTERS]
for slug, number in DEX.items():
    if slug not in ANIMATED_POKEMON:
        character_id = DEX_IDS[number]
        name = DEX_NAMES[number - 1].replace('_', ' ')
        CATALOG.append(dict(id=character_id, theme='pokemon', name=name,
                            static_sprite=f'/static/stream-buddies/pokemon-150/{number}.png'))
DEFAULTS = dict(enabled=True, theme='fantasia', canvas_format='horizontal', font='Verdana', font_size=14,
                line_spacing=120, letter_spacing=0, max_friends=20, base_size=56,
                max_size=112, coins_to_max=1000, bubbles=True, speech_duration=4, speed=40, show_names=True)
RANGES = dict(font_size=(10, 64), line_spacing=(80, 200), letter_spacing=(0, 10),
              max_friends=(1, 50), base_size=(32, 160), max_size=(32, 160), coins_to_max=(10, 1000000),
              speech_duration=(1, 20), speed=(0, 150))
FONTS = ['Verdana', 'Arial', 'Georgia', 'Trebuchet MS', 'Courier New', 'system-ui']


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
        self.register(app)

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

    def character(self, session, identity, theme):
        """Session-owned shuffle bags shared by every browser source and preview-free."""
        self._sync_session(session)
        if identity in self.choices:
            return self.choices[identity]
        key = (theme, identity)
        if key not in self.assignments:
            bag = self.bags.setdefault(theme, [])
            if not bag:
                bag.extend(c['id'] for c in CATALOG if theme == 'todos' or c['theme'] == theme)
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
        for k in ('enabled', 'bubbles', 'show_names'):
            if not isinstance(out[k], bool):
                raise ValueError('Valor inválido: ' + k)
        if out['max_size'] < out['base_size']:
            raise ValueError('El tamaño máximo debe ser mayor o igual al tamaño base')
        if out['font'] not in FONTS or out['theme'] not in ['todos'] + [c[1] for c in CHARACTERS]:
            raise ValueError('Fuente o tema inválido')
        return out

    def restore(self):
        try:
            saved = dict(self.r.archive.settings().get('stream_buddies', {})) if self.r.archive else {}
            if saved.get('canvas_format') == 'auto':
                saved['canvas_format'] = 'horizontal'
            if saved and 'coins_to_max' not in saved:
                # Migrate the oversized static-sprite defaults to the mobile collections.
                saved.update(base_size=56, max_size=112, font_size=14, coins_to_max=1000)
                if saved.get('theme') == 'todos':
                    saved['theme'] = 'fantasia'
            self.settings = self.validate(saved)
        except (ValueError, TypeError):
            self.settings = dict(DEFAULTS)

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
                    members.append(dict(id=hashlib.sha256((session+'\0'+identity).encode()).hexdigest()[:24],
                                        sprite_seed=int(hashlib.sha256(identity.encode()).hexdigest()[:8], 16),
                                        character_id=self.character(session, identity, settings['theme']),
                                        user=str(user), coins=coins,
                                        comment=str(comment.get('comment', ''))[:240] if settings['bubbles'] else '',
                                        comment_id=str(comment.get('id', '')) if settings['bubbles'] else ''))
                    if len(members) >= settings['max_friends']:
                        break
            return self.r.production.sanitize(dict(settings=settings, session=session, muted=muted, members=members))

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
            return jsonify(settings=self.settings, characters=CATALOG)

        @app.route('/broadcast/stream-buddies')
        def stream_buddies_feed():
            return jsonify(self.snapshot())

        @app.route('/widget/stream-buddies')
        def stream_buddies_widget():
            return render_template('stream_buddies.html', settings=self.settings,
                                   characters=CATALOG)

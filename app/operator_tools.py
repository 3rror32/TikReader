"""Operator tools: private diagnostics, safe profiles and manual controls."""
import copy
import filecmp
import io
import json
import shutil
import sqlite3
import stat
import struct
import tempfile
import time
import re
import zipfile
import zlib
from pathlib import Path
from types import SimpleNamespace
from flask import request,jsonify,Response,send_file


class CreatorPackage:
    version = 1
    mb = 1024 * 1024
    limit = 80 * mb
    asset_name = re.compile(r'(media/[a-f0-9]{32}\.(?:wav|mp4)|overlays/[a-f0-9]{32}\.(?:png|jpg|gif|webp|mp4|webm|mp3|wav))')

    def __init__(self, runtime):
        self.r = runtime

    def path(self, member):
        if not self.asset_name.fullmatch(member):
            raise ValueError('Ruta de recurso inválida')
        group, name = member.split('/')
        folder = self.r.interactive.folder if group == 'media' else self.r.animation_studio.folder
        return folder / name

    def references(self, scenes, rules, sounds):
        refs = {'media/' + name for name in sounds}
        for scene in scenes.values():
            for layer in scene['layers']:
                if layer['kind'] == 'media':
                    refs.add('overlays/' + layer['asset'])
        for rule in rules:
            for step in [rule, *rule['steps']]:
                if step['action'] in ('sound', 'random_sound', 'video'):
                    refs.update('media/' + name.strip() for name in step['value'].split(','))
        return refs

    def member_limit(self, member):
        if member == 'manifest.json':return self.mb
        return (5 if member.startswith('media/') and member.endswith('.wav') else 20) * self.mb

    def export(self):
        r = self.r
        scenes = {sid:r.creator_suite.scene(item['draft']) for sid,item in r.creator_suite.read('scenes')['items'].items()}
        rules = [r.interactive.validate(rule) for rule in r.interactive.rules]
        sounds = sorted(path.name for path in r.interactive.folder.glob('*.wav')
                        if self.asset_name.fullmatch('media/' + path.name))
        refs = self.references(scenes, rules, sounds)
        if len(refs) > 256:raise ValueError('Máximo 256 recursos por paquete')
        media_labels = r.archive.settings().get('media_labels', {})
        manifest = dict(format='tikreader', version=self.version, scenes=scenes, rules=rules,
                        points=r.points.validate(r.points.config), sounds=sounds,
                        labels={n:media_labels[n] for n in sounds if n in media_labels}, assets=sorted(refs))
        raw = json.dumps(manifest, ensure_ascii=False, allow_nan=False).encode()
        total = len(raw)
        if total > self.mb:raise ValueError('El manifiesto supera 1 MB')
        output = io.BytesIO()
        with zipfile.ZipFile(output, 'w') as archive:
            archive.writestr('manifest.json', raw)
            for name in sorted(refs):
                path = self.path(name)
                if path.is_symlink() or not path.is_file():raise ValueError('Falta un recurso en la biblioteca')
                size = path.stat().st_size
                total += size
                if size > self.member_limit(name) or total > self.limit - self.mb:
                    raise ValueError('Los recursos superan el tamaño permitido del paquete')
                archive.write(path, name)
        output.seek(0)
        return output

    def unpack(self, data, folder):
        # Version 1 uses a bounded, single-disk ZIP with no archive comment.
        if not 22 <= len(data) <= self.limit or data[-22:-18] != b'PK\x05\x06':
            raise ValueError('Paquete ZIP inválido')
        disk, start, local, count, size, offset, comment = struct.unpack_from('<4H2LH', data, len(data)-18)
        if (disk or start or comment or data[-42:-38] == b'PK\x06\x07' or not 1 <= local == count <= 257
                or size > 128 * 1024 or offset + size != len(data)-22):
            raise ValueError('Directorio ZIP inválido')
        members = set()
        total = 0
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            if len(archive.infolist()) != count:raise ValueError('Inventario ZIP inválido')
            for item in archive.infolist():
                name = item.orig_filename
                if name in members or name != item.filename or (name != 'manifest.json' and not self.asset_name.fullmatch(name)):
                    raise ValueError('Archivo repetido o ruta no permitida')
                if (item.flag_bits & ~0x80e or item.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
                        or stat.S_IFMT(item.external_attr >> 16) not in (0, stat.S_IFREG)):
                    raise ValueError('Tipo de archivo ZIP no admitido')
                total += item.file_size
                if item.file_size > self.member_limit(name) or total > self.limit - self.mb:
                    raise ValueError('Contenido descomprimido demasiado grande')
                path = folder / name
                path.parent.mkdir(exist_ok=True)
                with archive.open(item) as source, path.open('xb') as target:
                    shutil.copyfileobj(source, target)
                if path.stat().st_size != item.file_size:raise ValueError('Recurso incompleto')
                if name != 'manifest.json':
                    self.check_media(path)
                members.add(name)
        if 'manifest.json' not in members:raise ValueError('Falta el manifiesto del paquete')
        def unique_keys(pairs):
            result = dict(pairs)
            if len(result) != len(pairs):raise ValueError('Clave repetida en el manifiesto')
            return result
        manifest = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'), object_pairs_hook=unique_keys)
        return manifest, members - {'manifest.json'}

    def check_media(self, path):
        with path.open('rb') as file:
            header = file.read(4096)
        signatures = {
            '.png': header.startswith(b'\x89PNG\r\n\x1a\n'),
            '.jpg': header.startswith(b'\xff\xd8\xff'), '.gif': header.startswith((b'GIF87a', b'GIF89a')),
            '.webp': header.startswith(b'RIFF') and header[8:12] == b'WEBP',
            '.wav': header.startswith(b'RIFF') and header[8:12] == b'WAVE',
            '.mp4': len(header) >= 12 and header[4:8] == b'ftyp',
            '.webm': header.startswith(b'\x1a\x45\xdf\xa3') and b'webm' in header,
            '.mp3': header.startswith((b'ID3', b'\xff\xfb', b'\xff\xf3', b'\xff\xf2')),
        }
        if not signatures.get(path.suffix):raise ValueError('El contenido del recurso no coincide con su formato')

    def validate(self, manifest, members, folder):
        keys = {'format', 'version', 'scenes', 'rules', 'points', 'sounds', 'labels', 'assets'}
        if (not isinstance(manifest, dict) or manifest.keys() != keys or manifest['format'] != 'tikreader'
                or type(manifest['version']) is not int or manifest['version'] != self.version
                or manifest['assets'] != sorted(members)):
            raise ValueError('Formato, versión o inventario de paquete incompatible')
        scenes, rules, sounds, labels = (manifest[k] for k in ('scenes','rules','sounds','labels'))
        if not isinstance(scenes, dict) or len(scenes)>40 or not isinstance(rules, list) or len(rules)>50:
            raise ValueError('Número de escenas o reglas inválido')
        if (not isinstance(sounds, list) or len(sounds)>256 or len(set(sounds)) != len(sounds)
                or any(not isinstance(n, str) or not n.endswith('.wav') or 'media/'+n not in members for n in sounds)):
            raise ValueError('Lista de sonidos inválida')
        if not isinstance(labels, dict) or any(n not in sounds or not isinstance(v,str) or len(v)>80 for n,v in labels.items()):
            raise ValueError('Etiquetas de sonidos inválidas')
        # Run the ordinary scene and rule validators against the isolated asset directories.
        interactive = copy.copy(self.r.interactive)
        interactive.folder = folder/'media'
        animation = copy.copy(self.r.animation_studio)
        animation.folder = folder/'overlays'
        creator = copy.copy(self.r.creator_suite)
        creator.r = SimpleNamespace(animation_studio=animation, WIDGET_PANELS=self.r.WIDGET_PANELS,
                                    overlay_animations=self.r.overlay_animations)
        if any(not re.fullmatch(r'[a-zA-Z0-9_-]{1,64}', sid) for sid in scenes):
            raise ValueError('Identificador de escena inválido')
        clean_scenes = {sid:creator.scene(scene) for sid,scene in scenes.items()}
        clean_rules = [interactive.validate(rule) for rule in rules]
        points = self.r.points.validate(manifest['points'])
        for raw, clean in ((scenes, clean_scenes), (rules, clean_rules), (manifest['points'], points)):
            if json.dumps(raw, sort_keys=True, allow_nan=False) != json.dumps(clean, sort_keys=True, allow_nan=False):
                raise ValueError('El paquete contiene ajustes incompletos o fuera de rango')
        if len({r['id'] for r in clean_rules}) != len(rules) or self.references(clean_scenes, clean_rules, sounds) != members:
            raise ValueError('Reglas duplicadas o recursos sin referencia')
        state = self.r.creator_suite.read('scenes')
        for sid, scene in clean_scenes.items():
            state['items'].setdefault(sid, {})['draft'] = scene
        if len(state['items'])>40:raise ValueError('La biblioteca superaría 40 escenas')
        state['revision'] += 1
        merged = {rule['id']:rule for rule in self.r.interactive.rules}
        merged.update((rule['id'], dict(rule, enabled=False)) for rule in clean_rules)
        if len(merged)>50:raise ValueError('La biblioteca superaría 50 reglas')
        existing_labels = self.r.archive.settings().get('media_labels', {})
        return dict(creator_scenes=state, interactive_rules=list(merged.values()), points_config=points,
                    media_labels={**existing_labels, **labels})

    def apply(self, manifest, members, folder):
        r = self.r
        settings = self.validate(manifest, members, folder)
        additions = []
        totals = {}
        for member in sorted(members):
            source, target = folder/member, self.path(member)
            if target.is_symlink():raise ValueError('Destino de recurso inválido')
            if target.exists():
                if not target.is_file() or not filecmp.cmp(source, target, shallow=False):
                    raise ValueError('Un identificador ya pertenece a otro recurso local')
                continue
            pattern = ('*' if member.startswith('overlays/') else '*' + target.suffix)
            bucket = (target.parent, pattern)
            if bucket not in totals:
                totals[bucket] = sum(p.stat().st_size for p in target.parent.glob(pattern) if p.is_file())
            totals[bucket] += source.stat().st_size
            if totals[bucket] > (50 if pattern=='*.wav' else 100) * self.mb:
                raise ValueError('La importación superaría el espacio de la biblioteca')
            additions.append((source,target))
        created = []
        try:
            for source, target in additions:
                target.parent.mkdir(parents=True, exist_ok=True)
                with target.open('xb') as output:
                    created.append(target)
                    with source.open('rb') as asset:shutil.copyfileobj(asset, output)
            with r.archive.connect() as db:
                db.executemany('INSERT OR REPLACE INTO settings VALUES (?,?)',
                               [(key,json.dumps(value)) for key,value in settings.items()])
        except Exception:
            for path in created:path.unlink(missing_ok=True)
            raise
        r.interactive.rules = settings['interactive_rules']
        r.points.config = settings['points_config']
        r.reliability.labels = settings['media_labels']
        return dict(scenes=len(manifest['scenes']), rules=len(manifest['rules']), sounds=len(manifest['sounds']))

class OperatorTools:
    def __init__(self,app,r):
        self.r=r;self.manual_last={};self.register(app)

    def audit(self):
        i=self.r.interactive
        with i.lock:
            rules=copy.deepcopy(i.rules);issues=[]
            for rule in rules:
                try:i.validate(rule)
                except (ValueError,TypeError) as exc:issues.append(dict(rule=rule['name'],problem=str(exc)))
            conflicts=[]
            for n,a in enumerate(rules):
                for b in rules[n+1:]:
                    if a['enabled'] and b['enabled'] and a['event']==b['event'] and (not a['match'] or not b['match'] or a['match'].casefold() in b['match'].casefold() or b['match'].casefold() in a['match'].casefold()):
                        conflicts.append([a['name'],b['name']])
            return dict(active=sum(r['enabled'] for r in rules),issues=issues,possible_conflicts=conflicts,external_enabled=i.external,pending=len(i.pending),
                        omissions=dict(i.omissions),connected=self.r.state['connected'],archive=self.r.archive is not None,
                        spotify_connected=bool(self.r.spotify.tokens),muted=self.r.production.settings['emergency'])

    def profile_settings(self):
        saved=self.r.archive.settings() if self.r.archive else {}
        return dict(animation_templates=copy.deepcopy(self.r.animation_studio.templates),
            overlay_goals=copy.deepcopy(self.r.live_counters.goals),points_config=dict(self.r.points.config),
            minecraft_config=copy.deepcopy(self.r.minecraft.config),
            widget_customizations=saved.get('widget_customizations',{}),
            interactive_overlay_games=copy.deepcopy(self.r.interactive.overlay_games),
            creator_scenes={sid:copy.deepcopy(row['draft']) for sid,row in saved.get('creator_scenes',{}).get('items',{}).items()})

    def validate_settings(self, data):
        if not isinstance(data,dict):raise ValueError('Ajustes de perfil inválidos')
        out={}
        if 'creator_scenes' in data:
            incoming=data['creator_scenes']
            if not isinstance(incoming,dict) or len(incoming)>40:raise ValueError('Escenas de perfil inválidas')
            state=self.r.creator_suite.read('scenes') if self.r.archive else dict(revision=0,items={})
            for sid,scene in incoming.items():
                if not re.fullmatch(r'[a-zA-Z0-9_-]{1,64}',sid):raise ValueError('Identificador de escena inválido')
                row=state['items'].setdefault(sid,{})
                row['draft']=self.r.creator_suite.scene(scene)
            if len(state['items'])>40:raise ValueError('Máximo 40 escenas')
            state['revision']+=1
            out['creator_scenes']=state
        if 'animation_templates' in data:
            rows=data['animation_templates']
            if not isinstance(rows,list) or len(rows)>30:raise ValueError('Alertas inválidas')
            out['animation_templates']=[self.r.animation_studio.validate(dict(x,enabled=False)) for x in rows]
        if 'points_config' in data:out['points_config']=self.r.points.validate(data['points_config'])
        if 'minecraft_config' in data:out['minecraft_config']=self.r.minecraft.validate(data['minecraft_config'])
        for key in ('widget_customizations','overlay_goals'):
            if key not in data:continue
            rows=data[key]
            if not isinstance(rows,dict) or any(p not in self.r.WIDGET_PANELS for p in rows):raise ValueError('Panel inválido')
            out[key]={}
            for panel,value in rows.items():
                if key=='widget_customizations':out[key][panel]=self.r.validate_widget_settings(value)
                else:
                    if not isinstance(value,dict) or not panel.startswith(('goal-','countdown-','gift-counter-')):raise ValueError('Meta inválida')
                    out[key][panel]=dict(title=str(value.get('title',''))[:80],gift=str(value.get('gift',''))[:100],
                        goal=max(1,min(10000000,int(value.get('goal',100)))),value=max(0,min(10000000,int(value.get('value',0)))))
        if 'interactive_overlay_games' in data:
            games=data['interactive_overlay_games']
            if not isinstance(games,dict):raise ValueError('Juegos inválidos')
            out['interactive_overlay_games']={}
            for game,ranges in {'wheel':{'duration':(2,12),'turns':(2,12)},'drop':{'speed':(1.5,12),'size':(36,120),'density':(1,20)}}.items():
                if game not in games:continue
                row=games[game]
                if not isinstance(row,dict):raise ValueError('Juego inválido')
                clean={'title':str(row.get('title',''))[:80]}
                for k,(lo,hi) in ranges.items():
                    v=float(row[k])
                    if not lo<=v<=hi:raise ValueError('Valor de juego inválido')
                    clean[k]=v if k in ('duration','speed') else int(v)
                flag='show_result' if game=='wheel' else 'show_score';clean[flag]=row.get(flag,True) is True
                if game=='wheel':
                    options=row.get('options')
                    if not isinstance(options,list) or not 2<=len(options)<=12 or any(not isinstance(x,str) or not x.strip() or len(x)>80 for x in options):raise ValueError('Opciones inválidas')
                    clean['options']=options
                out['interactive_overlay_games'][game]=clean
        return out

    def apply_settings(self, settings):
        if 'animation_templates' in settings:self.r.animation_studio.templates=settings['animation_templates'];self.r.animation_studio.events.clear()
        if 'overlay_goals' in settings:self.r.live_counters.goals=settings['overlay_goals']
        if 'points_config' in settings:self.r.points.config=settings['points_config']
        if 'minecraft_config' in settings:
            self.r.minecraft.authorized=False;self.r.minecraft.revision+=1;self.r.minecraft.password=''
            self.r.minecraft.config=settings['minecraft_config']
        for game,row in settings.get('interactive_overlay_games',{}).items():self.r.interactive.overlay_games[game].update(row)

    def register(self,app):
        @app.route('/operator/creator-package', methods=['GET', 'POST'])
        def creator_package():
            r = self.r
            if not r.archive:
                return jsonify(error='Inicia TikReader con el almacenamiento local disponible'), 503
            package = CreatorPackage(r)
            try:
                if request.method == 'GET':
                    with r.feed_lock, r.creator_suite.lock, r.interactive.lock, r.animation_studio.lock:
                        output = package.export()
                    return send_file(output, mimetype='application/zip', as_attachment=True,
                                     download_name='creador.tikreader', max_age=0)
                if request.mimetype != 'application/octet-stream':
                    return jsonify(error='Selecciona un archivo .tikreader'), 415
                if not request.content_length or request.content_length > package.limit:
                    return jsonify(error='El paquete debe ocupar entre 1 byte y 80 MB'), 413
                with tempfile.TemporaryDirectory(prefix='tikreader-import-') as scratch:
                    folder = Path(scratch)
                    manifest, members = package.unpack(request.get_data(cache=False), folder)
                    with r.feed_lock, r.creator_suite.lock, r.interactive.lock, r.animation_studio.lock:
                        return jsonify(package.apply(manifest, members, folder))
            except (ValueError, TypeError, KeyError, OverflowError, RecursionError, zipfile.BadZipFile, zlib.error):
                return jsonify(error='Paquete no válido. Revisa la versión, los ajustes, las referencias y los límites de los recursos.'), 400
            except (OSError, sqlite3.Error):
                return jsonify(error='No se pudo leer o guardar el paquete en la biblioteca local'), 503

        @app.get('/operator/audit')
        def audit():return jsonify(self.audit())

        @app.route('/operator/profile',methods=['GET','POST'])
        def profile():
            i=self.r.interactive
            with self.r.feed_lock,self.r.creator_suite.lock,i.lock:
                if request.method=='GET':return jsonify(rules=copy.deepcopy(i.rules),production={k:v for k,v in self.r.production.settings.items() if k not in ('revision','emergency')},extras={k:v for k,v in self.r.reliability.snapshot().items() if k in ('effects_mode','media_labels','global_limit','external_ttl')},game_hotkeys=copy.deepcopy(self.r.game_hotkeys.mappings),game_hotkey_profiles=list(self.r.game_hotkeys.profiles),game_hotkey_active_profile=self.r.game_hotkeys.active_profile,settings=self.profile_settings())
                data=request.get_json(silent=True)
                try:
                    if not isinstance(data,dict) or not isinstance(data.get('rules'),list) or len(data['rules'])>50:raise ValueError('Perfil inválido')
                    rules=[i.validate(dict(x,enabled=False)) for x in data['rules']]
                    if len({r['id'] for r in rules})!=len(rules):raise ValueError('IDs duplicados')
                    prod=data.get('production',{})
                    if not isinstance(prod,dict):raise ValueError('Perfil inválido')
                    config=dict(self.r.production.settings)
                    for key in ('hide_names','hide_photos','redact'):
                        if key in prod and isinstance(prod[key],bool):config[key]=prod[key]
                    config['announcement']=str(prod.get('announcement',''))[:500]
                    config['emergency']=True;config['scene']='talk';config['revision']+=1
                    extras=self.r.reliability.validate(dict(self.r.reliability.snapshot(),**data.get('extras',{})))
                    gh_profiles=data.get('game_hotkey_profiles',['General']);gh=[self.r.game_hotkeys.validate(dict(x,enabled=False)) for x in data.get('game_hotkeys',[])]
                    if not isinstance(gh_profiles,list) or not gh_profiles or any(x['profile'] not in gh_profiles for x in gh):raise ValueError('Perfil de hotkeys inválido')
                    active=data.get('game_hotkey_active_profile',gh_profiles[0])
                    if active not in gh_profiles:raise ValueError('Perfil activo inválido')
                    settings=self.validate_settings(data.get('settings',{}))
                    if self.r.archive:
                        with self.r.archive.connect() as db:
                            db.executemany('INSERT OR REPLACE INTO settings VALUES (?,?)', [('interactive_rules',json.dumps(rules)),('production_config',json.dumps(config)),('game_hotkeys',json.dumps(gh)),('game_hotkey_profiles',json.dumps(gh_profiles))]+[(k,json.dumps(extras[k])) for k in ('effects_mode','media_labels','global_limit','external_ttl')]+[(k,json.dumps(v)) for k,v in settings.items()])
                    self.r.production.settings=config
                    self.apply_settings(settings)
                    i.rules=rules;i.pending.clear();i.effects.clear();i.external=False
                    self.r.production.settings=config
                    self.r.game_hotkeys.mappings=gh;self.r.game_hotkeys.profiles=gh_profiles;self.r.game_hotkeys.active_profile=active;self.r.game_hotkeys.authorized=False;self.r.game_hotkeys.revision+=1
                    self.r.live_tools.effects_mode=extras['effects_mode'];i.global_limit=extras['global_limit'];i.external_ttl=extras['external_ttl']
                except (ValueError,TypeError,KeyError,OverflowError) as exc:return jsonify(error=str(exc)),400
            return jsonify(ok=True,notice='Perfil cargado con reglas desactivadas y emisión silenciada. Revisa y restaura manualmente.')

        @app.post('/operator/preview')
        def preview():
            data=request.get_json(silent=True) or {}
            if not isinstance(data,dict):return jsonify(error='Datos inválidos'),400
            with self.r.interactive.lock:
                rule=next((r for r in self.r.interactive.rules if r['id']==data.get('id')),None)
                if not rule:return jsonify(error='Regla no encontrada'),404
                # No event/dispatch call: this response is visible only to the requesting operator.
                return jsonify(name=rule['name'],steps=[{k:s.get(k) for k in ('action','value','delay','amount')} for s in [rule]+rule.get('steps',[])],private=True)

        @app.post('/operator/trigger')
        def trigger():
            data=request.get_json(silent=True) or {}
            if not isinstance(data,dict) or data.get('confirmation')!='EJECUTAR':return jsonify(error='Confirma EJECUTAR'),400
            i=self.r.interactive
            with i.lock:
                rule=next((r for r in i.rules if r['id']==data.get('id')),None)
                if not rule or not rule['enabled']:return jsonify(error='Regla inexistente o desactivada'),400
                if self.r.production.settings['emergency'] or self.r.production.settings['scene']!='talk':return jsonify(error='Emisión silenciada'),409
                try:i.validate(rule)
                except (ValueError,TypeError):return jsonify(error='Regla inválida o archivo ausente'),400
                # Normal event path enforces cooldown, budget and dedupe; isolate the selected rule.
                existing=i.rules
                try:
                    i.rules=[rule]
                    i.event(rule['event'],{'user':'operator-manual','gift':rule['match'],'comment':rule['match']},'manual-'+str(time.time_ns()),live=False)
                finally:i.rules=existing
            return jsonify(ok=True,notice='Solicitud procesada; consulta el registro por límites u omisiones.')

        @app.get('/operator/summary/<session>')
        def summary(session):
            records=self.r.archive.records(session) if self.r.archive else []
            comments=[x for x in records if x['kind']=='comment'];gifts=[x for x in records if x['kind']=='gift'];samples=[x for x in records if x['kind']=='sample']
            result=dict(comments=len(comments),participants=len({x.get('user') for x in comments}),gifts=sum(x.get('count',0) for x in gifts),
                        unanswered_questions=sum(('?' in x.get('comment','') or '¿' in x.get('comment','')) and not x.get('answered') for x in comments),
                        peak_viewers=max((x.get('viewers',0) for x in samples),default=None),
                        connection_errors=sum(x.get('kind')=='connection_error' for x in records))
            result['scope']='Totales observados; sin nombres, comentarios ni identificadores. Errores solo desde esta actualización.'
            result.update(self.r.live_counters.historical(session)[0])
            return Response(json.dumps(result),mimetype='application/json',headers={'Content-Disposition':'attachment; filename=tikreader-resumen-anonimo.json'})

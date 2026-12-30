#!/usr/bin/env python3
"""Crea puntuaciones.json con las notas de TMDB para las películas y series del catálogo.
La clave va en el secreto TMDB_KEY de GitHub, nunca en el código.
Formato: {"id del título": [nota de 0 a 10, cantidad de votos]}"""
import json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

CLAVE = os.environ.get('TMDB_KEY', '').strip()
MIN_VOTOS = 5  # con menos votos la nota no dice mucho

def pedir(ruta, **p):
    cab = {'User-Agent': 'CIC-TV'}
    if CLAVE.startswith('eyJ'):           # token largo (v4)
        cab['Authorization'] = 'Bearer ' + CLAVE
    else:                                 # clave corta (v3)
        p['api_key'] = CLAVE
    url = 'https://api.themoviedb.org/3' + ruta + '?' + urllib.parse.urlencode(p)
    for intento in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=cab), timeout=20) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                raise SystemExit('TMDB rechazó la clave: revisa el secreto TMDB_KEY')
            if e.code == 404:
                return {}
            time.sleep(2 + intento * 2)
        except Exception:
            time.sleep(2 + intento * 2)
    return None

def limpio(t):
    """Título sin marcas como [VHS], (Español), 1080p, latino..."""
    t = re.sub(r'\[[^\]]*\]|\([^)]*\)|\{[^}]*\}', ' ', t)
    t = re.sub(r'\b(19|20)\d\d\b|\b\d{3,4}p\b|\b(hd|dvd|vhs|rip|bluray|remastered|latino|castellano|'
               r'español|espanol|subtitulad[oa]|sub|doblaje|audio|full|movie|pelicula|película|completa)\b', ' ', t, flags=re.I)
    return re.sub(r'\s+', ' ', t).strip(' -–—_:.|')

def clave_titulo(t):
    t = unicodedata.normalize('NFKD', t or '').encode('ascii', 'ignore').decode().lower()
    t = re.sub(r'^(the|a|an|el|la|los|las)\s+', '', t)
    return re.sub(r'[^a-z0-9]', '', t)

def anio(r):
    f = r.get('release_date') or r.get('first_air_date') or ''
    return int(f[:4]) if f[:4].isdigit() else 0

def buscar(x, tipo):
    """Devuelve el resultado de TMDB solo si es claramente el mismo título."""
    a = int(x.get('year') or 0)
    imdb = str(x.get('imdbId') or '')
    if imdb.startswith('tt'):
        d = pedir('/find/' + imdb, external_source='imdb_id', language='es-MX')
        for r in (d or {}).get('movie_results' if tipo == 'movie' else 'tv_results', []):
            if not a or not anio(r) or abs(anio(r) - a) <= 2:
                return r
    nombre = limpio(x['title'])
    if len(clave_titulo(nombre)) < 3:
        return None
    for idioma in ('es-MX', 'en-US'):
        d = pedir('/search/' + tipo, query=nombre, language=idioma)
        for r in (d or {}).get('results', [])[:8]:
            nombres = {clave_titulo(r.get(k)) for k in ('title', 'name', 'original_title', 'original_name')}
            if clave_titulo(nombre) not in nombres:
                continue
            # sin año en el catálogo, solo se acepta un título largo (poco ambiguo)
            if (a and anio(r) and abs(anio(r) - a) <= 1) or (not a and len(clave_titulo(nombre)) >= 10):
                return r
    return None

def nota(par):
    x, tipo = par
    r = buscar(x, tipo)
    if r and r.get('vote_count', 0) >= MIN_VOTOS and r.get('vote_average'):
        return x['id'], [round(r['vote_average'], 1), r['vote_count']]
    return x['id'], None

def main():
    if not CLAVE:
        sys.exit('Falta el secreto TMDB_KEY (Settings → Secrets and variables → Actions)')
    if pedir('/configuration') is None:
        sys.exit('No se pudo conectar con TMDB')
    peliculas = json.load(open('peliculas.json', encoding='utf-8'))['movies']
    series = json.load(open('series.json', encoding='utf-8'))['series']
    todo = [(x, 'movie') for x in peliculas] + [(x, 'tv') for x in series]
    with ThreadPoolExecutor(6) as ex:
        notas = {i: n for i, n in ex.map(nota, todo) if n}
    if not notas:
        sys.exit('No se encontró ninguna nota: no se cambia el archivo')
    with open('puntuaciones.json', 'w', encoding='utf-8') as f:
        json.dump(notas, f, separators=(',', ':'), sort_keys=True)
    print('Con nota:', len(notas), 'de', len(todo))

if __name__ == '__main__':
    main()

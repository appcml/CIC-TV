#!/usr/bin/env python3
"""Genera radios.json y radios-lite.json con TODAS las radios que responden, 60% latinas y 40% del mundo.
Fuentes: el radios.json que ya existe y radio-browser.info. Solo se guardan enlaces https que responden con audio."""
import hashlib, json, ssl, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

TOTAL, TOTAL_LITE, PARTE_LATINA = 100000, 200, 0.60
# el orden importa: estos países aparecen primero
LATINOS = ['CL', 'MX', 'AR', 'CO', 'PE', 'BR', 'EC', 'VE', 'BO', 'UY', 'PY', 'DO', 'GT',
           'CR', 'SV', 'HN', 'NI', 'PA', 'PR', 'CU', 'LA']
SERVIDORES = ['de1', 'de2', 'fi1', 'nl1', 'at1', 'all']
AGENTE = {'User-Agent': 'CIC-TV/1.0'}

def candidatas():
    q = urllib.parse.urlencode({'hidebroken': 'true', 'order': 'clickcount',
                                'reverse': 'true', 'limit': 100000})
    for s in SERVIDORES:
        try:
            u = f'https://{s}.api.radio-browser.info/json/stations/search?{q}'
            with urllib.request.urlopen(urllib.request.Request(u, headers=AGENTE), timeout=120) as r:
                return json.load(r)
        except Exception as e:
            print(f'  {s}: {e}')
    return []

def actuales():
    try:
        with open('radios.json', encoding='utf-8') as f:
            return json.load(f)['radios']
    except Exception as e:
        print('  sin radios.json previo:', e)
        return []

def suena(url):
    """True si el enlace entrega audio por https con un certificado válido."""
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 Chrome/125.0'})
        with urllib.request.urlopen(req, timeout=8, context=ssl.create_default_context()) as r:
            tipo = r.headers.get('Content-Type', '').lower().split(';')[0]
            if not r.geturl().startswith('https://') or 'mpegurl' in tipo:
                return False
            if not (tipo.startswith('audio/') or tipo == 'application/ogg'):
                return False
            return len(r.read(2048)) > 500
    except Exception:
        return False

def categoria(tags):
    t = (tags or '').lower()
    for cat, claves in (('Noticias', ('news', 'noticia', 'talk')), ('Deportes', ('sport', 'deporte')),
                        ('Religiosos', ('christian', 'cristian', 'relig', 'catholic')),
                        ('Música', ('pop', 'rock', 'music', 'música', 'cumbia', 'salsa', 'jazz', 'hits'))):
        if any(k in t for k in claves):
            return cat
    return 'General'

def reunir():
    """Junta ambas fuentes, sin enlaces repetidos. Los http se prueban como https."""
    nuevas = [{'name': x.get('name'), 'url': x.get('url_resolved') or x.get('url'),
               'co': x.get('countrycode'), 'cat': categoria(x.get('tags')),
               'logo': x.get('favicon'), 'hls': x.get('hls')} for x in candidatas()]
    lista, urls = [], set()
    for x in nuevas + actuales():
        url = (x.get('url') or '').strip()
        if url.startswith('http://'):          # se prueba la versión segura del mismo enlace
            url = 'https://' + url[7:].replace(':80/', '/', 1)
        nombre = ' '.join((x.get('name') or '').split())[:60]
        if not url.startswith('https://') or not nombre or str(x.get('hls')) == '1' or '.m3u8' in url:
            continue
        if url in urls:
            continue
        urls.add(url)
        logo = x.get('logo') or ''
        lista.append({'name': nombre, 'url': url, 'co': (x.get('co') or '').upper(),
                      'cat': x.get('cat') or 'General',
                      'logo': logo if logo.startswith('https://') else '', 'type': 'radio'})
    return lista

def verificar():
    lista = reunir()
    print('Por comprobar:', len(lista))
    with ThreadPoolExecutor(max_workers=100) as ex:
        ok = list(ex.map(lambda r: suena(r['url']), lista))
    grupos = {}
    for r, bien in zip(lista, ok):
        if bien:
            grupos.setdefault(r['co'], []).append(r)
    print('Funcionan:', sum(map(len, grupos.values())))
    latinos = [grupos[co] for co in LATINOS if co in grupos]
    mundo = [g for co, g in grupos.items() if co not in LATINOS]
    return latinos, mundo

def repartir(grupos, cupo, usadas):
    """Toma una radio de cada país por turno, partiendo por las más escuchadas."""
    elegidas, i = [], 0
    while len(elegidas) < cupo and any(i < len(g) for g in grupos):
        for g in grupos:
            if len(elegidas) < cupo and i < len(g) and g[i]['url'] not in usadas:
                usadas.add(g[i]['url'])
                elegidas.append(g[i])
        i += 1
    return elegidas

def mezclar(latinos, mundo, total):
    hay_l, hay_m = sum(map(len, latinos)), sum(map(len, mundo))
    # si falta de un grupo, se reduce el total para mantener 60/40
    total = int(min(total, hay_l / PARTE_LATINA, hay_m / (1 - PARTE_LATINA)))
    usadas = set()
    n = round(total * PARTE_LATINA)
    return repartir(latinos, n, usadas) + repartir(mundo, total - n, usadas)

def main():
    latinos, mundo = verificar()
    radios, lite = mezclar(latinos, mundo, TOTAL), mezclar(latinos, mundo, TOTAL_LITE)
    if len(radios) < 300:
        sys.exit(f'Solo {len(radios)} radios verificadas: no se cambia radios.json')
    ahora = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    for archivo, lista in (('radios.json', radios), ('radios-lite.json', lite)):
        for r in lista:
            r['id'] = 'rv' + hashlib.md5(r['url'].encode()).hexdigest()[:12]
        with open(archivo, 'w', encoding='utf-8') as f:
            json.dump({'generado': ahora, 'total': len(lista), 'verificadas': True,
                       'radios': lista}, f, ensure_ascii=False, separators=(',', ':'))
    print('radios.json:', len(radios), '| radios-lite.json:', len(lite))

if __name__ == '__main__':
    main()

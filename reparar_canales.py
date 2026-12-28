#!/usr/bin/env python3
"""Revisa a fondo los canales de canales.json y reemplaza los caídos.
Se ejecuta después de actualizar.py. Un canal cuenta como activo solo si llega video
y el navegador puede abrirlo desde la página (https y permiso CORS)."""
import glob, json, re, sys, time, unicodedata, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin

ORIGEN = 'https://appcml.github.io'
CABECERAS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/125.0 Safari/537.36',
             'Origin': ORIGEN}
FUENTES = ['https://iptv-org.github.io/iptv/index.m3u']
HILOS, ESPERA, MAX_CANDIDATOS, MAX_LITE = 100, 8, 4, 600
PAISES_LITE = ['CL', 'AR', 'PE', 'MX', 'CO']

def abrir(url, maximo):
    with urllib.request.urlopen(urllib.request.Request(url, headers=CABECERAS), timeout=ESPERA) as r:
        if not r.geturl().startswith('https://') or r.headers.get('Access-Control-Allow-Origin') not in ('*', ORIGEN):
            return None
        return r.geturl(), r.headers.get('Content-Type', '').lower(), r.read(maximo)

def probar(url, nivel=0):
    """'ok', 'caido' o 'bloqueado' (403/451: puede ser restricción por país)."""
    if not url.startswith('https://'):
        return 'caido'
    try:
        r = abrir(url, 300000)
        if not r:
            return 'caido'
        final, tipo, datos = r
        if datos.lstrip(b'\xef\xbb\xbf \r\n').startswith(b'#EXTM3U'):
            lineas = [x.strip() for x in datos.decode('utf-8', 'ignore').splitlines() if x.strip()]
            uris = [x for x in lineas if not x.startswith('#')]
            if not uris or nivel > 2:
                return 'caido'
            if any(x.startswith('#EXT-X-STREAM-INF') for x in lineas):   # varias calidades
                return probar(urljoin(final, uris[0]), nivel + 1)
            seg = abrir(urljoin(final, uris[-1]), 4096)                  # pedazo de video real
            return 'ok' if seg and len(seg[2]) > 1000 and b'<html' not in seg[2].lower() else 'caido'
        return 'ok' if tipo.startswith(('video/mp4', 'video/webm')) and len(datos) > 1000 else 'caido'
    except urllib.error.HTTPError as e:
        return 'bloqueado' if e.code in (403, 451) else 'caido'
    except Exception:
        return 'caido'

def probar_varios(urls):
    urls = list(urls)
    with ThreadPoolExecutor(max_workers=HILOS) as ex:
        return dict(zip(urls, ex.map(probar, urls)))

def clave(nombre):
    n = unicodedata.normalize('NFKD', nombre or '').encode('ascii', 'ignore').decode().lower()
    n = re.sub(r'\[[^\]]*\]|\([^)]*\)', ' ', n)
    n = re.sub(r'\b(1080p|720p|576p|480p|360p|fhd|uhd|4k|hd|sd)\b', ' ', n)
    n = re.sub(r'[^a-z0-9]', '', n)
    return n if len(n) >= 3 else ''

def nombre_roto(n):
    return bool(re.search(r'like Gecko|Chrome/\d|Safari/\d|http-user-agent', n or ''))

def leer_m3u(texto):
    nombre = co = None
    for linea in texto.splitlines():
        linea = linea.strip()
        if linea.startswith('#EXTINF'):
            sin = re.sub(r'[\w-]+="[^"]*"', '', linea)          # las comas dentro de comillas no cuentan
            nombre = sin.split(',', 1)[1].strip() if ',' in sin else ''
            m = re.search(r'tvg-id="[^"]*\.([a-z]{2})(@|")', linea)
            n = re.search(r'tvg-country="([A-Za-z]{2})', linea)
            co = (n or m).group(1).upper() if (n or m) else ''
        elif linea and not linea.startswith('#') and nombre:
            yield {'name': nombre, 'co': co, 'url': linea.split('|')[0]}
            nombre = None

def candidatos(canales):
    todos = list(canales)
    for ruta in glob.glob('listas/*.m3u*'):
        with open(ruta, encoding='utf-8', errors='ignore') as f:
            todos += leer_m3u(f.read())
    for url in FUENTES:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'CIC-TV'}), timeout=120) as r:
                todos += leer_m3u(r.read().decode('utf-8', 'ignore'))
        except Exception as e:
            print('  no se pudo leer', url, e)
    return todos

def main():
    datos = json.load(open('canales.json', encoding='utf-8'))
    canales = datos['canales']
    bolsa = candidatos(canales)

    # nombres mal cargados: se recuperan por el enlace
    buenos = {x['url']: x['name'] for x in bolsa if not nombre_roto(x.get('name'))}
    for c in canales:
        if nombre_roto(c['name']) and c['url'] in buenos:
            c['name'] = buenos[c['url']]
    canales = [c for c in canales if not nombre_roto(c['name'])]

    estado = probar_varios({c['url'] for c in canales})
    for c in canales:
        e = estado[c['url']]
        # lo chileno bloqueado desde GitHub (EE.UU.) puede funcionar en Chile
        c['vivo'] = e == 'ok' or (e == 'bloqueado' and c.get('co') == 'CL')

    indice = {}
    for x in bolsa:
        k = clave(x.get('name'))
        if k and str(x.get('url', '')).startswith('https://'):
            indice.setdefault(k, {}).setdefault(x['url'], (x.get('co') or '').upper())

    def opciones(c):
        co = (c.get('co') or '').upper()
        mismas = [u for u, p in indice.get(clave(c['name']), {}).items()
                  if u != c['url'] and estado.get(u) != 'caido' and (not co or not p or p == co)]
        return mismas[:MAX_CANDIDATOS]

    caidos = [c for c in canales if not c['vivo']]
    estado.update(probar_varios({u for c in caidos for u in opciones(c) if u not in estado}))
    usados = {(clave(c['name']), c['url']) for c in canales if c['vivo']}
    reparados = 0
    for c in caidos:
        for u in opciones(c):
            if estado.get(u) == 'ok' and (clave(c['name']), u) not in usados:
                c.update(url=u, vivo=True, fallos=0)
                usados.add((clave(c['name']), u))
                reparados += 1
                break

    vivos = sum(c['vivo'] for c in canales)
    print(f'Activos {vivos} de {len(canales)} | reparados {reparados}')
    if vivos < len(canales) * 0.2:
        sys.exit('Muy pocos activos: parece una falla de red, no se cambia nada')

    ahora = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    for c in canales:
        c['last_check'] = int(time.time())
        c['fallos'] = 0 if c['vivo'] else max(c.get('fallos', 0), 2)
    datos.update(canales=canales, generado=ahora, verificados=True,
                 stats={'total': len(canales), 'vivos': vivos, 'caidos': len(canales) - vivos,
                        'reparados': reparados, 'ultima_validacion': ahora})
    guardar('canales.json', datos)

    lite, vistos = [], set()
    por_pais = sorted((c for c in canales if c['vivo'] and c.get('co') in PAISES_LITE),
                      key=lambda c: PAISES_LITE.index(c['co']))
    for c in por_pais:
        if clave(c['name']) not in vistos and len(lite) < MAX_LITE:
            vistos.add(clave(c['name']))
            lite.append({k: c.get(k, '') for k in ('id', 'name', 'url', 'cat', 'co', 'logo', 'type')})
    if len(lite) >= 100:
        guardar('canales-lite.json', {'canales': lite})
    guardar('estado.json', {'verificados': True, 'fecha': ahora, 'activos': vivos, 'reparados': reparados})

def guardar(archivo, datos):
    with open(archivo, 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main()

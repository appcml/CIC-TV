#!/usr/bin/env python3
"""Agrega a series.json y peliculas.json títulos de archive.org marcados como
dominio público o Creative Commons (o anteriores a 1931) que tengan video MP4."""
import json, re, time, urllib.parse, urllib.request

MAX_PELIS, MAX_SERIES, MAX_ANIME = 600, 200, 100
MAX_CAPITULOS = 60
LIBRE = '(licenseurl:(*publicdomain* OR *creativecommons*) OR year:[1890 TO 1930])'
BUSQUEDAS = {
    'pelis': [f'collection:feature_films AND language:(spa OR Spanish OR español) AND {LIBRE}',
              f'collection:feature_films AND {LIBRE}'],
    'series': [f'collection:classic_tv AND {LIBRE}',
               f'collection:classic_cartoons AND {LIBRE}'],
    # Animación japonesa antigua (hasta 1952) y anime con licencia libre declarada
    'anime': ['collection:animationandcartoons AND language:(jpn OR Japanese) AND year:[1900 TO 1952]',
              'subject:anime AND licenseurl:*creativecommons*'],
}
ADULTO = re.compile(r'porn|xxx|\+ ?18|18\+|adults? only|erotic|nudie|hentai|sexploitation', re.I)

def pedir(url):
    for intento in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'CIC-TV catalogo'})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:
            print('  reintento', intento + 1, e)
            time.sleep(3)
    return {}

def buscar(q, filas):
    p = [('q', q + ' AND mediatype:movies'), ('rows', filas), ('output', 'json'),
         ('sort[]', 'downloads desc'), ('fl[]', 'identifier')]
    url = 'https://archive.org/advancedsearch.php?' + urllib.parse.urlencode(p)
    return [d['identifier'] for d in pedir(url).get('response', {}).get('docs', [])]

def texto(v):
    if isinstance(v, list):
        v = ' '.join(map(str, v))
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', str(v or ''))).strip()

def videos(files):
    """Un MP4 por cada video original, ordenados por nombre."""
    grupos = {}
    for f in files:
        n = f.get('name', '')
        if not n.lower().endswith('.mp4') or f.get('private') == 'true':
            continue
        base = f.get('original') or n
        base = re.sub(r'(\.ia)?\.[^.]+$', '', base)
        actual = grupos.get(base)
        # se prefiere la copia .ia.mp4: más liviana y compatible
        if not actual or n.endswith('.ia.mp4'):
            grupos[base] = f
    return [grupos[k] for k in sorted(grupos)]

def minutos(f):
    d = str(f.get('length', ''))
    try:
        if ':' in d:
            s = 0
            for x in d.split(':'):
                s = s * 60 + float(x)
        else:
            s = float(d)
        return f'{round(s / 60)} min' if s else ''
    except ValueError:
        return ''

def ficha(ident):
    m = pedir('https://archive.org/metadata/' + urllib.parse.quote(ident))
    md = m.get('metadata', {})
    titulo, sinopsis = texto(md.get('title')), texto(md.get('description'))
    if not titulo or md.get('access-restricted-item') or ADULTO.search(
            ' '.join([titulo, sinopsis, texto(md.get('subject'))])):
        return None
    vs = videos(m.get('files', []))
    if not vs:
        return None
    anio = re.search(r'(18|19|20)\d\d', texto(md.get('year') or md.get('date')))
    idioma = texto(md.get('language')).lower()
    base = {
        'title': titulo[:120],
        'year': int(anio.group()) if anio else 0,
        'ageRating': '13+',
        'language': 'Español' if re.search(r'spa|espa', idioma) else
                    'Japonés' if re.search(r'jpn|japan', idioma) else 'Inglés',
        'synopsis': sinopsis[:300],
        'image': 'https://archive.org/services/img/' + urllib.parse.quote(ident),
    }
    def url(f):
        return f"https://archive.org/download/{urllib.parse.quote(ident)}/{urllib.parse.quote(f['name'])}"
    return base, vs, url

def main():
    pj = json.load(open('peliculas.json', encoding='utf-8'))
    sj = json.load(open('series.json', encoding='utf-8'))
    P, S = pj['movies'], sj['series']
    ids = {x['id'] for x in P + S}
    titulos = {x['title'].strip().lower() for x in P + S}
    urls = {x.get('videoUrl') for x in P}
    urls |= {e.get('videoUrl') for x in S for t in x['seasons'] for e in t['episodes']}
    nuevos = {'pelis': 0, 'series': 0, 'anime': 0}
    tope = {'pelis': MAX_PELIS, 'series': MAX_SERIES, 'anime': MAX_ANIME}

    for tipo, consultas in BUSQUEDAS.items():
        for q in consultas:
            if nuevos[tipo] >= tope[tipo]:
                break
            for ident in buscar(q, tope[tipo] * 3):
                if nuevos[tipo] >= tope[tipo]:
                    break
                corto = 'ia-' + ident[:60]
                if 'mov-' + corto in ids or 'ser-' + corto in ids:
                    continue
                r = ficha(ident)
                if not r:
                    continue
                base, vs, url = r
                clave = base['title'].strip().lower()
                if clave in titulos or any(url(f) in urls for f in vs):
                    continue
                es_serie = tipo == 'series' or (tipo == 'anime' and len(vs) > 1)
                # Un solo video de una hora o más es una película, no una serie
                largo = int(minutos(vs[0]).split()[0]) if minutos(vs[0]) else 0
                if es_serie and len(vs) == 1 and largo >= 55:
                    es_serie = False
                    genero = 'Cine Clásico · Dominio Público'
                genero = {'pelis': 'Cine Clásico · Dominio Público',
                          'series': 'Series Clásicas · Dominio Público',
                          'anime': 'Anime · Clásico'}[tipo]
                if es_serie:
                    caps = [{'id': f'ser-{corto}-ep{i}', 'number': i,
                             'title': re.sub(r'(\.ia)?\.mp4$', '', f['name'].split('/')[-1]),
                             'durationLabel': minutos(f), 'synopsis': '',
                             'videoUrl': url(f), 'isHls': False}
                            for i, f in enumerate(vs[:MAX_CAPITULOS], 1)]
                    S.append(dict(base, id='ser-' + corto, genre=genero,
                                  seasons=[{'number': 1, 'title': 'Temporada 1', 'episodes': caps}]))
                else:
                    P.append(dict(base, id='mov-' + corto, genre=genero, videoUrl=url(vs[0]),
                                  durationLabel=minutos(vs[0]), isHls=False))
                ids.add(('ser-' if es_serie else 'mov-') + corto)
                titulos.add(clave)
                urls.update(url(f) for f in vs)
                nuevos[tipo] += 1
                print(f'+ {tipo}: {base["title"]}')

    for nombre, datos in (('peliculas.json', pj), ('series.json', sj)):
        with open(nombre, 'w', encoding='utf-8') as f:
            json.dump(datos, f, ensure_ascii=False, separators=(',', ':'))
    print('Agregados:', nuevos, '| Totales: películas', len(P), 'series', len(S))

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""
actualizar.py — CIC TV (v2 anti-offline y anti-bloqueados)
Filtra geobloqueados/intermitentes/HTTP bloqueados, rota la validación real
sobre toda la base por last_check y guarda canales.json y radios.json.
"""

import json
import os
import re
import ssl
import time
import urllib.request
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor

# ══════════════════════════════════
# CONFIGURACIÓN
# ══════════════════════════════════
REPO_BASE  = 'https://iptv-org.github.io/iptv'
BUDDY_BASE = 'https://raw.githubusercontent.com/BuddyChewChew/app-m3u-generator/main/playlists'

FUENTES_EXTRA = [
    # Pluto TV oficial en español y general
    f'{BUDDY_BASE}/plutotv_es.m3u',
    f'{BUDDY_BASE}/plutotv_mx.m3u',
    f'{BUDDY_BASE}/plutotv_ar.m3u',
    f'{BUDDY_BASE}/plutotv_all.m3u',
    # Samsung TV Plus oficial
    f'{BUDDY_BASE}/samsungtvplus_es.m3u',
    f'{BUDDY_BASE}/samsungtvplus_all.m3u',
    # Plex, Roku y Tubi oficiales
    f'{BUDDY_BASE}/plex_es.m3u',
    f'{BUDDY_BASE}/plex_mx.m3u',
    f'{BUDDY_BASE}/roku_all.m3u',
    f'{BUDDY_BASE}/tubi_all.m3u',
    # Free TV y TDTChannels
    'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
    'https://www.tdtchannels.com/lists/tv.m3u8',
    # Alplox json-teles (Chile) y m3u.cl LATAM
    'https://rawcdn.githack.com/Alplox/json-teles/refs/heads/main/canales.m3u',
    'https://m3u.cl/lista/LATAM.m3u',
    # PBS / Stirr
    'https://i.mjh.nz/PBS/all.m3u8',
    'https://i.mjh.nz/Stirr/all.m3u8',
    # apsattv — canales FAST
    'https://apsattv.com/ssungusa.m3u',
    'https://www.apsattv.com/rok.m3u',
    'https://www.apsattv.com/distro.m3u',
    'https://www.apsattv.com/xumo.m3u',
    'https://www.apsattv.com/localnow.m3u',
    'https://www.apsattv.com/lg.m3u',
    'https://www.apsattv.com/vizio.m3u',
    'https://www.apsattv.com/redbox.m3u',
    'https://www.apsattv.com/tubi.m3u',
    'https://www.apsattv.com/rakuten.m3u',
    'https://www.apsattv.com/klowd.m3u',
    'https://www.apsattv.com/tcl.m3u',
    # mametchikitty — animación y películas en español
    'https://mametchikitty.github.io/Listas-IPTV/dibujos-animados.m3u',
    'https://mametchikitty.github.io/Listas-IPTV/peliculas.m3u',
]

FUENTES = [
    {'url': f'{REPO_BASE}/categories/sports.m3u',        'cat': 'Deportes',        'co': None},
    {'url': f'{REPO_BASE}/categories/football.m3u',      'cat': 'Deportes',        'co': None},
    {'url': f'{REPO_BASE}/categories/movies.m3u',        'cat': 'Películas',       'co': None},
    {'url': f'{REPO_BASE}/categories/series.m3u',        'cat': 'Series',          'co': None},
    {'url': f'{REPO_BASE}/categories/animation.m3u',     'cat': 'Infantil',        'co': None},
    {'url': f'{REPO_BASE}/categories/kids.m3u',          'cat': 'Infantil',        'co': None},
    {'url': f'{REPO_BASE}/categories/entertainment.m3u', 'cat': 'Entretenimiento', 'co': None},
    {'url': f'{REPO_BASE}/categories/news.m3u',          'cat': 'Noticias',        'co': None},
    {'url': f'{REPO_BASE}/categories/documentary.m3u',   'cat': 'Documentales',    'co': None},
    {'url': f'{REPO_BASE}/categories/business.m3u',      'cat': 'Negocios',        'co': None},
    {'url': f'{REPO_BASE}/categories/music.m3u',         'cat': 'Música',          'co': None},
    {'url': f'{REPO_BASE}/categories/religious.m3u',     'cat': 'Religiosos',      'co': None},
    {'url': f'{REPO_BASE}/categories/general.m3u',       'cat': 'General',         'co': None},
    {'url': f'{REPO_BASE}/categories/auto.m3u',          'cat': 'General',         'co': None},
    {'url': f'{REPO_BASE}/categories/classic.m3u',       'cat': 'Entretenimiento', 'co': None},
    {'url': f'{REPO_BASE}/categories/comedy.m3u',        'cat': 'Entretenimiento', 'co': None},
    {'url': f'{REPO_BASE}/categories/cooking.m3u',       'cat': 'Entretenimiento', 'co': None},
    {'url': f'{REPO_BASE}/categories/culture.m3u',       'cat': 'Documentales',    'co': None},
    {'url': f'{REPO_BASE}/categories/family.m3u',        'cat': 'Infantil',        'co': None},
    {'url': f'{REPO_BASE}/categories/lifestyle.m3u',     'cat': 'Entretenimiento', 'co': None},
    {'url': f'{REPO_BASE}/categories/science.m3u',       'cat': 'Documentales',    'co': None},
    {'url': f'{REPO_BASE}/categories/travel.m3u',        'cat': 'Documentales',    'co': None},
    {'url': f'{REPO_BASE}/categories/weather.m3u',       'cat': 'Noticias',        'co': None},

    {'url': f'{REPO_BASE}/languages/spa.m3u', 'cat': None, 'co': None},
    {'url': f'{REPO_BASE}/languages/por.m3u', 'cat': None, 'co': None},
    {'url': f'{REPO_BASE}/languages/eng.m3u', 'cat': None, 'co': None},
    {'url': f'{REPO_BASE}/languages/ara.m3u', 'cat': None, 'co': None},

    {'url': f'{REPO_BASE}/countries/ar.m3u',  'cat': None, 'co': 'AR'},
    {'url': f'{REPO_BASE}/countries/bo.m3u',  'cat': None, 'co': 'BO'},
    {'url': f'{REPO_BASE}/countries/br.m3u',  'cat': None, 'co': 'BR'},
    {'url': f'{REPO_BASE}/countries/cl.m3u',  'cat': None, 'co': 'CL'},
    {'url': f'{REPO_BASE}/countries/co.m3u',  'cat': None, 'co': 'CO'},
    {'url': f'{REPO_BASE}/countries/cr.m3u',  'cat': None, 'co': 'CR'},
    {'url': f'{REPO_BASE}/countries/do.m3u',  'cat': None, 'co': 'DO'},
    {'url': f'{REPO_BASE}/countries/ec.m3u',  'cat': None, 'co': 'EC'},
    {'url': f'{REPO_BASE}/countries/gt.m3u',  'cat': None, 'co': 'GT'},
    {'url': f'{REPO_BASE}/countries/hn.m3u',  'cat': None, 'co': 'HN'},
    {'url': f'{REPO_BASE}/countries/mx.m3u',  'cat': None, 'co': 'MX'},
    {'url': f'{REPO_BASE}/countries/pa.m3u',  'cat': None, 'co': 'PA'},
    {'url': f'{REPO_BASE}/countries/pe.m3u',  'cat': None, 'co': 'PE'},
    {'url': f'{REPO_BASE}/countries/py.m3u',  'cat': None, 'co': 'PY'},
    {'url': f'{REPO_BASE}/countries/sv.m3u',  'cat': None, 'co': 'SV'},
    {'url': f'{REPO_BASE}/countries/uy.m3u',  'cat': None, 'co': 'UY'},
    {'url': f'{REPO_BASE}/countries/ve.m3u',  'cat': None, 'co': 'VE'},

    {'url': f'{REPO_BASE}/countries/us.m3u',  'cat': None, 'co': 'US'},
    {'url': f'{REPO_BASE}/countries/ca.m3u',  'cat': None, 'co': 'CA'},
    {'url': f'{REPO_BASE}/countries/es.m3u',  'cat': None, 'co': 'ES'},
    {'url': f'{REPO_BASE}/countries/gb.m3u',  'cat': None, 'co': 'GB'},
    {'url': f'{REPO_BASE}/countries/de.m3u',  'cat': None, 'co': 'DE'},
    {'url': f'{REPO_BASE}/countries/fr.m3u',  'cat': None, 'co': 'FR'},
    {'url': f'{REPO_BASE}/countries/it.m3u',  'cat': None, 'co': 'IT'},
    {'url': f'{REPO_BASE}/countries/pt.m3u',  'cat': None, 'co': 'PT'},
    {'url': f'{REPO_BASE}/countries/nl.m3u',  'cat': None, 'co': 'NL'},
    {'url': f'{REPO_BASE}/countries/at.m3u',  'cat': None, 'co': 'AT'},
    {'url': f'{REPO_BASE}/countries/be.m3u',  'cat': None, 'co': 'BE'},
    {'url': f'{REPO_BASE}/countries/ch.m3u',  'cat': None, 'co': 'CH'},
    {'url': f'{REPO_BASE}/countries/pl.m3u',  'cat': None, 'co': 'PL'},
    {'url': f'{REPO_BASE}/countries/ru.m3u',  'cat': None, 'co': 'RU'},
    {'url': f'{REPO_BASE}/countries/tr.m3u',  'cat': None, 'co': 'TR'},

    {'url': f'{REPO_BASE}/countries/jp.m3u',  'cat': None, 'co': 'JP'},
    {'url': f'{REPO_BASE}/countries/kr.m3u',  'cat': None, 'co': 'KR'},
    {'url': f'{REPO_BASE}/countries/cn.m3u',  'cat': None, 'co': 'CN'},
    {'url': f'{REPO_BASE}/countries/in.m3u',  'cat': None, 'co': 'IN'},
    {'url': f'{REPO_BASE}/countries/id.m3u',  'cat': None, 'co': 'ID'},
    {'url': f'{REPO_BASE}/countries/th.m3u',  'cat': None, 'co': 'TH'},
    {'url': f'{REPO_BASE}/countries/ph.m3u',  'cat': None, 'co': 'PH'},

    {'url': f'{REPO_BASE}/countries/sa.m3u',  'cat': None, 'co': 'SA'},
    {'url': f'{REPO_BASE}/countries/ae.m3u',  'cat': None, 'co': 'AE'},
    {'url': f'{REPO_BASE}/countries/eg.m3u',  'cat': None, 'co': 'EG'},
    {'url': f'{REPO_BASE}/countries/ma.m3u',  'cat': None, 'co': 'MA'},
    {'url': f'{REPO_BASE}/countries/ng.m3u',  'cat': None, 'co': 'NG'},
    {'url': f'{REPO_BASE}/countries/za.m3u',  'cat': None, 'co': 'ZA'},
]

CAT_MAP = {
    'news': 'Noticias', 'sports': 'Deportes', 'football': 'Deportes',
    'entertainment': 'Entretenimiento', 'movies': 'Películas',
    'kids': 'Infantil', 'family': 'Infantil',
    'animation': 'Anime', 'anime': 'Anime',
    'music': 'Música', 'documentary': 'Documentales',
    'religious': 'Religiosos', 'religion': 'Religiosos', 'business': 'Negocios',
    'series': 'Series', 'novela': 'Novelas', 'telenovela': 'Novelas', 'soap': 'Novelas',
    'general': 'General', 'undefined': 'General',
    'auto': 'General', 'comedy': 'Entretenimiento',
    'classic': 'Entretenimiento', 'culture': 'Entretenimiento',
    'lifestyle': 'Entretenimiento', 'travel': 'Documentales',
    'food': 'Cocina', 'cooking': 'Cocina', 'culinary': 'Cocina',
    'technology': 'Tecnología', 'tech': 'Tecnología',
    'science': 'Documentales', 'nature': 'Documentales', 'history': 'Documentales',
}

MAX_CANALES_POR_FUENTE = 500
TIMEOUT_VALIDACION     = 6     # segundos por stream
WORKERS_VALIDACION     = 80    # workers en paralelo
MAX_VALIDAR            = 6000  # canales validados por ciclo (rotando toda la base)
OUTPUT_FILE            = os.path.join(os.path.dirname(__file__), 'canales.json')
OUTPUT_RADIO_FILE      = os.path.join(os.path.dirname(__file__), 'radios.json')

# ══════════════════════════════════════════════════════════════
# FILTROS ANTI-OFFLINE Y ANTI-BLOQUEADOS
# ══════════════════════════════════════════════════════════════
HTTPS_HOSTS_COMPAT = (
    'pluto.tv', 'amagi.tv', 'wurl.tv', 'akamaized.net',
    'cloudfront.net', 'jmp2.uk', 'ottera.tv', 'tubi.io',
)

PATRONES_BLOQUEADOS_NOMBRE = (
    '[geo-blocked]', '[not 24/7]', '[offline]', '(geo-blocked)',
)

PATRONES_URL_ROTA = (
    ':8000/play/', ':9005/play/', ':2000/play/', ':4000/play/',
    ':2080/cdn2/', 'token=4444', 'megogo.xyz', '[cachebuster]',
)

def normalizar_url_stream(url):
    u = (url or '').strip()
    if u.startswith('http://'):
        low = u.lower()
        if any(h in low for h in HTTPS_HOSTS_COMPAT):
            return 'https://' + u[7:]
    return u

def es_canal_descartable(nombre, url):
    n = (nombre or '').lower()
    u = (url or '').lower().strip()
    if not n or not u or not (u.startswith('http://') or u.startswith('https://')):
        return True
    if any(p in n for p in PATRONES_BLOQUEADOS_NOMBRE):
        return True
    if any(p in u for p in PATRONES_URL_ROTA):
        return True
    # En GitHub Pages / Median APK (HTTPS), las URLs http:// son bloqueadas por Mixed Content
    if u.startswith('http://'):
        return True
    return False


# ══════════════════════════════════════════════════════════════
# FUENTES DE RADIO — se generan en radios.json (separado de TV)
# ══════════════════════════════════════════════════════════════
RADIO_CAT_MAP = {
    'music': 'Música', 'música': 'Música', 'musica': 'Música',
    'news': 'Noticias', 'noticias': 'Noticias',
    'talk': 'General', 'general': 'General', 'undefined': 'General',
    'sports': 'Deportes', 'sport': 'Deportes', 'deportes': 'Deportes',
    'religious': 'Religiosos', 'religion': 'Religiosos', 'religiosos': 'Religiosos',
    'entertainment': 'Entretenimiento', 'culture': 'Entretenimiento',
    'business': 'Negocios', 'education': 'General',
}

FUENTES_RADIO = [
    {'url': 'http://radio.pervii.com/top_radio_top_40.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_pop.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_mixed.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_various.m3u',       'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_oldies.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_retro.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_rock.m3u',          'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_metal.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_hardrock.m3u',      'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_punk.m3u',          'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_alternative.m3u',   'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_indie.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_electronic.m3u',    'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_dance.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_house.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_techno.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_trance.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_disco.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_jazz.m3u',          'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_smooth_jazz.m3u',   'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_blues.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_soul.m3u',          'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_rnb.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_funk.m3u',          'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_hip_hop.m3u',       'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_rap.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_latin.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_salsa.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_reggae.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_world.m3u',         'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_60s.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_70s.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_80s.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_90s.m3u',           'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_classical.m3u',     'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_chillout.m3u',      'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_lounge.m3u',        'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_country.m3u',       'cat': 'Música', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_spain.m3u',         'cat': 'Música', 'co': 'ES'},
    {'url': 'http://radio.pervii.com/top_radio_usa.m3u',           'cat': 'Música', 'co': 'US'},
    {'url': 'http://radio.pervii.com/top_radio_talk.m3u',          'cat': 'General',  'co': None},
    {'url': 'http://radio.pervii.com/top_radio_sport.m3u',         'cat': 'Deportes', 'co': None},
    {'url': 'http://radio.pervii.com/top_radio_christian.m3u',     'cat': 'Religiosos', 'co': None},
    {'url': 'https://m3u.cl/lista/LATAM.m3u', 'cat': 'General', 'co': None, 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/cl.m3u', 'cat': None, 'co': 'CL', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/ar.m3u', 'cat': None, 'co': 'AR', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/mx.m3u', 'cat': None, 'co': 'MX', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/co.m3u', 'cat': None, 'co': 'CO', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/pe.m3u', 'cat': None, 'co': 'PE', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/es.m3u', 'cat': None, 'co': 'ES', 'radio_only': True},
    {'url': 'https://iptv-org.github.io/iptv/countries/us.m3u', 'cat': None, 'co': 'US', 'radio_only': True},
]

LISTAS_DIR       = os.path.join(os.path.dirname(__file__), 'listas')
FUENTES_TXT_FILE = os.path.join(os.path.dirname(__file__), 'fuentes.txt')

def detectar_tipo_archivo(nombre, contenido=''):
    n = nombre.lower()
    if any(x in n for x in ['radio', 'audio', 'musica', 'music']):
        return 'radio'
    if contenido:
        c = contenido[:2000].lower()
        if c.count('.mp3') + c.count('.aac') + c.count('.pls') > 3:
            return 'radio'
    return 'tv'

def detectar_pais_archivo(nombre):
    PAIS_MAP = {
        'mexico': 'MX', 'mexicco': 'MX', 'mx': 'MX',
        'chile': 'CL', 'cl': 'CL',
        'argentina': 'AR', 'ar': 'AR',
        'colombia': 'CO', 'co': 'CO',
        'peru': 'PE', 'pe': 'PE',
        'venezuela': 'VE', 've': 'VE',
        'ecuador': 'EC', 'ec': 'EC',
        'bolivia': 'BO', 'bo': 'BO',
        'paraguay': 'PY', 'py': 'PY',
        'uruguay': 'UY', 'uy': 'UY',
        'brasil': 'BR', 'brazil': 'BR', 'br': 'BR',
        'españa': 'ES', 'spain': 'ES',
        'eeuu': 'US', 'usa': 'US',
    }
    n = os.path.splitext(nombre)[0].lower().replace('-', '_').replace(' ', '_')
    tokens = set(n.split('_'))
    for key, co in PAIS_MAP.items():
        if key in tokens or (len(key) >= 4 and key in n):
            return co
    return None

def detectar_cat_archivo(nombre):
    CAT_ARCHIVO = {
        'novela': 'Novelas', 'telenovela': 'Novelas',
        'deporte': 'Deportes', 'sport': 'Deportes', 'futbol': 'Deportes',
        'noticia': 'Noticias', 'news': 'Noticias',
        'pelicula': 'Películas', 'movie': 'Películas', 'film': 'Películas',
        'infantil': 'Infantil', 'kids': 'Infantil',
        'musica': 'Música', 'music': 'Música',
        'anime': 'Anime',
        'cocina': 'Cocina', 'cooking': 'Cocina', 'food': 'Cocina',
        'documental': 'Documentales', 'documentary': 'Documentales',
        'religion': 'Religiosos', 'cristian': 'Religiosos',
    }
    n = nombre.lower()
    for key, cat in CAT_ARCHIVO.items():
        if key in n:
            return cat
    return None

def leer_carpeta_listas():
    fuentes_tv, fuentes_radio = [], []
    if not os.path.exists(LISTAS_DIR):
        return fuentes_tv, fuentes_radio
    archivos = sorted([
        f for f in os.listdir(LISTAS_DIR)
        if f.lower().endswith(('.m3u', '.m3u8', '.txt')) and not f.startswith('.')
    ])
    print(f'   📂 {len(archivos)} archivos encontrados en listas/')
    for nombre in archivos:
        ruta = os.path.join(LISTAS_DIR, nombre)
        try:
            with open(ruta, 'r', encoding='utf-8', errors='ignore') as f:
                contenido_preview = f.read(3000)
        except Exception as e:
            print(f'   ⚠ No se pudo leer {nombre}: {e}')
            continue
        tipo = detectar_tipo_archivo(nombre, contenido_preview)
        co   = detectar_pais_archivo(nombre)
        cat  = detectar_cat_archivo(nombre)
        item = {'ruta_local': ruta, 'nombre': nombre, 'cat': cat, 'co': co}
        if tipo == 'radio':
            fuentes_radio.append(item)
        else:
            fuentes_tv.append(item)
    return fuentes_tv, fuentes_radio

def leer_fuentes_txt():
    fuentes_tv, fuentes_radio = [], []
    if not os.path.exists(FUENTES_TXT_FILE):
        return fuentes_tv, fuentes_radio
    with open(FUENTES_TXT_FILE, 'r', encoding='utf-8') as f:
        lineas = f.readlines()
    for linea in lineas:
        linea = linea.strip()
        if not linea or linea.startswith('#'):
            continue
        partes = linea.split()
        url = partes[0].rstrip(',')
        if not (url.startswith('http://') or url.startswith('https://')):
            continue
        tipo = partes[1].lower() if len(partes) > 1 and not partes[1].startswith('http') else 'auto'
        co   = partes[2].upper() if len(partes) > 2 else None
        cat  = ' '.join(partes[3:]) if len(partes) > 3 else None
        if tipo == 'auto':
            u = url.lower()
            tipo = 'radio' if any(x in u for x in ['radio', 'audio', '.mp3', '.aac', '.pls']) else 'tv'
        if tipo == 'radio':
            fuentes_radio.append({'url': url, 'cat': cat, 'co': co, 'radio_only': False})
        else:
            fuentes_tv.append({'ruta_local': None, 'nombre': url.split('/')[-1], 'co': co, 'cat': cat, 'url_remota': url})
    return fuentes_tv, fuentes_radio

def fetch_m3u(url, timeout=15):
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': 'Mozilla/5.0 (compatible; GitHubActions)',
            'Accept': 'text/plain, application/x-mpegurl, */*',
        })
        with urllib.request.urlopen(req, context=ctx, timeout=timeout) as r:
            import gzip as gz
            raw = r.read()
            try:
                return gz.decompress(raw).decode('utf-8', errors='ignore')
            except Exception:
                return raw.decode('utf-8', errors='ignore')
    except Exception as e:
        print(f'  ⚠ fetch error {url[:60]}: {e}')
        return None

def parsear_extinf(line):
    in_quotes = False
    split_idx = -1
    for i, ch in enumerate(line):
        if ch == '"':
            in_quotes = not in_quotes
        elif ch == ',' and not in_quotes:
            split_idx = i
    meta = line[:split_idx] if split_idx >= 0 else line
    name = (line[split_idx + 1:] if split_idx >= 0 else '').strip()
    logo_m = re.search(r'tvg-logo="([^"]*)"', meta)
    co_m   = re.search(r'tvg-country="([^"]*)"', meta)
    cat_m  = re.search(r'group-title="([^"]*)"', meta)
    return (
        name,
        logo_m.group(1) if logo_m else '',
        co_m.group(1).upper() if co_m else '',
        cat_m.group(1) if cat_m else '',
    )

def parsear_m3u(txt, co_default=None, cat_default=None):
    canales = []
    cur = {}
    for line in txt.split('\n'):
        line = line.strip()
        if line.startswith('#EXTINF'):
            name, logo, co, cat_raw = parsear_extinf(line)
            cur = {
                'name': name,
                'logo': logo,
                'co':   co or (co_default or ''),
                'cat':  CAT_MAP.get(
                    cat_raw.lower().split('/')[0].split(';')[0].strip(),
                    cat_default or 'General'
                ),
            }
        elif line and not line.startswith('#') and cur.get('name'):
            url = normalizar_url_stream(line)
            if es_canal_descartable(cur['name'], url):
                cur = {}
                continue
            cur['url']        = url
            cur['id']         = 'c' + re.sub(r'[^a-z0-9]', '', cur['name'].lower())[:8] + \
                                hex(abs(hash(url)) % 0xFFFF)[2:]
            cur['type']       = 'tv'
            cur['vivo']       = True
            cur['fallos']     = 0
            cur['last_check'] = 0
            canales.append({**cur})
            cur = {}
    return canales

def validar_canal(canal):
    url = canal.get('url', '')
    if es_canal_descartable(canal.get('name', ''), url):
        return False

    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36',
            'Range': 'bytes=0-2048',
        }, method='GET')
        with urllib.request.urlopen(req, context=ctx, timeout=TIMEOUT_VALIDACION) as r:
            status = r.status
            data   = r.read(1024)
            if status not in (200, 206):
                return False
            if len(data) < 10:
                return False
            texto = data.decode('utf-8', errors='ignore').lower()
            if '<html' in texto or '<!doctype' in texto:
                return False
            if b'#extm3u' in data.lower() or b'#extinf' in data.lower() or len(data) > 100:
                return True
            return False
    except Exception:
        return False

def validar_lote(canales):
    resultados = []
    ahora = int(time.time())
    with ThreadPoolExecutor(max_workers=WORKERS_VALIDACION) as ex:
        futuros = {ex.submit(validar_canal, c): c for c in canales}
        for futuro, canal in futuros.items():
            try:
                vivo = futuro.result(timeout=TIMEOUT_VALIDACION + 2)
                canal['vivo']       = vivo
                canal['fallos']     = 0 if vivo else canal.get('fallos', 0) + 1
                canal['last_check'] = ahora
                resultados.append(canal)
            except Exception:
                canal['vivo']       = False
                canal['fallos']     = canal.get('fallos', 0) + 1
                canal['last_check'] = ahora
                resultados.append(canal)
    return resultados

def cargar_existentes():
    try:
        with open(OUTPUT_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            limpios = {}
            descartados = 0
            for c in data.get('canales', []):
                url = normalizar_url_stream(c.get('url', ''))
                if es_canal_descartable(c.get('name', ''), url):
                    descartados += 1
                    continue
                c['url'] = url
                c.setdefault('last_check', 0)
                limpios[url] = c
            if descartados:
                print(f'🧹 Descartados {descartados} canales HTTP/geobloqueados/rotos de la base')
            return limpios
    except Exception:
        return {}

def main():
    print(f'\n{"="*60}')
    print('CIC TV — Actualizador y limpiador de canales')
    print(datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    print(f'{"="*60}\n')

    todos = cargar_existentes()
    print(f'Canales limpios existentes: {len(todos)}')

    listas_tv, _ = leer_carpeta_listas()
    fuentes_txt_tv, _ = leer_fuentes_txt()
    fuentes_txt_tv_urls = [f['url_remota'] for f in fuentes_txt_tv if f.get('url_remota')]

    for fuente in listas_tv:
        nombre      = fuente['nombre']
        co_forzado  = fuente.get('co')
        cat_forzada = fuente.get('cat')
        try:
            with open(fuente['ruta_local'], 'r', encoding='utf-8', errors='ignore') as f:
                txt = f.read()
        except Exception as e:
            print(f'⚠ Error {nombre}: {e}')
            continue
        nuevos_local = parsear_m3u(txt, co_forzado, cat_forzada)
        agregados_local = 0
        for c in nuevos_local:
            if cat_forzada and c.get('cat') in ('General', 'Entretenimiento', None):
                c['cat'] = cat_forzada
            if c['url'] not in todos:
                todos[c['url']] = c
                agregados_local += 1
        print(f'📂 {nombre}: {len(nuevos_local)} parseados → +{agregados_local} nuevos')

    for url_extra in fuentes_txt_tv_urls + FUENTES_EXTRA:
        txt = fetch_m3u(url_extra)
        if not txt:
            continue
        nuevos_extra = parsear_m3u(txt, None, None)
        agregados_extra = 0
        for c in nuevos_extra[:MAX_CANALES_POR_FUENTE]:
            if c['url'] not in todos:
                todos[c['url']] = c
                agregados_extra += 1
        print(f'📥 Extra {url_extra.split("/")[-1][:28]}: +{agregados_extra}')

    for fuente in FUENTES:
        txt = fetch_m3u(fuente['url'])
        if not txt:
            continue
        nuevos = parsear_m3u(txt, fuente.get('co'), fuente.get('cat'))
        for c in nuevos[:MAX_CANALES_POR_FUENTE]:
            if c['url'] not in todos:
                todos[c['url']] = c

    print(f'\n📊 Total canales en base: {len(todos)}')

    # Rotación real: primero los nunca validados o los más antiguos sin validar
    lista = list(todos.values())
    lista.sort(key=lambda c: (
        c.get('last_check', 0),
        c.get('fallos', 0),
    ))

    a_validar  = lista[:MAX_VALIDAR]
    no_validar = lista[MAX_VALIDAR:]

    print(f'🔍 Validando {len(a_validar)} canales ({WORKERS_VALIDACION} workers)...')
    t0 = time.time()
    validados = validar_lote(a_validar)
    t1 = time.time()

    vivos  = sum(1 for c in validados if c.get('vivo'))
    caidos = sum(1 for c in validados if not c.get('vivo'))
    print(f'   ✅ {vivos} vivos | ❌ {caidos} caídos | ⏱ {t1-t0:.1f}s')

    todos_final = {c['url']: c for c in validados}
    for c in no_validar:
        todos_final[c['url']] = c

    # Mantener canales caídos con vivo:False hasta 6 fallos (evita que re-entren
    # como vivos desde iptv-org); monitor.js los oculta automáticamente al usuario.
    antes = len(todos_final)
    todos_final = {u: c for u, c in todos_final.items() if c.get('fallos', 0) < 6}
    eliminados = antes - len(todos_final)
    if eliminados:
        print(f'🗑 {eliminados} canales eliminados definitivamente tras 6 fallos')

    lista_final  = list(todos_final.values())
    vivos_total  = sum(1 for c in lista_final if c.get('vivo', True))
    caidos_total = len(lista_final) - vivos_total

    data = {
        'version':  2,
        'generado': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'stats': {
            'total':             len(lista_final),
            'vivos':             vivos_total,
            'caidos':            caidos_total,
            'ultima_validacion': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        },
        'canales': lista_final,
    }

    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))

    size_kb = os.path.getsize(OUTPUT_FILE) // 1024
    print(f'✅ canales.json guardado: {vivos_total} vivos · {caidos_total} marcados caídos · {size_kb} KB')


# ══════════════════════════════════════════════════════════════
# MAIN RADIO — genera radios.json desde FUENTES_RADIO
# ══════════════════════════════════════════════════════════════
def es_url_radio(url):
    u = url.lower()
    if any(u.endswith(ext) for ext in ['.mp3', '.aac', '.ogg', '.flac', '.m4a', '.opus', '.pls', '.xspf']):
        return True
    if any(p in u for p in ['stream', 'radio', 'audio', 'listen', 'live.mp3', '/stream/', '/radio/', '/listen/']):
        return True
    if '.m3u8' in u:
        return False
    return False

def cargar_radios_existentes():
    try:
        with open(OUTPUT_RADIO_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return {r['url']: r for r in data.get('radios', [])}
    except Exception:
        return {}

def normalizar_cat_radio(cat_raw, cat_fuente):
    if cat_fuente:
        return cat_fuente
    if not cat_raw:
        return 'General'
    key = cat_raw.lower().split(';')[0].strip()
    return RADIO_CAT_MAP.get(key, 'General')

def parsear_m3u_radio(txt, co_default=None, cat_default=None, radio_only=False):
    canales = []
    cur = {}
    for linea in txt.split('\n'):
        linea = linea.strip()
        if linea.startswith('#EXTINF'):
            name_m  = re.search(r',(.+)$', linea)
            logo_m  = re.search(r'tvg-logo="([^"]*)"', linea)
            co_m    = re.search(r'tvg-country="([^"]*)"', linea)
            cat_m   = re.search(r'group-title="([^"]*)"', linea)
            cur = {
                'name': name_m.group(1).strip() if name_m else '',
                'logo': logo_m.group(1) if logo_m else '',
                'co':   (co_m.group(1).upper() if co_m else co_default) or '',
                'cat_raw': cat_m.group(1) if cat_m else '',
            }
        elif linea and not linea.startswith('#') and cur.get('name'):
            url = linea.strip()
            cur['url'] = url
            if radio_only and not es_url_radio(url):
                cur = {}
                continue
            cur['cat'] = normalizar_cat_radio(cur.get('cat_raw', ''), cat_default)
            cur.pop('cat_raw', None)
            if url:
                canales.append({**cur})
            cur = {}
    return canales

def main_radio():
    print(f'\n{"="*60}')
    print('CIC TV — Actualizador de RADIOS')
    print(datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
    print(f'{"="*60}\n')

    todos = cargar_radios_existentes()
    _, listas_radio = leer_carpeta_listas()
    _, fuentes_txt_radio = leer_fuentes_txt()
    fuentes_radio_total = listas_radio + fuentes_txt_radio + FUENTES_RADIO

    for fuente in fuentes_radio_total:
        cat_default = fuente.get('cat')
        co_default  = fuente.get('co')
        radio_only  = fuente.get('radio_only', False)
        if fuente.get('ruta_local'):
            try:
                with open(fuente['ruta_local'], 'r', encoding='utf-8', errors='ignore') as f:
                    txt = f.read()
            except Exception:
                continue
        else:
            txt = fetch_m3u(fuente['url'])
            if not txt:
                continue
        for r in parsear_m3u_radio(txt, co_default, cat_default, radio_only):
            url = r.get('url', '')
            if url and url not in todos:
                todos[url] = r

    lista = list(todos.values())
    for r in lista:
        if not r.get('id'):
            r['id'] = 'r' + str(abs(hash(r['url'])) % (10**8)).zfill(8)
        r['type'] = 'radio'

    data = {
        'generado': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'total':    len(lista),
        'radios':   lista,
    }
    with open(OUTPUT_RADIO_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))

    size_kb = os.path.getsize(OUTPUT_RADIO_FILE) // 1024
    print(f'✅ radios.json guardado: {len(lista)} radios · {size_kb} KB')

if __name__ == '__main__':
    main()
    main_radio()

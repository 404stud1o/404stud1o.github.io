#!/usr/bin/env python3
# Builds assets/audio/tracks.json for the site's audio players.
#
# Each track is a file attached to the "audio" GitHub release, named after its track id (e.g. hl001.flac, hl001-accom.flac).
# For every file the script records its format, sample size and rate, bitrate and length (via ffprobe),
# draws a waveform outline (via ffmpeg), and, if browsers can't play the format directly, adds a lossless
# FLAC copy (<id>.stream.flac) to the release for playback. The caption always describes the original file.
#
# GitHub Actions:  python3 scripts/audio-tracks.py --release audio
# Local folder:    python3 scripts/audio-tracks.py --dir /path/to/files --base-url https://github.com/<owner>/<repo>/releases/download/audio
import argparse
import array
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACKS_FILE = os.path.join(ROOT, 'assets', 'audio', 'tracks.json')
# Titles for tracks not uploaded yet (track id -> title); used when a new file first appears in the release
TITLES_FILE = os.path.join(ROOT, 'assets', 'audio', 'titles.json')
PEAK_BARS = 140
AUDIO_EXT = {'.flac', '.wav', '.aif', '.aiff', '.mp3', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.wma', '.ape', '.wv', '.alac', '.caf', '.mka', '.webm', '.ac3', '.dsf', '.dff', '.tta', '.mp2'}
# codecs every current browser plays in <audio>
PLAYABLE = {'flac', 'mp3', 'aac', 'opus', 'vorbis', 'pcm_s16le', 'pcm_s24le', 'pcm_u8'}
FORMAT_NAMES = {
    'flac': 'FLAC', 'mp3': 'MP3', 'aac': 'AAC', 'alac': 'ALAC', 'opus': 'Opus', 'vorbis': 'Ogg Vorbis',
    'wmav1': 'WMA', 'wmav2': 'WMA', 'wmapro': 'WMA Pro', 'wmalossless': 'WMA Lossless', 'ape': "Monkey's Audio",
    'wavpack': 'WavPack', 'ac3': 'AC-3', 'eac3': 'E-AC-3', 'mp2': 'MP2', 'tta': 'TTA', 'dsd_lsbf': 'DSD', 'dsd_msbf': 'DSD',
    'dsd_lsbf_planar': 'DSD', 'dsd_msbf_planar': 'DSD',
}


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def probe(path):
    out = run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '-select_streams', 'a:0', path]).stdout
    info = json.loads(out)
    st = (info.get('streams') or [{}])[0]
    fm = info.get('format') or {}
    codec = st.get('codec_name', '')
    ext = os.path.splitext(path)[1].lower()
    if codec.startswith('pcm_'):
        fmt = 'AIFF' if ext in ('.aif', '.aiff') or 'aiff' in fm.get('format_name', '') else 'WAV'
    else:
        fmt = FORMAT_NAMES.get(codec, codec.upper())
    bits = int(st.get('bits_per_raw_sample') or 0) or int(st.get('bits_per_sample') or 0) or None
    if codec in ('mp3', 'aac', 'opus', 'vorbis', 'wmav1', 'wmav2', 'ac3', 'eac3', 'mp2'):
        bits = None  # lossy codecs have no fixed sample size
    tags = {k.lower(): v for k, v in (fm.get('tags') or {}).items()}
    return {
        'format': fmt,
        'codec': codec,
        'bits': bits,
        'float': codec.startswith('pcm_f'),
        'sample_rate': int(st.get('sample_rate') or 0) or None,
        'channels': st.get('channels'),
        'bit_rate': int(fm.get('bit_rate') or st.get('bit_rate') or 0) or None,
        'duration': round(float(fm.get('duration') or st.get('duration') or 0), 2),
        'size': int(fm.get('size') or os.path.getsize(path)),
        'tag_title': tags.get('title'),
    }


def peaks(path, bars=PEAK_BARS):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '4000', '-f', 's16le', '-']).stdout
    samples = array.array('h')
    samples.frombytes(raw[:len(raw) - len(raw) % 2])
    n = len(samples)
    if not n:
        return [10] * bars
    size = max(1, n // bars)
    vals = []
    for i in range(bars):
        chunk = samples[i * size:(i + 1) * size] or array.array('h', [0])
        # mix of peak and RMS gives a waveform that reads like the sketch
        pk = max(abs(min(chunk)), abs(max(chunk)))
        rms = (sum(x * x for x in chunk[::4]) / max(1, len(chunk[::4]))) ** 0.5
        vals.append(0.35 * pk + 0.65 * rms)
    top = max(vals) or 1
    return [max(4, round((v / top) ** 0.8 * 100)) for v in vals]


def needs_stream_copy(meta):
    return meta['codec'] not in PLAYABLE


def make_stream_copy(src, dest):
    # lossless FLAC copy for formats browsers can't play (AIFF, ALAC, WMA, 32-bit float WAV, ...)
    run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-map', '0:a:0', '-c:a', 'flac', '-sample_fmt', 's32', '-bits_per_raw_sample', '24', dest])


def load():
    if os.path.exists(TRACKS_FILE):
        return json.load(open(TRACKS_FILE, encoding='utf-8'))
    return {'tracks': {}}


def save(data):
    os.makedirs(os.path.dirname(TRACKS_FILE), exist_ok=True)
    data['tracks'] = dict(sorted(data['tracks'].items()))
    with open(TRACKS_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')


def planned_titles():
    if os.path.exists(TITLES_FILE):
        return json.load(open(TITLES_FILE, encoding='utf-8'))
    return {}


def entry(track_id, path, src, old):
    meta = probe(path)
    rec = {
        'title': (old or {}).get('title') or planned_titles().get(track_id) or meta['tag_title'] or track_id,
        'src': src,
        'format': meta['format'],
        'bits': meta['bits'],
        'sample_rate': meta['sample_rate'],
        'bit_rate': meta['bit_rate'],
        'channels': meta['channels'],
        'duration': meta['duration'],
        'size': meta['size'],
        'peaks': peaks(path),
    }
    if meta['float']:
        rec['float'] = True
    return rec, meta


def from_dir(folder, base_url):
    data = load()
    for name in sorted(os.listdir(folder)):
        stem, ext = os.path.splitext(name)
        if ext.lower() not in AUDIO_EXT or '.stream' in stem:
            continue
        path = os.path.join(folder, name)
        old = data['tracks'].get(stem)
        rec, meta = entry(stem, path, base_url.rstrip('/') + '/' + name, old)
        if needs_stream_copy(meta):
            copy = os.path.join(folder, stem + '.stream.flac')
            make_stream_copy(path, copy)
            rec['src'] = base_url.rstrip('/') + '/' + stem + '.stream.flac'
            print('  made playable copy', copy)
        data['tracks'][stem] = rec
        print('%-14s %s' % (stem, json.dumps({k: rec[k] for k in ('format', 'bits', 'sample_rate', 'bit_rate', 'duration')})))
    save(data)


def from_release(tag):
    repo = os.environ['GITHUB_REPOSITORY']
    rel = json.loads(run(['gh', 'api', 'repos/%s/releases/tags/%s' % (repo, tag)]).stdout)
    assets = {a['name']: a for a in rel.get('assets', [])}
    data = load()
    seen = set()
    with tempfile.TemporaryDirectory() as tmp:
        for name, a in sorted(assets.items()):
            stem, ext = os.path.splitext(name)
            if ext.lower() not in AUDIO_EXT or '.stream' in stem:
                continue
            seen.add(stem)
            old = data['tracks'].get(stem)
            if old and old.get('asset_updated') == a['updated_at'] and old.get('size') == a['size']:
                continue  # unchanged
            print('Processing', name)
            path = os.path.join(tmp, name)
            run(['gh', 'release', 'download', tag, '--repo', repo, '--pattern', name, '--dir', tmp, '--clobber'])
            rec, meta = entry(stem, path, a['browser_download_url'], old)
            rec['size'] = a['size']
            rec['asset_updated'] = a['updated_at']
            if needs_stream_copy(meta):
                copy = os.path.join(tmp, stem + '.stream.flac')
                make_stream_copy(path, copy)
                run(['gh', 'release', 'upload', tag, copy, '--repo', repo, '--clobber'])
                rec['src'] = 'https://github.com/%s/releases/download/%s/%s.stream.flac' % (repo, tag, stem)
                print('  uploaded playable copy', stem + '.stream.flac')
            data['tracks'][stem] = rec
            os.remove(path)
    if not seen:
        print('No audio files in the release yet; leaving tracks.json as it is.')
        return
    for stem in list(data['tracks']):
        # Only drop entries that were built from this release before, so an
        # empty or half-uploaded release never wipes the existing list.
        if stem not in seen and data['tracks'][stem].get('asset_updated'):
            print('Removing', stem, '(no longer in the release)')
            del data['tracks'][stem]
    save(data)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--release')
    ap.add_argument('--dir')
    ap.add_argument('--base-url')
    args = ap.parse_args()
    if args.release:
        from_release(args.release)
    elif args.dir and args.base_url:
        from_dir(args.dir, args.base_url)
    else:
        ap.print_help()
        sys.exit(1)

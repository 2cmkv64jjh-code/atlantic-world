import json, os, subprocess, sys, time
import bbextract as B
GAME = __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '..')
todo = sys.argv[1].split(',')  # city slugs from geo/index.json, e.g. rome,milan
done = set(json.load(open(f'{GAME}/geo/streets/index.json'))); json.dump(sorted(done), open(f'{GAME}/geo/streets/index.json', 'w'))
todo = [s for s in todo if s not in done]
os.makedirs('dl', exist_ok=True)
pending, MAXP, failed, t_start = {}, 5, {}, time.time()
def log(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
while (todo or pending) and time.time() - t_start < 3 * 3600:
    while todo and len(pending) < MAXP:
        s = todo.pop(0); t = B.submit(s)
        if 'Thank you' in t: pending[s] = time.time(); log('submitted', s)
        else:
            i = t.find('-->'); msg = t[i + 3:i + 300].strip(); log('REFUSED', s, msg[:200])
            failed[s] = failed.get(s, 0) + 1
            if failed[s] < 3: todo.append(s)
            break
    time.sleep(40)
    ready = B.ready(); named = B.ready_by_name()   # the server rounds the box its own way, so also match by extract name
    for s in list(pending):
        f = B.fname(s)
        if f not in ready and f'AtlanticWorld-{s}' in named: f = named[f'AtlanticWorld-{s}'].split('/')[-1]; ready.add(f)
        if f in ready:
            del pending[s]; pbf = f'dl/{s}.osm.pbf'
            r = subprocess.run(['curl', '-sS', '-m', '900', '-o', pbf, f'https://download2.bbbike.org/osm/extract/{f}'], capture_output=True, text=True)
            if r.returncode: log('DOWNLOAD FAILED', s, r.stderr[-200:]); continue
            mb = os.path.getsize(pbf) / 1e6
            r = subprocess.run(['python3', __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'build_streets.py'), pbf, f'{GAME}/geo/{s}.json', f'{GAME}/geo/streets/{s}.json'], capture_output=True, text=True)
            if not r.returncode:   # centre buildings from the same extract
                T = os.path.dirname(os.path.abspath(__file__)); cp = f'{GAME}/geo/core/index.json'
                rc = subprocess.run(['python3', os.path.join(T, 'build_core.py'), pbf, f'{GAME}/geo/{s}.json', f'{GAME}/geo/core/{s}.json', '1000'], capture_output=True, text=True)
                if rc.returncode == 0 and os.path.exists(f'{GAME}/geo/core/{s}.json'):
                    core = set(json.load(open(cp))); core.add(s); json.dump(sorted(core), open(cp, 'w'))
            os.remove(pbf)
            if r.returncode: log('BUILD FAILED', s, r.stderr[-300:]); continue
            log(f'{mb:.0f} MB |', r.stdout.strip()[:160]); done.add(s); json.dump(sorted(done), open(f'{GAME}/geo/streets/index.json', 'w'))
        elif time.time() - pending[s] > 1800: log('TIMEOUT', s); del pending[s]
log('ALL DONE', len(done), 'left:', todo, list(pending))

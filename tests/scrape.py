"""Exercise the scraper CLI with local pages and failed requests, never the network."""
import contextlib
import io
import json
from pathlib import Path
import sys
from types import SimpleNamespace
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import mp_scrape as mp


def area(total=1):
    return f"""<div></div><h1>Area</h1><table><tr><td>GPS:</td><td>37, -110</td></tr></table>
      {total} Total Climb<table id="left-nav-route-table">
      <tr><td><a href="/route/123/test">Test</a>
      <span class="route-type Rock Sport"><span class="rateYDS">5.9</span></span></td></tr></table>"""


def invoke(*args):
    output = io.StringIO()
    with patch.object(sys, 'argv', ['mp_scrape.py', *map(str, args)]), \
            contextlib.redirect_stderr(output), contextlib.redirect_stdout(output):
        status = mp.main()
    return status, output.getvalue()


def check_duplicates(args, files):
    row = area().split('<table id="left-nav-route-table">')[1].split('</table>')[0]
    duplicate = area(2).replace(row, row * 2)
    parent = area(2) + '<div class="lef-nav-row"><a href="/area/13">child</a><span class="text-warm">1</span></div>'
    for pages in ([duplicate], [parent, area()]):
        with patch.object(mp, 'page', side_effect=pages), patch.object(mp, 'route_facts', side_effect=lambda f,r,*a:r):
            code, log = invoke(*args)
        assert code and '重复线路 123' in log, (log,files[0].read_text())
        assert all(f.read_text() == 'original' for f in files)


def check_atomic_publish(args, files):
    out = files[0].parent
    other = out / 'other'
    other.mkdir()
    (other / 'keep').write_text('unchanged')
    def original(directory):
        values = [(directory / f.name).read_text() for f in files]
        assert values == ['original', 'original'], values
        assert (directory / 'other/keep').read_text() == 'unchanged'

    # The old protocol could fail on both the second replace and its rollback.
    replace = Path.replace
    writes = []
    def faulty(source, dest):
        if dest in files:
            writes.append(dest.name)
            if len(writes) >= 2:
                raise OSError('disk failure')
        return replace(source, dest)
    prior = set(out.parent.glob('.data-src.mp-version-*'))
    with patch.object(Path, 'replace', faulty):
        code, log = invoke(*args)
    if code:
        original(out)
    assert not code and not writes, log
    previous, = set(out.parent.glob('.data-src.mp-version-*')) - prior
    original(previous)
    assert str(previous) in log and '恢复' in log
    assert (out / 'other/keep').read_text() == 'unchanged'
    mp.exchange(previous, out)
    save = mp.save
    def interrupted(file, contents):
        if file.name == 'access.json':
            raise KeyboardInterrupt
        save(file, contents)
    def corrupt(file, contents):
        save(file, {} if file.name == 'access.json' else contents)
    for func, fault in [('save', interrupted), ('save', corrupt), ('exchange', OSError('disk failure')),
                        ('exchange', KeyboardInterrupt)]:
        with patch.object(mp.storage if func == 'exchange' else mp, func, side_effect=fault):
            code, log = invoke(*args)
        assert code and str(out) in log and '保留' in log, log
        if fault is corrupt:
            assert '回读校验失败' in log, log
        original(out)

    # An interrupt immediately after the commit leaves two complete versions.
    exchange = mp.storage.exchange
    def after(stage, dest):
        exchange(stage, dest)
        raise KeyboardInterrupt
    with patch.object(mp.storage, 'exchange', side_effect=after) as swap:
        code, log = invoke(*args)
    backup = swap.call_args.args[0]
    assert code and str(backup) in log and '恢复' in log, log
    original(backup)
    assert json.loads(files[0].read_text())['wall']['routes'][0]['id'] == '123'
    assert json.loads(files[1].read_text())['12']['name'] == 'Area'


def check_census_integrity(root):
    c = mp.census
    roots = {'good':'12/test', 'bad':'13/test'}
    files = [root/(key+suffix) for key in roots for suffix in ('.json','.tsv')] + [root/'SUMMARY.md']
    for file in files:
        file.write_text('original')
    invalid = area().replace(
        '</span></span></td></tr>', '</span></span></td></tr><tr><td>broken</td></tr>')
    for bad, error in [(area().split('<table id=')[0], '实际解析 0'), (invalid, '行解析失败')]:
        with patch.multiple(c, OUT=root, CACHE=root, LOG=root/'requests.jsonl', ROOTS=roots, issues=[]), \
                patch.object(c, 'get', side_effect=[area(),bad]), patch.object(c,'probe_result'), \
                patch.object(c, 'save', side_effect=AssertionError('不应写入任何区域')), \
                patch.object(c, 'summarize'), patch.object(sys, 'argv', ['mp_census.py']):
            assert c.main() == 1
        assert error in (root/'errors.json').read_text()
        assert all(f.read_text() == 'original' for f in files)


def check_fact_sources(root):
    html = '<a href="/photo/123/a"><img alt="Private story" src="/assets/photos/climb/a.jpg"></a>'
    photo, = mp.photos(mp.BeautifulSoup(html,'lxml'))
    assert set(photo) == {'id','page','img'}, photo
    c = mp.census
    ref = dict(id='12',url=c.BASE+'/area/12/test',name='test')
    notice = """<div id="access-notes"><div class="access-row">Private title
        <div id="access-details-1">Private body<a href="#">more</a>
        <a href="/notice">Private label</a></div></div></div>"""
    for extra, expected in [('',dict(present=False, links=[])), (notice,dict(present=True,links=[c.BASE+'/notice']))]:
        with patch.object(c,'OUT',root):
            tree = c.save('notice',c.parse(area()+extra,ref))
        report = []
        c.moes_report(report,tree)
        summary = '\n'.join(report)
        assert 'Private' not in (root/'notice.json').read_text() + summary
        assert tree['access'] == expected
        assert (c.BASE+'/notice' in summary) == bool(extra)


def check_census(root):
    census = mp.census
    files = [root/name for name in ['test.json','test.tsv','SUMMARY.md']]
    for file in files:
        file.write_text('original')
    files[-1].write_text('| 12 | 0 | 0 |')
    before = [f.read_bytes() for f in files]
    response = type('Unavailable', (), dict(status_code=503, is_redirect=False, content=b''))()
    with patch.multiple(census, OUT=root, CACHE=root, LOG=root/'requests.jsonl',
                        ROOTS={'test':'12/test'}, issues=[]), patch.object(census, 'probe_result'), \
            patch.object(census.SESSION,'get',return_value=response), patch.object(mp.storage.time,'sleep'), \
            patch.object(sys,'argv',['mp_census.py']), patch.object(census,'summarize'):
        code = census.main()
    assert [f.read_bytes() for f in files] == before
    assert code and '503' in (root/'errors.json').read_text()


def check_publish_lock(root):
    out = root / 'locked'
    out.mkdir()
    (out / 'b.csv').write_text('old')
    def write(fetch, args):
        (args.out / (args.ids[0] + '.csv')).write_text('new')
    exchange = mp.storage.exchange
    def paused(stage, dest):
        if (stage / '1.csv').exists() and not (stage / '2.csv').exists():
            code, log = invoke('csv', '2', '--out', out)
            assert code and '锁' in log and str(out) in log, log
        exchange(stage, dest)
    with patch.object(mp, 'csv_command', write):
        with patch.object(mp.storage, 'exchange', paused):
            assert invoke('csv', '1', '--out', out)[0] == 0
        assert invoke('csv', '2', '--out', out)[0] == 0
    assert [(out / name).read_text() for name in ('1.csv','2.csv','b.csv')] == ['new','new','old']


def check_cleanup(root):
    out = root / 'versions'
    out.mkdir()
    def write(fetch, args):
        (args.out / 'number').write_text(args.ids[0])
    with patch.object(mp, 'csv_command', write):
        for i in range(3):
            assert invoke('csv', str(i), '--out', out)[0] == 0
        with patch.object(mp.storage, 'exchange', side_effect=OSError('failed')):
            assert invoke('csv', '3', '--out', out)[0]
    (root/'.versions.mp-version-abcdefgh').mkdir()
    def versions():
        return set(root.glob('.versions.mp-version-*'))
    before = versions()
    latest, = [p for p in before if (p/'number').exists() and (p/'number').read_text() == '1']
    code, log = invoke('cleanup', out)
    assert not code and before == versions() and all(str(p) in log for p in before), log
    assert not invoke('cleanup', out, '--confirm')[0]
    assert latest in versions() and (root/'.versions.mp-version-abcdefgh').is_dir()
    assert sorted((p/'number').read_text() for p in versions() if (p/'number').exists()) == ['1', '3']
    assert (out/'number').read_text() == '2'


def check_csv_versions(root):
    folder = root / 'inventory'
    out = folder / 'csv'
    def write(fetch, args):
        (args.out / 'number').write_text(args.ids[0])
    with patch.object(mp, 'csv_command', write):
        for i in range(3):
            assert not invoke('csv', str(i), '--out', out)[0]
        with patch.object(mp.storage, 'exchange', side_effect=OSError('failed')):
            assert invoke('csv', '3', '--out', out)[0]
    for _ in range(2):
        assert not census_run(folder, {})[0]
        code, log = invoke('cleanup', out)
        assert not code and log.count('可清理') == 2 and log.count('保留最近旧版') == 1, log
        assert log.count('跳过未确认版本') == 1, log
    assert not invoke('cleanup', out, '--confirm')[0]
    assert sorted(p.read_text() for p in folder.glob('.csv.mp-version-*/number')) == ['1', '3']
    assert (out/'number').read_text() == '2'


def response(body):
    return SimpleNamespace(content=body.encode(), status_code=200, is_redirect=False, headers={})


def redirect(location):
    return SimpleNamespace(content=b'', status_code=302, is_redirect=True, headers={'Location':location})


def census_run(root, pages, offline=False):
    c = mp.census
    cache = root / 'cache'
    cache.mkdir(parents=True, exist_ok=True)
    roots = {'redrock':'12/test','zion':'13/test','moab':'14/test','moes-valley':'15/test'}
    argv = ['mp_census.py'] + (['--offline'] if offline else [])
    def request(url, **kwargs):
        slug = url.split('/area/')[1]
        page = pages.get(slug, area())
        return response(page) if isinstance(page, str) else page
    with patch.multiple(c, OUT=root, CACHE=cache, LOG=cache/'requests.jsonl', ROOTS=roots, issues=[], offline=False), \
            patch.object(c, 'probe_result', return_value='probe'), patch.object(mp.storage.time, 'sleep'), \
            patch.object(c.SESSION, 'get', side_effect=request) as get, patch.object(sys,'argv',argv), \
            contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        code = c.main()
    return code, [call.args[0] for call in get.call_args_list]


def check_census_fields(root):
    for i, (bad, field) in enumerate([
        (area().replace('>Test<','> <'), '线路名'),
        (area().replace(' Rock Sport','').replace('5.9',''), '类型'),
        (area().replace('GPS:', 'missing'), 'GPS'),
        (area().replace('37, -110', '37, -110.0.0'), 'GPS'),
    ]):
        folder = root / f'fields{i}'
        folder.mkdir()
        old = folder / 'redrock.json'
        old.write_text('original')
        code, _ = census_run(folder, {'12/test':bad})
        assert code and old.read_text() == 'original', field
        errors = (folder/'errors.json').read_text()
        assert '/area/12/test' in errors and field in errors, errors
    folder = root / 'unknown'
    assert not census_run(folder, {'12/test':area().replace('5.9','')})[0]
    assert json.loads((folder/'redrock.json').read_text())['routes'][0]['grade'] is None


def check_nested_title(root):
    page = area().replace('<h1>Area', '<h1>\n  <span> Area </span> <i>More</i>')
    folder = root / 'nested'
    assert not census_run(folder, {'12/test':page})[0]
    assert json.loads((folder/'redrock.json').read_text())['name'] == 'Area'


def check_census_ids_types(root):
    child = '<div class="lef-nav-row"><a href="/area/16/test">child</a><span class="text-warm">1</span></div>'
    head = area(2).split('<table id=')[0]
    for i, page in enumerate([
        area().replace('Sport','text-muted').replace('5.9',''),
        area().replace('Sport','Sport unexpected'),
        area().replace('/123/', '/123oops/'),
        area().replace('/123/', '/123oops/?next=/route/123/'),
        head + child + child.replace('16','016'),
        area(2).replace('/123/', '/00123/') + child,
        area(2).replace('/123/', '/456/') + child.replace('16','16oops'),
        area() + '<table class="route-table"><tr><td><a class="route-row" href="/route/1/x">'
                 '<strong>X</strong><span class="float-xs-right"></span>'
                 '<span class="text-warm">Bogus</span></a></td></tr></table>',
    ]):
        folder = root / f'ids{i}'
        code, _ = census_run(folder, {'12/test':page})
        assert code and not (folder/'redrock.json').exists(), i
    folder = root / 'canonical'
    page = area().replace('/123/', '/00123/').replace('Sport','Trad Toprope Aid').replace('5.9','')
    assert not census_run(folder, {'12/test':page})[0]
    route, = json.loads((folder/'redrock.json').read_text())['routes']
    assert route['id'] == '123' and route['types'] == ['Trad','TR','Aid'] and route['grade'] is None
    assert mp.route_id({'URL':'/route/00123/test'}) == '123'
    # A blank type is published as unknown; only unrecognised type names are refused.
    folder = root / 'blank-type'
    assert not census_run(folder, {'12/test':area().replace(' Sport','')})[0]
    route, = json.loads((folder/'redrock.json').read_text())['routes']
    assert route['types'] == []


def check_census_redirects(root):
    folder = root / 'redirects'
    parent, child, renamed = [mp.BASE + '/area/' + slug for slug in ('12/test','16/test','0016/new')]
    link = '<div class="lef-nav-row"><a href="/area/16/test">child</a><span class="text-warm">1</span></div>'
    bad = area(2) + link
    good = bad.replace('123','456')
    assert not census_run(folder, {'12/test':good})[0]
    old = (folder/'redrock.json').read_bytes()
    with patch.object(mp.census, 'CACHE', folder/'cache'):
        parent_file, child_file = map(mp.census.cache_file, (parent,child))
    parent_file.write_text(bad)
    actual = area().replace('Area','Actual child 16')
    code, calls = census_run(folder, {'12/test':redirect('/area/16/test'), '16/test':actual})
    assert code and calls == [parent], calls
    errors = (folder/'errors.json').read_text()
    assert parent in errors and child in errors, errors
    assert (folder/'redrock.json').read_bytes() == old
    assert parent_file.read_text() == bad and child_file.read_text() == area()

    # Both refreshed pages lead to the new address. Reuse its response after rebuilding the tree.
    pages = {'12/test':good.replace('16/test','0016/new'), '16/test':redirect(renamed), '0016/new':actual}
    with patch.object(mp.storage, 'request_clock', wraps=mp.storage.request_clock) as clock:
        code, calls = census_run(folder, pages)
    assert not code and calls == [parent, child, renamed] and clock.call_count == 3, calls
    node, = json.loads((folder/'redrock.json').read_text())['children']
    assert node['id'] == '16' and node['name'] == 'Actual child 16'
    assert not census_run(folder, {}, offline=True)[0]

    # A first fetch also checks the destination.
    folder = root / 'first-redirect'
    code, calls = census_run(folder, {'12/test':redirect(child)})
    assert code and child not in calls and not (folder/'redrock.json').exists(), calls
    errors = (folder/'errors.json').read_text()
    assert parent in errors and child in errors, errors

    # A stale child cannot silently change identity, even if the new directory drops it.
    folder = root / 'child-redirect'
    assert not census_run(folder, {'12/test':good})[0]
    leaf, = (folder/'cache').glob('16-*.html')
    leaf.write_text('broken')
    code, calls = census_run(folder, {'16/test':redirect('/area/17/test')})
    assert code and calls == [child] and (folder/'redrock.json').read_bytes() == old, calls
    errors = (folder/'errors.json').read_text()
    assert child in errors and '/area/17/test' in errors, errors


def check_fact_redirects(root):
    for kind in ('area','route'):
        url = f'{mp.BASE}/{kind}/12/old'
        target = f'{mp.BASE}/{kind}/0012/new'
        path = root / f'{kind}-redirect.html'
        for wrong in (target.replace('0012','13'), target.replace(kind, 'route' if kind=='area' else 'area')):
            fetch = mp.Fetcher()
            log = io.StringIO()
            with patch.object(fetch, 'once', side_effect=[redirect(wrong), response(area())]) as once, \
                    contextlib.redirect_stderr(log):
                assert fetch.get(url, path, bool) is None
            assert once.call_count == 1 and fetch.errors and not path.exists()
            assert url in log.getvalue() and wrong in log.getvalue(), log.getvalue()
        fetch = mp.Fetcher()
        with patch.object(fetch, 'once', side_effect=[redirect(target), response(area())]) as once:
            assert fetch.get(url, path, bool) == area().encode()
            assert fetch.get(target, root / f'{kind}-target.html', bool) == area().encode()
            assert [call.args[0] for call in once.call_args_list] == [url,target]
        fetch = mp.Fetcher()
        body = f'<link rel="canonical" href="{target}"><h1>Renamed</h1>'
        with patch.object(fetch, 'once', side_effect=[redirect(target)] + [response(body)] * 3) as once, \
                patch.object(mp.time, 'sleep'):
            assert mp.page(fetch, kind, '12', root / 'facts', url) == body
            assert once.call_count == 2


def check_classic_types(root):
    def classic(ident):
        return (f'<table class="route-table"><tr><td><a class="route-row" href="/route/{ident}/x">'
                '<strong>X</strong><span class="float-xs-right">5.9</span>'
                '<span class="text-warm">2 pitches</span></a></td></tr></table>')
    blank = area().replace(' Sport','')
    folder = root / 'classic'
    assert not census_run(folder, {'12/test':blank + classic('00123')})[0]
    tree = json.loads((folder/'redrock.json').read_text())
    route, = tree['classics']
    assert route['id'] == '123' and route['types'] == [] and route['pitches'] == 2
    assert (folder/'SUMMARY.md').read_text().count('线路类型未填') == 1
    for i, page in enumerate([blank + classic('456'), blank.replace(' Rock','') + classic('123'),
                              area().replace(' Rock','') + classic('123'),
                              blank + classic('123').replace('2 pitches','Bogus')]):
        folder = root / f'bad-classic{i}'
        code, _ = census_run(folder, {'12/test':page})
        assert code and '类型' in (folder/'errors.json').read_text(), i


def check_stale_parent(root):
    parent, child, new = [mp.BASE + f'/area/{n}/test' for n in (12,16,17)]
    link = '<div class="lef-nav-row"><a href="/area/16/test">child</a><span class="text-warm">1</span></div>'
    before = area(2).replace('123','456') + link
    after = before.replace('16/test','17/test')
    missing = SimpleNamespace(content=b'', status_code=404, is_redirect=False)
    for i, broken in enumerate(['incomplete', missing]):
        folder = root / f'stale{i}'
        assert not census_run(folder, {'12/test':before})[0]
        with patch.object(mp.census, 'CACHE', folder/'cache'):
            parent_file, child_file = map(mp.census.cache_file, (parent,child))
        if i:
            child_file.unlink()
        else:
            child_file.write_text('broken')
        old = (folder/'redrock.json').read_bytes()
        code, calls = census_run(folder, {}, offline=True)
        errors = (folder/'errors.json').read_text()
        assert code and not calls and all(str(path) in errors for path in (parent_file,child_file)), errors
        if not i:
            code, calls = census_run(folder, {})
            assert not code and calls == [child], calls
            child_file.write_text('broken')
        code, calls = census_run(folder, {'12/test':before, '16/test':broken})
        assert code and calls == [child,parent] and (folder/'redrock.json').read_bytes() == old, calls
        with patch.object(mp.storage, 'request_clock', wraps=mp.storage.request_clock) as clock:
            code, calls = census_run(folder, {'12/test':after, '16/test':broken})
        assert not code and calls == [child,parent,new] and clock.call_count == 3, calls
        node, = json.loads((folder/'redrock.json').read_text())['children']
        assert node['id'] == '17' and parent_file.read_text() == after
        assert not census_run(folder, {}, offline=True)[0]


def check_cross_page_cache(root):
    folder = root / 'cross'
    child = '<div class="lef-nav-row"><a href="/area/16/test">child</a><span class="text-warm">1</span></div>'
    bad = area(2) + child
    good = bad.replace('123','456')
    urls = [mp.BASE + '/area/' + slug for slug in ('12/test','16/test')]
    assert census_run(folder, {'12/test':bad})[0]
    code, calls = census_run(folder, {'12/test':good})
    assert not code and sorted(calls) == urls, calls
    with patch.object(mp.census, 'CACHE', folder/'cache'):
        parent, leaf = map(mp.census.cache_file, urls)
    assert parent.read_text() == good and leaf.read_text() == area()
    old = (folder/'redrock.json').read_bytes()
    parent.write_text(bad)
    code, calls = census_run(folder, {}, offline=True)
    errors = (folder/'errors.json').read_text()
    assert code and not calls and all(str(path) in errors for path in (parent,leaf)), errors
    with patch.object(mp.storage, 'request_clock', wraps=mp.storage.request_clock) as clock:
        code, calls = census_run(folder, {'12/test':bad+' ', '16/test':area()+' '})
        assert code and sorted(calls) == urls and clock.call_count == 2, calls
    assert parent.read_text() == bad and leaf.read_text() == area()
    assert (folder/'redrock.json').read_bytes() == old
    code, calls = census_run(folder, {'12/test':good})
    assert not code and sorted(calls) == urls and parent.read_text() == good, calls
    assert not census_run(folder, {}, offline=True)[0]

    # A duplicate child ID belongs to both directories, not to the child page.
    folder = root / 'directories'
    head = area(1).split('<table id=')[0]
    pages = {'12/test': area(2).split('<table id=')[0] + child + child.replace('16','17'),
             '16/test': head + child.replace('16','18'), '17/test': head + child.replace('16','19'),
             '19/test': area().replace('123','456')}
    assert not census_run(folder, pages)[0]
    directory, = (folder/'cache').glob('16-*.html')
    directory.write_text(pages['17/test'])
    code, calls = census_run(folder, pages)
    assert not code and sorted(calls) == [mp.BASE + f'/area/{i}/test' for i in (16,17)], calls
    assert directory.read_text() == pages['16/test']


def check_census_tree(root):
    child = '<div class="lef-nav-row"><a href="/area/16/test">child</a><span class="text-warm">1</span></div>'
    page = area().replace('<div></div>', '<div><a href="/area/12">parent</a></div>')
    head = area(2).split('<table id=')[0]
    for i, (parent, error) in enumerate([(head + child*2, '重复区域 16'), (area(2)+child, '重复线路 123')]):
        folder = root / f'duplicate{i}'
        folder.mkdir()
        old = folder / 'redrock.json'
        old.write_text('original')
        code, _ = census_run(folder, {'12/test':parent,'16/test':page})
        assert code and old.read_text() == 'original', error
        assert error in (folder/'errors.json').read_text()
    folder = root / 'full'
    parent = area(2) + child
    valid = {'12/test':parent, '16/test':page.replace('123','456')}
    assert not census_run(folder, valid)[0]
    assert len(mp.census.routes(json.loads((folder/'redrock.json').read_text()))) == 2

    folder = root / 'partial'
    with patch.object(mp.census,'CREEK','12'):
        assert not census_run(folder, {'12/test':area(1).split('<table id=')[0]+child,
                                      '16/test':page.split('<table id=')[0]+child.replace('16','17')})[0]
    assert json.loads((folder/'redrock.json').read_text())['children'][0]['shallow']


def check_census_cache(root):
    folder = root / 'badcache'
    url = mp.BASE + '/area/12/test'
    bad = area().split('<table id=')[0]
    code, calls = census_run(folder, {'12/test':bad})
    assert code and calls.count(url) == 1
    code, calls = census_run(folder, {})
    assert not code and calls == [url], calls
    path, = (folder/'cache').glob('12-*.html')
    path.write_text(bad)
    code, calls = census_run(folder, {}, offline=True)
    errors = (folder/'errors.json').read_text()
    assert code and not calls and '缓存' in errors and path.name in errors, errors
    code, calls = census_run(folder, {'12/test':bad + 'still broken'})
    assert code and calls == [url] and path.read_text() == bad
    code, calls = census_run(folder, {})
    assert not code and calls == [url] and path.read_text() == area()
    assert not census_run(folder, {}, offline=True)[0]


def check_census_publish(root):
    folder = root / 'batch'
    folder.mkdir()
    files = [folder/(key+suffix) for key in ['redrock','zion','moab','moes-valley']
             for suffix in ['.json','.tsv']] + [folder/'SUMMARY.md']
    for f in files:
        f.write_text('original')
    original = Path.open
    def faulty(path, mode='r', *args, **kwargs):
        if path.name == 'zion.tsv' and mode == 'w':
            raise OSError('disk failure')
        return original(path, mode, *args, **kwargs)
    def corrupt(path, mode='r', *args, **kwargs):
        if path.name == 'zion.tsv' and mode == 'w':
            original(path,mode).close()
            return io.StringIO()
        return original(path, mode, *args, **kwargs)
    for fault in [faulty, corrupt]:
        with patch.object(Path, 'open', fault):
            try:
                code, _ = census_run(folder, {})
            except OSError:
                code = 1
        assert code and all(f.read_text() == 'original' for f in files), fault
    assert not census_run(folder, {})[0]
    assert all(f.read_text() != 'original' for f in files)


def check_request_clock(root):
    c = mp.census
    cache = root / 'clock'
    cache.mkdir()
    clock = cache / 'mp.time'
    clock.write_text('100')
    with patch.multiple(c, CACHE=cache, LOG=cache/'requests.jsonl'), patch.object(mp,'CACHE',cache), \
            patch.object(mp.storage.time,'time',return_value=100.1), patch.object(mp.storage.time,'sleep') as sleep, \
            patch.object(c.SESSION,'get',return_value=response(area())):
        c.get(c.BASE+'/area/12/test')
        assert .61 < sleep.call_args.args[0] < .63 and float(clock.read_text()) == 100.1
        fetch = mp.Fetcher()
        with patch.object(fetch.session,'get',return_value=response(area())):
            fetch.once(c.BASE+'/route/123')
        assert .71 < sleep.call_args.args[0] < .73


def check_scraped_values(args, files):
    facts = mp.route_facts
    for value in [{'comments':'Private comment'}, ['text'], 'x'*201, 'a\nb', '<i>text</i>', 'https://example.org',
                  '//host.dev', 'host.dev/story', None]:
        def inject(*args):
            return dict(facts(*args), fa=value, page=value is not None)
        with patch.object(mp,'route_facts', side_effect=inject):
            code, log = invoke(*args)
        assert code and 'fa' in log and all(f.read_text() == 'original' for f in files), log


def check_urls(root):
    from mp_facts import valid_url
    for url in ['https://%zz/p.jpg','https://bad_host.org','https://host.999','https://[::1]extra',
                'https://a..b', 'https://-bad.org', 'https://xn--.org', 'https://host:65536',
                'http://mountainproject.com/a','//mountainproject.com/a']:
        assert not valid_url(url) and not valid_url(url, image=True), url
    for host in ('mountainproject.com.evil.org', 'notmountainproject.com', 'example.org'):
        assert not valid_url('https://' + host + '/p.jpg', image=True), host
    assert valid_url('https://IMG.MountainProject.Com:443/p.jpg?x=1#top', image=True)
    for origin in ('//mountainproject.com', 'https://unexpected.dev'):
        html = f'<a href="/photo/1/test"><img src="{origin}/assets/photos/climb/a.jpg"></a>'
        try:
            mp.photos(mp.BeautifulSoup(html, 'lxml'))
        except ValueError as error:
            assert origin in str(error), error
        else:
            raise AssertionError(origin)


# Only Red Rock's three oldest files may carry these.
OLD_FIELDS = {'cls': 'Rock Sport', 'gradeline': 'S 5.7+ PG13'}


def check_new_file_fields(route, build, name):
    for key, value in OLD_FIELDS.items():
        route[key] = value
        result = build()
        assert result.returncode and f"['{key}']" in result.stderr and name in result.stderr, (key, result)
        del route[key]
    result = build()
    assert not result.returncode, result.stderr


def check_generated_values(root):
    import shutil
    import subprocess
    folder = root / 'zion'
    source = Path(__file__).resolve().parents[1]/'areas/zion'
    (folder/'data-src').mkdir(parents=True)
    (folder/'text').mkdir()
    for name in ('area.json', 'crags.json', 'data-src/mp.json', 'data-src/osm.json', 'data-src/roads.json'):
        shutil.copyfile(source/name, folder/name)
    def build():
        return subprocess.run([sys.executable, 'tools/build_area.py', 'zion', '--areas', str(root)],
                              capture_output=True, text=True)
    config = folder/'area.json'
    original = json.loads(config.read_text())
    for order in [1.5, -1000001, 1000001, True]:
        config.write_text(json.dumps(dict(original, order=order)))
        result = build()
        assert result.returncode and 'order' in result.stderr, order
    config.write_text(json.dumps(dict(original, sources={'topo':{'url':'https://%zz/{z}/{x}/{y}'}})))
    result = build()
    assert result.returncode and '%zz' in result.stderr, result.stderr
    config.write_text(json.dumps(dict(original, order=-1000000)))
    src = folder/'data-src/mp.json'
    data = json.loads(src.read_text())
    route = next(r for a in data.values() for r in mp.census.routes(a))
    for key, value in [('fa',{'comments':'Private comment'}),('fa','x'*201),('name','A\nB'),
                       ('grade',['x']),('type','Private story '*100),('safety','<i>R</i>'),
                       ('name','www.example.com'),('name','example.test/story'),('url','Private'),('page',1),('id',{}),
                       ('fa','//host.dev'),('fa','host.dev/path'),('url','https://%zz/route/123'),
                       ('photos',[{'img':'not an image'}]),('photos',{}),
                       ('photos',['https://%zz/p.jpg']),('photos',['//mountainproject.com/a']),
                       ('photos',['https://elsewhere.dev/p.jpg'])]:
        old = route[key]
        route[key] = value
        src.write_text(json.dumps(data))
        result = build()
        assert result.returncode and ('img' if key=='photos' and value else key) in result.stderr, (key,result)
        route[key] = old
    def rebuild():
        src.write_text(json.dumps(data))
        return build()
    check_new_file_fields(route, rebuild, 'mp.json')
    route['photos'] = ['https://mountainproject.com/photo.jpg']
    ident = route['id']
    overlay = folder/'text'/'zz-fa.json'
    quiet = ['Ann 2000', 'unknown.', 'UNK!', 'unlisted', 'n/a', 'N.A.', 'FA: unknown']
    for value in ['???', 'Unknown?', 'unknown？', 'n/a?', 'unknown climbers', 'Dan McQuade... I think.',
                  'Amy?', 'probably Ann', 'Not sure', 'Someone', 'Book 1990', *quiet]:
        route['fa'] = value
        src.write_text(json.dumps(data))
        result = build()
        assert not result.returncode and ((ident in result.stderr) == (value not in quiet)), (value,result.stderr)
    route['fa'] = 'probably Ann'
    src.write_text(json.dumps(data))
    for value in ['', 'Mary 2002', {}, None, 'a\nb']:
        overlay.write_text(json.dumps({'routes':{ident:{'fa':value}}}))
        result = build()
        if value not in ('', 'Mary 2002'):
            assert result.returncode and 'fa' in result.stderr, result.stderr
            continue
        assert not result.returncode and ident not in result.stderr, result.stderr
        built = json.loads((folder/'data.js').read_text()[12:-1])
        line = next(r for a in built['crags'] for s in a['sectors'] for r in s['routes'] if r['id']==ident)
        assert line['fa'] == value and line['ph']==[{'u':route['photos'][0]}]


def check_old_files(root):
    """Red Rock's three oldest files may only add two short facts to the current format."""
    import shutil
    import subprocess
    folder = root / 'redrock'
    source = Path(__file__).resolve().parents[1]/'areas/zion'
    (folder/'data-src').mkdir(parents=True)
    for name in ('crags.json', 'data-src/osm.json', 'data-src/roads.json'):
        shutil.copyfile(source/name, folder/name)
    config = json.loads((source/'area.json').read_text())
    config['legacy'] = {'photos': 'photos.json', 'extra': ['mp_more.json', 'mp_boulders.json', 'mp_expanded.json']}
    (folder/'area.json').write_text(json.dumps(config))
    data = json.loads((source/'data-src/mp.json').read_text())
    walls = [a for wall in data.values() for a in mp.census.walk(wall)]
    route = next(r for a in walls for r in a['routes'])
    route.update(safety='', fa='BM JP', **OLD_FIELDS)
    photos = {'areas': {a['id']: [] for a in walls}, 'routes': {r['id']: [] for a in walls for r in a['routes']}}
    photos['routes'][route['id']] = [{'u': 'https://mountainproject.com/p.jpg'}]
    listing = folder/'data-src/photos.json'
    listing.write_text(json.dumps(photos))
    files = [folder/'data-src'/name for name in ('mp.json', 'mp_more.json', 'mp_boulders.json')]
    newer = folder/'data-src/mp_expanded.json'
    def build(source):
        for file in [*files, newer]:
            file.write_text(json.dumps(data if file == source else {}))
        return subprocess.run([sys.executable, 'tools/build_area.py', 'redrock', '--areas', str(root)],
                              capture_output=True, text=True)
    for file in files:
        result = build(file)
        assert not result.returncode and route['id'] not in result.stderr, result.stderr
        text = (folder/'data.js').read_text()
        line = next(r for c in json.loads(text[12:-1])['crags'] for s in c['sectors'] for r in s['routes']
                    if r['id'] == route['id'])
        assert (line['x'], line['fa'], line['ph']) == ('PG13', 'BM JP', [{'u': 'https://mountainproject.com/p.jpg'}])
        wall = walls[0]
        for node, key, value in [(wall, 'sections', {'Description': 'Copied'}), (route, 'sections', {}),
                                 (wall, 'access', ['Copied']), (route, 'comments', []), (wall, 'cls', 'Rock'),
                                 (route, 'gradeline', 'Copied text. '*4), (route, 'cls', 'Copied\ntext')]:
            before = dict(node)
            node[key] = value
            result = build(file)
            assert result.returncode and key in result.stderr and file.name in result.stderr, (key, result)
            node.clear()
            node.update(before)
    for category, ident, photo, message in [
            ('routes', route['id'], {'c': 'Copied'}, "['c', 'u']"), ('routes', route['id'], {'c': ''}, "['c', 'u']"),
            ('areas', walls[0]['id'], {'alt': 'Copied'}, "['alt', 'u']"),
            # The build never uses this record, but it is in the repo all the same.
            ('routes', '1', {'c': 'Copied'}, "['c', 'u']"), ('routes', '1', {'u': 'Copied text'}, 'Copied text')]:
        changed = json.loads(json.dumps(photos))
        changed[category].setdefault(ident, []).append({'u': 'https://mountainproject.com/p.jpg', **photo})
        listing.write_text(json.dumps(changed))
        result = build(files[0])
        assert result.returncode and f'photos.json {category} {ident}' in result.stderr and message in result.stderr, result
    listing.write_text(json.dumps(photos))
    result = build(newer)
    assert result.returncode and "['cls', 'gradeline']" in result.stderr and newer.name in result.stderr, result
    for key in OLD_FIELDS:
        del route[key]
    check_new_file_fields(route, lambda: build(newer), newer.name)


def run(root):
    out = root / 'data-src'
    out.mkdir()
    files = [out / name for name in ('mp.json', 'access.json')]
    (root / 'crags.json').write_text('[{"key":"wall","mp":"12"}]')
    (root / 'test.routes.tsv').write_text('id\ttype\n123\tSport\n')
    args = ['facts', 'test', '--area-dir', root, '--csv-dir', root, '--all-pages']
    for file in files:
        file.write_text('original')
    for pages, message in [([None], '未取得区域'), ([area(2)], '实际解析 1'),
                           ([area().replace('route-type', 'bad')], '行解析失败'),
                           ([area(), None], '线路 123'), ([area(), '<h1>Test</h1>'], '线路 123')]:
        with patch.object(mp, 'page', side_effect=pages):
            code, log = invoke(*args)
            assert code and message in log, log
            assert all(f.read_text() == 'original' for f in files)
    (root / '12-z.html').write_text(area(2))
    (root / '12-a.html').write_text(area())
    (root / 'route-123.html').write_text('<h1>Test</h1><table><tr><td>Type:</td><td>Sport</td></tr></table>')
    check_scraped_values(args, files)
    check_duplicates(args, files)
    check_atomic_publish(args, files)
    (root/'integrity').mkdir()
    check_census_integrity(root/'integrity')
    check_fact_sources(root)
    (root/'unavailable').mkdir()
    check_census(root/'unavailable')
    code, log = invoke(*args)
    assert code == 0, log
    routes = json.loads(files[0].read_text())['wall']['routes']
    assert len(routes) == 1 and routes[0]['lr'] == 999999 and routes[0]['page']
    assert json.loads(files[1].read_text())['12']['name'] == 'Area'

    csvdir = root / 'csv'
    csvdir.mkdir()
    exports = [csvdir / name for name in ('12.csv', '13.csv', '12.routes.tsv')]
    for file in exports:
        file.write_text('original')
    row = dict.fromkeys(mp.FIELDS, '')
    row.update(URL='/route/123/test', Route='Test')
    inventory = {key: (key, dict(name=key, id=key, total=1, children=[], routes=[{'id':'123'}])) for key in ('12', '13')}
    with patch.object(mp, 'inventory', return_value=inventory):
        with patch.object(mp, 'all_rows', side_effect=[{'123': row}, {}]):
            code, log = invoke('csv', '12', '13', '--out', csvdir)
            assert code and '导出 0' in log, log
        with patch.object(mp, 'all_rows', return_value={'999': row}):
            code, log = invoke('csv', '12', '--out', csvdir)
            assert code and '导出表缺线路' in log and '123' in log, log
        # A different category can still supply every row despite a failed request.
        def incomplete(fetch, _):
            fetch.errors.append('failed')
            return {'123': row}
        with patch.object(mp, 'all_rows', side_effect=incomplete):
            code, log = invoke('csv', '12', '--out', csvdir)
            assert code and '失败未解决 1' in log, log
        assert all(f.read_text() == 'original' for f in exports)
        with patch.object(mp, 'all_rows', return_value={'123': row}):
            code, log = invoke('csv', '12', '--out', csvdir)
            assert code == 0 and 'Test' in exports[0].read_text() and 'Test' in exports[2].read_text(), log


with TemporaryDirectory() as folder, patch.object(mp.requests.Session, 'get', side_effect=AssertionError('network')):
    mp.CACHE = mp.AREAS = Path(folder)
    for check in (check_census_redirects, check_fact_redirects, check_classic_types, check_stale_parent,
                  check_cross_page_cache, check_census_ids_types, check_urls, check_csv_versions, check_nested_title,
                  check_publish_lock, check_census_tree, check_census_fields, check_census_cache,
                  check_census_publish, check_request_clock, check_cleanup, check_generated_values,
                  check_old_files):
        check(mp.CACHE)
    run(mp.CACHE)
print('scraper ok')

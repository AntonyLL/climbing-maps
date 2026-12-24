"""Shared request clock and atomic directory publishing for Mountain Project tools."""
from contextlib import contextmanager
import ctypes
import fcntl
import os
from pathlib import Path
import re
import shlex
import shutil
import sys
from tempfile import mkdtemp
import time


@contextmanager
def request_clock(cache, site):
    cache.mkdir(parents=True, exist_ok=True)
    with (cache / (site + '.time')).open('a+') as clock:
        fcntl.flock(clock, fcntl.LOCK_EX)
        clock.seek(0)
        delay = 2.05 if site == 'osm' else .72
        time.sleep(max(0, float(clock.read() or 0) + delay - time.time()))
        try:
            yield
        finally:
            clock.seek(0)
            clock.truncate()
            clock.write(str(time.time()))


@contextmanager
def writer(out):
    """Lock the parent inode, which stays in place across the exchange."""
    out.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(out.parent, os.O_DIRECTORY)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as e:
            raise OSError(f'{out} 无法取得写入锁，另有任务在更新 {out.parent} 下的目录') from e
        yield
    finally:
        os.close(fd)


def staging(out):
    out.mkdir(exist_ok=True)
    # After a successful swap this path has the original output's inode.
    prefix = f'.{out.name}.mp-version-{time.time_ns()}-{out.stat().st_ino}-'
    return Path(mkdtemp(prefix=prefix, dir=out.parent))


def versions(out):
    prefix = f'.{out.name}.mp-version-'
    for path in out.parent.iterdir():
        if not path.name.startswith(prefix) or path.is_symlink() or not path.is_dir():
            continue
        match = re.fullmatch(r'(\d+)-(\d+)-([a-z0-9_]{8})', path.name[len(prefix):])
        yield path, match if match and int(match[2]) == path.stat().st_ino else None


def cleanup(out, confirm):
    with writer(out):
        if not out.is_dir():
            raise ValueError(f'找不到输出目录 {out}')
        backups = []
        for path, match in versions(out):
            if not match:
                print('跳过未确认版本', path)
                continue
            backups.append((int(match[1]), path))
        for i, (_, path) in enumerate(sorted(backups, reverse=True)):
            if i == 0:
                print('保留最近旧版', path)
            elif confirm:
                shutil.rmtree(path)
                print('已清理', path)
            else:
                print('可清理', path)


def exchange(stage, out):
    """Linux renameat2(RENAME_EXCHANGE) is the single commit point."""
    libc = ctypes.CDLL(None, use_errno=True)
    if not hasattr(libc, 'renameat2'):
        raise OSError('系统不支持原子目录交换 renameat2')
    at_fdcwd, rename_exchange = -100, 2
    if libc.renameat2(at_fdcwd, os.fsencode(stage), at_fdcwd, os.fsencode(out), rename_exchange):
        err = ctypes.get_errno()
        raise OSError(err, os.strerror(err))


def restore(stage, out):
    with writer(Path(out).resolve()):
        exchange(stage, out)


def publish(stage, out, exclude=(), nested_versions=()):
    """Caller holds writer(out) throughout staging and publication."""
    outputs = {p.name for p in stage.iterdir()} | set(exclude)
    shutil.copytree(out, stage, dirs_exist_ok=True, symlinks=True, copy_function=os.link,
                    ignore=lambda folder, names: outputs if Path(folder) == out else ())
    # copytree gives directories fresh inodes. Carry forward only identities
    # verified against the original, never a pending or rolled-back exchange.
    for name in nested_versions:
        verified = set()
        for path, match in versions(out / name):
            if match:
                copy = stage / path.name
                target = stage / f'.{name}.mp-version-{match[1]}-{copy.stat().st_ino}-{match[3]}'
                if os.path.lexists(target):
                    raise ValueError(f'旧版目录名冲突 {target}')
                verified.add(copy.rename(target))
        if verified != {p for p, match in versions(stage / name) if match}:
            raise ValueError(f'无法核实复制后的旧版目录 {stage / name}')
    command = shlex.join(['python3', '-c', 'import sys; from mp_storage import restore; restore(*sys.argv[1:])',
                          str(stage), str(out)])
    print(f'即将整批交换。切换前旧版在 {out}，切换后旧版在 {stage}。'
          f'仅在确认已切换、需要恢复旧版时，从仓库根目录执行以下命令整批换回。'
          f'无关文件为硬链接，原地修改也会改变备份。\nPYTHONPATH=tools {command}',
          file=sys.stderr, flush=True)
    exchange(stage, out)

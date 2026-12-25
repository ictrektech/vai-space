"""Check the actual app.tar.gz, after YAML merges, before publication."""
import sys
import tarfile
import yaml


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check(archive):
    with tarfile.open(archive, 'r:gz') as package:
        manifest = yaml.safe_load(package.extractfile('manifest.yml'))
        compose = yaml.safe_load(package.extractfile('docker-compose.yml'))
    app = manifest['id']
    runtime = '/var/run/vos/apps/' + app
    services = compose['services']
    require(services, 'missing services')
    for name, service in services.items():
        def ensure(ok, message):
            require(ok, f'{name}: {message}')
        ensure(service.get('pull_policy') in ('missing', 'never'), 'set offline image pull policy')
        image = service['image']
        ensure('@sha256:' in image or (':' in image.split('/')[-1] and not image.endswith(':latest')),
               'pin image version')
        mounts = service.get('volumes', [])
        binds = [m for m in mounts if isinstance(m, dict) and m.get('type') == 'bind']
        transient = [m for m in binds if m['target'] == runtime]
        ensure(len(transient) == 1 and transient[0]['source'] == runtime, 'expected one matching runtime bind')
        once = service.get('restart') == 'no'
        ensure(once or service.get('restart') in ('always', 'unless-stopped'), 'missing restart policy')
        ensure(transient[0].get('bind', {}).get('create_host_path') is True,
               'runtime must be recoverable even for dependencies')
        for mount in mounts:
            source = mount.split(':', 1)[0] if isinstance(mount, str) else mount.get('source', '')
            if 'VOS_APP_STORAGE_PATH' in source or 'VOS_APP_EXPOSED_PATH' in source:
                ensure(mount in binds and mount.get('bind', {}).get('create_host_path') is False,
                       'persistent storage must not be created by Docker')


if __name__ == '__main__':
    check(sys.argv[1])

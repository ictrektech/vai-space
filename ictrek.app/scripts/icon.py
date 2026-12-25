"""Export the VOS app and space icon from the workspace's crystal V."""
from pathlib import Path
from PIL import Image

source = Path(__file__).resolve().parents[1] / 'src/spaces/com.ictrek.vai.workspace/prism.png'
target = Path.home() / 'dev/build/vai-space/icon.png'
target.parent.mkdir(parents=True, exist_ok=True)
with Image.open(source) as mark:
    assert mark.width == mark.height and mark.mode == 'RGBA'
    mark.resize((256, 256), Image.Resampling.LANCZOS).save(target, optimize=True)

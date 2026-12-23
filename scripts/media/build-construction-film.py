"""Build the two web loops and their registered foreground from the Caballé source.
Usage: python build-construction-film.py input.mp4 public-directory [ffmpeg]
Requires OpenCV, NumPy and FFmpeg.
"""

import hashlib
import subprocess
import sys
from pathlib import Path

import cv2 as cv
import numpy as np


FPS = 24
FRAMES = 121
SIZE = (1920, 1080)
SHA256 = "d7e572542c3323b9fe4a64bfe8e4cf32a30973313ca7ba11a67dab21f1e34fa8"


def silhouette(frame):
    """Keep the gaps between the boom, its cables and the basket open."""
    guide = np.zeros((540, 960), np.uint8)
    cv.fillPoly(guide, [np.array([
        (89, 332), (132, 332), (143, 375), (122, 401), (159, 445),
        (170, 375), (199, 373), (225, 344), (253, 267), (272, 237),
        (320, 210), (321, 153), (347, 127), (353, 86), (365, 51),
        (384, 49), (396, 63), (396, 78), (409, 94), (423, 133),
        (415, 221), (384, 227), (347, 281), (294, 360), (278, 427),
        (250, 474), (341, 471), (345, 511), (302, 521), (169, 518),
        (157, 477), (120, 451), (90, 404),
    ])], 255)
    body = np.zeros_like(guide)
    cv.fillPoly(body, [np.array([
        (363, 80), (367, 62), (370, 56), (378, 55), (386, 59),
        (390, 68), (387, 78), (397, 86), (403, 99), (408, 126),
        (409, 183), (406, 203), (350, 205), (351, 180), (347, 143),
        (352, 116), (357, 91),
    ])], 255)
    guide = cv.resize(guide, SIZE, interpolation=cv.INTER_NEAREST)
    body = cv.resize(body, SIZE, interpolation=cv.INTER_NEAREST)
    blue, _, red = cv.split(frame.astype(np.int16))
    mask = np.full(frame.shape[:2], cv.GC_BGD, np.uint8)
    mask[guide > 0] = cv.GC_PR_BGD
    mask[(guide > 0) & (blue - red < 18)] = cv.GC_PR_FGD
    mask[body > 0] = cv.GC_PR_FGD
    mask[cv.erode(body, np.ones((11, 11), np.uint8)) > 0] = cv.GC_FGD
    cv.setRNGSeed(24)
    cv.grabCut(frame, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv.GC_INIT_WITH_MASK)
    # The metal is neutral/warm against the blue cloth. Keep the GrabCut
    # boundary around the blue gown, but key the metal so its lattice is open.
    garment = (mask & 1) & cv.dilate(body, np.ones((13, 13), np.uint8))
    metal_region = cv.dilate(guide, np.ones((21, 21), np.uint8)) > 0
    metal_region[1039:] = False
    metal = metal_region & (red >= np.maximum(3, blue * .55))
    return ((metal | (garment > 0)) * 255).astype(np.uint8)



def paint_hidden(frame, painting, matte):
    """Keep the texture and folds of the painting; match its exposure at the boundary."""
    x, y, w, h = cv.boundingRect(matte)
    region = np.s_[max(0,y-18):y+h+18, max(0,x-18):x+w+18]
    original, clean = frame[region], painting[region]
    known = (matte[region] == 0).astype(np.float32)
    difference = (original.astype(np.float32) - clean) * known[:, :, None]
    # Dirichlet colour correction. Only unoccluded pixels supply colour
    # differences. The high-frequency painted surface is never diffused.
    correction = None
    for divisor in (32, 16, 8, 4, 2, 1):
        size = (max(1, known.shape[1] // divisor), max(1, known.shape[0] // divisor))
        weight = cv.resize(known, size, interpolation=cv.INTER_AREA)
        edge = cv.resize(difference, size, interpolation=cv.INTER_AREA) / np.maximum(weight[:, :, None], 1e-6)
        fixed = weight > .4
        correction = edge.copy() if correction is None else cv.resize(correction, size)
        for _ in range(24 if divisor >= 8 else 4):
            correction = cv.boxFilter(correction, -1, (3,3))
            correction[fixed] = edge[fixed]
    result = frame.copy()
    result[region] = np.where(known[:, :, None] != 0, original, np.clip(clean + correction, 0, 255))
    return result


def main(source, public_dir, ffmpeg):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SHA256:
        raise ValueError("This matte is registered to the original Caballé clip.")
    out = public_dir / "video" / "construccion"
    art = public_dir / "editorial" / "caballe"
    painting = cv.imread(str(Path(__file__).parent / "plates" / "telon.webp"))
    painting = cv.resize(painting, SIZE, interpolation=cv.INTER_CUBIC)
    crop = np.s_[44:1034, 80:1840]
    cv.setNumThreads(4)
    capture = cv.VideoCapture(str(source))
    if not capture.isOpened() or round(capture.get(cv.CAP_PROP_FRAME_COUNT)) != FRAMES:
        raise ValueError("Expected 121 source frames")
    y, x = np.indices((1080, 1920), dtype=np.float32)
    # Keep one decoder on the client. Encode 0..120,119..1, so both turns
    # are one source frame apart without repeating or fading either endpoint.
    import tempfile
    with tempfile.TemporaryDirectory() as work:
        forward = str(Path(work) / "forward.mkv")
        process = subprocess.Popen([ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
            "-s", "1760x990", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
            "-preset", "ultrafast", "-crf", "12", "-pix_fmt", "yuv420p", forward], stdin=subprocess.PIPE)
        try:
            for number in range(FRAMES):
                ok, frame = capture.read()
                if not ok:
                    raise ValueError(f"Missing frame {number}")
                gray = cv.resize(cv.cvtColor(frame, cv.COLOR_BGR2GRAY), (480, 270), interpolation=cv.INTER_AREA)
                if number == 0:
                    ref_gray = gray
                    matte = silhouette(frame)
                    # Keep coherent pieces of metal and reject isolated dark flecks on the cloth.
                    count, labels, stats, _ = cv.connectedComponentsWithStats(matte)
                    matte = (np.isin(labels, np.flatnonzero(stats[1:, cv.CC_STAT_AREA] >= 12) + 1) * 255).astype(np.uint8)
                    alpha = cv.GaussianBlur(matte, (3, 3), .55)
                    subject = cv.cvtColor(frame, cv.COLOR_BGR2BGRA)
                    subject[:, :, 3] = alpha
                    subject[alpha == 0, :3] = 0
                    cv.imwrite(str(art / "plataforma-frente.webp"), subject[crop], [cv.IMWRITE_WEBP_QUALITY, 101])
                    cv.imwrite(str(art / "escenario.webp"), frame[crop], [cv.IMWRITE_WEBP_QUALITY, 92])
                    # The footage also contains light spill above the hair and a cast shadow.
                    # Carry a continuous patch through the basket openings, folds and floor,
                    # with its boundary in the unobstructed cloth outside those reflections.
                    holdout = np.zeros_like(matte)
                    cv.fillPoly(holdout, [np.array([
                        (638, 27), (875, 27), (878, 462), (917, 511), (918, 596),
                        (761, 692), (633, 808), (598, 927), (719, 932), (734, 1040),
                        (158, 1040), (148, 680), (185, 646), (285, 656), (337, 737),
                        (395, 724), (428, 620), (432, 505), (482, 446), (595, 399),
                        (607, 263)
                    ])], 255)
                    fill, mask = painting, holdout
                else:
                    flow = cv.calcOpticalFlowFarneback(gray, ref_gray, None, .5, 4, 21, 4, 7, 1.5, 0)
                    mapping = cv.resize(flow, SIZE) * 4
                    mx, my = x + mapping[:, :, 0], y + mapping[:, :, 1]
                    mask = cv.remap(holdout, mx, my, cv.INTER_NEAREST)
                    fill = cv.remap(painting, mx, my, cv.INTER_LINEAR)
                background = paint_hidden(frame, fill, mask)
                process.stdin.write(background[crop].tobytes())
        finally:
            capture.release()
            process.stdin.close()
            status = process.wait()
        if status:
            raise RuntimeError(f"FFmpeg exited with {status}")
        for width, filename in [(1760, "telones.mp4"), (960, "telones-movil.mp4")]:
            graph = (f"[0:v]scale={width}:-2:flags=lanczos,split[a][b];"
                     "[b]trim=start_frame=1:end_frame=120,reverse,setpts=PTS-STARTPTS[r];"
                     "[a][r]concat=n=2:v=1:a=0")
            subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", forward, "-filter_complex", graph,
                "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                "-movflags", "+faststart", str(out / filename)], check=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else "ffmpeg")

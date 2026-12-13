"""Remux independent H.264 streams without re-encoding and check every part."""
import os
import shutil
import subprocess


def nframes(mp4):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", mp4],
        capture_output=True, text=True, check=True, timeout=60,
    )
    return int(r.stdout.strip())


def mux_parts(parts, tmp_dir, out_mp4, fps, total_frames):
    os.makedirs(os.path.dirname(out_mp4), exist_ok=True)
    part_mp4s = []
    for k, (f0, f1, h264_p) in enumerate(parts):
        pm = os.path.join(tmp_dir, f"w{k}.mp4")
        subprocess.run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-fflags", "+genpts", "-r", str(fps), "-f", "h264", "-i", h264_p,
            "-c:v", "copy",
            "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0",
            "-video_track_timescale", "15360",
            pm,
        ], check=True, timeout=600)
        got = nframes(pm)
        if got != (f1 - f0):
            raise RuntimeError(f"Worker {k} produced {got} frames, expected {f1 - f0}")
        part_mp4s.append((pm, f1 - f0))

    if len(part_mp4s) == 1:
        shutil.move(part_mp4s[0][0], out_mp4)
    else:
        concat_txt = os.path.join(tmp_dir, "concat.txt")
        with open(concat_txt, "w", encoding="utf-8") as cf:
            cf.write("ffconcat version 1.0\n")
            for pm, nf in part_mp4s:
                cf.write(f"file '{pm.replace(chr(92), '/')}'\n")
                cf.write(f"duration {nf / fps:.6f}\n")
        subprocess.run([
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "concat", "-safe", "0", "-i", concat_txt,
            "-c:v", "copy", "-bsf:v", f"setts=ts=N/({fps}*TB)", "-video_track_timescale", "15360",
            "-movflags", "+faststart",
            out_mp4,
        ], check=True, timeout=600)

    total_got = nframes(out_mp4)
    if total_got != total_frames:
        raise RuntimeError(f"Output has {total_got} frames, expected {total_frames}")

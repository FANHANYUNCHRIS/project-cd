"""Cut the eight walk poses, remove only connected white background, align feet."""
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
import os
import sys

OUT = (864, 1400)
GROUND = 1352
SCALE = 1.70


def cells(path):
    image = Image.open(path).convert("RGB")
    w, h = image.size
    return [image.crop((i % 4 * w // 4, i // 4 * h // 2,
                        (i % 4 + 1) * w // 4, (i // 4 + 1) * h // 2))
            for i in range(8)]


def remove_background(image):
    rgb = np.asarray(image, dtype=np.uint8)
    # Keep the threshold conservative: white fabric and skin remain in the subject.
    white = np.all(rgb >= (224, 224, 224), axis=2)
    labels, _ = ndi.label(white)
    border_ids = np.unique(np.concatenate((labels[0], labels[-1], labels[:, 0], labels[:, -1])))
    background = np.isin(labels, border_ids) & (labels != 0)

    # Fill only tiny enclosed white components in the dark rear-hair region.
    # Eye whites and shirt are much larger or sit to the right.
    border_set = set(int(value) for value in border_ids if value)
    sizes = np.bincount(labels.ravel())
    yy, xx = np.indices(white.shape)
    hair_holes = np.zeros_like(white)
    for label_id in range(1, len(sizes)):
        if label_id not in border_set and sizes[label_id] <= 1700:
            region = labels == label_id
            cy, cx = np.mean(yy[region]), np.mean(xx[region])
            if cx < image.width * .48 and image.height * .28 < cy < image.height * .58:
                hair_holes |= region
    background |= hair_holes

    # Remove the low-saturation pale fringe left by the generated white matte,
    # narrowly around the rear hair silhouette. Pink skin and white shirt stay.
    edge_distance = ndi.distance_transform_edt(~background)
    neutral_pale = ((rgb.min(2) > 160) & ((rgb.max(2).astype(np.int16) - rgb.min(2).astype(np.int16)) < 32))
    yy, xx = np.indices(white.shape)
    background |= neutral_pale & (edge_distance <= 2.5) & (xx < image.width * .37) & (yy < image.height * .55)

    # A narrow feather on the background edge avoids a pale fringe without eroding
    # the white shirt or the bright parts of the face.
    foreground = ~background
    distance, nearest = ndi.distance_transform_edt(~foreground, return_indices=True)
    # Feather only inward. Blurring outward leaves a white fringe on dark hair.
    inside = ndi.distance_transform_edt(foreground)
    alpha = np.where(foreground, np.clip((inside - .15) / .85, 0, 1) * 255, 0).astype(np.uint8)
    clean_rgb = rgb[nearest[0], nearest[1]]
    rgba = np.dstack((clean_rgb, alpha))
    rgba[alpha == 0, :3] = 0
    return Image.fromarray(rgba, "RGBA")


def main():
    source = sys.argv[1] if len(sys.argv) > 1 else "g2.png"
    os.makedirs("frames", exist_ok=True)
    poses = [remove_background(cell) for cell in cells(source)]
    boxes = [pose.getchannel("A").getbbox() for pose in poses]
    # All frames use one scale, one horizontal body axis and one ground line.
    axis = float(np.median([(box[0] + box[2]) / 2 for box in boxes]))
    for index, (pose, box) in enumerate(zip(poses, boxes), 1):
        pose = pose.crop(box)
        size = (round(pose.width * SCALE), round(pose.height * SCALE))
        pose = pose.resize(size, Image.Resampling.LANCZOS)
        x = round(OUT[0] / 2 + (box[0] + box[2]) / 2 * SCALE - axis * SCALE - size[0] / 2)
        y = GROUND - size[1]
        canvas = Image.new("RGBA", OUT)
        canvas.alpha_composite(pose, (x, y))
        canvas.save(f"frames/{index}.webp", "WEBP", quality=94, method=6)
        print(index, box, (x, y), size)


if __name__ == "__main__":
    main()

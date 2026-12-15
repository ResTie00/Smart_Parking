import cv2
import numpy as np


def crop_spot(image, points, size=64):
    """image — кадр BGR из cv2.imread, points — список (x, y) контура места.
    Возвращает квадратный кроп size×size или None, если контур вне кадра."""
    img_h, img_w = image.shape[:2]
    pts = np.array(points, dtype=np.int32)
    x, y, w, h = cv2.boundingRect(pts)

    x1, y1 = max(0, x), max(0, y)
    x2, y2 = min(img_w, x + w), min(img_h, y + h)
    if x2 <= x1 or y2 <= y1:
        return None

    crop = image[y1:y2, x1:x2]
    interp = cv2.INTER_AREA if (x2 - x1 > size or y2 - y1 > size) else cv2.INTER_LINEAR
    return cv2.resize(crop, (size, size), interpolation=interp)